/**
 * Resolve logical Block navigation against a live ownership graph independently of mounted
 * DOM. Registered policies nominate immediate children in priority order. The solver
 * checks grants along the complete path from this presentation root and returns a path the
 * host can revalidate before focusing.
 *
 * Glossary
 * [Domain](../ontology/glossary.md#term-domain) — Block whose navigation policy is deciding a step.
 * [Origin](../ontology/glossary.md#term-origin) — Block that initiated the intent.
 * [Scope](../ontology/glossary.md#term-presentation-root) — root of this presentation.
 * [Entry](../ontology/glossary.md#term-entry) — descending a policy-nominated child path.
 * [Delegate](../ontology/glossary.md#term-delegate) — request an enclosing decision.
 * [Advance](../ontology/glossary.md#term-advance) — move in logical reading order.
 */
import type { NavigationIntent, Ref, BlockAddress, InstalledVocabulary, Topology, VerticalTraversal } from './sdk.ts';

/** A successful path includes the occurrence root and terminal focusable Block. Retain the
 * invocation origin for rechecking grants after asynchronous activation. */
export type Destination<A extends BlockAddress = Ref> = {
  /** Focus identifies a resolved destination requiring activation before a caret can be positioned. */
  kind: 'focus';
  /** Ordered ownership references from the occurrence root through the target, revalidated before focus. */
  path: readonly A[];
  /** Block from which the navigation request started and whose entry permissions apply. */
  origin: A;
};
export type Resolution<A extends BlockAddress = Ref> =
  | Destination<A>
  | {
      /** Stop claims this boundary without moving focus. Delegate lets the caller try an enclosing or native action. */
      kind: 'stop' | 'delegate';
    };
const sameBlock = (a: BlockAddress, b: BlockAddress) => a.owner === null ? a === b : a.owner === b.owner && a.id === b.id;

// Resolve through declared policies over live ownership, including unmounted branches.
// The path is relative to one presentation root. Providers may only nominate direct children.
/** Create a navigation resolver for one presentation root. It nominates permitted focus paths without mounting children, moving a DOM caret or changing ownership. */
export function navigatorFor(
  registry: InstalledVocabulary,
  graph: Topology,
  root: Ref,
  mayEnter?: (candidate: Ref, origin: Ref) => boolean,
) {
  return navigationForTopology(registry, graph, root, mayEnter);
}

/** Traverse the actual address type supplied by one admitted topology.
 * Independent callers prove each nominated address against their issuer. */
