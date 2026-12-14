/** Locate a mounted text run by Block-local UTF-16 gap and map its Text node back to
 * that coordinate system. Ordered subtree sums let an edit change a run's length without
 * translating every later run. The directory owns the index; its caller owns the DOM.
 *
 * Glossary
 * [Directory](../../ontology/glossary.md#term-directory) — a positional index of ordered parts.
 * [UTF-16 gap](../../ontology/glossary.md#term-utf16-unit) — offset between code units in one occurrence.
 * [Occurrence](../../ontology/glossary.md#term-occurrence) — one independently mounted text presentation.
 */
export interface RunStyle {
  /** Unitless multiplier of the inherited native size, before superscript adjustment. */
  readonly fontScale?: number;
  /** Authored Property rank, used to resolve competing size and colour declarations. */
  readonly order?: number;
  /** Add bold weight to the covered run. */
  readonly fontWeight?: 'bold';
  /** Add italic face to the covered run. */
  readonly fontStyle?: 'italic';
  /** Semantic superscript shaping on this native run. */
  readonly verticalAlign?: 'super';
  /** Paint-only CSS foreground, admitted by the renderer registry. */
  readonly color?: string;
}

/** One contiguous sequence with the same active contributions, independent of its current offset. */
export class TextRun {
  /** Native character storage; its identity survives ordinary interior typing. */
  readonly text: Text;
  /** Direct child of the occurrence, either text itself or a styled inline wrapper. */
  shell: Node;
  /** Stable contribution keys active across the entire run. Separate keys can request the same style. */
  readonly styles: Map<string, RunStyle>;
  /** Committed UTF-16 width. Native composition may provisionally change the Text object. */
  width: number;
  /** Sum of committed widths of this node and both in-order subtrees. */
  units: number;
  /** Earlier runs, indexed independently of DOM siblings. */
  left?: TextRun;
  /** Later runs in logical reading order. */
  right?: TextRun;
  /** Parent in the splay directory, absent at its root or when detached. */
  parent?: TextRun;
  constructor(text: Text, styles = new Map<string, RunStyle>()) {
    this.text = text;
    this.shell = text;
    this.width = this.units = text.length;
    this.styles = styles;
  }
}

function refreshUnitSum(run: TextRun) {
  run.units = (run.left?.units ?? 0) + run.width + (run.right?.units ?? 0);
}

/** Maintain a splay tree in logical run order. Splaying the last accessed run gives
 * amortised logarithmic lookup/structural change and keeps repeated caret-local edits near
 * the root. No random balancing priority, per-character allocation or layout read is needed. */
export class RunDirectory {
  /** Root's subtree sum is the committed UTF-16 length of the entire occurrence. */
  root: TextRun;
  /** Number of committed direct-child runs, used to recognise provisional browser DOM. */
  count = 1;
  constructor(initial: TextRun) {
    this.root = initial;
  }

  /** Bring the selected run above its parent. Only those two subtree sums change. */
  private rotate(run: TextRun) {
    const parent = run.parent!;
    const grandparent = parent.parent;
    if (parent.left === run) {
      parent.left = run.right;
      if (parent.left) parent.left.parent = parent;
      run.right = parent;
    } else {
      parent.right = run.left;
      if (parent.right) parent.right.parent = parent;
      run.left = parent;
    }
    parent.parent = run;
    run.parent = grandparent;
    if (!grandparent) this.root = run;
    else if (grandparent.left === parent) grandparent.left = run;
    else grandparent.right = run;
    refreshUnitSum(parent);
    refreshUnitSum(run);
  }
  /** Expose a run's prefix and suffix as its two subtrees while keeping document order. */
  private expose(run: TextRun) {
    while (run.parent) {
      const parent = run.parent;
      if (parent.parent) {
        const aligned = (parent.left === run) === (parent.parent.left === parent);
        this.rotate(aligned ? parent : run);
      }
      this.rotate(run);
    }
  }
  /** Resolve a UTF-16 gap. An internal boundary uses the run on its right; EOF uses the final Text. */
  locate(unit: number) {
    if (!Number.isInteger(unit) || unit < 0 || unit > this.root.units)
      throw Error('Invalid text projection gap');
    let remaining = unit;
    let run = this.root;
    for (;;) {
      const left = run.left?.units ?? 0;
      if (remaining < left) {
        run = run.left!;
        continue;
      }
      remaining -= left;
      if (remaining < run.width || !run.right) {
        this.expose(run);
        return { run, offset: remaining };
      }
      remaining -= run.width;
      run = run.right;
    }
  }
  /** Read the current committed origin of an existing run without visiting earlier siblings. */
  start(run: TextRun) {
    this.expose(run);
    return run.left?.units ?? 0;
  }
  /** Recompute committed width after this node's CharacterData changed. */
  resize(run: TextRun) {
    this.expose(run);
    run.width = run.text.length;
    refreshUnitSum(run);
  }
  /** Insert a new run immediately before or after a live node, preserving all other identities. */
  insert(neighbour: TextRun, added: TextRun, side: 'before' | 'after') {
    this.expose(neighbour);
    if (side === 'after') {
      added.right = neighbour.right;
      if (added.right) added.right.parent = added;
      added.left = neighbour;
      neighbour.right = undefined;
    } else {
      added.left = neighbour.left;
      if (added.left) added.left.parent = added;
      added.right = neighbour;
      neighbour.left = undefined;
    }
    neighbour.parent = added;
    this.root = added;
    this.count++;
    refreshUnitSum(neighbour);
    refreshUnitSum(added);
  }
  /** Remove one run. The projection always retains a Text node, including in an empty Block. */
  remove(run: TextRun) {
    this.expose(run);
    const { left, right } = run;
    if (!left && !right) throw Error('Cannot remove the last projected run');
    if (left) left.parent = undefined;
    if (right) right.parent = undefined;
    run.left = run.right = undefined;
    this.root = left ?? right!;
    if (left && right) {
      let last = left;
      while (last.right) last = last.right;
      this.expose(last);
      last.right = right;
      right.parent = last;
      refreshUnitSum(last);
    }
    this.count--;
  }
  /** Visit every run only for recovery from unsupported native DOM edits or a composition draft. */
  orderedRuns() {
    const result: TextRun[] = [];
    const pending: TextRun[] = [];
    let run: TextRun | undefined = this.root;
    while (run || pending.length) {
      while (run) {
        pending.push(run);
        run = run.left;
      }
      run = pending.pop()!;
      result.push(run);
      run = run.right;
    }
    return result;
  }
}
