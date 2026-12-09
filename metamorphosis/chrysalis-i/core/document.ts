/** Serialize mutations for all Text Blocks of one Document. Editors are bound views.
 * TextBuffer and Properties own block-local content. This writer alone admits a
 * command, installs its change, advances owner history, and delivers the resulting
 * delta. No whole-document snapshot is required to test the dirty state.
 *
 * Glossary
 * [Document owner](../../ontology/glossary.md#term-owner), [Owner revision](../../ontology/glossary.md#term-revision)
 * [Content token](../../ontology/glossary.md#term-content-token), [Save checkpoint](../../ontology/glossary.md#term-checkpoint)
 * [Committed delta](../../ontology/glossary.md#term-delta), [Text splice](../../ontology/glossary.md#term-splice)
 * [Unicode scalar](../../ontology/glossary.md#term-unicode-scalar), [UTF-16 code unit](../../ontology/glossary.md#term-utf16-unit)
 * [Admission](../../ontology/glossary.md#term-admission), [Publication](../../ontology/glossary.md#term-publication)
 */
import type {
  Diagnostics,
  EditOrigin,
  Mark,
  History,
  OwnerState,
  Command,
  Delta,
  Editor,
  AnnotationType,
  PropertyChange,
  Ref,
  Registry,
  Splice,
  Work,
} from '../sdk.ts';
import { Channel } from './subscriptions.ts';
import { TextBuffer } from './text-buffer.ts';
import { Properties } from './properties.ts';

// Host typing groups can merge adjacent insertions during this time window.
// Finite-history owners also cap retained UTF-16 payload and Property preimages.
// These are existing interaction and retention policies, not engine limits.
const TYPING_GROUP_WINDOW_MS = 750;
const HISTORY_UNIT_BUDGET = 4_000_000;
const HISTORY_PROPERTY_CHANGE_BUDGET = 65_536;

/** One bound editor’s authority. Retirement disables the view while structural history may still hold its state. */
interface TextState {
  active: boolean;
  ref: Ref;
  buffer: TextBuffer;
  properties: Properties;
  listeners: Channel<Delta>;
}
// Only the graph owner constructs these validated, reversible relationship edits.
export interface RelationshipEdit {
  installMembershipChange(): void;
  restorePreviousMembership(): void;
  notifyRelationshipListeners(revision: number): void;
}
/** Replayable change to one owner, with a TextState for dispatch and an optional graph-owned relationship operation. */
interface Edit {
  relationship?: RelationshipEdit;
  state: TextState;
  splice?: Splice;
  properties: readonly PropertyChange[];
}
/** History keeps content tokens on either side of the edit and optional occurrence-specific selection history. */
interface Entry extends Edit {
  before: number;
  after: number;
  origin?: EditOrigin;
}
/** Construct the inverse for undo. Exchange text payloads, Property images and relationship actions without changing the original entry. */
function invertEditForUndo(edit: Edit): Edit {
  const splice = edit.splice;
  return {
    state: edit.state,
    relationship: edit.relationship && {
      installMembershipChange: edit.relationship.restorePreviousMembership,
      restorePreviousMembership: edit.relationship.installMembershipChange,
      notifyRelationshipListeners: edit.relationship.notifyRelationshipListeners,
    },

    splice: splice && {
      ...splice,
      removed: splice.inserted,
      inserted: splice.removed,
      removedScalars: splice.insertedScalars,
      insertedScalars: splice.removedScalars,
    },
    properties: edit.properties.map((change): PropertyChange => {
      if (change.kind === 'created') {
        return { kind: 'retired', before: change.after };
      }
      if (change.kind === 'retired') {
        return { kind: 'created', after: change.before };
      }
      return { ...change, before: change.after, after: change.before };
    }),
  };
}

