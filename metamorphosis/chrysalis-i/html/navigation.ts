/**
 * Coordinate focus transfer within one mounted occurrence. The abstract solver supplies
 * approved ownership paths. The mount owns caret targets, activation gates, remembered
 * scalar gaps and one cancellable asynchronous traversal.
 *
 * Glossary
 * Gate — occurrence callback that reveals a nominated child.
 * Caret target — mounted participant that accepts focus.
 * Path — ordered Blocks from presentation root to destination.
 * Remembered gap — Block-local scalar position associated with an owner revision.
 */
import type { NavigationIntent, Ref, Topology } from '../sdk.ts';
import type { Destination, Resolution, navigatorFor } from '../navigation.ts';

export interface CaretTarget {
  focus(position: 'start' | 'end' | number): void;
}
export type Activate = (child: Ref, signal: AbortSignal) => void | Promise<void>;
/** Create one root-scoped focus broker. Register targets and activation gates as view children
 * mount; disposing the broker cancels pending activation and drops all remembered owner
 * revisions. */
export function mountNavigation(
  graph: Topology,
  solver: ReturnType<typeof navigatorFor>,
  surface: HTMLElement,
  failed: (reason: unknown) => void,
) {
  const refKey = (ref: Ref) => JSON.stringify([ref.owner, ref.id]);
  const caretTargets = new Map<string, CaretTarget>();
  const activationGates = new Map<string, Activate>();
  const rememberedCarets = new Map<string, { child: Ref; gap: number; revision: number }>();

  let pendingTransfer: AbortController | undefined;
  let requestedPath: readonly Ref[] = [];
  function cancel() {
    requestedPath = [];
    pendingTransfer?.abort();
    pendingTransfer = undefined;
  }

  /** Remember a leaf caret under each ancestor so a container can re-enter its last
   * descendant if the owner revision still matches. */
  function remember(ref: Ref, gap: number, revision: number) {
    for (let node: Ref | undefined = ref; node; node = graph.parent(node)?.parent) {
      rememberedCarets.set(refKey(node), { child: ref, gap, revision });
    }
  }
  /** Activate each parent gate before looking up the final caret target. Recheck path
   * admission around asynchronous gates and suppress failures for cancelled requests. */
  async function activatePath(
    result: Destination,
    position: 'start' | 'end' | number,
    transferLifetime: AbortController,
  ) {
    const { path } = result;
    try {
      for (let i = 0; i + 1 < path.length; i++) {
        if (transferLifetime.signal.aborted) {
          return;
        }
        const activate = activationGates.get(refKey(path[i]));
        if (activate) {
          if (!solver.current(result)) {
            transferLifetime.abort();
            return;
          }
          await activate(path[i + 1], transferLifetime.signal);
        }
      }
      if (transferLifetime.signal.aborted) {
        return;
      }
      if (!solver.current(result)) {
        transferLifetime.abort();
        return;
      }
      const target = caretTargets.get(refKey(path.at(-1)!));
      if (!target) {
        throw Error('Navigation destination has no mounted focus provider');
      }
      // The resulting focusin is a consequence of this completed request.
      pendingTransfer = undefined;
      target.focus(position);
    } catch (error) {
      if (!transferLifetime.signal.aborted) {
        failed(error);
      }
    } finally {
      if (pendingTransfer === transferLifetime) {
        pendingTransfer = undefined;
      }
    }
  }
  /** Cancel prior focus work. A focus path watches user input until completion, a stop
   * consumes the boundary intent, and delegation leaves the event to the caller. */
  function requestFocus(result: Resolution, position: 'start' | 'end' | number) {
    cancel();
    if (result.kind === 'focus') {
      requestedPath = result.path;
      pendingTransfer = new AbortController();
      const transferLifetime = pendingTransfer;
      const inputWatch = new AbortController();
      const stopWatching = () => inputWatch.abort();
      transferLifetime.signal.addEventListener('abort', stopWatching, { once: true });
      for (const event of [
        'pointerdown',
        'keydown',
        'focusin',
        'compositionstart',
        'beforeinput',
      ]) {
        (surface.ownerDocument.defaultView ?? surface.ownerDocument).addEventListener(
          event,
          cancel,
          {
            capture: true,
            signal: inputWatch.signal,
          },
        );
      }
      void activatePath(result, position, transferLifetime).finally(() => {
        stopWatching();
        transferLifetime.signal.removeEventListener('abort', stopWatching);
      });
    }
    return result.kind !== 'delegate';
  }
  /** Register a single participant for this reference inside the mount. Its removal cancels a
   * pending transfer that traverses the reference. */
  function register<T>(map: Map<string, T>, ref: Ref, value: T) {
    if (map.has(refKey(ref))) {
      throw Error('Ambiguous navigation participant in this occurrence');
    }
    map.set(refKey(ref), value);
    return () => {
      map.delete(refKey(ref));
      if (pendingTransfer && requestedPath.some((r) => r.owner === ref.owner && r.id === ref.id)) {
        cancel();
      }
    };
  }
  return {
    cancel,
    remember,
    target: (ref: Ref, target: CaretTarget) => register(caretTargets, ref, target),
    gate: (ref: Ref, activate: Activate) => register(activationGates, ref, activate),
    move(ref: Ref, intent: NavigationIntent, gap: number) {
      const vertical = intent.direction === 'up' || intent.direction === 'down';
      return requestFocus(
        solver.resolve(ref, intent),
        vertical ? gap : intent.advance ? 'start' : 'end',
      );
    },
    /** Prefer a remembered descendant at the same revision if it still lies under this Block.
     * Otherwise request the declared first entry. */
    enter(ref: Ref, revision?: number, origin: Ref = ref) {
      const saved = rememberedCarets.get(refKey(ref));
      if (saved && revision === saved.revision) {
        const rememberedDestination = solver.enter(saved.child, true, origin);
        if (
          rememberedDestination.kind === 'focus' &&
          rememberedDestination.path.some((r) => r.owner === ref.owner && r.id === ref.id)
        ) {
          return requestFocus(rememberedDestination, saved.gap);
        }
      }
      return requestFocus(solver.enter(ref, true, origin), 'start');
    },
    dispose() {
      cancel();
      rememberedCarets.clear();
      caretTargets.clear();
      activationGates.clear();
    },
  };
}
