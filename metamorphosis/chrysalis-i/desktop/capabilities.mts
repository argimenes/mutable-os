/** Admit descriptive snapshots and operational grants for contextual publication.
 * A scoped factory is private to its opaque handle. Each borrow gets a fresh facade
 * bound to both endpoints. Resource writers still admit their own commits.
 *
 * Glossary
 * [Capability](../../ontology/glossary.md#term-capability) — explicitly granted behaviour.
 * [Lease](../../ontology/glossary.md#term-lease) — access valid during a particular lifetime.
 */
import type { ApplicationContext, ApplicationGrant, ServiceBorrow, ServiceCapabilityFactory } from './contracts.mts';

/** Run a synchronous effect only while the authority that scheduled it survives. */
type CommitEffect = <R>(
  effect: (() => R) & (Extract<R, PromiseLike<unknown>> extends never ? unknown : never),
) => R;
/** Only portable diagnostics cross a failed borrow. Provider Error objects can own
 * retry functions and arbitrary references, just like successful results. Preserve
 * refusal codes and human-readable errors without leaking those references. */
function portableFailure(reason: unknown) {
  try {
    // The platform's AbortError carries its name in an intrinsic getter.
    // Avoid reading a provider-defined override while constructing a refusal.
    if (reason instanceof DOMException) {
      const name = Object.getOwnPropertyDescriptor(DOMException.prototype, 'name')?.get;
      if (name?.call(reason) === 'AbortError') {
        return new DOMException('Capability operation cancelled', 'AbortError');
      }
    }
    const data = (object: object, key: string) => Object.getOwnPropertyDescriptor(object, key)?.value;
    const message = reason instanceof Error ? data(reason, 'message') : reason;
    const error = new Error(typeof message === 'string' ? message : 'Context operation failed');
    if (reason instanceof Error) {
      const name = data(reason, 'name') ?? data(Object.getPrototypeOf(reason), 'name');
      if (typeof name === 'string') error.name = name;
    }
    if (reason && typeof reason === 'object') {
      const code = data(reason, 'code');
      if (typeof code === 'string' || typeof code === 'number') Object.assign(error, { code });
    }
    return error;
  } catch {
    // A Proxy trap can fail even when inspecting descriptors. Its thrown value
    // belongs to the same unavailable diagnostic as the original exception.
    return new Error('Context operation failed');
  }
}
/** Report only expiration at the SDK boundary. A provider's custom abort reason may
 * itself carry executable authority and belongs to the provider. */
function requireLiveBorrow(signal: AbortSignal) {
  if (signal.aborted) throw new DOMException('Context capability expired', 'AbortError');
}

/** Give either endpoint a native observation of origin and borrow cancellation.
 * The observation owns a fresh, portable abort reason. Invocation and delivery
 * still check the governing signal directly if listeners re-enter the SDK. */
