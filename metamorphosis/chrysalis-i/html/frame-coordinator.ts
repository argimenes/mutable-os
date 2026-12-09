/** Coordinate independent deferred reactions in one host rendering environment.
 * Consumers own damage and dependencies. This service owns only pending calls,
 * their lifetimes and their order within a browser animation frame.
 *
 * Glossary
 * [Frame](../../ontology/glossary.md#term-animation-frame) — one requested presentation cadence.
 * [Occurrence](../../ontology/glossary.md#term-occurrence) — a mount with a cancellable share of the cadence.
 * [Publication](../../ontology/glossary.md#term-publication) — synchronous observation can enqueue later work.
 */
export type FramePhase = 'layout' | 'measure' | 'paint';
const phases = ['layout', 'measure', 'paint'] as const;
type FailureReporter = (reason: unknown) => void;

export interface FrameClock {
  /** Request one future callback and return its cancellation handle. */
  request(callback: () => void): number;
  /** Cancel a request from this clock before delivery. */
  cancel(handle: number): void;
}
/** Select a matched request/cancellation pair. DOM test hosts without a native
 * frame clock can supply the ambient pair or fall back to a one-shot timer. */
export function browserFrameClock(view: Window): FrameClock {
  if (
    typeof view.requestAnimationFrame === 'function' &&
    typeof view.cancelAnimationFrame === 'function'
  ) {
    return {
      request: (cb) => view.requestAnimationFrame(cb),
      cancel: (id) => view.cancelAnimationFrame(id),
    };
  }
  if (
    typeof globalThis.requestAnimationFrame === 'function' &&
    typeof globalThis.cancelAnimationFrame === 'function'
  ) {
    return {
      request: (cb) => globalThis.requestAnimationFrame(cb),
      cancel: (id) => globalThis.cancelAnimationFrame(id),
    };
  }
  return { request: (cb) => view.setTimeout(cb, 16), cancel: (id) => view.clearTimeout(id) };
}

export interface FrameScope {
  /** Coalesce this key in this phase and scope. The newest callback must consume
   * all outstanding damage its subscriber has accumulated. Closed scopes ignore offers. */
  enqueue(phase: FramePhase, key: object, callback: () => void): void;
  /** Withdraw just this key in this phase, even if captured for an imminent turn. */
  cancel(phase: FramePhase, key: object): void;
  /** While idle, apply only this scope's pending layout key for an exact native
   * query. True means that operation completed successfully. */
  reconcileLayout(key: object): boolean;
  /** Acquire an independent child lifetime. A failing reaction cancels that child
   * and its descendants before reporting through its supplied diagnostic. */
  reactions(failed?: FailureReporter): FrameScope;
  /** Cancel this scope and its descendants. Repeated disposal is harmless. */
  dispose(): void;
  /** Current shared phase. A forced exact layout is also reported as layout. */
  phase(): FramePhase | 'idle';
  /** Read shared environment counters without executing any queued reaction. */
  work(): Readonly<FrameWork>;
}
interface FrameWork {
  /** Cumulative accepted enqueue calls on live scopes. */
  reactionsSubmitted: number;
  /** Cumulative offers replacing a pending scope/phase/key. */
  reactionsCoalesced: number;
  /** Cumulative callback entries including exact reconciliations and failures. */
  reactionsExecuted: number;
  /** Cumulative pending keys withdrawn by cancel or disposal, excluding replacements. */
  reactionsCancelled: number;
  /** Cumulative future browser callbacks requested, including later cancellations. */
  framesScheduled: number;
  /** Cumulative live frame callbacks entered, excluding cancelled arrivals. */
  framesFlushed: number;
  /** Cumulative entered layout callbacks, including synchronous exact reconciliation. */
  layoutOperations: number;
  /** Cumulative entered measure callbacks, independent of the number of native reads. */
  measureOperations: number;
  /** Cumulative entered paint callbacks, independent of the number of DOM writes. */
  paintOperations: number;
  /** Cumulative offers made to the current or an earlier phase during execution. */
  deferredToNextCadence: number;
  /** Cumulative pending layout keys executed on an immediate exact request. */
  synchronousReconciliations: number;
  /** Cumulative callbacks which threw. Diagnostic failures do not increment this count. */
  failedReactions: number;
  /** Current eligible keys, including captured callbacks awaiting their turn. */
  pending: number;
}
interface PendingReaction {
  /** True until withdrawn, superseded or entered, including during a captured phase. */
  eligible: boolean;
  /** Drop the scope's index entry and either execute or withdraw this one key. */
  finish(execute: boolean): boolean;
}
const freshQueues = () => ({
  layout: new Set<PendingReaction>(),
  measure: new Set<PendingReaction>(),
  paint: new Set<PendingReaction>(),
});

/** Create one three-phase cadence for the supplied clock. Independent roots and
 * their children share phase queues. Starting a phase snapshots its eligible set;
 * newly scheduled same/earlier-phase entries wait for a future frame. */
