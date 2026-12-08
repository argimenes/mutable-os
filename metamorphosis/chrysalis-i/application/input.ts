export type Disposition = 'delegate' | 'native' | 'suppress' | 'consume';
export interface InputGateway<P extends { gesture: string }, S> {
  bind(key: string, callback: (packet: P, scope: S) => Disposition, priority?: number): () => void;
  register<C>(key: string, callback: (packet: P, context: C) => Disposition): () => void;
  enter<C>(
    scope: S | null,
    key: string,
    context: C,
    ended?: (reason: string) => void,
  ): (reason?: string) => void;
  route(packet: P, scope: S, fallback?: (packet: P, scope: S) => Disposition): Disposition;
}
export interface LookupRegistry<C> {
  register(
    key: string,
    lookup: (query: string, signal: AbortSignal) => Promise<readonly C[]>,
  ): () => void;
  keys(): string[];
  session(signal: AbortSignal): {
    cancel(): void;
    search(
      key: string,
      query: string,
      publish: (results: readonly C[], lifetime: AbortSignal) => void,
      failed: (reason: unknown) => void,
    ): Promise<void>;
  };
}
type Release = (reason: string) => void;
interface Mode<P> {
  handle(packet: P, context: unknown): Disposition;
  instances: Set<Release>;
}
interface Frame<P> {
  provider: Mode<P>;
  context: unknown;
  close: Release;
  end: Release;
}
function releaseAll(releases: readonly Release[], reason: string) {
  const failures: unknown[] = [];
  for (const release of releases) {
    try {
      release(reason);
    } catch (error) {
      failures.push(error);
    }
  }
  if (failures.length) throw new AggregateError(failures, 'Input participant cleanup failed');
}
// A packet is already translated by a physical adapter. Routing and browser
// disposition are synchronous. An owning scope can host a stack of nested modes.
export function inputGateway<P extends { gesture: string }, S = object>(): InputGateway<P, S> {
  const bindings = new Map<string, { handle: (p: P, s: S) => Disposition; priority: number }[]>(),
    modes = new Map<string, Mode<P>>(),
    stacks = new Map<S | null, Frame<P>[]>();
  function bind(gesture: string, handle: (p: P, s: S) => Disposition, priority = 0) {
    const entries = bindings.get(gesture) ?? [];
    const entry = { handle, priority };
    entries.push(entry);
    entries.sort((a, b) => b.priority - a.priority);
    bindings.set(gesture, entries);
    return () => {
      const index = entries.indexOf(entry);
      if (index >= 0) entries.splice(index, 1);
      if (!entries.length && bindings.get(gesture) === entries) bindings.delete(gesture);
    };
  }
  function register<C>(key: string, handle: (p: P, c: C) => Disposition) {
    if (modes.has(key)) throw Error('Duplicate input mode');
    const instances = new Set<Release>();
    modes.set(key, { handle: handle as Mode<P>['handle'], instances });
    return () => {
      if (modes.get(key)?.instances !== instances) return;
      modes.delete(key);
      releaseAll([...instances], 'withdrawn');
    };
  }
  function enter<C>(
    scope: S | null,
    key: string,
    context: C,
    ended: (reason: string) => void = () => {},
  ) {
    const provider = modes.get(key);
    if (!provider) throw Error('Unknown input mode');
    const stack = stacks.get(scope) ?? [];
    const frame = { provider, context, close, end: ended };
    stack.push(frame);
    stacks.set(scope, stack);
    function close(reason = 'complete') {
      const at = stack.indexOf(frame);
      if (at < 0) return;
      const children = stack.splice(at).slice(1).reverse();
      if (!stack.length) stacks.delete(scope);
      frame.provider.instances.delete(close);
      // Detach the stack before callbacks, including reentrant withdrawal.
      const releases = children.map((child) => () => {
        if (child.provider.instances.delete(child.close)) child.end('parent closed');
      });
      releaseAll([...releases, ended], reason);
    }
    provider.instances.add(close);
    return close;
  }
  function decision(result: Disposition) {
    if (!['delegate', 'native', 'consume', 'suppress'].includes(result))
      throw Error('Expected synchronous input disposition');
    return result;
  }
  function route(packet: P, scope: S, fallback?: (p: P, s: S) => Disposition) {
    // First decisive participant owns this packet. A suspended parent stays
    // on its stack but receives no fallback when its child delegates.
    const global = stacks.get(null)?.at(-1);
    if (global && scope !== null) {
      const result = decision(global.provider.handle(packet, global.context));
      if (result !== 'delegate') return result;
    }
    const frame = stacks.get(scope)?.at(-1);
    if (frame) {
      const result = decision(frame.provider.handle(packet, frame.context));
      if (result !== 'delegate') return result;
    }
    for (const entry of bindings.get(packet.gesture) ?? []) {
      const result = decision(entry.handle(packet, scope));
      if (result !== 'delegate') return result;
    }
    return fallback ? decision(fallback(packet, scope)) : 'delegate';
  }
  return Object.freeze({ route, bind, register, enter });
}

export function lookupRegistry<C>(): LookupRegistry<C> {
  const providers = new Map<
    string,
    { lifetime: AbortController; lookup: (q: string, s: AbortSignal) => Promise<readonly C[]> }
  >();
  return {
    register(key, lookup) {
      if (providers.has(key)) throw Error('Duplicate lookup provider');
      const lifetime = new AbortController();
      providers.set(key, { lookup, lifetime });
      return () => {
        if (providers.get(key)?.lifetime !== lifetime) return;
        providers.delete(key);
        lifetime.abort();
      };
    },
    keys: () => [...providers.keys()],
    session(signal) {
      let request: AbortController | undefined,
        releaseProvider = () => {};
      function cancel() {
        releaseProvider();
        request?.abort();
        request = undefined;
      }
      signal.addEventListener('abort', cancel, { once: true });
      return {
        cancel,
        async search(key, query, publish, failed) {
          cancel();
          const provider = providers.get(key);
          if (signal.aborted) return;
          if (!provider) {
            failed(Error('Provider unavailable'));
            return;
          }
          request = new AbortController();
          // Superseding a search, closing its scope or withdrawing its provider
          // expires this particular result, even if lookup ignores cancellation.
          const lifetime = AbortSignal.any([request.signal, signal, provider.lifetime.signal]);
          function withdrawn() {
            cancel();
            failed(Error('Lookup provider withdrawn'));
          }
          provider.lifetime.signal.addEventListener('abort', withdrawn, { once: true });
          releaseProvider = () => provider.lifetime.signal.removeEventListener('abort', withdrawn);
          try {
            const result = await provider.lookup(query, lifetime);
            if (!lifetime.aborted) publish(structuredClone(result), lifetime);
          } catch (e) {
            if (!lifetime.aborted) failed(e);
          }
        },
      };
    },
  };
}
