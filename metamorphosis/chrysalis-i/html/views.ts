/**
 * Mount registered Block views as an occurrence tree. The runtime owns Blocks and ordered
 * roles. Each occurrence owns DOM, subscriptions, editor access and navigation
 * registrations until its parent releases it. Structural notifications update affected
 * role lists while preserving surviving mounted identities.
 *
 * Glossary
 * ViewPort — capabilities borrowed by one registered view.
 * Occurrence — one presentation of a semantic Block in a host surface.
 * Role — named relationship ordering the children to present.
 * Release phase — remove departed children before the mount phase adds their new occurrences.
 */
import type { MarkStyle } from './text-view.ts';
import { mountNavigation, type Activate, type CaretTarget } from './navigation.ts';
import type { navigatorFor } from '../navigation.ts';
import type {
  Editor,
  NavigationIntent,
  Ref,
  RelationshipChange,
  Runtime,
  Topology,
} from '../sdk.ts';

// The HTML host binds a registered type to its view. A view receives only its
// own surface, text capability (on request), role traversal and disposal.
export interface ViewPort {
  host: HTMLElement;
  occurrence: HTMLElement;
  readonly ref: Ref;
  settings(): Readonly<Record<string, unknown>>;
  targets(role: string): readonly Ref[];
  mountChild(role: string, child: Ref, host: HTMLElement): () => void;
  onStructure(receive: () => void): void;
  moveChild(role: string, child: Ref, index: number): void;
  navigation?: {
    move(intent: NavigationIntent, gap: number): boolean;
    /** Enter an immediate owned child using its registered entry policy. */
    enter(child: Ref): boolean;
    leave(advance: boolean): boolean;
    remember(gap: number): void;
    target(target: CaretTarget): void;
    gate(activate: Activate): void;
  };
  markStyles(): readonly MarkStyle[];
  invalidate(reason: unknown): void;
  children(role: string, host: HTMLElement): void;
  editor(): Editor;
  onClose(dispose: () => void): void;
}
type View = (port: ViewPort) => void;
/** Create a host-local registry of Block views and highlight styles. An optional solver
 * enables navigation for mounts with a topology provider. */