export function createFrameCoordinator(clock: FrameClock) {
  const queues = freshQueues();
  const work: FrameWork = {
    reactionsSubmitted: 0,
    reactionsCoalesced: 0,
    reactionsExecuted: 0,
    reactionsCancelled: 0,
    framesScheduled: 0,
    framesFlushed: 0,
    layoutOperations: 0,
    measureOperations: 0,
    paintOperations: 0,
    deferredToNextCadence: 0,
    synchronousReconciliations: 0,
    failedReactions: 0,
    pending: 0,
  };
  let phase: FramePhase | 'idle' = 'idle';
  let handle: number | undefined;
  let epoch = 0;
  /** Keep exactly one live browser request if eligible work remains. A stale
   * host callback cannot enter even when the host delivers it after cancellation. */
  function updateFrameRequest() {
    if (phase !== 'idle') return;
    if (!work.pending) {
      if (handle !== undefined) {
        clock.cancel(handle);
        handle = undefined;
        epoch++;
      }
      return;
    }
    if (handle !== undefined) return;
    const scheduled = ++epoch;
    work.framesScheduled++;
    handle = clock.request(() => {
      if (scheduled !== epoch || handle === undefined) return;
      handle = undefined;
      work.framesFlushed++;
      try {
        for (const current of phases) {
          phase = current;
          const eligible = queues[current];
          queues[current] = new Set();
          for (const reaction of eligible) if (reaction.eligible) reaction.finish(true);
        }
      } finally {
        phase = 'idle';
        updateFrameRequest();
      }
    });
  }
  /** Give each subscriber a private key namespace and a terminal lifetime.
   * The parent retains only live children, and pending callbacks are unlinked on retirement. */
  function makeScope(failed: FailureReporter, detach?: () => void): FrameScope {
    const children = new Set<FrameScope>();
    const pending = {
      layout: new Map<object, PendingReaction>(),
      measure: new Map<object, PendingReaction>(),
      paint: new Map<object, PendingReaction>(),
    };
    let closed = false;
    function dispose() {
      if (closed) return;
      closed = true;
      for (const child of children) child.dispose();
      for (const queue of Object.values(pending))
        for (const reaction of queue.values()) {
          work.reactionsCancelled++;
          reaction.finish(false);
        }
      detach?.();
      updateFrameRequest();
    }
    const scope: FrameScope = {
      enqueue(target, key, callback) {
        if (closed) return;
        if (
          !phases.includes(target) ||
          (typeof key !== 'object' && typeof key !== 'function') ||
          key === null ||
          typeof callback !== 'function'
        )
          throw Error('Expected a frame phase, an identity key and a reaction');
        work.reactionsSubmitted++;
        if (phase !== 'idle' && phases.indexOf(target) <= phases.indexOf(phase))
          work.deferredToNextCadence++;
        const local = pending[target];
        const previous = local.get(key);
        if (previous) {
          work.reactionsCoalesced++;
          previous.finish(false);
        }
        const reaction: PendingReaction = {
          eligible: true,
          finish(execute) {
            if (!reaction.eligible) return false;
            reaction.eligible = false;
            local.delete(key);
            queues[target].delete(reaction);
            work.pending--;
            if (!execute) return false;
            work.reactionsExecuted++;
            if (target === 'layout') work.layoutOperations++;
            else if (target === 'measure') work.measureOperations++;
            else work.paintOperations++;
            try {
              callback();
              return true;
            } catch (reason) {
              work.failedReactions++;
              dispose();
              try {
                failed(reason);
              } catch {
                /* Diagnostics cannot interrupt an unrelated scope. */
              }
              return false;
            }
          },
        };
        local.set(key, reaction);
        queues[target].add(reaction);
        work.pending++;
        updateFrameRequest();
      },
      cancel(target, key) {
        const reaction = pending[target].get(key);
        if (reaction) {
          work.reactionsCancelled++;
          reaction.finish(false);
          updateFrameRequest();
        }
      },
      reconcileLayout(key) {
        const reaction = pending.layout.get(key);
        if (phase !== 'idle' || !reaction) return false;
        work.synchronousReconciliations++;
        phase = 'layout';
        try {
          return reaction.finish(true);
        } finally {
          phase = 'idle';
          updateFrameRequest();
        }
      },
      reactions(report = defaultFailure) {
        const child = makeScope(report, () => children.delete(child));
        if (closed) child.dispose();
        else children.add(child);
        return child;
      },
      dispose,
      phase: () => phase,
      work: () => Object.freeze({ ...work }),
    };
    return scope;
  }
  function defaultFailure(reason: unknown) {
    console.error('Deferred presentation reaction failed', reason);
  }
  return {
    phase: () => phase,
    scope: (failed: FailureReporter = defaultFailure) => makeScope(failed),
  };
}
