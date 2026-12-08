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

interface TextState {
  active: boolean;
  ref: Ref;
  buffer: TextBuffer;
  properties: Properties;
  listeners: Channel<Delta>;
}
// Only the graph owner constructs these validated, reversible relationship edits.
export interface RelationshipEdit {
  apply(): void;
  undo(): void;
  publish(revision: number): void;
}
interface Edit {
  relationship?: RelationshipEdit;
  state: TextState;
  splice?: Splice;
  properties: readonly PropertyChange[];
}
interface Entry extends Edit {
  before: number;
  after: number;
  origin?: EditOrigin;
}
function reverse(edit: Edit): Edit {
  const s = edit.splice;
  return {
    state: edit.state,
    relationship: edit.relationship && {
      apply: edit.relationship.undo,
      undo: edit.relationship.apply,
      publish: edit.relationship.publish,
    },

    splice: s && {
      ...s,
      removed: s.inserted,
      inserted: s.removed,
      removedScalars: s.insertedScalars,
      insertedScalars: s.removedScalars,
    },
    properties: edit.properties.map((c): PropertyChange => {
      if (c.kind === 'created') return { kind: 'retired', before: c.after };
      if (c.kind === 'retired') return { kind: 'created', after: c.before };
      return { ...c, before: c.after, after: c.before };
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
  #publishedChanges?: Map<number, PropertyChange>;
  #token = 0;
  #saved = 0;
  #captureSequence = 0;
  #confirmedSequence = 0;
  #group?: object;
  #lastTyping = 0;
  #historyLimit: number;
  #ids = new Set<number>();
  #segments = new Set<number>();
  #past: Entry[] = [];
  #future: Entry[] = [];
  #states = new Set<TextState>();
  #byEditor = new WeakMap<Editor, TextState>();
  #detail: Diagnostics;
  #retainedUnits = 0;
  #redoUnits = 0;
  #retainedChanges = 0;
  #redoChanges = 0;
  readonly history: History;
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
    )
      throw Error('invalid history limit');
    this.#revision = baseline.revision ?? 0;
    if (!Number.isSafeInteger(this.#revision) || this.#revision < 0)
      throw Error('invalid revision');
    if (baseline.unsaved) this.#saved = -1;
    const owner = this;
    this.history = Object.freeze({
      get oldestUndoableRevision() {
        owner.#live();
        return owner.#past[0]?.after;
      },
      get canUndo() {
        owner.#live();
        return !!owner.#past.length;
      },
      get canRedo() {
        owner.#live();
        return !!owner.#future.length;
      },
      checkpoint() {
        owner.#live();
        const token = owner.#token,
          sequence = ++owner.#captureSequence;
        owner.#group = undefined;
        return () => {
          owner.#live();
          if (sequence <= owner.#confirmedSequence) return;
          if (owner.#busy) throw Error('save acknowledgment during publication');
          owner.#busy = true;
          try {
            const wasDirty = owner.#dirty();
            owner.#saved = token;
            owner.#confirmedSequence = sequence;
            if (owner.#dirty() !== wasDirty) owner.#publishDirty();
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
  #live() {
    if (this.#closed) throw Error('disposed owner');
  }
  #dirty() {
    return this.#token !== this.#saved;
  }
  #publishDirty() {
    this.#meta.dirty.publish(
      Object.freeze({ revision: this.#revision, dirty: this.#dirty() }),
      () => {
        this.#detail.ownerDeliveries++;
      },
      () => {
        this.#work.listenerFailures++;
      },
    );
  }
  bind(ref: Ref, text: string, marks: readonly Mark[] = []): Editor {
    const state: TextState = {
      active: true,
      ref,
      buffer: new TextBuffer(text, this.#detail),
      properties: new Properties(this.#work, this.#detail),
      listeners: new Channel(),
    };
    for (const mark of marks) {
      this.#bounds(state, mark.start, mark.end);
      if (
        mark.start === mark.end ||
        !Number.isSafeInteger(mark.id) ||
        mark.id < 1 ||
        !Number.isSafeInteger(mark.segment) ||
        mark.segment < 1 ||
        this.#ids.has(mark.id) ||
        this.#segments.has(mark.segment)
      )
        throw Error('invalid restored mark');
      this.#ids.add(mark.id);
      this.#segments.add(mark.segment);
      this.#nextId = Math.max(this.#nextId, mark.id + 1, mark.segment + 1);
      this.#policies.set(mark.type, this.#registry.annotation(mark.type));
      state.properties.install(
        [{ kind: 'created', after: Object.freeze({ ...mark }) }],
        undefined,
        this.#policies,
      );
    }
    this.#states.add(state);
    const owner = this;

    function live() {
      owner.#live();
      if (!state.active) throw Error('Retired Text Block');
    }
    const editor = Object.freeze<Editor>({
      target: ref,
      get publishing() {
        live();
        return owner.#publishing?.target === ref ? owner.#publishing : undefined;
      },
      get revision() {
        live();
        return owner.#revision;
      },
      get dirty() {
        live();
        return owner.#dirty();
      },
      get length() {
        live();
        return state.buffer.length;
      },
      readRange: (a, b) => {
        live();
        return state.buffer.slice(a, b);
      },
      read: () => {
        live();
        this.#work.textReads++;
        return state.buffer.read();
      },
      marks: () => {
        live();
        this.#work.markReads++;
        return state.properties.all();
      },
      mark: (id, expectedRevision) => {
        live();
        if (expectedRevision !== undefined && expectedRevision !== this.#revision)
          throw Error('stale revision');
        this.#detail.propertyLookups++;
        return state.properties.get(id);
      },
      detail: (delta, id) => {
        live();
        if (delta !== this.#publishing || delta.target !== ref)
          throw Error('outside target publication');
        this.#publishedChanges ??= new Map(
          delta.properties.map((c) => ['before' in c ? c.before.id : c.after.id, c]),
        );
        return state.properties.detail(id, delta.splice, this.#publishedChanges.get(id));
      },
      boundaries: (at) => {
        live();
        state.buffer.unit(at);
        return state.properties.boundaries(at);
      },
      intersect: (start, end) => {
        live();
        this.#bounds(state, start, end);
        return state.properties.intersect(start, end);
      },
      unitAt: (gap) => {
        live();
        return state.buffer.unit(gap);
      },
      scalarAt: (unit) => {
        live();
        return state.buffer.scalar(unit);
      },
      dispatch: (cmd, base, origin) => this.#dispatch(state, cmd, base, origin),
      subscribe: (fn, close, fail) => {
        live();
        return state.listeners.subscribe(fn, close, fail);
      },
      subscribeOwner: (field, fn, close, fail) => {
        live();
        return this.#meta[field].subscribe(fn, close, fail);
      },
    });
    this.#byEditor.set(editor, state);
    return editor;
  }
  retain(editor: Editor, active: boolean) {
    const state = this.#byEditor.get(editor)!;
    state.active = active;
    if (active) this.#states.add(state);
    else this.#states.delete(state);
  }
  finishAdmission() {
    this.#ids.clear();
    this.#segments.clear();
  }
  #bounds(state: TextState, start: number, end: number) {
    const a = state.buffer.unit(start),
      b = state.buffer.unit(end);
    if (b < a) throw Error('reversed range');
    return [a, b];
  }
  #dispatch(state: TextState, cmd: Command, base: number, origin?: EditOrigin) {
    this.#live();
    if (this.#busy) throw Error('mutation during admission or publication');
    if (!state.active) throw Error('Retired Text Block');
    if (base !== this.#revision) throw Error('stale revision');
    if (base === Number.MAX_SAFE_INTEGER) throw Error('revision exhausted');
    this.#busy = true;
    try {
      return this.#execute(state, { ...cmd }, origin);
    } finally {
      this.#publishing = undefined;
      this.#publishedChanges = undefined;
      this.#busy = false;
    }
  }
  move(
    revision: number,
    prepare: () => RelationshipEdit | undefined,
    truncate?: { editor: Editor; at: number },
    origin?: EditOrigin,
    admit?: () => void,
  ) {
    this.#live();
    if (this.#busy || this.#revision !== revision || revision === Number.MAX_SAFE_INTEGER)
      throw Error('structural mutation unavailable at this revision');
    const state = this.#states.values().next().value;
    if (!state) throw Error('Document has no writer');
    this.#busy = true;
    try {
      let textEdit;
      if (truncate) {
        const source = this.#byEditor.get(truncate.editor);
        if (!source) throw Error('foreign text target');
        const end = source.buffer.length;
        if (source.properties.intersect(truncate.at, end).length)
          throw Error('Split would move an annotated range');
        textEdit = this.#planReplacement(source, {
          kind: 'replace',
          start: truncate.at,
          end,
          text: '',
        });
      }
      const relationship = prepare();
      admit?.();
      if (relationship)
        this.#commit(
          { ...(textEdit?.edit ?? { state, properties: [] }), relationship },
          'move',
          textEdit?.prepared,
          origin,
        );
      return { revision: this.#revision, changed: !!relationship };
    } finally {
      this.#busy = false;
    }
  }
  #execute(state: TextState, cmd: Command, origin?: EditOrigin) {
    this.#live();
    let edit: Edit | undefined;
    let prepared: ReturnType<TextBuffer['prepare']> | undefined;
    if (cmd.kind === 'replace') {
      const plan = this.#planReplacement(state, cmd);
      edit = plan?.edit;
      prepared = plan?.prepared;
    } else if (cmd.kind === 'annotate' || cmd.kind === 'annotateMany') {
      const policy = this.#registry.annotation(cmd.type);
      const ranges = cmd.kind === 'annotate' ? [cmd] : cmd.ranges;
      if (!ranges.length) throw Error('Expected at least one range');
      for (const range of ranges) {
        this.#bounds(state, range.start, range.end);
        if (range.start === range.end) throw Error('range must contain text');
      }
      if (!Number.isSafeInteger(this.#nextId + ranges.length))
        throw Error('mark identity exhausted');
      const properties = ranges.map(({ start, end }): PropertyChange => {
        const id = this.#nextId++;
        return {
          kind: 'created',
          after: Object.freeze({ id, segment: id, type: cmd.type, start, end }),
        };
      });
      this.#policies.set(cmd.type, policy);
      edit = { state, properties };
    } else if (cmd.kind === 'remove') {
      const before = state.properties.get(cmd.id);
      if (!before) throw Error('unknown local property');
      edit = { state, properties: [{ kind: 'retired', before }] };
    } else if (cmd.kind === 'undo') {
      const original = this.#past.at(-1);
      if (original) edit = reverse(original);
    } else if (cmd.kind === 'redo') edit = this.#future.at(-1);
    else throw Error('unknown command');

    if (!edit) return { revision: this.#revision, changed: false };
    const traversed =
      cmd.kind === 'undo'
        ? this.#past.at(-1)
        : cmd.kind === 'redo'
          ? this.#future.at(-1)
          : undefined;
    const selection =
      traversed?.origin &&
      traversed.state === state &&
      traversed.origin.occurrence === origin?.occurrence
        ? traversed.origin[cmd.kind === 'undo' ? 'before' : 'after']
        : undefined;
    this.#commit(edit, cmd.kind, prepared, origin);
    const focus =
      origin?.scope && origin.scope === traversed?.origin?.scope
        ? traversed?.origin?.[cmd.kind === 'undo' ? 'beforeFocus' : 'afterFocus']
        : undefined;
    if (focus) return { revision: this.#revision, changed: true, focus };
    if (selection) return { revision: this.#revision, changed: true, selection };
    return { revision: this.#revision, changed: true };
  }
  #planReplacement(state: TextState, cmd: Extract<Command, { kind: 'replace' }>) {
    const { start, end, text } = cmd;
    const startUnit = state.buffer.unit(start);
    const removed = state.buffer.slice(start, end);
    if (removed !== text) {
      const prepared = state.buffer.prepare(start, end, text);
      const splice: Splice = {
        at: start,
        unit: startUnit,
        removed,
        inserted: text,
        removedScalars: end - start,
        insertedScalars: prepared.scalars,
      };
      return { edit: { state, splice, properties: state.properties.plan(splice) }, prepared };
    }
  }
  // History tokens identify content states across undo and redo. Revision
  // counts publications even when replay returns to a previously saved state.
  #recordHistory(edit: Edit, kind: Command['kind'] | 'move', origin?: EditOrigin) {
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
    const previous = this.#past.at(-1);
    const typing =
      kind === 'replace' && !properties.length && splice && !splice.removed && splice.inserted
        ? origin?.typingGroup
        : undefined;
    if (kind === 'undo') {
      const entry = this.#past.pop()!;
      this.#token = entry.before;
      this.#future.push(entry);
    } else if (kind === 'redo') {
      const entry = this.#future.pop()!;
      this.#token = entry.after;
      this.#past.push(entry);
    } else {
      const after = this.#revision + 1;
      const last = previous?.splice;
      if (
        typing &&
        typing === this.#group &&
        Date.now() - this.#lastTyping <= TYPING_GROUP_WINDOW_MS &&
        previous?.state === state &&
        previous.origin?.occurrence === origin?.occurrence &&
        last &&
        splice &&
        last.at + last.insertedScalars === splice.at
      ) {
        previous.splice = {
          ...last,
          inserted: last.inserted + splice.inserted,
          insertedScalars: last.insertedScalars + splice.insertedScalars,
        };
        previous.after = after;
        previous.origin = { ...origin!, before: previous.origin?.before };
      } else {
        this.#past.push({ ...edit, before: this.#token, after, origin });
      }
      this.#token = after;
      this.#future.length = 0;
      while (
        this.#past.length > this.#historyLimit ||
        (Number.isFinite(this.#historyLimit) &&
          this.#past.length &&
          (this.#retainedUnits > HISTORY_UNIT_BUDGET || this.#retainedChanges > HISTORY_PROPERTY_CHANGE_BUDGET))
      ) {
        const old = this.#past.shift()!;
        const size = (old.splice?.removed.length ?? 0) + (old.splice?.inserted.length ?? 0);
        this.#retainedUnits -= size;
        this.#detail.historyUnits -= size;
        this.#retainedChanges -= old.properties.length;
        this.#detail.historyPropertyChanges -= old.properties.length;
      }
    }
    this.#group = typing;
    if (typing) this.#lastTyping = Date.now();
  }
  #commit(
    edit: Edit,
    kind: Command['kind'] | 'move',
    prepared?: ReturnType<TextBuffer['prepare']>,
    origin?: EditOrigin,
  ) {
    const wasDirty = this.#dirty();
    const { state, splice, properties } = edit;
    if (splice) {
      const { at, unit, removed, inserted } = splice;
      const endUnit = unit + removed.length;
      const bufferChange = prepared ?? state.buffer.prepare(at, state.buffer.scalar(endUnit), inserted);

      bufferChange.install();
    }
    if (edit.relationship) edit.relationship.apply();
    if (!edit.relationship || splice) state.properties.install(properties, splice, this.#policies);
    // Advance history and the dirty token before any observer can query them.
    this.#recordHistory(edit, kind, origin);
    this.#work.transactions++;
    this.#work.changedSegments += properties.length;
    if (!Object.isFrozen(properties)) {
      for (const change of properties) Object.freeze(change);
      Object.freeze(properties);
    }
    const delta: Delta = Object.freeze({
      target: state.ref,
      baseRevision: this.#revision,
      revision: ++this.#revision,
      dirty: this.#dirty(),
      splice: splice && Object.freeze(splice),
      properties,
    });
    const failed = () => {
      this.#work.listenerFailures++;
    };
    if (!edit.relationship || splice) {
      this.#detail.eligibleBlockListeners += state.listeners.size;
      this.#publishing = delta;
      state.listeners.publish(
        delta,
        () => {
          this.#work.deliveries++;
        },
        failed,
      );
    }
    edit.relationship?.publish(this.#revision);
    const metadata = Object.freeze({ revision: this.#revision, dirty: delta.dirty });
    this.#detail.eligibleOwnerListeners +=
      this.#meta.revision.size + (metadata.dirty !== wasDirty ? this.#meta.dirty.size : 0);
    this.#meta.revision.publish(
      metadata,
      () => {
        this.#detail.ownerDeliveries++;
      },
      failed,
    );
    if (metadata.dirty !== wasDirty)
      this.#meta.dirty.publish(
        metadata,
        () => {
          this.#detail.ownerDeliveries++;
        },
        failed,
      );
  }

  dispose() {
    this.#closed = true;
    const failed = () => {
      this.#work.listenerFailures++;
    };
    this.#meta.revision.close(failed);
    this.#meta.dirty.close(failed);
    for (const state of this.#states) {
      state.listeners.close(failed);
      state.properties.clear();
      state.buffer = new TextBuffer('');
    }
    this.#detail.historyUnits -= this.#retainedUnits;
    this.#states.clear();
    this.#ids.clear();
    this.#segments.clear();
    this.#detail.historyPropertyChanges -= this.#retainedChanges;
    this.#policies.clear();
    this.#past.length = 0;
    this.#future.length = 0;
  }
}
