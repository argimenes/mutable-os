import type { NavigationIntent, Ref, Topology } from '../sdk.ts';
import type { Destination, Resolution, navigatorFor } from '../navigation.ts';

export interface CaretTarget {
  focus(position: 'start' | 'end' | number): void;
}
export type Activate = (child: Ref, signal: AbortSignal) => void | Promise<void>;
export function mountNavigation(
  graph: Topology,
  solver: ReturnType<typeof navigatorFor>,
  surface: HTMLElement,
  failed: (reason: unknown) => void,
) {
  const key = (ref: Ref) => JSON.stringify([ref.owner, ref.id]);
  const targets = new Map<string, CaretTarget>(),
    gates = new Map<string, Activate>();
  const memory = new Map<string, { child: Ref; gap: number; revision: number }>();

  let pending: AbortController | undefined;
  let destination: readonly Ref[] = [];
  function cancel() {
    destination = [];
    pending?.abort();
    pending = undefined;
  }

  function remember(ref: Ref, gap: number, revision: number) {
    for (let node: Ref | undefined = ref; node; node = graph.parent(node)?.parent)
      memory.set(key(node), { child: ref, gap, revision });
  }
  async function transfer(
    result: Destination,
    position: 'start' | 'end' | number,
    ticket: AbortController,
  ) {
    const { path } = result;
    try {
      for (let i = 0; i + 1 < path.length; i++) {
        if (ticket.signal.aborted) return;
        const activate = gates.get(key(path[i]));
        if (activate) {
          if (!solver.current(result)) {
            ticket.abort();
            return;
          }
          await activate(path[i + 1], ticket.signal);
        }
      }
      if (ticket.signal.aborted) return;
      if (!solver.current(result)) {
        ticket.abort();
        return;
      }
      const target = targets.get(key(path.at(-1)!));
      if (!target) throw Error('Navigation destination has no mounted focus provider');
      // The resulting focusin is a consequence of this completed request.
      pending = undefined;
      target.focus(position);
    } catch (error) {
      if (!ticket.signal.aborted) failed(error);
    } finally {
      if (pending === ticket) pending = undefined;
    }
  }
  function request(result: Resolution, position: 'start' | 'end' | number) {
    cancel();
    if (result.kind === 'focus') {
      destination = result.path;
      pending = new AbortController();
      const ticket = pending;
      const watching = new AbortController();
      const stopWatching = () => watching.abort();
      ticket.signal.addEventListener('abort', stopWatching, { once: true });
      for (const event of ['pointerdown', 'keydown', 'focusin', 'compositionstart', 'beforeinput'])
        (surface.ownerDocument.defaultView ?? surface.ownerDocument).addEventListener(
          event,
          cancel,
          {
            capture: true,
            signal: watching.signal,
          },
        );
      void transfer(result, position, ticket).finally(() => {
        stopWatching();
        ticket.signal.removeEventListener('abort', stopWatching);
      });
    }
    return result.kind !== 'delegate';
  }
  function register<T>(map: Map<string, T>, ref: Ref, value: T) {
    if (map.has(key(ref))) throw Error('Ambiguous navigation participant in this occurrence');
    map.set(key(ref), value);
    return () => {
      map.delete(key(ref));
      if (pending && destination.some((r) => r.owner === ref.owner && r.id === ref.id)) cancel();
    };
  }
  return {
    cancel,
    remember,
    target: (ref: Ref, target: CaretTarget) => register(targets, ref, target),
    gate: (ref: Ref, activate: Activate) => register(gates, ref, activate),
    move(ref: Ref, intent: NavigationIntent, gap: number) {
      const vertical = intent.direction === 'up' || intent.direction === 'down';
      return request(
        solver.resolve(ref, intent),
        vertical ? gap : intent.advance ? 'start' : 'end',
      );
    },
    enter(ref: Ref, revision?: number, origin: Ref = ref) {
      const saved = memory.get(key(ref));
      if (saved && revision === saved.revision) {
        const dest = solver.enter(saved.child, true, origin);
        if (
          dest.kind === 'focus' &&
          dest.path.some((r) => r.owner === ref.owner && r.id === ref.id)
        )
          return request(dest, saved.gap);
      }
      return request(solver.enter(ref, true, origin), 'start');
    },
    dispose() {
      cancel();
      memory.clear();
      targets.clear();
      gates.clear();
    },
  };
}
