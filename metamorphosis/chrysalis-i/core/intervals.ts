// AVL interval tree over live anchor handles. Translation preserves their
// order, including the subtree maximum, so it requires no tree maintenance.
import { gap, key, type Anchor } from './anchors.ts';
import type { Diagnostics } from '../sdk.ts';
type Branch = Node | undefined;
interface Node {
  start: Anchor;
  end: Anchor;
  max: Anchor;
  ids: Set<number>;
  height: number;
  left?: Node;
  right?: Node;
}
const height = (n: Branch) => n?.height ?? 0;
function refresh(n: Node) {
  n.height = 1 + Math.max(height(n.left), height(n.right));
  n.max = n.end;
  for (const child of [n.left, n.right])
    if (child && key(child.max) > key(n.max)) n.max = child.max;
  return n;
}
function rotate(n: Node, side: 'left' | 'right') {
  const other = side === 'left' ? 'right' : 'left';
  const top = n[side]!;
  n[side] = top[other];
  top[other] = refresh(n);
  return refresh(top);
}
function balance(n: Node) {
  const skew = height(n.left) - height(n.right);
  if (Math.abs(skew) < 2) return refresh(n);
  const side = skew > 0 ? 'left' : 'right',
    other = skew > 0 ? 'right' : 'left';
  const child = n[side]!;
  if (height(child[other]) > height(child[side])) n[side] = rotate(child, other);
  return rotate(n, side);
}

export class Intervals {
  #root?: Node;
  #work: Diagnostics;
  constructor(work: Diagnostics) {
    this.#work = work;
  }
  change(start: Anchor, end: Anchor, id: number, add: boolean) {
    const work = this.#work;
    function detachMin(n: Node): Branch {
      work.intervalIndexSteps++;
      if (!n.left) return n.right;
      n.left = detachMin(n.left);
      return balance(n);
    }
    function visit(n: Branch): Branch {
      work.intervalIndexSteps++;
      if (!n) return { start, end, max: end, height: 1, ids: new Set([id]) };
      const cmp = key(start) - key(n.start) || key(end) - key(n.end);
      if (cmp) {
        const side = cmp < 0 ? 'left' : 'right';
        n[side] = visit(n[side]);
      } else if (add) n.ids.add(id);
      else {
        n.ids.delete(id);
        if (!n.ids.size) {
          if (!n.left || !n.right) return n.left ?? n.right;
          let next = n.right;
          while (next.left) {
            work.intervalIndexSteps++;
            next = next.left;
          }
          n.right = detachMin(n.right);
          n.start = next.start;
          n.end = next.end;
          n.ids = next.ids;
        }
      }
      return balance(n);
    }
    this.#root = visit(this.#root);
  }
  exact(startKey: number, endKey: number): Iterable<number> {
    let n = this.#root;
    while (n) {
      this.#work.intervalIndexSteps++;
      const cmp = startKey - key(n.start) || endKey - key(n.end);
      if (!cmp) return n.ids;
      n = cmp < 0 ? n.left : n.right;
    }
    return [];
  }
  // Half-open scalar ranges exclude equality at either edge. A subtree whose
  // greatest end is at the query start cannot contribute a hit.
  intersect(start: number, end: number, hit: (id: number) => void) {
    const work = this.#work;
    function visit(n: Branch) {
      if (!n) return;
      work.intervalIndexSteps++;
      if (gap(n.max) <= start) return;
      visit(n.left);
      if (gap(n.start) >= end) return;
      if (gap(n.end) > start) for (const id of n.ids) hit(id);
      visit(n.right);
    }
    visit(this.#root);
  }
  clear() {
    this.#root = undefined;
  }
}
