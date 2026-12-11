/** Coordinate independent deferred reactions in one host rendering environment.
 * Consumers own damage and dependencies. This service owns only pending calls,
 * their lifetimes and their order within a browser animation frame.
 *
 * Glossary
 * [Frame](../../ontology/glossary.md#term-animation-frame) — one requested presentation cadence.
 * [Occurrence](../../ontology/glossary.md#term-occurrence) — a mount with a cancellable share of the cadence.
 * [Publication](../../ontology/glossary.md#term-publication) — synchronous observation can enqueue later work.
 */
import { acquirePresentationStylesheet } from './presentation-styles.ts';

export type FramePhase = 'layout' | 'measure' | 'paint';
/* <site id="frame.phase-order" contributes="assertion:FramePhaseOrder"/> */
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

/* <site id="sdk.frame-scope" declares="concept:FrameScopeContract"/> */
export interface FrameScope {
  /** Coalesce this key in this phase and scope. The newest callback must consume
   * all outstanding damage its subscriber has accumulated. Closed scopes ignore offers. */
  enqueue<F extends () => unknown>(
    phase: FramePhase,
    key: object,
    callback: F & (Extract<ReturnType<F>, PromiseLike<unknown>> extends never ? unknown : never),
  ): void;
  /** Adopt one cleanup. The returned handle releases early and unlinks it. Late acquisitions
   * release immediately. Borrowed authorities must never be enrolled by their readers. */
  own(release: () => void): () => void;
  /** True after normal disposal or terminal failure. */
  readonly closed: boolean;
  /** Retire this component and its owned resources before invoking its isolated diagnostic. */
  fail(reason: unknown): void;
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
  /** Cumulative reactions which threw or returned a thenable. Diagnostic failures do not increment this count. */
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

/** A desktop host passes this capability to its independent view registries. Looking up
 * a phase costs a weak lookup. Only acquiring a mount scope creates the Window clock. */
export function createRenderingEnvironments() {
  const windows = new WeakMap<Window, ReturnType<typeof createFrameCoordinator>>();
  return {
    acquireStylesheet: acquirePresentationStylesheet,
    phase(view: Window) {
      return windows.get(view)?.phase() ?? 'idle';
    },
    scope(view: Window, failed: FailureReporter) {
      let environment = windows.get(view);
      if (!environment) {
        environment = createFrameCoordinator(browserFrameClock(view));
        windows.set(view, environment);
      }
      return environment.scope(failed);
    },
  };
}

/** Check a callback at its actual execution boundary, including an immediate Layout.
 * Read a foreign thenable's getter once. Attach terminal handlers after retiring the
 * component on this stack. JavaScript continuations can still use independently held APIs. */
export function requireSynchronousResult(value: unknown) {
  if (!value || (typeof value !== 'object' && typeof value !== 'function')) return;
  const then = Reflect.get(value, 'then');
  if (typeof then !== 'function') return;
  queueMicrotask(() => {
    try {
      Reflect.apply(then, value, [() => {}, () => {}]);
    } catch {
      /* The contract failure was reported synchronously. */
    }
  });
  throw Error('Presentation callbacks must complete synchronously');
}

/** Create one three-phase cadence for the supplied clock. Independent roots and
 * their children share phase queues. Starting a phase snapshots its eligible set;
 * newly scheduled same/earlier-phase entries wait for a future frame. */
/* <site id="frame.authority" implements="concept:FrameCoordinator"/> */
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
          /* <site id="frame.snapshot-phase" contributes="assertion:FramePhaseOrder assertion:FrameReentryEligibility"/> */
          const eligible = queues[current];
          /* <site id="frame.replace-queue" contributes="assertion:FrameReentryEligibility"/> */
          queues[current] = new Set();
          /* <site id="frame.run-eligible" contributes="assertion:FramePhaseOrder assertion:FrameReentryEligibility"/> */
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
  function makeScope(
    failed: FailureReporter,
    detach?: () => void,
  ): {
    /** Component capability exposed to its caller. */
    scope: FrameScope;
    /** Parent-only operation that cancels pending keys before collecting external release hooks. */
    revokeSubtree(retired: (() => void)[]): void;
  } {
    // A child contributes its revocation operation, which invokes no component code.
    const children = new Set<(retired: (() => void)[]) => void>();
    const pending = {
      layout: new Map<object, PendingReaction>(),
      measure: new Map<object, PendingReaction>(),
      paint: new Map<object, PendingReaction>(),
    };
    // Each registration has a distinct identity even for repeated cleanup functions.
    const releases = new Set<() => void>();
    let closed = false;
    function report(reason: unknown) {
      try {
        failed(reason);
      } catch {
        /* A diagnostic cannot interrupt a sibling. */
      }
    }
    function own(release: () => void) {
      let cleanup: (() => void) | undefined = release;
      function releaseOnce() {
        if (!cleanup) return;
        releases.delete(releaseOnce);
        const run = cleanup;
        cleanup = undefined;
        try {
          run();
        } catch (reason) {
          report(reason);
        }
      }
      releases.add(releaseOnce);
      if (closed) releaseOnce();
      return releaseOnce;
    }
    /** Revoke every descendant and queued key before the first component cleanup runs.
     * Children contribute their cleanup in postorder. A sibling's synchronous request
     * during cleanup therefore cannot revive work from the retiring subtree. */
    function revokeSubtree(retired: (() => void)[]) {
      if (closed) return;
      closed = true;

      for (const queue of Object.values(pending))
        for (const reaction of queue.values()) {
          work.reactionsCancelled++;
          reaction.finish(false);
        }
      detach?.();
      for (const revokeChild of children) revokeChild(retired);
      for (const release of [...releases].reverse()) retired.push(release);
    }
    function dispose() {
      if (closed) return;
      const retired: (() => void)[] = [];
      revokeSubtree(retired);
      updateFrameRequest();
      for (const release of retired) release();
    }
    function fail(reason: unknown) {
      if (closed) return;
      dispose();
      report(reason);
    }
    const scope: FrameScope = {
      own,
      fail,
      get closed() {
        return closed;
      },
      /* <site id="frame.enqueue" implements="concept:FrameSubmission"/> */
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
        /* <site id="frame.defer-counter" contributes="assertion:FrameReentryEligibility"/> */
        if (phase !== 'idle' && phases.indexOf(target) <= phases.indexOf(phase))
          work.deferredToNextCadence++;
        const local = pending[target];
        /* <site id="frame.coalesce" contributes="assertion:FrameCoalescing"/> */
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
              requireSynchronousResult(callback());
              return true;
            } catch (reason) {
              work.failedReactions++;
              fail(reason);
              return false;
            }
          },
        };
        local.set(key, reaction);
        /* <site id="frame.queue-offer" contributes="assertion:FrameReentryEligibility"/> */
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
      /* <site id="frame.reconcile-exact" implements="concept:ExactLayoutReconciliation" contributes="assertion:IdleLayoutException"/> */
      reconcileLayout(key) {
        const reaction = pending.layout.get(key);
        /* <site id="frame.reconcile-guard" checks="assertion:IdleLayoutException"/> */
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
        const child = makeScope(report, () => children.delete(child.revokeSubtree));
        if (closed) child.scope.dispose();
        else children.add(child.revokeSubtree);
        return child.scope;
      },
      dispose,
      phase: () => phase,
      work: () => Object.freeze({ ...work }),
    };
    return { scope, revokeSubtree };
  }
  function defaultFailure(reason: unknown) {
    console.error('Deferred presentation reaction failed', reason);
  }
  return {
    phase: () => phase,
    scope: (failed: FailureReporter = defaultFailure) => makeScope(failed).scope,
  };
}
