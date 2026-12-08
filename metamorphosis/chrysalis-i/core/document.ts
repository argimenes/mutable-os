import type {
  Diagnostics,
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

interface TextState {
  ref: Ref;
  buffer: TextBuffer;
  properties: Properties;
  listeners: Channel<Delta>;
}
interface Edit {
  state: TextState;
  splice?: Splice;
  properties: readonly PropertyChange[];
}
function reverse(edit: Edit): Edit {
  const s = edit.splice;
  return {
    state: edit.state,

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
  #past: Edit[] = [];
  #future: Edit[] = [];
  #states = new Set<TextState>();
  #detail: Diagnostics;
  #retainedUnits = 0;
  #redoUnits = 0;
  #retainedChanges = 0;
  #redoChanges = 0;
  constructor(registry: Registry, work: Work, detail: Diagnostics) {
    this.#detail = detail;
    this.#registry = registry;
    this.#work = work;
  }
  #live() {
    if (this.#closed) throw Error('disposed owner');
  }
  bind(ref: Ref, text: string): Editor {
    const state: TextState = {
      ref,
      buffer: new TextBuffer(text, this.#detail),
      properties: new Properties(this.#work, this.#detail),
      listeners: new Channel(),
    };
    this.#states.add(state);
    const owner = this;

    return Object.freeze<Editor>({
      target: ref,
      get publishing() {
        owner.#live();
        return owner.#publishing?.target === ref ? owner.#publishing : undefined;
      },
      get revision() {
        owner.#live();
        return owner.#revision;
      },
      get dirty() {
        owner.#live();
        return owner.#past.length > 0;
      },
      get length() {
        owner.#live();
        return state.buffer.length;
      },
      readRange: (a, b) => {
        this.#live();
        return state.buffer.slice(a, b);
      },
      read: () => {
        this.#live();
        this.#work.textReads++;
        return state.buffer.read();
      },
      marks: () => {
        this.#live();
        this.#work.markReads++;
        return state.properties.all();
      },
      mark: (id, expectedRevision) => {
        this.#live();
        if (expectedRevision !== undefined && expectedRevision !== this.#revision)
          throw Error('stale revision');
        this.#detail.propertyLookups++;
        return state.properties.get(id);
      },
      detail: (delta, id) => {
        this.#live();
        if (delta !== this.#publishing || delta.target !== ref)
          throw Error('outside target publication');
        this.#publishedChanges ??= new Map(
          delta.properties.map((c) => ['before' in c ? c.before.id : c.after.id, c]),
        );
        return state.properties.detail(id, delta.splice, this.#publishedChanges.get(id));
      },
      boundaries: (at) => {
        this.#live();
        state.buffer.unit(at);
        return state.properties.boundaries(at);
      },
      intersect: (start, end) => {
        this.#live();
        this.#bounds(state, start, end);
        return state.properties.intersect(start, end);
      },
      unitAt: (gap) => {
        this.#live();
        return state.buffer.unit(gap);
      },
      scalarAt: (unit) => {
        this.#live();
        return state.buffer.scalar(unit);
      },
      dispatch: (cmd, base) => this.#dispatch(state, cmd, base),
      subscribe: (fn, close, fail) => {
        this.#live();
        return state.listeners.subscribe(fn, close, fail);
      },
      subscribeOwner: (field, fn, close, fail) => {
        this.#live();
        return this.#meta[field].subscribe(fn, close, fail);
      },
    });
  }
  #bounds(state: TextState, start: number, end: number) {
    const a = state.buffer.unit(start),
      b = state.buffer.unit(end);
    if (b < a) throw Error('reversed range');
    return [a, b];
  }
  #dispatch(state: TextState, cmd: Command, base: number) {
    this.#live();
    if (this.#busy) throw Error('mutation during admission or publication');
    if (base !== this.#revision) throw Error('stale revision');
    this.#busy = true;
    try {
      return this.#execute(state, { ...cmd });
    } finally {
      this.#publishing = undefined;
      this.#publishedChanges = undefined;
      this.#busy = false;
    }
  }
  #execute(state: TextState, cmd: Command) {
    this.#live();
    let edit: Edit | undefined;
    let prepared: ReturnType<TextBuffer['prepare']> | undefined;
    if (cmd.kind === 'replace') {
      const plan = this.#planReplacement(state, cmd);
      edit = plan?.edit;
      prepared = plan?.prepared;
    } else if (cmd.kind === 'annotate') {
      this.#bounds(state, cmd.start, cmd.end);
      const policy = this.#registry.annotation(cmd.type);
      if (cmd.start === cmd.end) throw Error('range must contain text');
      const id = this.#nextId++;
      const after = Object.freeze({
        id,
        segment: id,
        type: cmd.type,
        start: cmd.start,
        end: cmd.end,
      });
      this.#policies.set(cmd.type, policy);
      edit = { state, properties: [{ kind: 'created', after }] };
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
    this.#commit(edit, cmd.kind, prepared);
    return { revision: this.#revision, changed: true };
  }
  #planReplacement(state: TextState, cmd: Extract<Command, { kind: 'replace' }>) {
    const { start, end, text } = cmd;
    const a = state.buffer.unit(start);
    const removed = state.buffer.slice(start, end);
    if (removed !== text) {
      const prepared = state.buffer.prepare(start, end, text);
      const splice: Splice = {
        at: start,
        unit: a,
        removed,
        inserted: text,
        removedScalars: end - start,
        insertedScalars: prepared.scalars,
      };
      return { edit: { state, splice, properties: state.properties.plan(splice) }, prepared };
    }
  }
  #commit(edit: Edit, kind: Command['kind'], prepared?: ReturnType<TextBuffer['prepare']>) {
    const wasDirty = this.#past.length > 0;
    const { state, splice, properties } = edit;
    if (splice) {
      const { at, unit, removed, inserted } = splice;
      const endUnit = unit + removed.length;
      const coords = prepared ?? state.buffer.prepare(at, state.buffer.scalar(endUnit), inserted);

      coords.install();
    }
    state.properties.install(properties, splice, this.#policies);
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
    if (kind === 'undo') this.#future.push(this.#past.pop()!);
    else if (kind === 'redo') this.#past.push(this.#future.pop()!);
    else {
      this.#past.push(edit);
      this.#future.length = 0;
    }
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
      dirty: this.#past.length > 0,
      splice: splice && Object.freeze(splice),
      properties,
    });
    const failed = () => {
      this.#work.listenerFailures++;
    };
    this.#detail.eligibleBlockListeners += state.listeners.size;
    this.#publishing = delta;
    state.listeners.publish(
      delta,
      () => {
        this.#work.deliveries++;
      },
      failed,
    );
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
    this.#detail.historyPropertyChanges -= this.#retainedChanges;
    this.#policies.clear();
    this.#past.length = 0;
    this.#future.length = 0;
  }
}