function observeBorrowedLifetime(origin: AbortSignal, borrow: AbortSignal): AbortSignal {
  const upstream = AbortSignal.any([origin, borrow]);
  const observation = new AbortController();
  const retire = () => observation.abort();
  if (upstream.aborted) retire();
  else upstream.addEventListener('abort', retire, { once: true });
  return observation.signal;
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
  // Stable views of provider-owned ports and live Maps for this borrow only.
  const facades = new WeakMap<object, unknown>();
  // Passing a borrowed record back to its provider restores its receiver identity.
  const originals = new WeakMap<object, object>();
  // Preserve consumer callback and request identity across subscription and cleanup pairs.
  const callbacks = new WeakMap<object, unknown>();
  /** Deliver one result in the requested direction. Preparing a facade, array or
   * diagnostic can execute user code. Check again after preparation, and at Promise
   * settlement. A void notification can finish after retiring itself. */
  /* <site id="service.deliver-guarded-result" contributes="assertion:ServiceComposedEligibilityOutcomeIntegrity"/> */
  function deliver(value: unknown, convert: (value: unknown) => unknown): unknown {
    if (value instanceof Promise)
      return value.then(
        (result) => {
          requireLiveBorrow(signal);
          return deliver(result, convert);
        },
        (reason) => refuse(reason),
      );
    if (value === undefined) return undefined;
    requireLiveBorrow(signal);
    try {
      const converted = convert(value);
      requireLiveBorrow(signal);
      return converted;
    } catch (reason) {
      return refuse(reason);
    }
  }
  /** Only portable diagnostics observed while both endpoints remain live may cross. */
  function refuse(reason: unknown): never {
    requireLiveBorrow(signal);
    const error = portableFailure(reason);
    requireLiveBorrow(signal);
    throw error;
  }
  /** An operation may retain its consumer's callbacks. Recheck each delivery and
   * guard operational values offered through it exactly as for a return value.
   * Preserve identity for repeated frame keys and unsubscribe pairs. */
  function toPublisher(value: unknown, collections = new WeakMap<object, unknown>()): unknown {
    if (typeof value === 'function') {
      const existing = callbacks.get(value);
      if (existing) return existing;
      const delivery = (...args: unknown[]) => {
        if (signal.aborted) return;
        try {
          const payload = args.map(expose);
          requireLiveBorrow(signal);
          return deliver(value(...payload), toPublisher);
        } catch (reason) {
          return refuse(reason);
        }
      };
      callbacks.set(value, delivery);
      return delivery;
    }
    if (value === null || typeof value !== 'object') return value;
    if (originals.has(value)) return originals.get(value);
    if (callbacks.has(value)) return callbacks.get(value);
    const prototype = Object.getPrototypeOf(value);
    if (prototype === AbortSignal.prototype) {
      const observation = observeBorrowedLifetime(value as AbortSignal, signal);
      callbacks.set(value, observation);
      return observation;
    }
    // Give the provider a native snapshot of caller-owned collection membership.
    // Register before descent to preserve cycles within this conversion.
    // Only explicitly passed collections are visited. Provider Maps stay lazy.
    if (collections.has(value)) return collections.get(value);
    if (prototype === Map.prototype && value instanceof Map) {
      const entries = new Map<unknown, unknown>();
      collections.set(value, entries);
      for (const [key, member] of Map.prototype.entries.call(value)) {
        entries.set(toPublisher(key, collections), toPublisher(member, collections));
      }
      return entries;
    }
    if (prototype === Set.prototype && value instanceof Set) {
      const members = new Set<unknown>();
      collections.set(value, members);
      for (const member of Set.prototype.values.call(value)) members.add(toPublisher(member, collections));
      return members;
    }
    if (Array.isArray(value) || prototype === Object.prototype || prototype === null) {
      // Ordinary request records remain structured-cloneable. Copy the field names at
      // this boundary and resolve each value on demand. Cached carriers preserve the
      // identity of frame keys and repeated callback registrations during the borrow.
      const carrier = Array.isArray(value)
        ? new Array(value.length)
        : Object.create(prototype);
      callbacks.set(value, carrier);
      for (const key of Reflect.ownKeys(value)) {
        if (Array.isArray(value) && key === 'length') continue;
        Object.defineProperty(carrier, key, {
          enumerable: Object.prototype.propertyIsEnumerable.call(value, key),
          get() {
            requireLiveBorrow(signal);
            try {
              return deliver(Reflect.get(value, key, value), toPublisher);
            } catch (reason) {
              return refuse(reason);
            }
          },
        });
      }
      return carrier;
    }
    throw Error('Unsupported capability argument; pass a record, array, Map, Set or AbortSignal');
  }
  function expose(value: unknown): unknown {
    if (typeof value === 'function') return (...args: unknown[]) => invoke(value, undefined, args);
    if (value === null || typeof value !== 'object') return value;
    if (value instanceof Promise) return deliver(value, expose);
    // A lifetime is a native observation handle. A derived signal follows the
    // origin and the enclosing borrow without exposing the provider's object.
    if (facades.has(value)) return facades.get(value);
    if (Object.getPrototypeOf(value) === AbortSignal.prototype) {
      const observation = observeBorrowedLifetime(value as AbortSignal, signal);
      facades.set(value, observation);
      return observation;
    }
    if (Array.isArray(value)) return Array.from(value, (item) => deliver(item, expose));
    // The map remains live for a borrower's subscription. Give it only lookup and
    // iteration; callbacks and iterators must not return the publisher's private map.
    if (value instanceof Map) {
      if (Object.getPrototypeOf(value) !== Map.prototype) throw Error('Expected a native Map');
      function* entries() {
        const cursor = Map.prototype.entries.call(value);
        while (true) {
          requireLiveBorrow(signal);
          const next = cursor.next();
          if (next.done) return;
          const [key, item] = next.value;
          const entry = [expose(key), expose(item)] as const;
          requireLiveBorrow(signal);
          yield entry;
        }
      }
      const reader = {
        get size() {
          requireLiveBorrow(signal);
          return deliver(value.size, expose);
        },
        has(key: unknown) {
          requireLiveBorrow(signal);
          return deliver(value.has(key), expose);
        },
        get(key: unknown) {
          requireLiveBorrow(signal);
          return deliver(value.get(key), expose);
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
    const prototype = Object.getPrototypeOf(value);
    if ((prototype !== null && prototype !== Object.prototype) || 'then' in value)
      throw Error(
        'Operational ports require plain records, arrays, Maps, functions or native Promises',
      );
    for (const key of Reflect.ownKeys(value)) {
      const field = Object.getOwnPropertyDescriptor(value, key)!;
      if (typeof field.value === 'function') {
        Object.defineProperty(facade, key, {
          enumerable: field.enumerable,
          value: (...args: unknown[]) => invoke(field.value, value, args),
        });
      } else {
        Object.defineProperty(facade, key, {
          enumerable: field.enumerable,
          get() {
            requireLiveBorrow(signal);
            try {
              return deliver(Reflect.get(value, key, value), expose);
            } catch (reason) {
              return refuse(reason);
            }
          },
          set: field.set
            ? (next: unknown) => {
                requireLiveBorrow(signal);
                try {
                  const argument = toPublisher(next);
                  requireLiveBorrow(signal);
                  field.set!.call(value, argument);
                } catch (reason) {
                  return refuse(reason);
                }
              }
            : undefined,
        });
      }
    }
    facades.set(value, facade);
    originals.set(facade, value);
    return Object.freeze(facade);
  }
  function invoke(method: Function, receiver: unknown, args: unknown[]) {
    requireLiveBorrow(signal);
    let result;
    try {
      const inputs = args.map(argument => toPublisher(argument));
      requireLiveBorrow(signal);
      result = Reflect.apply(method, receiver, inputs);
    } catch (reason) {
      return refuse(reason);
    }
    // An operation may legitimately retire its own borrow. Only a returned value
    // would carry authority or information across that boundary.
    return deliver(result, expose);
  }
  return (port: unknown) => deliver(port, expose);
}

/** Resolve one granted offer. Descriptions have no executable members. Operations
 * and their descendants use the lifetime supplied by the host, never by the borrower. */
export function borrowContextOffer(value: unknown, signal: AbortSignal) {
  requireLiveBorrow(signal);
  const open = typeof value === 'object' && value !== null ? factories.get(value) : undefined;
  return open ? open(signal) : value;
}
/** Run an admission step and return only portable refusals through the borrow. */
function admitWhileEligible<T>(signal: AbortSignal, admit: () => T): T {
  requireLiveBorrow(signal);
  try {
    const admitted = admit();
    requireLiveBorrow(signal);
    return admitted;
  } catch (error) {
    requireLiveBorrow(signal);
    const diagnosis = portableFailure(error);
    requireLiveBorrow(signal);
    throw diagnosis;
  }
}

/** Open a declared port and wrap its operations under the same lifetime as
 * its admission. Authority effects still enter through the synchronous gate. */
function openScopedPort<T>(
  key: string,
  accepts: (value: unknown) => value is T,
  signal: AbortSignal,
  open: (commit: CommitEffect) => T,
) {
  const port = admitWhileEligible(signal, () => {
    const offered = open(effect => {
      requireLiveBorrow(signal);
      if (Object.prototype.toString.call(effect) === '[object AsyncFunction]')
        throw Error('Prepare asynchronous work before committing');
      const result = effect();
      if (result instanceof Promise) throw Error('An authority commit must complete synchronously');
      return result;
    });
    requireLiveBorrow(signal);
    if (!accepts(offered)) throw Error('Invalid capability: ' + key);
    return offered;
  });
  return guardOperations(signal)(port);
}

function checkCapability<T>(key: string, result: unknown, accepts: (value: unknown) => value is T) {
  if (result === undefined || accepts(result)) return result;
  throw Error('Invalid capability: ' + key);
}

function readCapability<T>(
  key: string,
  accepts: (value: unknown) => value is T,
  context: Pick<ApplicationContext, 'capability'>,
) {
  return checkCapability(key, context.capability(key), accepts);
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
      factories.set(handle, borrower => {
        const signal = resourceLifetime ? AbortSignal.any([borrower, resourceLifetime]) : borrower;
        return openScopedPort(key, accepts, signal, commit => open(signal, commit));
      });
      return [key, handle];
    },
  });
}