export function createViews(
  solver?: (graph: Topology, root: Ref) => ReturnType<typeof navigatorFor>,
  mountedBlock?: (host: HTMLElement, occurrence: HTMLElement, ref: Ref) => () => void,
) {
  const views = new Map<string, View>();
  const styles = new Map<string, MarkStyle>();
  return {
    /** Copy the annotation descriptor at installation so later provider mutations cannot change
     * the style applied to existing occurrences. */
    registerMark(style: MarkStyle) {
      if (styles.has(style.type.key)) {
        throw Error('duplicate mark style');
      }
      styles.set(
        style.type.key,
        Object.freeze({ ...style, type: Object.freeze({ ...style.type }) }),
      );
    },
    register(type: string, view: View) {
      if (views.has(type)) {
        throw Error('duplicate view');
      }
      views.set(type, view);
    },
    /** Mount a root reference into a supplied surface. Return a disposer. Failed installation
     * unwinds acquired resources; a later projection failure invalidates this surface. */
    mount(
      runtime: Pick<Runtime, 'editor' | 'targets' | 'type'> &
        Partial<Pick<Runtime, 'parent' | 'settings' | 'subscribeStructure'>> & {
          onClose?(dispose: () => void): () => void;
          readonly revision?: number;
          moveChild?(parent: Ref, role: string, child: Ref, index: number): void;
        },
      root: Ref,
      surface: HTMLElement,
    ) {
      let live = true;
      let staleNotice: HTMLElement | undefined;
      const cleanups = new Set<() => void>();
      if (solver && (!runtime.parent || !runtime.settings)) {
        throw Error('Navigation requires a topology provider');
      }
      const graph = runtime as Topology;
      const navigationSession =
        solver && mountNavigation(graph, solver(graph, root), surface, invalidateSurface);
      if (navigationSession) {
        cleanups.add(navigationSession.dispose);
      }

      /** Instantiate one view under its parent cleanup scope. An ancestor identity check rejects
       * recursive presentation while allowing independent occurrences elsewhere. */
      function mount(
        ref: Ref,
        host: HTMLElement,
        ancestors: ReadonlySet<string>,
        parentScope: Set<() => void>,
      ) {
        const key = JSON.stringify([ref.owner, ref.id]);
        if (ancestors.has(key)) {
          throw Error('recursive presentation');
        }
        const childAncestors = new Set(ancestors).add(key);
        const view = views.get(runtime.type(ref));
        if (!view) {
          throw Error('missing view: ' + runtime.type(ref));
        }
        const occurrenceCleanups = new Set<() => void>();
        let mounted = true;
        function requireMounted() {
          if (!live || !mounted) {
            throw Error('unmounted editor');
          }
        }
        function onClose(fn: () => void) {
          requireMounted();
          occurrenceCleanups.add(fn);
          return () => occurrenceCleanups.delete(fn);
        }
        /** Expire this occurrence before releasing child views and hooks. Remove its parent cleanup
         * entry so explicit unmount and parent disposal compose. */
        function unmount() {
          if (!mounted) {
            return;
          }
          mounted = false;
          parentScope.delete(unmount);
          release(occurrenceCleanups);
        }
        parentScope.add(unmount);
        if (mountedBlock) {
          onClose(mountedBlock(host, surface, ref));
        }
        let cachedEditor: Editor | undefined;
        const targets = (role: string) => {
          requireMounted();
          return runtime.targets(ref, role);
        };
        /** Allocate a child-labelled wrapper for an explicitly presented child. The caller receives
         * ownership of its detachment. */
        function attachChildWrapper(child: Ref, element: HTMLElement) {
          const wrapper = host.ownerDocument.createElement('div');
          wrapper.dataset.block = child.id;
          element.append(wrapper);
          const unmountChild = mount(child, wrapper, childAncestors, occurrenceCleanups);
          return () => {
            try {
              unmountChild();
            } finally {
              wrapper.remove();
            }
          };
        }
        // One subscription coordinates all role lists of this parent occurrence.
        // A move publishes both endpoints together, including the inverse during Undo.
        type RoleListener = (change: RelationshipChange) => void;
        let structure:
          | {
              roles: Map<string, Set<RoleListener>>;
              observers: Set<() => void>;
            }
          | undefined;
        /** Lazily subscribe once per parent occurrence. Notify listeners only for affected roles,
         * and run general observers after release-phase updates finish. */
        function structureListeners() {
          requireMounted();
          if (structure) {
            return structure;
          }
          const roles = new Map<string, Set<RoleListener>>();
          const observers = new Set<() => void>();
          structure = { roles, observers };
          if (runtime.subscribeStructure) {
            onClose(
              runtime.subscribeStructure(
                ref,
                /** Route a move by its two endpoint parents. An assembly already provides
                 * affected roles and an explicit release/mount phase. Running general
                 * observers after release would expose an incomplete DOM transition. */
                (change) => {
                  navigationSession?.cancel();
                  const affected = new Set<string>(change.phase ? change.roles : []);
                  if (!change.phase) {
                    for (const endpoint of [change.from, change.to]) {
                      if (endpoint.parent.owner === ref.owner && endpoint.parent.id === ref.id) {
                        affected.add(endpoint.role);
                      }
                    }
                  }
                  for (const role of affected) {
                    for (const update of roles.get(role) ?? []) {
                      update(change);
                    }
                  }
                  if (change.phase === 'release') {
                    return;
                  }
                  for (const fn of [...observers]) {
                    if (!live || !mounted) {
                      return;
                    }
                    fn();
                  }
                },
                invalidateSurface,
              ),
            );
          }
          return structure;
        }
        function subscribeRole(role: string, receive: RoleListener) {
          const { roles } = structureListeners();
          const listeners = roles.get(role) ?? new Set<RoleListener>();
          listeners.add(receive);
          roles.set(role, listeners);
          return () => listeners.delete(receive);
        }
        view({
          host,
          occurrence: surface,
          ref,
          targets,
          onStructure: (fn) => {
            structureListeners().observers.add(fn);
          },
          settings: () => {
            requireMounted();
            return runtime.settings?.(ref) ?? {};
          },
          navigation: navigationSession && {
            move(intent, gap) {
              requireMounted();
              return navigationSession.move(ref, intent, gap);
            },
            leave(advance) {
              requireMounted();
              return navigationSession.move(
                ref,
                { direction: advance ? 'right' : 'left', advance },
                0,
              );
            },
            enter(child) {
              requireMounted();
              const parent = child.owner === ref.owner && graph.parent(child)?.parent;
              if (!parent || parent.id !== ref.id || parent.owner !== ref.owner) {
                throw Error('Entry requires a direct child of the invoking Block');
              }
              return navigationSession.enter(child, runtime.revision, ref);
            },
            remember(gap) {
              requireMounted();
              navigationSession.remember(ref, gap, runtime.revision ?? -1);
            },
            gate(activate) {
              requireMounted();
              onClose(navigationSession.gate(ref, activate));
            },
            target(target) {
              requireMounted();
              onClose(navigationSession.target(ref, target));
            },
          },
          moveChild(role, child, index) {
            requireMounted();
            if (!runtime.moveChild) {
              throw Error('Structural editing unavailable');
            }
            runtime.moveChild(ref, role, child, index);
          },
          /** Validate the child is still in this role before creating a wrapper. Detach the
           * individual mount both on explicit release and on a later role change that removes
           * it. */
          mountChild(role, child, element) {
            if (!targets(role).some((r) => r.id === child.id && r.owner === child.owner)) {
              throw Error('Child outside declared role');
            }
            const releaseChild = attachChildWrapper(child, element);
            if (!runtime.subscribeStructure) {
              return releaseChild;
            }
            const forget = subscribeRole(role, (change) => {
              if (change.phase) {
                if (change.phase === 'release' && !targets(role).some((r) => r.id === child.id)) {
                  detach();
                }
              } else if (
                change.child.id === child.id &&
                change.child.owner === child.owner &&
                (change.to.role !== role ||
                  change.to.parent.id !== ref.id ||
                  change.to.parent.owner !== ref.owner)
              ) {
                detach();
              }
            });
            function detach() {
              forget();
              releaseChild();
            }
            return detach;
          },
          markStyles: () => [...styles.values()],
          invalidate: (reason) => {
            if (mounted) {
              invalidateSurface(reason);
            }
          },
          /** Create one occurrence-checked editor lazily. The runtime retains authoritative
           * text and history when this occurrence unmounts. */
          editor: () => {
            requireMounted();
            return (cachedEditor ??= editorForOccurrence(
              runtime.editor(ref),
              requireMounted,
              onClose,
              invalidateSurface,
              dispose,
            ));
          },
          onClose,
          /** Populate a role inside this element. A static runtime mounts once. A live runtime
           * reconciles wrappers by qualified child identity up to a role-specific sentinel and
           * subscribes only to this parent/role. */
          children(role, element) {
            // Keep the established stripped-down host contract for static I1 views.
            if (!runtime.subscribeStructure || !element.ownerDocument) {
              for (const child of targets(role)) {
                mount(child, element, childAncestors, occurrenceCleanups);
              }
              return;
            }
            const roleEnd = element.ownerDocument.createComment(role);
            element.append(roleEnd);
            const mountedChildren = new Map<string, { element: HTMLElement; off: () => void }>();
            /** Reconcile one role in its runtime order. Release departing children first; in the mount
             * phase reuse retained wrappers and insert missing ones backwards from the role-end
             * sentinel. */
            function reconcileRoleChildren(change?: RelationshipChange) {
              const children = targets(role);
              const next = new Set(children.map((r) => JSON.stringify([r.owner, r.id])));
              for (const [id, item] of mountedChildren) {
                if (!next.has(id)) {
                  item.off();
                  item.element.remove();
                  mountedChildren.delete(id);
                }
              }
              // Finish releasing moved children everywhere before creating new
              // occurrences. A retained child keeps its wrapper and local state.
              if (change?.phase === 'release') {
                return;
              }
              let before: ChildNode = roleEnd;
              for (const child of [...children].reverse()) {
                const identity = JSON.stringify([child.owner, child.id]);
                let item = mountedChildren.get(identity);
                if (!item) {
                  const wrapper = host.ownerDocument.createElement('div');
                  wrapper.dataset.block = child.id;
                  element.append(wrapper);
                  item = {
                    element: wrapper,
                    off: mount(child, wrapper, childAncestors, occurrenceCleanups),
                  };
                  mountedChildren.set(identity, item);
                }
                if (item.element.nextSibling !== before) {
                  // A connected move preserves native focus, IME and the Text node's selection.
                  if (
                    element.isConnected &&
                    'moveBefore' in element &&
                    typeof element.moveBefore === 'function'
                  ) {
                    element.moveBefore(item.element, before);
                  } else {
                    element.insertBefore(item.element, before);
                  }
                }
                before = item.element;
              }
            }
            reconcileRoleChildren();
            subscribeRole(role, reconcileRoleChildren);
          },
        });
        return unmount;
      }
      /** Unwind acquired resources in reverse order. Attempt all disposals and aggregate failures
       * after clearing the scope. */
      function release(occurrenceCleanups: Set<() => void>) {
        const failures: unknown[] = [];
        for (const fn of [...occurrenceCleanups].reverse()) {
          try {
            fn();
          } catch (reason) {
            failures.push(reason);
          }
        }
        occurrenceCleanups.clear();
        if (failures.length) {
          throw new AggregateError(failures, 'view disposal failed');
        }
      }
      /** A failed projection may be stale despite a committed Document revision. Dispose it and
       * show a recovery notice even if a cleanup fails. */
      function invalidateSurface(reason: unknown) {
        if (!live) {
          return;
        }
        try {
          dispose();
        } finally {
          const alert = surface.ownerDocument.createElement('p');
          alert.setAttribute('role', 'alert');
          alert.textContent = 'Editor view is stale. Reopen it to recover. ' + String(reason);
          staleNotice = alert;
          surface.replaceChildren(alert);
        }
      }
      /** Mark the whole mount expired before nested cleanup and DOM removal. A repeated
       * disposal also removes any stale-view notice left by a prior error. */
      function dispose() {
        if (!live) {
          staleNotice?.remove();
          staleNotice = undefined;
          return;
        }
        live = false;
        try {
          release(cleanups);
        } finally {
          surface.replaceChildren();
        }
      }
      try {
        if (runtime.onClose) {
          cleanups.add(runtime.onClose(dispose));
        }
        mount(root, surface, new Set(), cleanups);
      } catch (error) {
        dispose();
        throw error;
      }
      return dispose;
    },
  };
}

