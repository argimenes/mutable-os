/**
 * Find the Properties intersecting a scalar range without scanning the
 * Block's whole inventory. Properties registers pairs of live Anchor handles.
 * The tree owns membership sets and borrows the handles from the anchor index.
 * One AVL node represents one distinct pair of affinity-encoded endpoints.
 *
 * Glossary
 * [Augmented interval tree](../../ontology/glossary.md#term-interval-tree) — An ordered tree of endpoint pairs, each with its matching Property IDs.
 * [AVL balance](../../ontology/glossary.md#term-avl) — A binary search tree invariant requiring the heights of the two children to differ by at most one.
 * [Standoff anchor handle](../../ontology/glossary.md#term-anchor-handle) — A shared mutable endpoint owned by a Block’s anchor directory.
 * [Endpoint affinity](../../ontology/glossary.md#term-affinity) — The side of a gap an endpoint follows when text is inserted exactly there.
 * [Standoff Property](../../ontology/glossary.md#term-property) — A typed annotation recorded separately from its text.
 * [Text gap](../../ontology/glossary.md#term-text-gap) — A boundary between scalars, including the two ends of the text.
 */
import { readAnchorScalarGap, readEncodedAnchorKey, type Anchor } from './anchors.ts';
import type { Diagnostics } from '../sdk.ts';

type Branch = IntervalNode | undefined;
interface IntervalNode {
  /** Borrowed handle at the range start. Its affinity-encoded key is the primary tree ordering key. */
  start: Anchor;
  /** Borrowed range end, the tie-breaker when starts share an encoded key. */
  end: Anchor;
  /** Furthest end in this subtree, held by reference so translating a
   * surviving suffix preserves the maximum without rebuilding the tree. */
  furthestEnd: Anchor;
  /** All live Property IDs with this exact endpoint pair. Removing its last ID permits removal of
   * the node. */
  ids: Set<number>;
  /** Cached subtree height in nodes. A leaf has height one, an absent child has height zero. */
  height: number;
  /** Subtree of strictly earlier endpoint pairs. Undefined means no lower child. */
  left?: IntervalNode;
  /** Subtree of strictly later endpoint pairs. Undefined means no higher child. */
  right?: IntervalNode;
}

const height = (branch: Branch) => branch?.height ?? 0;

/** Recompute this subtree’s height and greatest endpoint after a child changes.
 * Both children must already have current summaries. Return the same node for
 * reattachment; furthestEnd retains the winning endpoint handle by reference. */
function recomputeHeightAndFurthestEnd(node: IntervalNode) {
  node.height = 1 + Math.max(height(node.left), height(node.right));
  node.furthestEnd = node.end;
  for (const child of [node.left, node.right]) {
    if (child && readEncodedAnchorKey(child.furthestEnd) > readEncodedAnchorKey(node.furthestEnd)) {
      node.furthestEnd = child.furthestEnd;
    }
  }
  return node;
}

/** Promote the named *child* (promoting the left child is a right rotation).
 * Preserve sorted endpoint order. Refresh the demoted node first because the
 * new root's summaries depend on the demoted node's new children. */
function rotateChildToRoot(node: IntervalNode, childSide: 'left' | 'right') {
  const oppositeSide = childSide === 'left' ? 'right' : 'left';
  const newRoot = node[childSide]!; // Caller has established a nonempty heavy branch.
  node[childSide] = newRoot[oppositeSide];
  newRoot[oppositeSide] = recomputeHeightAndFurthestEnd(node);
  return recomputeHeightAndFurthestEnd(newRoot);
}

/** Restore the AVL height difference of at most one on the way back up an
 * insertion or removal. An inward-heavy child needs a double rotation. */
function rebalanceIntervalSubtree(node: IntervalNode) {
  const heightDifference = height(node.left) - height(node.right);
  if (Math.abs(heightDifference) < 2) {
    return recomputeHeightAndFurthestEnd(node);
  }
  const heavySide = heightDifference > 0 ? 'left' : 'right';
  const innerSide = heavySide === 'left' ? 'right' : 'left';
  const child = node[heavySide]!;
  if (height(child[innerSide]) > height(child[heavySide])) {
    node[heavySide] = rotateChildToRoot(child, innerSide);
  }
  return rotateChildToRoot(node, heavySide);
}

/** Ordered first by encoded start, then encoded end. Tree maintenance is
 * logarithmic in distinct pairs. Co-located Properties share the node.
 * The owner removes consumed handles before translating the remaining keys. */
export class Intervals {
  /** Root of this Block's endpoint-pair tree, absent when it contains no memberships. */
  #root?: IntervalNode;
  /** Current count of indexed intentional point segments in this Block. Each
   * attach/detach of an equal-handle pair adds/subtracts one. Range-only
   * Blocks can skip the two exact point lookups at a query's left edge. */
  #pointMemberships = 0;
  /** Borrowed runtime diagnostics used to charge visited interval nodes during searches and
   * maintenance. */
  #work: Diagnostics;
  constructor(work: Diagnostics) {
    this.#work = work;
  }

