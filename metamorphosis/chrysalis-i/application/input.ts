/**
 * Route an already translated input gesture synchronously. Each scope has a modal stack
 * and gestures have priority-ordered bindings. A separate registry coordinates
 * asynchronous lookup providers so results cannot outlive their request, scope or
 * provider.
 *
 * Glossary
 * Packet — one translated gesture.
 * Scope — owner identity for a modal stack, with null denoting the global stack.
 * Frame — an entered mode and its cleanup.
 * Disposition — a synchronous routing result.
 * Lookup lifetime — shared abort signal for request, provider and scope.
 */
/** Delegate continues routing. Native leaves browser handling intact, suppress blocks the
 * browser, and consume means the handler acted. The physical adapter applies the decision. */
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
/** One entered mode. close detaches the stack entry and younger siblings; end is the owner
 * callback invoked after detachment. */
interface Frame<P> {
  provider: Mode<P>;
  context: unknown;
  close: Release;
  end: Release;
}
/** Call every release even if one participant throws. Surface all cleanup failures after
 * the stack has been unwound. */
function releaseAll(releases: readonly Release[], reason: string) {
  const failures: unknown[] = [];
  for (const release of releases) {
    try {
      release(reason);
    } catch (error) {
      failures.push(error);
    }
  }
  if (failures.length) {
    throw new AggregateError(failures, 'Input participant cleanup failed');
  }
}
// A packet is already translated by a physical adapter. Routing and browser
// disposition are synchronous. An owning scope can host a stack of nested modes.
export function inputGateway<P extends { gesture: string }, S = object>(): InputGateway<P, S> {
  const bindings = new Map<string, { handle: (p: P, s: S) => Disposition; priority: number }[]>();
  const modesByKey = new Map<string, Mode<P>>();
  const framesByScope = new Map<S | null, Frame<P>[]>();
  /** Insert the binding in descending priority and return an identity-specific withdrawal.
   * Equal priorities preserve registration order. */
  function bind(gesture: string, handle: (p: P, s: S) => Disposition, priority = 0) {
    const entries = bindings.get(gesture) ?? [];
    const entry = { handle, priority };
    entries.push(entry);
    entries.sort((a, b) => b.priority - a.priority);
    bindings.set(gesture, entries);
    return () => {
      const index = entries.indexOf(entry);
      if (index >= 0) {
        entries.splice(index, 1);
      }
      if (!entries.length && bindings.get(gesture) === entries) {
        bindings.delete(gesture);
      }
    };
  }
  /** Register one modal provider. Its withdrawal closes all active entries, including entries
   * in other scopes. */
  function register<C>(key: string, handle: (p: P, c: C) => Disposition) {
    if (modesByKey.has(key)) {
      throw Error('Duplicate input mode');
    }
    const openFrames = new Set<Release>();
    modesByKey.set(key, { handle: handle as Mode<P>['handle'], instances: openFrames });
    return () => {
      if (modesByKey.get(key)?.instances !== openFrames) {
        return;
      }
      modesByKey.delete(key);
      releaseAll([...openFrames], 'withdrawn');
    };
  }
  /** Push a frame above this scope’s current mode. Closing a parent unwinds its descendants
   * newest first, then calls its own end callback. */
  function enter<C>(
    scope: S | null,
    key: string,
    context: C,
    ended: (reason: string) => void = () => {},
  ) {
    const provider = modesByKey.get(key);
    if (!provider) {
      throw Error('Unknown input mode');
    }
    const stack = framesByScope.get(scope) ?? [];
    const frame = { provider, context, close, end: ended };
    stack.push(frame);
    framesByScope.set(scope, stack);
    /** Detach this frame and every younger frame before invoking their end callbacks. Closing
     * again becomes a no-op, including reentrant provider withdrawal. */
    function close(reason = 'complete') {
      const frameIndex = stack.indexOf(frame);
      if (frameIndex < 0) {
        return;
      }
      const children = stack.splice(frameIndex).slice(1).reverse();
      if (!stack.length) {
        framesByScope.delete(scope);
      }
      frame.provider.instances.delete(close);
      // Detach the stack before callbacks, including reentrant withdrawal.
      const releases = children.map((child) => () => {
        if (child.provider.instances.delete(child.close)) {
          child.end('parent closed');
        }
      });
      releaseAll([...releases, ended], reason);
    }
    provider.instances.add(close);
    return close;
  }
  function requireDisposition(result: Disposition) {
    if (!['delegate', 'native', 'consume', 'suppress'].includes(result)) {
      throw Error('Expected synchronous input disposition');
    }
    return result;
  }
  /** Route a packet through the top global frame, top local frame, gesture bindings and
   * fallback. Delegation never reactivates a suspended parent. */
  function route(packet: P, scope: S, fallback?: (p: P, s: S) => Disposition) {
    // First decisive participant owns this packet. A suspended parent stays
    // on its stack but receives no fallback when its child delegates.
    const globalFrame = framesByScope.get(null)?.at(-1);
    if (globalFrame && scope !== null) {
      const result = requireDisposition(globalFrame.provider.handle(packet, globalFrame.context));
      if (result !== 'delegate') {
        return result;
      }
    }
    const frame = framesByScope.get(scope)?.at(-1);
    if (frame) {
      const result = requireDisposition(frame.provider.handle(packet, frame.context));
      if (result !== 'delegate') {
        return result;
      }
    }
    for (const entry of bindings.get(packet.gesture) ?? []) {
      const result = requireDisposition(entry.handle(packet, scope));
      if (result !== 'delegate') {
        return result;
      }
    }
    return fallback ? requireDisposition(fallback(packet, scope)) : 'delegate';
  }
  return Object.freeze({ route, bind, register, enter });
}

