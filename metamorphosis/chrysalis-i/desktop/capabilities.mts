/** Admit descriptive snapshots and operational grants for contextual publication.
 * A scoped factory is private to its opaque handle. Each borrow gets a fresh facade
 * bound to both endpoints. Resource writers still admit their own commits.
 *
 * Glossary
 * [Capability](../../ontology/glossary.md#term-capability) — explicitly granted behaviour.
 * [Lease](../../ontology/glossary.md#term-lease) — access valid during a particular lifetime.
 */
import type { ApplicationContext } from './contracts.mts';

/** Run a synchronous effect only while the authority that scheduled it survives. */
type CommitEffect = <R>(
  effect: (() => R) & (Extract<R, PromiseLike<unknown>> extends never ? unknown : never),
) => R;
/** Only portable diagnostics cross a failed borrow. Provider Error objects can own
 * retry functions and arbitrary references, just like successful results. Preserve
 * refusal codes and human-readable errors without leaking those references. */
function portableFailure(reason: unknown) {
  const message =
    reason instanceof Error
      ? reason.message
      : typeof reason === 'string'
        ? reason
        : 'Context operation failed';
  const error = new Error(message);
  if (reason instanceof Error) error.name = reason.name;
  if (
    reason &&
    typeof reason === 'object' &&
    'code' in reason &&
    (typeof reason.code === 'string' || typeof reason.code === 'number')
  )
    Object.assign(error, { code: reason.code });
  return error;
}
const factories = new WeakMap<object, (signal: AbortSignal) => unknown>();

/** Copy JSON-shaped descriptions at publication. Accessors, class instances and
 * callables carry behaviour and require an explicitly scoped factory. */
function copyDescription(value: unknown, ancestors = new Set<object>()): unknown {
  if (
    value === null ||
    typeof value === 'string' ||
    typeof value === 'boolean' ||
    (typeof value === 'number' && Number.isFinite(value))
  )
    return value;
  if (typeof value !== 'object' || ancestors.has(value))
    throw Error(
      'Context descriptions must be acyclic data; publish operations as scoped capabilities',
    );
  const array = Array.isArray(value);
  if (!array && ![null, Object.prototype].includes(Object.getPrototypeOf(value)))
    throw Error('Unsupported contextual description');
  ancestors.add(value);
  const snapshot: Record<PropertyKey, unknown> | unknown[] = array ? [] : Object.create(null);
  for (const key of Reflect.ownKeys(value)) {
    if (array && key === 'length') continue;
    const field = Object.getOwnPropertyDescriptor(value, key)!;
    if (typeof key !== 'string' || !('value' in field))
      throw Error('Context descriptions require data fields');
    Object.defineProperty(snapshot, key, {
      value: copyDescription(field.value, ancestors),
      enumerable: field.enumerable,
    });
  }
  if (array) (snapshot as unknown[]).length = value.length;
  ancestors.delete(value);
  return Object.freeze(snapshot);
}
/** Return the validated publication value without exposing the factory to a consumer. */
export function admitContextOffer(value: unknown) {
  return typeof value === 'object' && value !== null && factories.has(value)
    ? value
    : copyDescription(value);
}

/** Give the borrower guarded entry points, including operations returned by another
 * operation. Create child facades on demand. In particular a live mention Map is never
 * traversed on admission. Promises recheck the same lifetime at result delivery.
 * Providers use commit() for their own effects following an await. */