// A captured command or subscription expires with its originating view.
// Read methods expose immutable values from the resident owner.
function editorForOccurrence(
  editor: Editor,
  requireMounted: () => void,
  onClose: (cleanup: () => void) => () => void,
  invalidateSurface: (reason: unknown) => void,
  dispose: () => void,
): Editor {
  /** Run the provider failure hook and invalidate this surface even if the hook throws. */
  function onProjectionFailure(handler?: (reason: unknown) => void) {
    return (reason: unknown) => {
      try {
        handler?.(reason);
      } finally {
        invalidateSurface(reason);
      }
    };
  }
  /** A closed writer invalidates all access through this occurrence. Run the caller hook before
   * disposing, even when the hook throws. */
  function onOwnerClosed(handler?: () => void) {
    return () => {
      try {
        handler?.();
      } finally {
        dispose();
      }
    };
  }
  /** Attach a writer unsubscribe callback to this occurrence and allow the consumer to
   * release it early. */
  function trackSubscription(off: () => void) {
    const forget = onClose(off);
    return () => {
      forget();
      off();
    };
  }
  return Object.freeze<Editor>({
    target: editor.target,
    get publishing() {
      requireMounted();
      return editor.publishing;
    },
    get revision() {
      requireMounted();
      return editor.revision;
    },
    get dirty() {
      requireMounted();
      return editor.dirty;
    },
    get length() {
      requireMounted();
      return editor.length;
    },
    readRange(a, b) {
      requireMounted();
      return editor.readRange(a, b);
    },
    read() {
      requireMounted();
      return editor.read();
    },
    mark(id, revision) {
      requireMounted();
      return editor.mark(id, revision);
    },
    detail(delta, id) {
      requireMounted();
      return editor.detail(delta, id);
    },
    boundaries(at) {
      requireMounted();
      return editor.boundaries(at);
    },
    marks() {
      requireMounted();
      return editor.marks();
    },
    intersect(a, b) {
      requireMounted();
      return editor.intersect(a, b);
    },
    scalarAt(unit) {
      requireMounted();
      return editor.scalarAt(unit);
    },
    unitAt(gap) {
      requireMounted();
      return editor.unitAt(gap);
    },
    dispatch(cmd, base, origin) {
      requireMounted();
      return editor.dispatch(cmd, base, origin);
    },
    subscribe(fn, closed, fail) {
      requireMounted();
      return trackSubscription(
        editor.subscribe(fn, onOwnerClosed(closed), onProjectionFailure(fail)),
      );
    },
    subscribeOwner(field, fn, closed, fail) {
      requireMounted();
      return trackSubscription(
        editor.subscribeOwner(field, fn, onOwnerClosed(closed), onProjectionFailure(fail)),
      );
    },
  });
}