/** Each session has at most one active search. Provider withdrawal, a newer query or scope
 * cancellation invalidates both pending and already-published results. */
export function lookupRegistry<C>(): LookupRegistry<C> {
  const providers = new Map<
    string,
    { lifetime: AbortController; lookup: (q: string, s: AbortSignal) => Promise<readonly C[]> }
  >();
  return {
    /** Bind a provider function to its own lifetime. Withdrawal aborts results produced under
     * this registration, even if another provider later reuses the same key. */
    register(key, lookup) {
      if (providers.has(key)) {
        throw Error('Duplicate lookup provider');
      }
      const lifetime = new AbortController();
      providers.set(key, { lookup, lifetime });
      return () => {
        if (providers.get(key)?.lifetime !== lifetime) {
          return;
        }
        providers.delete(key);
        lifetime.abort();
      };
    },
    keys: () => [...providers.keys()],
    /** Borrow the caller’s scope signal and own at most one request. Cancel the prior request
     * and detach its provider listener before any new search; published results retain the
     * combined lifetime. */
    session(signal) {
      let activeRequest: AbortController | undefined;
      let detachProviderListener = () => {};
      /** Remove the provider-withdrawal listener before aborting the current lookup, which can
       * trigger other synchronous cleanup. */
      function cancel() {
        detachProviderListener();
        activeRequest?.abort();
        activeRequest = undefined;
      }
      signal.addEventListener('abort', cancel, { once: true });
      return {
        cancel,
        /** Cancel the prior query before invoking the selected provider. Publish detached results
         * with their lifetime only if all three cancellation sources remain live. */
        async search(key, query, publish, failed) {
          cancel();
          const provider = providers.get(key);
          if (signal.aborted) {
            return;
          }
          if (!provider) {
            failed(Error('Provider unavailable'));
            return;
          }
          activeRequest = new AbortController();
          // Superseding a search, closing its scope or withdrawing its provider
          // expires this particular result, even if lookup ignores cancellation.
          const lifetime = AbortSignal.any([
            activeRequest.signal,
            signal,
            provider.lifetime.signal,
          ]);
          function withdrawn() {
            cancel();
            failed(Error('Lookup provider withdrawn'));
          }
          provider.lifetime.signal.addEventListener('abort', withdrawn, { once: true });
          detachProviderListener = () =>
            provider.lifetime.signal.removeEventListener('abort', withdrawn);
          try {
            const result = await provider.lookup(query, lifetime);
            if (!lifetime.aborted) {
              publish(structuredClone(result), lifetime);
            }
          } catch (e) {
            if (!lifetime.aborted) {
              failed(e);
            }
          }
        },
      };
    },
  };
}