function guardOperations(signal: AbortSignal) {
  const facades = new WeakMap<object, unknown>();
  const originals = new WeakMap<object, object>();
  const callbacks = new WeakMap<object, unknown>();
  /** An operation may retain its consumer's callbacks. Recheck each delivery and
   * guard operational values offered through it exactly as for a return value.
   * Preserve identity for repeated frame keys and unsubscribe pairs. */
  function toPublisher(value: unknown): unknown {
    if (typeof value === 'function') {
      const existing = callbacks.get(value);
      if (existing) return existing;
      const delivery = (...args: unknown[]) => {
        if (!signal.aborted) return value(...args.map(expose));
      };
      callbacks.set(value, delivery);
      return delivery;
    }
    if (value === null || typeof value !== 'object') return value;
    if (originals.has(value)) return originals.get(value);
    if (callbacks.has(value)) return callbacks.get(value);
    if (
      Array.isArray(value) ||
      Object.getPrototypeOf(value) === Object.prototype ||
      Object.getPrototypeOf(value) === null
    ) {
      // Ordinary request records remain structured-cloneable. Copy the field names at
      // this boundary and resolve each value on demand. Cached carriers preserve the
      // identity of frame keys and repeated callback registrations during the borrow.
      const carrier = Array.isArray(value)
        ? new Array(value.length)
        : Object.create(Object.getPrototypeOf(value));
      callbacks.set(value, carrier);
      for (const key of Reflect.ownKeys(value)) {
        if (Array.isArray(value) && key === 'length') continue;
        Object.defineProperty(carrier, key, {
          enumerable: Object.prototype.propertyIsEnumerable.call(value, key),
          get: () => toPublisher(Reflect.get(value, key, value)),
        });
      }
      return carrier;
    }
    return value; // Native signals and caller-owned collections retain their SDK semantics.
  }
  function expose(value: unknown): unknown {
    if (typeof value === 'function') return (...args: unknown[]) => invoke(value, undefined, args);
    if (value === null || typeof value !== 'object') return value;
    if (value instanceof Promise)
      return value.then(
        (result) => {
          signal.throwIfAborted();
          return expose(result);
        },
        (reason) => {
          signal.throwIfAborted();
          throw portableFailure(reason);
        },
      );
    if (facades.has(value)) return facades.get(value);
    if (Array.isArray(value)) return value.map(expose);
    // The map remains live for a borrower's subscription. Give it only lookup and
    // iteration; callbacks and iterators must not return the publisher's private map.
    if (value instanceof Map) {
      function* entries() {
        for (const [key, item] of value as Map<unknown, unknown>) {
          signal.throwIfAborted();
          yield [expose(key), expose(item)] as const;
        }
      }
      const reader = {
        get size() {
          signal.throwIfAborted();
          return value.size;
        },
        has(key: unknown) {
          signal.throwIfAborted();
          return value.has(key);
        },
        get(key: unknown) {
          signal.throwIfAborted();
          return expose(value.get(key));
        },
        entries,
        [Symbol.iterator]: entries,
        *keys() {
          for (const [key] of entries()) yield key;
        },
        *values() {
          for (const [, item] of entries()) yield item;
        },
        forEach(fn: (item: unknown, key: unknown, owner: unknown) => void) {
          for (const [key, item] of entries()) fn(item, key, reader);
        },
      };
      facades.set(value, reader);
      return Object.freeze(reader);
    }
    // Use a separate object so frozen provider descriptors remain valid and raw
    // methods never escape through a descriptor. Bind methods to their real receiver.
    const facade = Object.create(null);
    facades.set(value, facade);
    originals.set(facade, value);
    for (
      let prototype: object | null = value;
      prototype && prototype !== Object.prototype;
      prototype = Object.getPrototypeOf(prototype)
    ) {
      for (const key of Reflect.ownKeys(prototype)) {
        if (key === 'constructor' || Object.hasOwn(facade, key)) continue;
        const field = Object.getOwnPropertyDescriptor(prototype, key)!;
        if (typeof field.value === 'function') {
          Object.defineProperty(facade, key, {
            enumerable: field.enumerable,
            value: (...args: unknown[]) => invoke(field.value, value, args),
          });
        } else {
          Object.defineProperty(facade, key, {
            enumerable: field.enumerable,
            get() {
              signal.throwIfAborted();
              try {
                return expose(Reflect.get(value, key, value));
              } catch (reason) {
                throw portableFailure(reason);
              }
            },
            set: field.set
              ? (next: unknown) => {
                  signal.throwIfAborted();
                  try {
                    field.set!.call(value, toPublisher(next));
                  } catch (reason) {
                    throw portableFailure(reason);
                  }
                }
              : undefined,
          });
        }
      }
    }
    return Object.freeze(facade);
  }
  function invoke(method: Function, receiver: unknown, args: unknown[]) {
    signal.throwIfAborted();
    let result;
    try {
      result = Reflect.apply(method, receiver, args.map(toPublisher));
    } catch (reason) {
      throw portableFailure(reason);
    }
    // An operation may legitimately retire its own borrow. Only a returned value
    // would carry authority or information across that boundary.
    if (result !== undefined) signal.throwIfAborted();
    return expose(result);
  }
  return expose;
}

/** Resolve one granted offer. Descriptions have no executable members. Operations
 * and their descendants use the lifetime supplied by the host, never by the borrower. */
export function borrowContextOffer(value: unknown, signal: AbortSignal) {
  signal.throwIfAborted();
  const open = typeof value === 'object' && value !== null ? factories.get(value) : undefined;
  return open ? open(signal) : value;
}
function readCapability<T>(
  key: string,
  accepts: (value: unknown) => value is T,
  context: Pick<ApplicationContext, 'capability'>,
) {
  const result = context.capability(key);
  if (result !== undefined && !accepts(result)) throw Error('Invalid capability: ' + key);
  return result;
}
/** Declare a data-only public description. Publication detaches and freezes its fields. */
export function defineCapability<T>(key: string, accepts: (value: unknown) => value is T) {
  return Object.freeze({
    key,
    provide(value: T): readonly [string, T] {
      if (!accepts(value)) throw Error('Invalid capability: ' + key);
      return [key, copyDescription(value) as T];
    },
    read: (ctx: Pick<ApplicationContext, 'capability'>) => readCapability(key, accepts, ctx),
  });
}
/** Declare an operational port. Synchronous calls and asynchronous results are
 * admitted by the host. After asynchronous preparation, publish any provider-owned
 * mutation using the supplied synchronous commit callback at its writer boundary. */
export function defineScopedCapability<T>(key: string, accepts: (value: unknown) => value is T) {
  return Object.freeze({
    key,
    read: (ctx: Pick<ApplicationContext, 'capability'>) => readCapability(key, accepts, ctx),
    provide(
      open: (signal: AbortSignal, commit: CommitEffect) => T,
      resourceLifetime?: AbortSignal,
    ): readonly [string, object] {
      const handle = Object.freeze({});
      factories.set(handle, (borrower) => {
        const signal = resourceLifetime ? AbortSignal.any([borrower, resourceLifetime]) : borrower;
        signal.throwIfAborted();
        let port: T;
        try {
          port = open(signal, (effect) => {
            signal.throwIfAborted();
            if (Object.prototype.toString.call(effect) === '[object AsyncFunction]')
              throw Error('Prepare asynchronous work before committing');
            const result = effect();
            if (result instanceof Promise)
              throw Error('An authority commit must complete synchronously');
            return result;
          });
        } catch (error) {
          throw portableFailure(error);
        }
        signal.throwIfAborted();
        if (!accepts(port)) throw Error('Invalid capability: ' + key);
        return guardOperations(signal)(port);
      });
      return [key, handle];
    },
  });
}