/** An executing authority can require a revocable grant for this capability.
 * The original Application grant is the proof used to resolve that scope. */
interface ServiceCapabilityEligibility {
  /** Return the authority's current grant lifetime, or undefined to refuse. */
  readonly authorize: (grant: ApplicationGrant) => AbortSignal | undefined;
}

/** Exact factories created by the checked SDK. Composition admits native
 * adapters separately and never promotes an extension's self-description. */
const guardedServiceFactories = new WeakMap<ServiceCapabilityFactory, string>();

export function isGuardedServiceFactory(factory: ServiceCapabilityFactory, capability: string) {
  return guardedServiceFactories.get(factory) === capability;
}

/** Declare typed resident operations using the same guarded boundary as a
 * contextual port. Composition chooses the provider. Its authority can require
 * a separate grant whose retirement expires delivery independently of the App. */
/* <site id="service.guard-scoped-capability-invocation" contributes="assertion:ResidentServiceConsumerIndependence assertion:GatewayParticipationAuthority assertion:ServiceUniversalLifetimeEnforcement"/> */
export function defineServiceCapability<T>(key: string, accepts: (value: unknown) => value is T) {
  return Object.freeze({
    key,
    read(ctx: Pick<ApplicationContext, 'service'>, lifetime?: AbortSignal) {
      return checkCapability(key, ctx.service(key, lifetime), accepts);
    },
    provide(
      open: (borrow: ServiceBorrow, commit: CommitEffect) => T,
      eligibility?: ServiceCapabilityEligibility,
    ): readonly [string, ServiceCapabilityFactory] {
      const authorize = eligibility?.authorize;
      const factory: ServiceCapabilityFactory = borrow => {
        const signal = admitWhileEligible(borrow.signal, () => {
          if (!authorize) return borrow.signal;
          const grant = authorize(borrow.grant);
          if (!grant) throw Error('Service capability denied: ' + key);
          borrow.stageAuthorityLifetime?.(grant);
          return AbortSignal.any([borrow.signal, grant]);
        });
        return openScopedPort(key, accepts, signal, commit => open({ grant: borrow.grant, signal }, commit));
      };
      guardedServiceFactories.set(factory, key);
      return [key, factory];
    },
  });
}