  /** Add a new membership or remove a known live one. Removal requires the
   * exact pair and ID as installed by Properties. Change only the search
   * path, restoring its summaries and balance before returning to the owner. */
  setPropertyIntervalMembership(
    start: Anchor,
    end: Anchor,
    propertyId: number,
    action: 'attach' | 'detach',
  ) {
    const work = this.#work;

    // The in-order successor has already been found. Detach its old position,
    // retaining its right subtree and repairing the path to the replacement.
    function removeLeftmostInterval(node: IntervalNode): Branch {
      work.intervalIndexSteps++;
      if (!node.left) {
        return node.right;
      }
      node.left = removeLeftmostInterval(node.left);
      return rebalanceIntervalSubtree(node);
    }

    // Return the replacement root of this branch. Nodes disappear only after
    // the last Property using their particular endpoint pair has been removed.
    function updateMembership(node: Branch): Branch {
      work.intervalIndexSteps++;
      if (!node) {
        return { start, end, furthestEnd: end, height: 1, ids: new Set([propertyId]) };
      }
      const comparison =
        readEncodedAnchorKey(start) - readEncodedAnchorKey(node.start) ||
        readEncodedAnchorKey(end) - readEncodedAnchorKey(node.end);
      if (comparison) {
        const childSide = comparison < 0 ? 'left' : 'right';
        node[childSide] = updateMembership(node[childSide]);
      } else if (action === 'attach') {
        node.ids.add(propertyId);
      } else {
        node.ids.delete(propertyId);
        if (!node.ids.size) {
          if (!node.left || !node.right) {
            return node.left ?? node.right;
          }
          // For a two-child deletion move the entire successor pair and
          // membership set. Copying just one ID would lose co-located ranges.
          let successor = node.right;
          while (successor.left) {
            work.intervalIndexSteps++;
            successor = successor.left;
          }
          node.right = removeLeftmostInterval(node.right);
          node.start = successor.start;
          node.end = successor.end;
          node.ids = successor.ids;
        }
      }
      return rebalanceIntervalSubtree(node);
    }
    this.#root = updateMembership(this.#root);
    if (start === end) this.#pointMemberships += action === 'attach' ? 1 : -1;
  }

  /** Borrow IDs for an exact encoded pair, including affinity. Called while
   * planning a deletion that may consume an entire range. Empty on a miss. */
  findIdsWithExactEndpoints(startKey: number, endKey: number): Iterable<number> {
    let node = this.#root;
    while (node) {
      this.#work.intervalIndexSteps++;
      const comparison =
        startKey - readEncodedAnchorKey(node.start) || endKey - readEncodedAnchorKey(node.end);
      if (!comparison) {
        return node.ids;
      }
      node = comparison < 0 ? node.left : node.right;
    }
    return [];
  }

  /** Invoke hit once per range sharing a scalar with [startScalar,endScalar)
   * or point in that interval. The caller admits a nonempty interval.
   *
   * Pseudocode
   * Skip branches whose furthest endpoint is already behind the query, and stop when starts reach its end.
   * Report ranges sharing text with the query and points within it. Check the left boundary separately
   *   for points that the branch test can skip.
   * Example: a point at gap 2 is included in [2, 4). A point at gap 4 is outside it.
   */
  visitOverlappingPropertyIds(startScalar: number, endScalar: number, hit: (id: number) => void) {
    const work = this.#work;
    // Skip a whole branch whose furthest end has already been passed. After
    // the left branch, sorted starts can rule out the current and right nodes.
    function visitOverlappingSubtree(node: Branch) {
      if (!node) {
        return;
      }
      work.intervalIndexSteps++;
      if (readAnchorScalarGap(node.furthestEnd) <= startScalar) {
        return;
      }
      visitOverlappingSubtree(node.left);
      if (readAnchorScalarGap(node.start) >= endScalar) {
        return;
      }
      if (readAnchorScalarGap(node.end) > startScalar) {
        for (const propertyId of node.ids) {
          hit(propertyId);
        }
      }
      visitOverlappingSubtree(node.right);
    }
    visitOverlappingSubtree(this.#root);
    // The strict end comparison above visits interior points. Only a point
    // exactly at the left edge can match after its subtree was pruned.
    if (this.#pointMemberships) {
      for (const key of [2 * startScalar, 2 * startScalar + 1]) {
        for (const id of this.findIdsWithExactEndpoints(key, key)) hit(id);
      }
    }
  }

  /** Visit only memberships fully contained in a nonempty Block-local scalar
   * interval. Prune by start before examining the end of an endpoint pair,
   * so even thousands of identical ranges crossing both edges cost one
   * comparison at their node. Points at the exclusive end do not qualify. */
  visitContainedSegmentIds(startGap: number, endGap: number, hit: (id: number) => void) {
    const work = this.#work;
    function visitStartsWithinInterval(node: Branch) {
      if (!node) return;
      work.intervalIndexSteps++;
      const start = readAnchorScalarGap(node.start);
      if (start >= startGap) visitStartsWithinInterval(node.left);
      if (start >= endGap) return;
      if (start >= startGap && readAnchorScalarGap(node.end) <= endGap) {
        for (const id of node.ids) hit(id);
      }
      visitStartsWithinInterval(node.right);
    }
    visitStartsWithinInterval(this.#root);
  }
  discardIntervalTree() {
    this.#root = undefined;
    this.#pointMemberships = 0;
  }
}
