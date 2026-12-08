/**
 * Find the Properties intersecting a scalar range without scanning the
 * Block's whole inventory. Properties registers pairs of live Anchor handles.
 * The tree owns membership sets and borrows the handles from the anchor index.
 * One AVL node represents one distinct pair of affinity-encoded endpoints.
 *
 * Glossary
 * [Augmented interval tree](../../ontology/glossary.md#term-interval-tree), [AVL balance](../../ontology/glossary.md#term-avl)
 * [Standoff anchor handle](../../ontology/glossary.md#term-anchor-handle), [Endpoint affinity](../../ontology/glossary.md#term-affinity)
 * [Standoff Property](../../ontology/glossary.md#term-property), [Text gap](../../ontology/glossary.md#term-text-gap)
 */
import { scalarGap, encodedKey, type Anchor } from './anchors.ts';
import type { Diagnostics } from '../sdk.ts';

type Branch = IntervalNode | undefined;
interface IntervalNode {
  start: Anchor;
  end: Anchor;
  /** Furthest end in this subtree, held by reference so translating a
   * surviving suffix preserves the maximum without rebuilding the tree. */
  furthestEnd: Anchor;
  ids: Set<number>;
  height: number; // Empty branch has height zero, a leaf has height one.
  left?: IntervalNode;
  right?: IntervalNode;
}

const height = (branch: Branch) => branch?.height ?? 0;

/** After replacing a child, restore this node's summaries from the two
 * already coherent children. Return the same node for subtree reattachment. */
function refreshSummaries(node: IntervalNode) {
  node.height = 1 + Math.max(height(node.left), height(node.right));
  node.furthestEnd = node.end;
  for (const child of [node.left, node.right]) {
    if (child && encodedKey(child.furthestEnd) > encodedKey(node.furthestEnd)) {
      node.furthestEnd = child.furthestEnd;
    }
  }
  return node;
}

/** Promote the named *child* (promoting the left child is a right rotation).
 * Preserve sorted endpoint order. Refresh the demoted node first because the
 * new root's summaries depend on the demoted node's new children. */
function promoteChild(node: IntervalNode, childSide: 'left' | 'right') {
  const oppositeSide = childSide === 'left' ? 'right' : 'left';
  const newRoot = node[childSide]!; // Caller has established a nonempty heavy branch.
  node[childSide] = newRoot[oppositeSide];
  newRoot[oppositeSide] = refreshSummaries(node);
  return refreshSummaries(newRoot);
}

/** Restore the AVL height difference of at most one on the way back up an
 * insertion or removal. An inward-heavy child needs a double rotation. */
function rebalance(node: IntervalNode) {
  const heightDifference = height(node.left) - height(node.right);
  if (Math.abs(heightDifference) < 2) {
    return refreshSummaries(node);
  }
  const heavySide = heightDifference > 0 ? 'left' : 'right';
  const innerSide = heavySide === 'left' ? 'right' : 'left';
  const child = node[heavySide]!;
  if (height(child[innerSide]) > height(child[heavySide])) {
    node[heavySide] = promoteChild(child, innerSide);
  }
  return promoteChild(node, heavySide);
}

/** Ordered first by encoded start, then encoded end. Tree maintenance is
 * logarithmic in distinct pairs. Co-located Properties share the node.
 * The owner removes consumed handles before translating the remaining keys. */
export class Intervals {
  #root?: IntervalNode;
  #work: Diagnostics;
  constructor(work: Diagnostics) {
    this.#work = work;
  }

  /** Add a new membership or remove a known live one. Removal requires the
   * exact pair and ID as installed by Properties. Change only the search
   * path, restoring its summaries and balance before returning to the owner. */
  change(start: Anchor, end: Anchor, propertyId: number, add: boolean) {
    const work = this.#work;

    // The in-order successor has already been found. Detach its old position,
    // retaining its right subtree and repairing the path to the replacement.
    function detachMinimum(node: IntervalNode): Branch {
      work.intervalIndexSteps++;
      if (!node.left) {
        return node.right;
      }
      node.left = detachMinimum(node.left);
      return rebalance(node);
    }

    // Return the replacement root of this branch. Nodes disappear only after
    // the last Property using their particular endpoint pair has been removed.
    function updateMembership(node: Branch): Branch {
      work.intervalIndexSteps++;
      if (!node) {
        return { start, end, furthestEnd: end, height: 1, ids: new Set([propertyId]) };
      }
      const comparison =
        encodedKey(start) - encodedKey(node.start) || encodedKey(end) - encodedKey(node.end);
      if (comparison) {
        const childSide = comparison < 0 ? 'left' : 'right';
        node[childSide] = updateMembership(node[childSide]);
      } else if (add) {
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
          node.right = detachMinimum(node.right);
          node.start = successor.start;
          node.end = successor.end;
          node.ids = successor.ids;
        }
      }
      return rebalance(node);
    }
    this.#root = updateMembership(this.#root);
  }

  /** Borrow IDs for an exact encoded pair, including affinity. Called while
   * planning a deletion that may consume an entire range. Empty on a miss. */
  exact(startKey: number, endKey: number): Iterable<number> {
    let node = this.#root;
    while (node) {
      this.#work.intervalIndexSteps++;
      const comparison = startKey - encodedKey(node.start) || endKey - encodedKey(node.end);
      if (!comparison) {
        return node.ids;
      }
      node = comparison < 0 ? node.left : node.right;
    }
    return [];
  }

  /** Invoke hit once per membership overlapping a nonempty half-open scalar
   * range. Queries only update diagnostics. Worst case visits every node when
   * the query intersects all ranges. Touching endpoints alone do not overlap. */
  intersect(startScalar: number, endScalar: number, hit: (id: number) => void) {
    const work = this.#work;
    // Skip a whole branch whose furthest end has already been passed. After
    // the left branch, sorted starts can rule out the current and right nodes.
    function visitOverlaps(node: Branch) {
      if (!node) {
        return;
      }
      work.intervalIndexSteps++;
      if (scalarGap(node.furthestEnd) <= startScalar) {
        return;
      }
      visitOverlaps(node.left);
      if (scalarGap(node.start) >= endScalar) {
        return;
      }
      if (scalarGap(node.end) > startScalar) {
        for (const propertyId of node.ids) {
          hit(propertyId);
        }
      }
      visitOverlaps(node.right);
    }
    visitOverlaps(this.#root);
  }
  clear() {
    this.#root = undefined;
  }
}
