import { untrack } from 'solid-js';
import { ReactiveMap } from '@solid-primitives/map';
import { createStore } from 'solid-js/store';

// The editor exposes these indexes as read-only records. Keys belong to short-lived
// projections. ReactiveMap releases its per-key trigger when its last observer leaves.
export function occurrenceRecord<T>() {
  type Entry = ReturnType<typeof createStore<{ value: T }>>;
  const entries = new ReactiveMap<string, Entry>();
  const record = new Proxy(Object.create(null) as Record<string, T>, {
    get: (_, key) => typeof key === 'string' ? entries.get(key)?.[0].value : undefined,
    has: (_, key) => typeof key === 'string' && entries.has(key),
    ownKeys: () => Array.from(entries.keys()),
    getOwnPropertyDescriptor: (_, key) => typeof key === 'string' && entries.has(key)
      ? {configurable:true, enumerable:true, get:() => entries.get(key)?.[0].value} : undefined,
    set: () => false,
  });
  function write(key: string, value: T | undefined) {
    if (value === undefined) { entries.delete(key); return; }
    const entry = untrack(() => entries.get(key));
    if (entry) entry[1]('value', () => value);
    else entries.set(key, createStore<{value:T}>({value}));
  }
  return [record, write] as const;
}