export function navigationForTopology<A extends BlockAddress>(
  registry: InstalledVocabulary,
  graph: Topology<A>,
  root: A,
  mayEnter: (candidate: A, origin: A) => boolean = () => true,
) {
  // Only a mounted role publishes this directory. Acquiring the view or receiving a
  // structural change already reads its ordered children. Reuse that image for
  // borrowed traversal instead of rebuilding every sibling on a boundary arrow.
  type MountedRole = {
    /** Borrowed role snapshot in the owner’s declared order until structural reconciliation. */
    children: readonly A[];
    /** Owner/Block identity to zero-based index in that same snapshot for the navigation solver. */
    ordinals: ReadonlyMap<string, number>;
  };
  const mountedRoles = new Map<string, MountedRole>();
  const roleKey = (parent: A, role: string) => JSON.stringify([parent.owner, parent.id, role]);
  /** Read successive siblings lazily while the navigator tests their entry policies.
   * A role without a mounted index uses the provider's existing headless fallback. */
  function following(parent: A, role: string, child: A, advance: boolean) {
    const mounted = mountedRoles.get(roleKey(parent, role));
    const index = mounted?.ordinals.get(JSON.stringify([child.owner, child.id]));
    if (!mounted || index === undefined) return;
    const step = advance ? 1 : -1;
    return (function* () {
      for (let i = index + step; i >= 0 && i < mounted.children.length; i += step)
        yield mounted.children[i];
    })();
  }
  /** Walk ownership from a candidate back to the occurrence root. A different tree yields no
   * path. */
  function findOwnedPathFromRoot(ref: A) {
    const path = [ref];
    while (!sameBlock(path[0], root)) {
      const edge = graph.parent(path[0]);
      if (!edge) {
        return;
      }
      path.unshift(edge.parent);
    }
    return path;
  }
  // Grants are evaluated from this occurrence root, including the nominated Block.
  function findPermittedPathFromRoot(ref: A, origin: A) {
    if (ref.owner !== root.owner) {
      return;
    }
    const path = findOwnedPathFromRoot(ref);
    if (path?.every((member) => mayEnter(member, origin))) {
      return path;
    }
  }
  /** Provide a navigation policy the origin and occurrence root, this domain’s settings and
   * role-scoped child traversal. Only vertical movement needs an inherited vertical policy. */
  function createNavigationPolicyContext(
    ref: A,
    origin: A,
    verticalTraversal?: VerticalTraversal,
  ) {
    return {
      domain: ref,
      verticalTraversal,
      origin,
      scope: root,
      children: (role: string) => graph.targets(ref, role),
      following: (role: string, child: A, advance: boolean) =>
        following(ref, role, child, advance),
      settings: graph.settings(ref),
    };
  }
  /** Reject a policy provider that attempts to nominate a Block outside the current parent’s
   * immediate children. */
  function requireDirectChild(parent: A, child: A) {
    const position = graph.parent(child);
    if (!position || !sameBlock(position.parent, parent)) {
      throw Error('navigation nominated a non-child');
    }
  }
  /** Descend the ordered policy nominations until a permitted focus/text target is reached.
   * Each branch receives its own path; exhaustion leaves the caller free to try another
   * candidate. */
  function findFocusableDescendant(
    path: A[],
    advance: boolean,
    origin: A,
  ): Destination<A> | undefined {
    const ref = path.at(-1)!;
    const blockDefinition = registry.block(graph.type(ref));
    if (
      blockDefinition.capabilities.includes('navigation.focus') ||
      blockDefinition.capabilities.includes('standoff.text')
    ) {
      return { kind: 'focus', path, origin };
    }
    for (const next of blockDefinition.navigation?.enter(
      createNavigationPolicyContext(ref, origin),
      advance,
    ) ?? []) {
      requireDirectChild(ref, next);
      if (!mayEnter(next, origin)) {
        continue;
      }
      const result = findFocusableDescendant([...path, next], advance, origin);
      if (result) {
        return result;
      }
    }
  }
  return {
    /** Replace a role order at view reconciliation. Its release removes only this
     * image, including when a different occurrence has already replaced its index. */
    rememberMountedRole(
      parent: A,
      role: string,
      children: readonly A[],
      ordinals: ReadonlyMap<string, number>,
    ) {
      const key = roleKey(parent, role),
        image = { children, ordinals };
      mountedRoles.set(key, image);
      return () => {
        if (mountedRoles.get(key) === image) mountedRoles.delete(key);
      };
    },
    /** Recompute the permitted live path from its origin and compare every step. Moved,
     * detached or denied destinations cannot complete a stale transfer. */
    current(destination: Destination<A>): boolean {
      if (
        !destination.path.length ||
        !findPermittedPathFromRoot(destination.origin, destination.origin)
      ) {
        return false;
      }
      const path = findPermittedPathFromRoot(destination.path.at(-1)!, destination.origin);
      return (
        !!path &&
        path.length === destination.path.length &&
        path.every((ref, i) => sameBlock(ref, destination.path[i]))
      );
    },
    /** Resolve a direct entry request to a permitted focus path. Failure to admit either origin
     * or destination consumes the request at this boundary. */
    enter(ref: A, advance = true, origin: A = root): Resolution<A> {
      if (!findPermittedPathFromRoot(origin, origin)) {
        return { kind: 'stop' };
      }
      const path = findPermittedPathFromRoot(ref, origin);
      if (!path) {
        return { kind: 'stop' };
      }
      return findFocusableDescendant(path, advance, origin) ?? { kind: 'stop' };
    },
    /** At a native text boundary, climb from the origin through enclosing policies. A stop
     * consumes the intent, delegation asks the next ancestor, and a nominated child descends
     * through entry policy. */
    resolve(origin: A, intent: NavigationIntent): Resolution<A> {
      const path = findPermittedPathFromRoot(origin, origin);
      if (!path) {
        return { kind: 'stop' };
      }
      // Only a vertical boundary request needs the enclosing domains' vertical policies.
      let verticalTraversal: VerticalTraversal = 'directional';
      const verticalDomains =
        intent.direction === 'up' || intent.direction === 'down'
          ? path.slice(0, -1).map((ref) => {
              const policy = registry.block(graph.type(ref)).navigation;
              verticalTraversal = policy?.verticalTraversal ?? verticalTraversal;
              return { policy, traversal: verticalTraversal };
            })
          : undefined;
      while (path.length > 1) {
        const child = path.pop()!;
        const parent = path.at(-1)!;
        const domain = verticalDomains?.pop();
        const policy = domain ? domain.policy : registry.block(graph.type(parent)).navigation;
        if (!policy) {
          continue;
        }
        const step = policy.step(
          createNavigationPolicyContext(parent, origin, domain?.traversal),
          child,
          graph.parent(child)!.role,
          intent,
        );
        if (step === 'stop') {
          return { kind: 'stop' };
        }
        if (step === 'delegate') {
          continue;
        }
        for (const next of step) {
          requireDirectChild(parent, next);
          if (!mayEnter(next, origin)) {
            continue;
          }
          const destination = findFocusableDescendant([...path, next], intent.advance, origin);
          if (destination) {
            return destination;
          }
        }
        return { kind: 'stop' };
      }
      return { kind: 'delegate' };
    },
  };
}
