import type {
  Diagnostics,
  OwnerState,
  Command,
  Delta,
  Editor,
  Mark,
  MarkChange,
  Ref,
  Registry,
  Splice,
  Work,
} from '../sdk.ts';
import { Channel } from './subscriptions.ts';
import { TextBuffer } from './text-buffer.ts';
import { reanchor } from './ranges.ts';

interface TextState {
  ref: Ref;
  buffer: TextBuffer;
  bucket: Map<number, Mark>;
  listeners: Channel<Delta>;
}
interface Edit {
  state: TextState;
  splice?: Splice;
  marks: readonly MarkChange[];
  touched?: readonly Mark[];
}
function reverse(edit: Edit): Edit {
  const s = edit.splice;
  return {
    state: edit.state,
    touched: edit.touched,
    splice: s && {
      ...s,
      removed: s.inserted,
      inserted: s.removed,
      removedScalars: s.insertedScalars,
      insertedScalars: s.removedScalars,
    },
    marks: edit.marks.map(({ before, after }) => ({ before: after, after: before })),
  };
}

// One writer and history per owner. TextState.bucket is the Block-local index
// into the owner's immutable Property records (one segment per Property in I1).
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
  #records = new Map<number, Mark>();
  #past: Edit[] = [];
  #future: Edit[] = [];
  #states = new Set<TextState>();
  #detail: Diagnostics;
  #retainedUnits = 0;
  #redoUnits = 0;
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
      bucket: new Map(),
      listeners: new Channel(),
    };
    this.#states.add(state);
    const owner = this;
    const sorted = (marks: Mark[]) => marks.sort((a, b) => a.id - b.id);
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
        return sorted([...state.bucket.values()]);
      },
      intersect: (start, end) => {
        this.#live();
        this.#bounds(state, start, end);
        if (start === end) return [];
        const hits: Mark[] = [];
        for (const mark of state.bucket.values()) {
          this.#work.segmentVisits++;
          if (mark.start < end && mark.end > start) hits.push(mark);
        }
        return sorted(hits);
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
      this.#registry.annotation(cmd.type);
      if (cmd.start === cmd.end) throw Error('range must contain text');
      const id = this.#nextId++;
      const after = Object.freeze({
        id,
        segment: id,
        type: cmd.type,
        start: cmd.start,
        end: cmd.end,
      });
      edit = { state, marks: [{ after }] };
    } else if (cmd.kind === 'remove') {
      const before = this.#records.get(cmd.id);
      if (!before || !state.bucket.has(cmd.id)) throw Error('unknown local property');
      edit = { state, marks: [{ before }] };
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
      const marks: MarkChange[] = [];
      const touched: Mark[] = [];
      for (const before of state.bucket.values()) {
        this.#work.segmentVisits++;
        const after = reanchor(
          before,
          start,
          end,
          prepared.scalars,
          this.#registry.annotation(before.type),
        );
        if (before !== after) marks.push({ before, after });
        else if (before.start <= end && before.end >= start) touched.push(before);
      }
      return {
        edit: {
          state,
          splice: {
            at: start,
            unit: a,
            removed,
            inserted: text,
            removedScalars: end - start,
            insertedScalars: prepared.scalars,
          },
          marks,
          touched,
        },
        prepared,
      };
    }
  }
  #commit(edit: Edit, kind: Command['kind'], prepared?: ReturnType<TextBuffer['prepare']>) {
    const wasDirty = this.#past.length > 0;
    const { state, splice, marks } = edit;
    if (splice) {
      const { at, unit, removed, inserted } = splice;
      const endUnit = unit + removed.length;
      const coords = prepared ?? state.buffer.prepare(at, state.buffer.scalar(endUnit), inserted);

      coords.install();
    }
    for (const { before, after } of marks) {
      if (after) {
        this.#records.set(after.id, after);
        state.bucket.set(after.id, after);
      } else if (before) {
        this.#records.delete(before.id);
        state.bucket.delete(before.id);
      }
    }
    const units = (splice?.removed.length ?? 0) + (splice?.inserted.length ?? 0);
    if (kind === 'undo') this.#redoUnits += units;
    else if (kind === 'redo') this.#redoUnits -= units;
    else {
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
    this.#work.changedSegments += marks.length;
    const delta: Delta = Object.freeze({
      target: state.ref,
      revision: ++this.#revision,
      dirty: this.#past.length > 0,
      touched: Object.freeze(edit.touched ?? []),
      splice: splice && Object.freeze(splice),
      marks: Object.freeze(marks.map((c) => Object.freeze(c))),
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
      state.bucket.clear();
      state.buffer = new TextBuffer('');
    }
    this.#detail.historyUnits -= this.#retainedUnits;
    this.#states.clear();
    this.#records.clear();
    this.#past.length = 0;
    this.#future.length = 0;
  }
}
