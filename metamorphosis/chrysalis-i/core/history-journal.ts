/** Retain reversible owner changes and transfer them between undo and redo. Only the writer calls recordCommit.
 *
 * Glossary
 * [Content token](../../ontology/glossary.md#term-content-token) — Identity of the content restored by replay.
 * [Publication](../../ontology/glossary.md#term-publication) — Synchronous observation after all touched records agree.
 * [Text splice](../../ontology/glossary.md#term-splice) — Reversible replacement in one Block.
 */
import type { Command, Diagnostics, EditOrigin } from '../sdk.ts';
import { retainedHeaderUnits } from './standoff.ts';
import type { Edit, Entry, RelationshipEdit } from './document-edit.ts';
// Host typing groups can merge adjacent insertions during this time window.
// Finite-history owners also cap retained UTF-16 payload and Property preimages.
// These are existing interaction and retention policies, not engine limits.
const TYPING_GROUP_WINDOW_MS = 750;
const HISTORY_UNIT_BUDGET = 4_000_000;
const HISTORY_PROPERTY_CHANGE_BUDGET = 65_536;

/** One Document's replay stacks, typing group and resource obligations. Stack transfers
 * preserve the retained payload. Dropping a branch visits only its structural claims. */
export class HistoryJournal {
  /** Runtime-wide retention gauges borrowed from the instrumentation owner. */
  #detail: Diagnostics;
  /** Installed content identity. Replay restores an existing identity. */
  #contentToken = 0;
  get contentToken() {
    return this.#contentToken;
  }
  /** Live structural claims on the redo branch. Text entries incur no branch traversal. */
  #redoObligations = new Set<RelationshipEdit>();
  /** Claims removed by this commit, closed only after all ordinary observers return. */
  #pendingReleases: RelationshipEdit[] = [];
  /** Host-supplied identity for the last coalescible typing group. A checkpoint or ineligible edit
   * breaks the group. */
  #typingGroup?: object;
  /** Wall-clock time in milliseconds of the last eligible typing edit, used with the occurrence and
   * group identity. */
  #lastTypingTimeMs = 0;
  /** Maximum retained undo entries for a finite-history owner. Infinity selects the unbounded
   * history policy. */
  #historyLimit: number;
  /** Applied reversible entries, oldest first; the last entry is the next undo target. */
  #undoStack: Entry[] = [];
  /** Undone entries retained for forward replay. A new non-history edit discards this branch. */
  #redoStack: Entry[] = [];
  /** Retained size of inserted and removed text in both history stacks, measured in UTF-16
   * units. */
  #retainedUnits = 0;
  /** Current charged UTF-16 units of immutable semantic header values/metadata across both stacks. */
  #semanticUnits = 0;
  /** Portion of the header charge on the redo branch, released in constant time at a new commit. */
  #redoSemanticUnits = 0;
  /** Subset of retained UTF-16 payload owned by redo entries, subtracted when a new edit abandons
   * that branch. */
  #redoUnits = 0;
  /** Count of exceptional segment records and target-specific header damage IDs retained across both stacks. Ordinary endpoint
   * translation adds no record. */
  #retainedChanges = 0;
  /** Number of retained Property change records in redo entries, used to charge branch discard
   * without scanning history. */
  #redoChanges = 0;

