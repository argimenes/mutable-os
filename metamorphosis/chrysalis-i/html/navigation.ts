/**
 * Coordinate focus transfer within one mounted occurrence. The abstract solver supplies
 * approved ownership paths. The mount owns caret targets, activation gates, remembered
 * scalar gaps and one cancellable asynchronous traversal.
 *
 * Glossary
 * [Gate](../../ontology/glossary.md#term-gate) — occurrence callback that reveals a nominated child.
 * [Caret target](../../ontology/glossary.md#term-caret-target) — mounted participant that accepts focus.
 * [Path](../../ontology/glossary.md#term-path) — ordered Blocks from presentation root to destination.
 * [Remembered gap](../../ontology/glossary.md#term-remembered-gap) — Block-local scalar position associated with an owner revision.
 */
import type { NavigationIntent, Ref, BlockAddress, Topology } from '../sdk.ts';
import type { Destination, Resolution, navigationForTopology } from '../navigation.ts';

export interface VerticalCaretEntry {
  /** Destination line approached from the preceding or following Block. */ edge: 'start' | 'end';
  /** Preferred CSS-pixel x coordinate from the source Text surface’s left edge, retained across short lines. */ column: number;
}
export interface CaretTarget {
  /** Place a caret on the entry line of an activated occurrence using native shaped text. */
  focusVertical?(entry: VerticalCaretEntry): void;
  /** Place the caret at the Block start, end or a supplied Block-local scalar gap. */
  focus(position: 'start' | 'end' | number): void;
}
export type Activate<A extends BlockAddress = Ref> = (child: A, signal: AbortSignal) => void | Promise<void>;
/** Create one root-scoped focus broker. Register targets and activation gates as view children
 * mount; disposing the broker cancels pending activation and drops all remembered owner
 * revisions. */
export function mountNavigation<A extends BlockAddress = Ref>(
  graph: Topology<A>,
  solver: ReturnType<typeof navigationForTopology<A>>,
  surface: HTMLElement,
  failed: (reason: unknown) => void,
) {
  const encodeBlockReference = (ref: A) => JSON.stringify([ref.owner, ref.id]);
  const caretTargets = new Map<string, CaretTarget>();
  const activationGates = new Map<string, Activate<A>>();
  const rememberedCarets = new Map<
    string,
    {
      /** Descendant Block that supplied the most recent caret for this ancestor. */
      child: A;
      /** Block-local scalar gap to restore in the remembered descendant. */
      gap: number;
      /** Owner revision at capture. A different revision invalidates reuse. */
      revision: number;
    }
  >();

  let pendingTransfer: AbortController | undefined;
  let requestedPath: readonly A[] = [];
  function cancelPendingFocusTransfer() {
    requestedPath = [];
    pendingTransfer?.abort();
    pendingTransfer = undefined;
  }

  /** Remember a leaf caret under each ancestor so a container can re-enter its last
   * descendant if the owner revision still matches. */
  function rememberCaretForAncestors(ref: A, gap: number, revision: number) {
    for (let node: A | undefined = ref; node; node = graph.parent(node)?.parent) {
      rememberedCarets.set(encodeBlockReference(node), { child: ref, gap, revision });
    }
  }
  /** Activate each parent gate before looking up the final caret target. Recheck path
   * admission around asynchronous gates and suppress failures for cancelled requests. */
  async function activateAncestorsAndFocusTarget(
    result: Destination<A>,
    position: 'start' | 'end' | number,
    transferLifetime: AbortController,
    entry?: VerticalCaretEntry,
  ) {
    const { path } = result;
    try {
      for (let i = 0; i + 1 < path.length; i++) {
        if (transferLifetime.signal.aborted) {
          return;
        }
        const activate = activationGates.get(encodeBlockReference(path[i]));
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
      const target = caretTargets.get(encodeBlockReference(path.at(-1)!));
      if (!target) {
        throw Error('Navigation destination has no mounted focus provider');
      }
      // The resulting focusin is a consequence of this completed request.
      pendingTransfer = undefined;
      if (entry && target.focusVertical) target.focusVertical(entry);
      else target.focus(position);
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
  function applyNavigationResolution(
    result: Resolution<A>,
    position: 'start' | 'end' | number,
    entry?: VerticalCaretEntry,
  ) {
    cancelPendingFocusTransfer();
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
          cancelPendingFocusTransfer,
          {
            capture: true,
            signal: inputWatch.signal,
          },
        );
      }
      void activateAncestorsAndFocusTarget(result, position, transferLifetime, entry).finally(
        () => {
          stopWatching();
          transferLifetime.signal.removeEventListener('abort', stopWatching);
        },
      );
    }
    return result.kind !== 'delegate';
  }
  /** Register a single participant for this reference inside the mount. Its removal cancels a
   * pending transfer that traverses the reference. */
  function registerNavigationParticipant<T>(map: Map<string, T>, ref: A, value: T) {
    if (map.has(encodeBlockReference(ref))) {
      throw Error('Ambiguous navigation participant in this occurrence');
    }
    map.set(encodeBlockReference(ref), value);
    return () => {
      map.delete(encodeBlockReference(ref));
      if (pendingTransfer && requestedPath.some((r) => r.owner === ref.owner && r.id === ref.id)) {
        cancelPendingFocusTransfer();
      }
    };
  }
  return {
    cancel: cancelPendingFocusTransfer,
    rememberMountedRole: solver.rememberMountedRole,
    remember: rememberCaretForAncestors,
    target: (ref: A, target: CaretTarget) =>
      registerNavigationParticipant(caretTargets, ref, target),
    gate: (ref: A, activate: Activate<A>) =>
      registerNavigationParticipant(activationGates, ref, activate),
    move(ref: A, intent: NavigationIntent, gap: number, column?: number) {
      const vertical = intent.direction === 'up' || intent.direction === 'down';
      return applyNavigationResolution(
        solver.resolve(ref, intent),
        vertical ? gap : intent.advance ? 'start' : 'end',
        vertical && column !== undefined
          ? { edge: intent.advance ? 'start' : 'end', column }
          : undefined,
      );
    },
    /** Prefer a remembered descendant at the same revision if it still lies under this Block.
     * Otherwise request the declared first entry. */
    enter(ref: A, revision?: number, origin: A = ref) {
      const saved = rememberedCarets.get(encodeBlockReference(ref));
      if (saved && revision === saved.revision) {
        const rememberedDestination = solver.enter(saved.child, true, origin);
        if (
          rememberedDestination.kind === 'focus' &&
          rememberedDestination.path.some((r) => r.owner === ref.owner && r.id === ref.id)
        ) {
          return applyNavigationResolution(rememberedDestination, saved.gap);
        }
      }
      return applyNavigationResolution(solver.enter(ref, true, origin), 'start');
    },
    dispose() {
      cancelPendingFocusTransfer();
      rememberedCarets.clear();
      caretTargets.clear();
      activationGates.clear();
    },
  };
}
