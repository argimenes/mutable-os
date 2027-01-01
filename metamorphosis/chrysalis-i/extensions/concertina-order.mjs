/** Native Document order shared with the Edition's logical subscriptions.
 * Glossary. A [Segment](../../ontology/glossary.md#term-segment) is one
 * placement. A [gap](../../ontology/glossary.md#term-text-gap) counts scalars
 * from this Text's start at the currently installed revision. */
import { inkBlocks as ink } from './ink-repertoire.mts';
import { gloss } from './gloss.mts';
import { entityReferenceKey } from '../media/knowledge-reference.mjs';
import { types } from './foundation.ts';

const gap = (hit) => hit.anchor.start ?? hit.anchor.at;
function compareHits(a, b) {
  return (
    a.node.rank - b.node.rank ||
    gap(a) - gap(b) ||
    (a.anchor.end ?? gap(a)) - (b.anchor.end ?? gap(b)) ||
    a.property - b.property ||
    a.segment - b.segment
  );
}

/** Visit owned roles once per subscription topology. Ink declares content
 * before its North, South, West and East edges. Independent Gloss roots are
 * appended explicitly because the ordinary walk excludes local use roles. */
export function readConcertinaTree(lease, ports) {
  const text = [],
    parents = [],
    roots = [],
    pages = [],
    nodes = new Map();
  function visit(root) {
    for (const block of ports.walk(root)) {
      const { ref, key: type } = block;
      if (nodes.has(ref.id)) continue;
      if (block.parent) parents.push(ref);
      if (ref.id === lease.root.id) continue;
      const edge = lease.parent(ref);
      const parent = nodes.get(edge?.parent.id);
      const node = {
        ref,
        type,
        parent,
        role: edge?.role,
        rank: nodes.size, // stable through all non-structural revisions
        children: [], // provider-owned order, independent of viewport mounts
        page: parent?.page,
        root: parent?.root,
        text: block.text,
        identity: JSON.stringify([ref.owner, edge?.parent.id, edge?.role, ref.id]),
      };
      node.root ??= node;
      if (type === ink.page) {
        node.page = node;
        pages.push(node);
      }
      if (block.text) text.push(ref);
      nodes.set(ref.id, node);
      (parent?.children ?? roots).push(node);
    }
  }
  visit(lease.root);
  if (ports.hasGloss) for (const ref of lease.targets(lease.root, gloss.role)) visit(ref);
  return { text, parents, roots, pages, nodes };
}

/** Store selected contributions only. The source owns nomination and names.
 * Replacing a key can shift the ordered array. Ordinary rebasing replaces
 * just one contiguous Text slice, retaining cursor identity by Segment ID. */
export function createReadingUnion(view, selected) {
  const { lease } = view;
  const contributions = new Map(); // selected key → live admitted handles
  const leaves = new Map(); // Text ID → selected hits in that Text
  const totals = new Map(); // ancestor ID → number of selected placements below it
  const missing = new Map(); // selected key → unresolved native locations
  const bySegment = new Map();
  let ordered = [],
    position = -1;

  function resolve(key, property, segment, tree) {
    const native = lease.semantics.segment(segment);
    if (
      !native ||
      native.header.id !== property ||
      !view.mentions.groups?.get(key)?.has(property) ||
      entityReferenceKey(native.header.value, view.mentions.cabinet) !== key
    )
      return;
    const { block, anchor } = native.segment;
    const node = tree.nodes.get(block);
    if (!node?.text || ![types.text, ink.listItem].includes(node.type)) return;
    return { key, property, segment, block, anchor, node };
  }
  function place(hit, direction) {
    for (let n = hit.node; n; n = n.parent) {
      const count = (totals.get(n.ref.id) ?? 0) + direction;
      if (count) totals.set(n.ref.id, count);
      else totals.delete(n.ref.id);
    }
    if (direction > 0) {
      if (!leaves.has(hit.block)) leaves.set(hit.block, new Map());
      leaves.get(hit.block).set(hit.segment, hit);
      bySegment.set(hit.segment, hit);
    } else {
      const leaf = leaves.get(hit.block);
      leaf.delete(hit.segment);
      if (!leaf.size) leaves.delete(hit.block);
      bySegment.delete(hit.segment);
    }
  }
  /** Rebuild changed keys from source handles and return the native roots
   * whose reductions can change. On loss prefer the successor at the old
   * ordinal, or the last surviving predecessor at the end of the union. */
  function update(keys, tree) {
    const prior = ordered[position];
    const roots = new Set();
    for (const key of keys) {
      for (const hit of contributions.get(key) ?? []) {
        roots.add(hit.node.root);
        place(hit, -1);
      }
      contributions.delete(key);
      missing.delete(key);
      if (!selected.has(key)) continue;
      const hits = [];
      for (const [property, ids] of view.mentions.groups?.get(key) ?? [])
        for (const segment of ids) {
          const hit = resolve(key, property, segment, tree);
          if (!hit) {
            missing.set(key, (missing.get(key) ?? 0) + 1);
            continue;
          }
          place(hit, 1);
          roots.add(hit.node.root);
          hits.push(hit);
        }
      contributions.set(key, hits);
    }
    ordered = [...bySegment.values()].sort(compareHits);
    if (prior) {
      const i = ordered.findIndex((h) => h.segment === prior.segment);
      position = i >= 0 ? i : Math.min(position, ordered.length - 1);
      if (ordered[position]) roots.add(ordered[position].node.root);
    }
    return roots;
  }
  /** Resolve a changed Text slice at the installed revision. Reorder
   * locally unless a placement crossed a Block boundary or vanished. */
  function rebase(block, tree) {
    const leaf = leaves.get(block);
    if (!leaf) return;
    const cursor = ordered[position];
    const hits = [...leaf.values()];
    for (const hit of hits) {
      const next = resolve(hit.key, hit.property, hit.segment, tree);
      if (!next || next.block !== block) return update(new Set(hits.map((h) => h.key)), tree);
      hit.anchor = next.anchor;
    }
    hits.sort(compareHits);
    let lo = 0,
      hi = ordered.length;
    while (lo < hi) {
      const mid = (lo + hi) >>> 1;
      if (ordered[mid].node.rank < hits[0].node.rank) lo = mid + 1;
      else hi = mid;
    }
    hits.forEach((hit, i) => {
      ordered[lo + i] = hit;
      if (hit === cursor) position = lo + i;
    });
  }
  return {
    update,
    rebase,
    bySegment,
    get current() {
      return ordered[position];
    },
    get ordinal() {
      return position + 1;
    },
    get size() {
      return ordered.length;
    },
    get unsupported() {
      return [...missing.values()].reduce((a, b) => a + b, 0);
    },
    count: (node) => totals.get(node?.ref.id) ?? 0,
    representative(node) {
      const hits = leaves.get(node.ref.id);
      return hits && (hits.get(ordered[position]?.segment) ?? [...hits.values()].sort(compareHits)[0]);
    },
    step(direction, from) {
      const start = from ? ordered.indexOf(from) : position;
      const index =
        start < 0
          ? direction > 0
            ? 0
            : ordered.length - 1
          : (start + direction + ordered.length) % ordered.length;
      return ordered[index];
    },
    commit(hit) {
      position = ordered.indexOf(hit);
    },
    index(hit) {
      return ordered.indexOf(hit) + 1;
    },
    clear() {
      position = -1;
      ordered = [];
      leaves.clear();
      totals.clear();
      bySegment.clear();
      contributions.clear();
      missing.clear();
    },
  };
}
