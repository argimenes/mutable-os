import type { NavigationIntent, Ref, Registry, Topology } from './sdk.ts';

export type Destination = { kind: 'focus'; path: readonly Ref[]; origin: Ref };
export type Resolution = Destination | { kind: 'stop' | 'delegate' };
const same = (a: Ref, b: Ref) => a.owner === b.owner && a.id === b.id;

// Resolve through declared policies over live ownership, including unmounted branches.
// The path is relative to one presentation root. Providers may only nominate direct children.
export function navigatorFor(
  registry: Registry,
  graph: Topology,
  root: Ref,
  mayEnter: (candidate: Ref, origin: Ref) => boolean = () => true,
) {
  function pathTo(ref: Ref) {
    const path = [ref];
    while (!same(path[0], root)) {
      const edge = graph.parent(path[0]);
      if (!edge) return;
      path.unshift(edge.parent);
    }
    return path;
  }
  function context(ref: Ref, origin: Ref) {
    return {
      domain: ref,
      origin,
      scope: root,
      children: (role: string) => graph.targets(ref, role),
      settings: graph.settings(ref),
    };
  }
  function childOf(parent: Ref, child: Ref) {
    const position = graph.parent(child);
    if (!position || !same(position.parent, parent))
      throw Error('navigation nominated a non-child');
  }
  function enter(path: Ref[], advance: boolean, origin: Ref): Destination | undefined {
    const ref = path.at(-1)!;
    if (!mayEnter(ref, origin)) return;
    const def = registry.block(graph.type(ref));
    if (def.capabilities.includes('navigation.focus') || def.capabilities.includes('standoff.text'))
      return { kind: 'focus', path, origin };
    for (const next of def.navigation?.enter(context(ref, origin), advance) ?? []) {
      childOf(ref, next);
      const result = enter([...path, next], advance, origin);
      if (result) return result;
    }
  }
  return {
    current(destination: Destination): boolean {
      const path = pathTo(destination.path.at(-1)!);
      return (
        !!path &&
        path.length === destination.path.length &&
        path.every((ref, i) => same(ref, destination.path[i]) && mayEnter(ref, destination.origin))
      );
    },
    enter(ref: Ref, advance = true, origin: Ref = root): Resolution {
      const path = pathTo(ref);
      if (!path || !path.slice(0, -1).every((r) => mayEnter(r, origin))) return { kind: 'stop' };
      return enter(path, advance, origin) ?? { kind: 'stop' };
    },
    resolve(origin: Ref, intent: NavigationIntent): Resolution {
      const path = pathTo(origin);
      if (!path) return { kind: 'stop' };
      while (path.length > 1) {
        const child = path.pop()!,
          parent = path.at(-1)!;
        const policy = registry.block(graph.type(parent)).navigation;
        if (!policy) continue;
        const step = policy.step(context(parent, origin), child, graph.parent(child)!.role, intent);
        if (step === 'stop') return { kind: 'stop' };
        if (step === 'delegate') continue;
        for (const next of step) {
          childOf(parent, next);
          const dest = enter([...path, next], intent.advance, origin);
          if (dest) return dest;
        }
        return { kind: 'stop' };
      }
      return { kind: 'delegate' };
    },
  };
}