  constructor(detail: Diagnostics, limit?: number) {
    if (limit !== undefined && (!Number.isSafeInteger(limit) || limit < 1))
      throw Error('invalid history limit');
    this.#historyLimit = limit ?? Infinity;
    this.#detail = detail;
  }
  get oldestUndoableRevision() {
    return this.#undoStack[0]?.after;
  }
  /** Borrow the top entry for preparation without moving it between stacks. */
  peek(direction: 'undo' | 'redo') {
    return (direction === 'undo' ? this.#undoStack : this.#redoStack).at(-1);
  }
  /** A save capture makes the current identity independently recoverable through undo. */
  endTypingGroup() {
    this.#typingGroup = undefined;
  }
  /** Apply one change in retained history to this owner's budgets and the
   * runtime-wide gauges. The signed units count UTF-16 payload, the signed
   * changes count exceptional Property images by change record. Moving an
   * entry between stacks retains its payload and never calls this operation. */
  #adjustRetainedHistory(units: number, changes: number, semanticUnits: number) {
    this.#semanticUnits += semanticUnits;
    this.#detail.semanticHistoryUnits += semanticUnits;
    this.#retainedUnits += units;
    this.#detail.historyUnits += units;
    this.#retainedChanges += changes;
    this.#detail.historyPropertyChanges += changes;
  }
  // History tokens identify content states across undo and redo. Revision
  // counts publications even when replay returns to a previously saved state.
  /** Retained totals include both stacks. The redo counters measure the subset
   * that a new edit will discard. Replay transfers ownership without changing
   * total retention. A new edit may coalesce typing, then evict old undo entries.
   *
   * Pseudocode
   * On undo or redo, move the entry between stacks and recover its before or after content identity.
   * For a new edit, abandon the redo branch and queue the resources it still holds for release.
   * If adjacent insertions belong to the same typing group, Block and occurrence within the time
   *   window, extend the last entry. For example, typing “c”, “a”, “t” can yield one undo step.
   * Otherwise, keep a new entry. Drop the oldest entries when a configured limit is exceeded.
   */
  recordCommit(
    edit: Edit,
    kind: Command['kind'] | 'move' | 'semantic' | 'component',
    after: number,
    origin?: EditOrigin,
  ) {
    const splice = edit.text?.splice;
    // Each binding change accompanies a bounded number of local segment records. A header
    // update can touch many Blocks with zero endpoint changes, so charge each target's
    // retained damage ID explicitly against the same finite record budget.
    let changes = (edit.text?.properties.length ?? 0) + (edit.text?.headers?.length ?? 0);
    if (edit.participants)
      for (const block of edit.participants)
        changes += block.properties.length + (block.headers?.length ?? 0);
    const units = edit.text?.splices
      ? edit.text.splices.reduce((total,seam) => total + seam.inserted.length + seam.removed.length, 0)
      : (splice?.removed.length ?? 0) + (splice?.inserted.length ?? 0);
    let semanticUnits = edit.component?.retainedUnits ?? 0;
    if (edit.component) changes++;
    if (edit.semantics)
      for (const { before, after } of edit.semantics.headers) {
        semanticUnits += retainedHeaderUnits(before) + retainedHeaderUnits(after);
      }
    const previous = this.#undoStack.at(-1);
    const typing =
      kind === 'replace' && !changes && splice && !splice.removed && splice.inserted
        ? origin?.typingGroup
        : undefined;
    if (kind === 'undo') {
      this.#redoUnits += units;
      this.#redoSemanticUnits += semanticUnits;
      this.#redoChanges += changes;
      const entry = this.#undoStack.pop()!;
      this.#contentToken = entry.before;
      this.#redoStack.push(entry);
      if (entry.relationship?.releaseFromHistory) this.#redoObligations.add(entry.relationship);
    } else if (kind === 'redo') {
      this.#redoUnits -= units;
      this.#redoSemanticUnits -= semanticUnits;
      this.#redoChanges -= changes;
      const entry = this.#redoStack.pop()!;
      this.#contentToken = entry.after;
      this.#undoStack.push(entry);
      if (entry.relationship) this.#redoObligations.delete(entry.relationship);
    } else {
      // Starting a branch discards all undone entries. Their retained sizes
      // were charged as each entry crossed the stack boundary during replay.
      this.#adjustRetainedHistory(
        units - this.#redoUnits,
        changes - this.#redoChanges,
        semanticUnits - this.#redoSemanticUnits,
      );
      this.#redoSemanticUnits = 0;
      this.#redoUnits = 0;
      this.#redoChanges = 0;
      // Sequential typing has no abandoned structural branch. Preserve the empty
      // retention index instead of iterating and clearing it on each character.
      if (this.#redoObligations.size) {
        for (const relationship of this.#redoObligations) this.#pendingReleases.push(relationship);
        this.#redoObligations.clear();
      }
      edit.relationship?.retainForHistory?.();
      const priorSplice = previous?.text?.splice;
      if (
        typing &&
        typing === this.#typingGroup &&
        Date.now() - this.#lastTypingTimeMs <= TYPING_GROUP_WINDOW_MS &&
        previous?.text &&
        previous.text.state === edit.text?.state &&
        previous.origin?.occurrence === origin?.occurrence &&
        priorSplice &&
        splice &&
        priorSplice.at + priorSplice.insertedScalars === splice.at
      ) {
        previous.text.splice = {
          ...priorSplice,
          inserted: priorSplice.inserted + splice.inserted,
          insertedScalars: priorSplice.insertedScalars + splice.insertedScalars,
        };
        previous.retainedUnits += units;
        previous.after = after;
        previous.origin = { ...origin!, before: previous.origin?.before };
      } else {
        this.#undoStack.push({
          ...edit,
          before: this.#contentToken,
          after,
          origin,
          retainedUnits: units,
          retainedChanges: changes,
          semanticUnits,
        });
      }
      this.#contentToken = after;
      this.#redoStack.length = 0;
      while (
        this.#undoStack.length > this.#historyLimit ||
        (Number.isFinite(this.#historyLimit) &&
          this.#undoStack.length &&
          (this.#retainedUnits + this.#semanticUnits > HISTORY_UNIT_BUDGET ||
            this.#retainedChanges > HISTORY_PROPERTY_CHANGE_BUDGET))
      ) {
        const evictedEntry = this.#undoStack.shift()!;
        if (evictedEntry.relationship?.releaseFromHistory)
          this.#pendingReleases.push(evictedEntry.relationship);
        this.#adjustRetainedHistory(
          -evictedEntry.retainedUnits,
          -evictedEntry.retainedChanges,
          -evictedEntry.semanticUnits,
        );
      }
    }
    this.#typingGroup = typing;
    if (typing) {
      this.#lastTypingTimeMs = Date.now();
    }
  }

  /** Close resources whose final replay obligation ended in this transaction. */
  releaseDiscardedEntries() {
    if (!this.#pendingReleases.length) return;
    for (const relationship of this.#pendingReleases) relationship.releaseFromHistory!();
    this.#pendingReleases.length = 0;
  }
  /** Terminal owner teardown. Every surviving structural entry releases its claim exactly once. */
  dispose() {
    this.releaseDiscardedEntries();
    for (const stack of [this.#undoStack, this.#redoStack]) {
      for (const entry of stack) entry.relationship?.releaseFromHistory?.();
      stack.length = 0;
    }
    this.#redoObligations.clear();
    this.#adjustRetainedHistory(-this.#retainedUnits, -this.#retainedChanges, -this.#semanticUnits);
    this.endTypingGroup();
  }
}
