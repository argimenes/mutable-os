/** Maintain neighbour lookup independently of DOM child positions. Each node
 * retains one immutable comparison value and the height of its live subtree.
 * Glossary. [Bounded work](../../../ontology/glossary.md#term-bounded-work)
 * here counts visited nodes and separately counts balance rotations.
 */
interface Branch<Value> {
  /** Immutable comparison value installed until this key is removed. */ value: Value;
  /** AVL height in nodes. An empty child has height zero. */ height: number;
  /** Keys strictly below this value. */ lower?: Branch<Value>;
  /** Keys strictly above this value. */ upper?: Branch<Value>;
}

export interface OrderedIndexWork {
  /** Cumulative examined nodes, including successor and minimum lookups. */ indexVisits: number;
  /** Cumulative tree-node allocations during insertion. */ indexAllocations: number;
  /** Cumulative rotations repairing AVL balance. */ indexRotations: number;
}

/** Create an AVL index with a unique total order. Insert/delete rebalance the
 * path they visit. Successor lookup returns the least strictly greater value. */
export function createOrderedIndex<Value>(
  compare: (left: Value, right: Value) => number,
  work?: OrderedIndexWork,
) {
  let root: Branch<Value> | undefined;
  const height = (branch?: Branch<Value>) => branch?.height ?? 0;
  function compareAt(value: Value, branch: Branch<Value>) {
    if (work) work.indexVisits++;
    return compare(value, branch.value);
  }
  function updateHeight(branch: Branch<Value>) {
    branch.height = 1 + Math.max(height(branch.lower), height(branch.upper));
  }
  /** Raise the right child and preserve the order of the intervening subtree. */
  function rotateLeft(branch: Branch<Value>): Branch<Value> {
    const pivot = branch.upper!;
    branch.upper = pivot.lower;
    pivot.lower = branch;
    updateHeight(branch);
    updateHeight(pivot);
    if (work) work.indexRotations++;
    return pivot;
  }
  /** Raise the left child and preserve the order of the intervening subtree. */
  function rotateRight(branch: Branch<Value>): Branch<Value> {
    const pivot = branch.lower!;
    branch.lower = pivot.upper;
    pivot.upper = branch;
    updateHeight(branch);
    updateHeight(pivot);
    if (work) work.indexRotations++;
    return pivot;
  }
  /** Restore a height difference of at most one, starting at a repaired child. */
  function rebalance(branch: Branch<Value>): Branch<Value> {
    updateHeight(branch);
    const difference = height(branch.lower) - height(branch.upper);
    if (difference > 1) {
      const lower = branch.lower!;
      if (height(lower.upper) > height(lower.lower)) branch.lower = rotateLeft(lower);
      return rotateRight(branch);
    }
    if (difference < -1) {
      const upper = branch.upper!;
      if (height(upper.lower) > height(upper.upper)) branch.upper = rotateRight(upper);
      return rotateLeft(branch);
    }
    return branch;
  }
  function insertValue(branch: Branch<Value> | undefined, value: Value): Branch<Value> {
    if (!branch) {
      if (work) work.indexAllocations++;
      return { value, height: 1 };
    }
    const order = compareAt(value, branch);
    if (order < 0) branch.lower = insertValue(branch.lower, value);
    else if (order > 0) branch.upper = insertValue(branch.upper, value);
    else throw Error('Duplicate ordered placement key');
    return rebalance(branch);
  }
  /** Remove the smallest value from a nonempty subtree and repair its path. */
  function takeMinimum(branch: Branch<Value>): { value: Value; remainder?: Branch<Value> } {
    if (work) work.indexVisits++;
    if (!branch.lower) return { value: branch.value, remainder: branch.upper };
    const first = takeMinimum(branch.lower);
    branch.lower = first.remainder;
    return { value: first.value, remainder: rebalance(branch) };
  }
  function removeValue(branch: Branch<Value> | undefined, value: Value): Branch<Value> | undefined {
    if (!branch) throw Error('Missing ordered placement key');
    const order = compareAt(value, branch);
    if (order < 0) branch.lower = removeValue(branch.lower, value);
    else if (order > 0) branch.upper = removeValue(branch.upper, value);
    else {
      if (!branch.lower) return branch.upper;
      if (!branch.upper) return branch.lower;
      const first = takeMinimum(branch.upper);
      branch.value = first.value;
      branch.upper = first.remainder;
    }
    return rebalance(branch);
  }
  return {
    insert(value: Value) { root = insertValue(root, value); },
    remove(value: Value) { root = removeValue(root, value); },
    successor(value: Value) {
      let candidate: Value | undefined;
      let branch = root;
      while (branch) {
        if (compareAt(value, branch) < 0) {
          candidate = branch.value;
          branch = branch.lower;
        } else branch = branch.upper;
      }
      return candidate;
    },
    clear() { root = undefined; },
  };
}