// One writer, Property ID allocator and history per owner.
export class DocumentWriter {
  #registry: Registry;
  #work: Work;
  #revision = 0;
  #nextId = 1;
  #busy = false;
  #publishing?: Delta;
  #closed = false;
  #meta = { revision: new Channel<OwnerState>(), dirty: new Channel<OwnerState>() };
  get busy() {
    return this.#busy;
  }
  #policies = new Map<string, AnnotationType>();
  #publishedChangesById?: Map<number, PropertyChange>;
  #contentToken = 0;
  #savedContentToken = 0;
  #captureSequence = 0;
  #confirmedSequence = 0;
  #typingGroup?: object;
  #lastTypingTimeMs = 0;
  #historyLimit: number;
  #ids = new Set<number>();
  #segments = new Set<number>();
  #undoStack: Entry[] = [];
  #redoStack: Entry[] = [];
  #states = new Set<TextState>();
  #byEditor = new WeakMap<Editor, TextState>();
  #detail: Diagnostics;
  #retainedUnits = 0;
  #redoUnits = 0;
  #retainedChanges = 0;
  #redoChanges = 0;
  readonly history: History;
  /** Admit the initial publication revision and history policy. Counters are borrowed from the runtime. A restored unsaved owner starts with a distinct saved token. */
  constructor(
    registry: Registry,
    work: Work,
    detail: Diagnostics,
    baseline: { revision?: number; unsaved?: boolean; historyLimit?: number },
  ) {
    this.#historyLimit = baseline.historyLimit ?? Infinity;
    if (
      baseline.historyLimit !== undefined &&
      (!Number.isSafeInteger(baseline.historyLimit) || baseline.historyLimit < 1)
    ) {
      throw Error('invalid history limit');
    }
    this.#revision = baseline.revision ?? 0;
    if (!Number.isSafeInteger(this.#revision) || this.#revision < 0) {
      throw Error('invalid revision');
    }
    if (baseline.unsaved) {
      this.#savedContentToken = -1;
    }
    const owner = this;
    this.history = Object.freeze({
      get oldestUndoableRevision() {
        owner.#requireLiveOwner();
        return owner.#undoStack[0]?.after;
      },
      get canUndo() {
        owner.#requireLiveOwner();
        return !!owner.#undoStack.length;
      },
      get canRedo() {
        owner.#requireLiveOwner();
        return !!owner.#redoStack.length;
      },
      /** Capture content identity for a manual save. Confirmation can arrive after another edit. Ignore acknowledgements older than the last confirmed capture. */
      checkpoint() {
        owner.#requireLiveOwner();
        const token = owner.#contentToken;
        const sequence = ++owner.#captureSequence;
        owner.#typingGroup = undefined;
        /** Acknowledge this capture under the publication guard. Only a transition of the dirty flag wakes dirty observers. */
        return () => {
          owner.#requireLiveOwner();
          if (sequence <= owner.#confirmedSequence) {
            return;
          }
          if (owner.#busy) {
            throw Error('save acknowledgment during publication');
          }
          owner.#busy = true;
          try {
            const wasDirty = owner.#hasUnsavedChanges();
            owner.#savedContentToken = token;
            owner.#confirmedSequence = sequence;
            if (owner.#hasUnsavedChanges() !== wasDirty) {
              owner.#notifyDirtyStateListeners();
            }
          } finally {
            owner.#busy = false;
          }
        };
      },
    });
    this.#detail = detail;
    this.#registry = registry;
    this.#work = work;
  }
  /** Every retained public view checks the owner lifetime before accessing live state. */
  #requireLiveOwner() {
    if (this.#closed) {
      throw Error('disposed owner');
    }
  }
  #hasUnsavedChanges() {
    return this.#contentToken !== this.#savedContentToken;
  }
  /** Deliver the current revision and dirty bit on a save transition without issuing a content revision. */
  #notifyDirtyStateListeners() {
    this.#meta.dirty.notifyEligibleListeners(
      Object.freeze({ revision: this.#revision, dirty: this.#hasUnsavedChanges() }),
      () => {
        this.#detail.ownerDeliveries++;
      },
      () => {
        this.#work.listenerFailures++;
      },
    );
  }
  /** Bind a stable Editor to one Block. Validate restored nonempty scalar ranges and owner-wide IDs while populating its indices. Admission errors abort the caller’s admission. */
  bindTextBlockEditor(ref: Ref, text: string, marks: readonly Mark[] = []): Editor {
    const state: TextState = {
      active: true,
      ref,
      buffer: new TextBuffer(text, this.#detail),
      properties: new Properties(this.#work, this.#detail),
      listeners: new Channel(),
    };
    for (const mark of marks) {
      this.#validateAndConvertScalarRange(state, mark.start, mark.end);
      if (
        mark.start === mark.end ||
        !Number.isSafeInteger(mark.id) ||
        mark.id < 1 ||
        !Number.isSafeInteger(mark.segment) ||
        mark.segment < 1 ||
        this.#ids.has(mark.id) ||
        this.#segments.has(mark.segment)
      ) {
        throw Error('invalid restored mark');
      }
      this.#ids.add(mark.id);
      this.#segments.add(mark.segment);
      this.#nextId = Math.max(this.#nextId, mark.id + 1, mark.segment + 1);
      this.#policies.set(mark.type, this.#registry.annotation(mark.type));
      state.properties.installPropertyChanges(
        [{ kind: 'created', after: Object.freeze({ ...mark }) }],
        undefined,
        this.#policies,
      );
    }
    this.#states.add(state);
    const owner = this;

    /** Reject both a disposed owner and a structurally retired editor. Undo can reactivate the latter. */
    function requireActiveBlock() {
      owner.#requireLiveOwner();
      if (!state.active) {
        throw Error('Retired Text Block');
      }
    }
    const editor = Object.freeze<Editor>({
      target: ref,
      get publishing() {
        requireActiveBlock();
        return owner.#publishing?.target === ref ? owner.#publishing : undefined;
      },
      get revision() {
        requireActiveBlock();
        return owner.#revision;
      },
      get dirty() {
        requireActiveBlock();
        return owner.#hasUnsavedChanges();
      },
      get length() {
        requireActiveBlock();
        return state.buffer.scalarLength;
      },
      readRange: (startScalarGap, endScalarGap) => {
        requireActiveBlock();
        return state.buffer.readScalarRange(startScalarGap, endScalarGap);
      },
      read: () => {
        requireActiveBlock();
        this.#work.textReads++;
        return state.buffer.readWholeText();
      },
      marks: () => {
        requireActiveBlock();
        this.#work.markReads++;
        return state.properties.snapshotAllProperties();
      },
      mark: (id, expectedRevision) => {
        requireActiveBlock();
        if (expectedRevision !== undefined && expectedRevision !== this.#revision) {
          throw Error('stale revision');
        }
        this.#detail.propertyLookups++;
        return state.properties.snapshotPropertyById(id);
      },
      /** Only the current target publication can supply a reversible per-ID detail. Index changed IDs lazily on the first request. */
      detail: (delta, id) => {
        requireActiveBlock();
        if (delta !== this.#publishing || delta.target !== ref) {
          throw Error('outside target publication');
        }
        this.#publishedChangesById ??= new Map(
          delta.properties.map((change) => [
            'before' in change ? change.before.id : change.after.id,
            change,
          ]),
        );
        return state.properties.describePropertyDuringPublication(
          id,
          delta.splice,
          this.#publishedChangesById.get(id),
        );
      },
      boundaries: (at) => {
        requireActiveBlock();
        state.buffer.blockScalarGapToUtf16Gap(at);
        return state.properties.findPropertyIdsAtGap(at);
      },
      intersect: (start, end) => {
        requireActiveBlock();
        this.#validateAndConvertScalarRange(state, start, end);
        return state.properties.snapshotOverlappingProperties(start, end);
      },
      unitAt: (gap) => {
        requireActiveBlock();
        return state.buffer.blockScalarGapToUtf16Gap(gap);
      },
      scalarAt: (unit) => {
        requireActiveBlock();
        return state.buffer.blockUtf16GapToScalarGap(unit);
      },
      dispatch: (command, expectedRevision, origin) =>
        this.#dispatchEditorCommand(state, command, expectedRevision, origin),
      subscribe: (fn, close, fail) => {
        requireActiveBlock();
        return state.listeners.registerListener(fn, close, fail);
      },
      subscribeOwner: (field, fn, close, fail) => {
        requireActiveBlock();
        return this.#meta[field].registerListener(fn, close, fail);
      },
    });
    this.#byEditor.set(editor, state);
    return editor;
  }
  /** Switch a bound editor between live membership and history retention without changing its object identity. */
  setEditorActive(editor: Editor, active: boolean) {
    const state = this.#byEditor.get(editor)!;
    state.active = active;
    if (active) {
      this.#states.add(state);
    } else {
      this.#states.delete(state);
    }
  }
  /** Discard duplicate-ID tables after initial graph admission. New identities use the monotonic allocator. */
  releaseRestoredIdChecks() {
    this.#ids.clear();
    this.#segments.clear();
  }
  /** Validate an ordered pair of block-local scalar gaps by translating each into a UTF-16 gap. Conversion performs end checks. */
  #validateAndConvertScalarRange(state: TextState, start: number, end: number) {
    const startUnit = state.buffer.blockScalarGapToUtf16Gap(start);
    const endUnit = state.buffer.blockScalarGapToUtf16Gap(end);
    if (endUnit < startUnit) {
      throw Error('reversed range');
    }
    return [startUnit, endUnit];
  }
  /** Require the caller’s base revision and a live idle owner. Guard admission and publication until all observers have returned. */
  #dispatchEditorCommand(
    state: TextState,
    command: Command,
    expectedRevision: number,
    origin?: EditOrigin,
  ) {
    this.#requireLiveOwner();
    if (this.#busy) {
      throw Error('mutation during admission or publication');
    }
    if (!state.active) {
      throw Error('Retired Text Block');
    }
    if (expectedRevision !== this.#revision) {
      throw Error('stale revision');
    }
    if (expectedRevision === Number.MAX_SAFE_INTEGER) {
      throw Error('revision exhausted');
    }
    this.#busy = true;
    try {
      return this.#resolveAndCommitCommand(state, { ...command }, origin);
    } finally {
      this.#publishing = undefined;
      this.#publishedChangesById = undefined;
      this.#busy = false;
    }
  }
  /** Admit a graph-owned relationship edit against the owner revision. A split may also truncate a Text Block. Plan both halves before installing either. */
  commitStructuralEdit(
    revision: number,
    prepareRelationshipEdit: () => RelationshipEdit | undefined,
    truncate?: { editor: Editor; at: number },
    origin?: EditOrigin,
    validateAdmission?: () => void,
  ) {
    this.#requireLiveOwner();
    if (this.#busy || this.#revision !== revision || revision === Number.MAX_SAFE_INTEGER) {
      throw Error('structural mutation unavailable at this revision');
    }
    const state = this.#states.values().next().value;
    if (!state) {
      throw Error('Document has no writer');
    }
    this.#busy = true;
    try {
      let textEdit;
      if (truncate) {
        const source = this.#byEditor.get(truncate.editor);
        if (!source) {
          throw Error('foreign text target');
        }
        const end = source.buffer.scalarLength;
        if (source.properties.snapshotOverlappingProperties(truncate.at, end).length) {
          throw Error('Split would move an annotated range');
        }
        textEdit = this.#planTextReplacement(source, {
          kind: 'replace',
          start: truncate.at,
          end,
          text: '',
        });
      }
      const relationship = prepareRelationshipEdit();
      validateAdmission?.();
      if (relationship) {
        this.#installAndPublishEdit(
          { ...(textEdit?.edit ?? { state, properties: [] }), relationship },
          'move',
          textEdit?.prepared,
          origin,
        );
      }
      return { revision: this.#revision, changed: !!relationship };
    } finally {
      this.#busy = false;
    }
  }
  /** Resolve a command to a reversible edit. Empty history or equal text leaves the revision unchanged. Restore view hints only to a matching occurrence or scope. */
  #resolveAndCommitCommand(state: TextState, command: Command, origin?: EditOrigin) {
    this.#requireLiveOwner();
    let edit: Edit | undefined;
    let prepared: ReturnType<TextBuffer['prepareTextReplacement']> | undefined;
    if (command.kind === 'replace') {
      const plan = this.#planTextReplacement(state, command);
      edit = plan?.edit;
      prepared = plan?.prepared;
    } else if (command.kind === 'annotate' || command.kind === 'annotateMany') {
      const policy = this.#registry.annotation(command.type);
      const ranges = command.kind === 'annotate' ? [command] : command.ranges;
      if (!ranges.length) {
        throw Error('Expected at least one range');
      }
      for (const range of ranges) {
        this.#validateAndConvertScalarRange(state, range.start, range.end);
        if (range.start === range.end) {
          throw Error('range must contain text');
        }
      }
      if (!Number.isSafeInteger(this.#nextId + ranges.length)) {
        throw Error('mark identity exhausted');
      }
      const properties = ranges.map(({ start, end }): PropertyChange => {
        const id = this.#nextId++;
        return {
          kind: 'created',
          after: Object.freeze({ id, segment: id, type: command.type, start, end }),
        };
      });
      this.#policies.set(command.type, policy);
      edit = { state, properties };
    } else if (command.kind === 'remove') {
      const before = state.properties.snapshotPropertyById(command.id);
      if (!before) {
        throw Error('unknown local property');
      }
      edit = { state, properties: [{ kind: 'retired', before }] };
    } else if (command.kind === 'undo') {
      const original = this.#undoStack.at(-1);
      if (original) {
        edit = invertEditForUndo(original);
      }
    } else if (command.kind === 'redo') {
      edit = this.#redoStack.at(-1);
    } else {
      throw Error('unknown command');
    }

    if (!edit) {
      return { revision: this.#revision, changed: false };
    }
    let traversed: Entry | undefined;
    if (command.kind === 'undo') {
      traversed = this.#undoStack.at(-1);
    }
    if (command.kind === 'redo') {
      traversed = this.#redoStack.at(-1);
    }
    const selection =
      traversed?.origin &&
      traversed.state === state &&
      traversed.origin.occurrence === origin?.occurrence
        ? traversed.origin[command.kind === 'undo' ? 'before' : 'after']
        : undefined;
    this.#installAndPublishEdit(edit, command.kind, prepared, origin);
    const focus =
      origin?.scope && origin.scope === traversed?.origin?.scope
        ? traversed?.origin?.[command.kind === 'undo' ? 'beforeFocus' : 'afterFocus']
        : undefined;
    if (focus) {
      return { revision: this.#revision, changed: true, focus };
    }
    if (selection) {
      return { revision: this.#revision, changed: true, selection };
    }
    return { revision: this.#revision, changed: true };
  }
  /** Compare the requested scalar slice, retaining removed text for undo. Stage new text coordinates and exceptional Property images against the same old state. */
  #planTextReplacement(state: TextState, command: Extract<Command, { kind: 'replace' }>) {
    const { start, end, text } = command;
    const startUnit = state.buffer.blockScalarGapToUtf16Gap(start);
    const removed = state.buffer.readScalarRange(start, end);
    if (removed !== text) {
      const prepared = state.buffer.prepareTextReplacement(start, end, text);
      const splice: Splice = {
        at: start,
        unit: startUnit,
        removed,
        inserted: text,
        removedScalars: end - start,
        insertedScalars: prepared.insertedScalarCount,
      };
      return {
        edit: {
          state,
          splice,
          properties: state.properties.planPropertyChangesForReplacement(splice),
        },
        prepared,
      };
    }
  }
  // History tokens identify content states across undo and redo. Revision
  // counts publications even when replay returns to a previously saved state.
  /** Retained totals include both stacks. The redo counters measure the subset
   * that a new edit will discard. Replay transfers ownership without changing
   * total retention. A new edit may coalesce typing, then evict old undo entries. */
  #updateHistoryForCommit(edit: Edit, kind: Command['kind'] | 'move', origin?: EditOrigin) {
    const { state, splice, properties } = edit;
    const units = (splice?.removed.length ?? 0) + (splice?.inserted.length ?? 0);
    if (kind === 'undo') {
      this.#redoUnits += units;
      this.#redoChanges += properties.length;
    } else if (kind === 'redo') {
      this.#redoUnits -= units;
      this.#redoChanges -= properties.length;
    } else {
      this.#retainedChanges += properties.length - this.#redoChanges;
      this.#detail.historyPropertyChanges += properties.length - this.#redoChanges;
      this.#redoChanges = 0;
      this.#retainedUnits += units - this.#redoUnits;
      this.#detail.historyUnits += units - this.#redoUnits;
      this.#redoUnits = 0;
    }
    const previous = this.#undoStack.at(-1);
    const typing =
      kind === 'replace' && !properties.length && splice && !splice.removed && splice.inserted
        ? origin?.typingGroup
        : undefined;
    if (kind === 'undo') {
      const entry = this.#undoStack.pop()!;
      this.#contentToken = entry.before;
      this.#redoStack.push(entry);
    } else if (kind === 'redo') {
      const entry = this.#redoStack.pop()!;
      this.#contentToken = entry.after;
      this.#undoStack.push(entry);
    } else {
      const after = this.#revision + 1;
      const priorSplice = previous?.splice;
      if (
        typing &&
        typing === this.#typingGroup &&
        Date.now() - this.#lastTypingTimeMs <= TYPING_GROUP_WINDOW_MS &&
        previous?.state === state &&
        previous.origin?.occurrence === origin?.occurrence &&
        priorSplice &&
        splice &&
        priorSplice.at + priorSplice.insertedScalars === splice.at
      ) {
        previous.splice = {
          ...priorSplice,
          inserted: priorSplice.inserted + splice.inserted,
          insertedScalars: priorSplice.insertedScalars + splice.insertedScalars,
        };
        previous.after = after;
        previous.origin = { ...origin!, before: previous.origin?.before };
      } else {
        this.#undoStack.push({ ...edit, before: this.#contentToken, after, origin });
      }
      this.#contentToken = after;
      this.#redoStack.length = 0;
      while (
        this.#undoStack.length > this.#historyLimit ||
        (Number.isFinite(this.#historyLimit) &&
          this.#undoStack.length &&
          (this.#retainedUnits > HISTORY_UNIT_BUDGET ||
            this.#retainedChanges > HISTORY_PROPERTY_CHANGE_BUDGET))
      ) {
        const evictedEntry = this.#undoStack.shift()!;
        const evictedUnits =
          (evictedEntry.splice?.removed.length ?? 0) + (evictedEntry.splice?.inserted.length ?? 0);
        this.#retainedUnits -= evictedUnits;
        this.#detail.historyUnits -= evictedUnits;
        this.#retainedChanges -= evictedEntry.properties.length;
        this.#detail.historyPropertyChanges -= evictedEntry.properties.length;
      }
    }
    this.#typingGroup = typing;
    if (typing) {
      this.#lastTypingTimeMs = Date.now();
    }
  }
  /** Install admitted text, relationships and Properties before advancing history.
   * A forward replacement supplies its prepared buffer. Replay translates the
   * saved splice against the current text and stages it here. The kind selects
   * new history or stack traversal. A structure-only edit publishes to graph
   * and owner observers. A combined edit first notifies the affected Text Block. */
  #installAndPublishEdit(
    edit: Edit,
    kind: Command['kind'] | 'move',
    prepared?: ReturnType<TextBuffer['prepareTextReplacement']>,
    origin?: EditOrigin,
  ) {
    const wasDirty = this.#hasUnsavedChanges();
    const { state, splice, properties } = edit;
    if (splice) {
      const { at, unit, removed, inserted } = splice;
      const endUnit = unit + removed.length;
      const bufferChange =
        prepared ??
        state.buffer.prepareTextReplacement(
          at,
          state.buffer.blockUtf16GapToScalarGap(endUnit),
          inserted,
        );

      bufferChange.installTextReplacement();
    }
    if (edit.relationship) {
      edit.relationship.installMembershipChange();
    }
    if (!edit.relationship || splice) {
      state.properties.installPropertyChanges(properties, splice, this.#policies);
    }
    // Advance history and the dirty token before any observer can query them.
    this.#updateHistoryForCommit(edit, kind, origin);
    this.#work.transactions++;
    this.#work.changedSegments += properties.length;
    if (!Object.isFrozen(properties)) {
      for (const change of properties) {
        Object.freeze(change);
      }
      Object.freeze(properties);
    }
    const delta: Delta = Object.freeze({
      target: state.ref,
      baseRevision: this.#revision,
      revision: ++this.#revision,
      dirty: this.#hasUnsavedChanges(),
      splice: splice && Object.freeze(splice),
      properties,
    });
    const countListenerFailure = () => {
      this.#work.listenerFailures++;
    };
    if (!edit.relationship || splice) {
      this.#detail.eligibleBlockListeners += state.listeners.size;
      this.#publishing = delta;
      state.listeners.notifyEligibleListeners(
        delta,
        () => {
          this.#work.deliveries++;
        },
        countListenerFailure,
      );
    }
    edit.relationship?.notifyRelationshipListeners(this.#revision);
    const metadata = Object.freeze({ revision: this.#revision, dirty: delta.dirty });
    this.#detail.eligibleOwnerListeners +=
      this.#meta.revision.size + (metadata.dirty !== wasDirty ? this.#meta.dirty.size : 0);
    this.#meta.revision.notifyEligibleListeners(
      metadata,
      () => {
        this.#detail.ownerDeliveries++;
      },
      countListenerFailure,
    );
    if (metadata.dirty !== wasDirty) {
      this.#meta.dirty.notifyEligibleListeners(
        metadata,
        () => {
          this.#detail.ownerDeliveries++;
        },
        countListenerFailure,
      );
    }
  }

  /** Close owner channels and release active block state and retained history. Previously handed-out editors consult the owner lifetime on their next call. */
  disposeOwnerState() {
    this.#closed = true;
    const countListenerFailure = () => {
      this.#work.listenerFailures++;
    };
    this.#meta.revision.withdrawAndCloseListeners(countListenerFailure);
    this.#meta.dirty.withdrawAndCloseListeners(countListenerFailure);
    for (const state of this.#states) {
      state.listeners.withdrawAndCloseListeners(countListenerFailure);
      state.properties.discardPropertiesAndIndices();
      state.buffer = new TextBuffer('');
    }
    this.#detail.historyUnits -= this.#retainedUnits;
    this.#states.clear();
    this.#ids.clear();
    this.#segments.clear();
    this.#detail.historyPropertyChanges -= this.#retainedChanges;
    this.#policies.clear();
    this.#undoStack.length = 0;
    this.#redoStack.length = 0;
  }
}
