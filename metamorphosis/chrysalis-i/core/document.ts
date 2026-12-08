import type {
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
import { Coordinates } from './coordinates.ts';
import { reanchor } from './ranges.ts';

interface TextState {
  ref: Ref;
  text: string;
  coordinates: Coordinates;
  bucket: Map<number, Mark>;
  listeners: Map<(change: Delta) => void, (() => void) | undefined>;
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
    splice: s && { ...s, removed: s.inserted, inserted: s.removed },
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
  #closed = false;
  #records = new Map<number, Mark>();
  #past: Edit[] = [];
  #future: Edit[] = [];
  #states = new Set<TextState>();
  constructor(registry: Registry, work: Work) {
    this.#registry = registry;
    this.#work = work;
  }
  #live() {
    if (this.#closed) throw Error('disposed owner');
  }
  bind(ref: Ref, text: string): Editor {
    const state: TextState = {
      ref,
      text,
      coordinates: new Coordinates(text),
      bucket: new Map(),
      listeners: new Map(),
    };
    this.#states.add(state);
    const owner = this;
    const sorted = (marks: Mark[]) => marks.sort((a, b) => a.id - b.id);
    return Object.freeze<Editor>({
      target: ref,
      get revision() {
        owner.#live();
        return owner.#revision;
      },
      get dirty() {
        owner.#live();
        return owner.#past.length > 0;
      },
      read: () => {
        this.#live();
        this.#work.textReads++;
        return state.text;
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
        return state.coordinates.unit(gap);
      },
      scalarAt: (unit) => {
        this.#live();
        return state.coordinates.scalar(unit);
      },
      dispatch: (cmd, base) => this.#dispatch(state, cmd, base),
      subscribe: (fn, onClose) => {
        this.#live();
        const entry = (d: Delta) => fn(d);
        state.listeners.set(entry, onClose);
        return () => {
          state.listeners.delete(entry);
        };
      },
    });
  }
  #bounds(state: TextState, start: number, end: number) {
    const a = state.coordinates.unit(start),
      b = state.coordinates.unit(end);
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
      this.#busy = false;
    }
  }
  #execute(state: TextState, cmd: Command) {
    this.#live();
    let edit: Edit | undefined;
    let prepared: ReturnType<Coordinates['prepare']> | undefined;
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
    const [a, b] = this.#bounds(state, start, end);
    const removed = state.text.slice(a, b);
    if (removed !== text) {
      const prepared = state.coordinates.prepare(start, end, text);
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
        edit: { state, splice: { at: start, unit: a, removed, inserted: text }, marks, touched },
        prepared,
      };
    }
  }
  #commit(edit: Edit, kind: Command['kind'], prepared?: ReturnType<Coordinates['prepare']>) {
    const { state, splice, marks } = edit;
    if (splice) {
      const { at, unit, removed, inserted } = splice;
      const endUnit = unit + removed.length;
      const coords =
        prepared ?? state.coordinates.prepare(at, state.coordinates.scalar(endUnit), inserted);
      state.text = state.text.slice(0, unit) + inserted + state.text.slice(endUnit);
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
    for (const fn of [...state.listeners.keys()]) {
      if (!state.listeners.has(fn)) continue;
      this.#work.deliveries++;
      try {
        fn(delta);
      } catch {
        state.listeners.delete(fn);
        this.#work.listenerFailures++;
      }
    }
  }
  dispose() {
    this.#closed = true;
    for (const state of this.#states) {
      for (const onClose of state.listeners.values()) {
        try {
          onClose?.();
        } catch {
          this.#work.listenerFailures++;
        }
      }
      state.listeners.clear();
      state.bucket.clear();
      state.text = '';
      state.coordinates = new Coordinates('');
    }
    this.#states.clear();
    this.#records.clear();
    this.#past.length = 0;
    this.#future.length = 0;
  }
}
