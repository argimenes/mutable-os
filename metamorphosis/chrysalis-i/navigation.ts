import type { NavigationIntent, Ref, Registry, Topology, VerticalTraversal } from './sdk.ts';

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
  // Grants are evaluated from this occurrence root, including the nominated Block.
  function eligiblePath(ref: Ref, origin: Ref) {
    if (ref.owner !== root.owner) return;
    const path = pathTo(ref);
    if (path?.every((member) => mayEnter(member, origin))) return path;
  }
  function context(ref: Ref, origin: Ref, verticalTraversal?: VerticalTraversal) {
    return {
      domain: ref,
      verticalTraversal,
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
    const def = registry.block(graph.type(ref));
    if (def.capabilities.includes('navigation.focus') || def.capabilities.includes('standoff.text'))
      return { kind: 'focus', path, origin };
    for (const next of def.navigation?.enter(context(ref, origin), advance) ?? []) {
      childOf(ref, next);
      if (!mayEnter(next, origin)) continue;
      const result = enter([...path, next], advance, origin);
      if (result) return result;
    }
  }
  return {
    current(destination: Destination): boolean {
      if (!destination.path.length || !eligiblePath(destination.origin, destination.origin))
        return false;
      const path = eligiblePath(destination.path.at(-1)!, destination.origin);
      return (
        !!path &&
        path.length === destination.path.length &&
        path.every((ref, i) => same(ref, destination.path[i]))
      );
    },
    enter(ref: Ref, advance = true, origin: Ref = root): Resolution {
      if (!eligiblePath(origin, origin)) return { kind: 'stop' };
      const path = eligiblePath(ref, origin);
      if (!path) return { kind: 'stop' };
      return enter(path, advance, origin) ?? { kind: 'stop' };
    },
    resolve(origin: Ref, intent: NavigationIntent): Resolution {
      const path = eligiblePath(origin, origin);
      if (!path) return { kind: 'stop' };
      // Only a vertical boundary request needs the enclosing domains' vertical policies.
      let traversal: VerticalTraversal = 'directional';
      const verticalDomains =
        intent.direction === 'up' || intent.direction === 'down'
          ? path.slice(0, -1).map((ref) => {
              const policy = registry.block(graph.type(ref)).navigation;
              traversal = policy?.verticalTraversal ?? traversal;
              return { policy, traversal };
            })
          : undefined;
      while (path.length > 1) {
        const child = path.pop()!,
          parent = path.at(-1)!;
        const domain = verticalDomains?.pop();
        const policy = domain ? domain.policy : registry.block(graph.type(parent)).navigation;
        if (!policy) continue;
        const step = policy.step(
          context(parent, origin, domain?.traversal),
          child,
          graph.parent(child)!.role,
          intent,
        );
        if (step === 'stop') return { kind: 'stop' };
        if (step === 'delegate') continue;
        for (const next of step) {
          childOf(parent, next);
          if (!mayEnter(next, origin)) continue;
          const dest = enter([...path, next], intent.advance, origin);
          if (dest) return dest;
        }
        return { kind: 'stop' };
      }
      return { kind: 'delegate' };
    },
  };
}
