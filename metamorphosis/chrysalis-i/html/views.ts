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
export function createViews(
  solver?: (graph: Topology, root: Ref) => ReturnType<typeof navigatorFor>,
  mountedBlock?: (host: HTMLElement, occurrence: HTMLElement, ref: Ref) => () => void,
) {
  const views = new Map<string, View>();
  const styles = new Map<string, MarkStyle>();
  return {
    registerMark(style: MarkStyle) {
      if (styles.has(style.type.key)) throw Error('duplicate mark style');
      styles.set(
        style.type.key,
        Object.freeze({ ...style, type: Object.freeze({ ...style.type }) }),
      );
    },
    register(type: string, view: View) {
      if (views.has(type)) throw Error('duplicate view');
      views.set(type, view);
    },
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
      if (solver && (!runtime.parent || !runtime.settings))
        throw Error('Navigation requires a topology provider');
      const graph = runtime as Topology;
      const nav = solver && mountNavigation(graph, solver(graph, root), surface, invalidate);
      if (nav) cleanups.add(nav.dispose);

      function mount(
        ref: Ref,
        host: HTMLElement,
        ancestors: ReadonlySet<string>,
        parentScope: Set<() => void>,
      ) {
        const key = JSON.stringify([ref.owner, ref.id]);
        if (ancestors.has(key)) throw Error('recursive presentation');
        const lineage = new Set(ancestors).add(key);
        const view = views.get(runtime.type(ref));
        if (!view) throw Error('missing view: ' + runtime.type(ref));
        const scope = new Set<() => void>();
        let mounted = true;
        function check() {
          if (!live || !mounted) throw Error('unmounted editor');
        }
        function onClose(fn: () => void) {
          check();
          scope.add(fn);
          return () => scope.delete(fn);
        }
        function unmount() {
          if (!mounted) return;
          mounted = false;
          parentScope.delete(unmount);
          release(scope);
        }
        parentScope.add(unmount);
        if (mountedBlock) onClose(mountedBlock(host, surface, ref));
        let bound: Editor | undefined;
        const targets = (role: string) => {
          check();
          return runtime.targets(ref, role);
        };
        function attach(child: Ref, element: HTMLElement) {
          const wrapper = host.ownerDocument.createElement('div');
          wrapper.dataset.block = child.id;
          element.append(wrapper);
          const off = mount(child, wrapper, lineage, scope);
          return () => {
            try {
              off();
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
        function observeStructure() {
          check();
          if (structure) return structure;
          const roles = new Map<string, Set<RoleListener>>();
          const observers = new Set<() => void>();
          structure = { roles, observers };
          if (runtime.subscribeStructure)
            onClose(
              runtime.subscribeStructure(
                ref,
                (change) => {
                  nav?.cancel();
                  const affected = new Set<string>(change.phase ? change.roles : []);
                  if (!change.phase)
                    for (const endpoint of [change.from, change.to]) {
                      if (endpoint.parent.owner === ref.owner && endpoint.parent.id === ref.id)
                        affected.add(endpoint.role);
                    }
                  for (const role of affected)
                    for (const update of roles.get(role) ?? []) update(change);
                  if (change.phase === 'release') return;
                  for (const fn of [...observers]) {
                    if (!live || !mounted) return;
                    fn();
                  }
                },
                invalidate,
              ),
            );
          return structure;
        }
        function observeRole(role: string, receive: RoleListener) {
          const { roles } = observeStructure();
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
            observeStructure().observers.add(fn);
          },
          settings: () => {
            check();
            return runtime.settings?.(ref) ?? {};
          },
          navigation: nav && {
            move(intent, gap) {
              check();
              return nav.move(ref, intent, gap);
            },
            leave(advance) {
              check();
              return nav.move(ref, { direction: advance ? 'right' : 'left', advance }, 0);
            },
            enter(child) {
              check();
              const parent = child.owner === ref.owner && graph.parent(child)?.parent;
              if (!parent || parent.id !== ref.id || parent.owner !== ref.owner)
                throw Error('Entry requires a direct child of the invoking Block');
              return nav.enter(child, runtime.revision, ref);
            },
            remember(gap) {
              check();
              nav.remember(ref, gap, runtime.revision ?? -1);
            },
            gate(activate) {
              check();
              onClose(nav.gate(ref, activate));
            },
            target(target) {
              check();
              onClose(nav.target(ref, target));
            },
          },
          moveChild(role, child, index) {
            check();
            if (!runtime.moveChild) throw Error('Structural editing unavailable');
            runtime.moveChild(ref, role, child, index);
          },
          mountChild(role, child, element) {
            if (!targets(role).some((r) => r.id === child.id && r.owner === child.owner))
              throw Error('Child outside declared role');
            const releaseChild = attach(child, element);
            if (!runtime.subscribeStructure) return releaseChild;
            const forget = observeRole(role, (change) => {
              if (change.phase) {
                if (change.phase === 'release' && !targets(role).some((r) => r.id === child.id))
                  detach();
              } else if (
                change.child.id === child.id &&
                change.child.owner === child.owner &&
                (change.to.role !== role ||
                  change.to.parent.id !== ref.id ||
                  change.to.parent.owner !== ref.owner)
              )
                detach();
            });
            function detach() {
              forget();
              releaseChild();
            }
            return detach;
          },
          markStyles: () => [...styles.values()],
          invalidate: (reason) => {
            if (mounted) invalidate(reason);
          },
          editor: () => {
            check();
            return (bound ??= mountedEditor(
              runtime.editor(ref),
              check,
              onClose,
              invalidate,
              dispose,
            ));
          },
          onClose,
          children(role, element) {
            // Keep the established stripped-down host contract for static I1 views.
            if (!runtime.subscribeStructure || !element.ownerDocument) {
              for (const child of targets(role)) mount(child, element, lineage, scope);
              return;
            }
            const end = element.ownerDocument.createComment(role);
            element.append(end);
            const items = new Map<string, { element: HTMLElement; off: () => void }>();
            function sync(change?: RelationshipChange) {
              const children = targets(role);
              const next = new Set(children.map((r) => JSON.stringify([r.owner, r.id])));
              for (const [id, item] of items)
                if (!next.has(id)) {
                  item.off();
                  item.element.remove();
                  items.delete(id);
                }
              // Finish releasing moved children everywhere before creating new
              // occurrences. A retained child keeps its wrapper and local state.
              if (change?.phase === 'release') return;
              let before: ChildNode = end;
              for (const child of [...children].reverse()) {
                const identity = JSON.stringify([child.owner, child.id]);
                let item = items.get(identity);
                if (!item) {
                  const wrapper = host.ownerDocument.createElement('div');
                  wrapper.dataset.block = child.id;
                  element.append(wrapper);
                  item = { element: wrapper, off: mount(child, wrapper, lineage, scope) };
                  items.set(identity, item);
                }
                if (item.element.nextSibling !== before) {
                  // A connected move preserves native focus, IME and the Text node's selection.
                  if (
                    element.isConnected &&
                    'moveBefore' in element &&
                    typeof element.moveBefore === 'function'
                  )
                    element.moveBefore(item.element, before);
                  else element.insertBefore(item.element, before);
                }
                before = item.element;
              }
            }
            sync();
            observeRole(role, sync);
          },
        });
        return unmount;
      }
      function release(scope: Set<() => void>) {
        const failures: unknown[] = [];
        for (const fn of [...scope].reverse()) {
          try {
            fn();
          } catch (reason) {
            failures.push(reason);
          }
        }
        scope.clear();
        if (failures.length) throw new AggregateError(failures, 'view disposal failed');
      }
      function invalidate(reason: unknown) {
        if (!live) return;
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
        if (runtime.onClose) cleanups.add(runtime.onClose(dispose));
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
function mountedEditor(
  editor: Editor,
  check: () => void,
  onClose: (cleanup: () => void) => () => void,
  invalidate: (reason: unknown) => void,
  dispose: () => void,
): Editor {
  function failure(handler?: (reason: unknown) => void) {
    return (reason: unknown) => {
      try {
        handler?.(reason);
      } finally {
        invalidate(reason);
      }
    };
  }
  function closing(handler?: () => void) {
    return () => {
      try {
        handler?.();
      } finally {
        dispose();
      }
    };
  }
  function track(off: () => void) {
    const forget = onClose(off);
    return () => {
      forget();
      off();
    };
  }
  return Object.freeze<Editor>({
    target: editor.target,
    get publishing() {
      check();
      return editor.publishing;
    },
    get revision() {
      check();
      return editor.revision;
    },
    get dirty() {
      check();
      return editor.dirty;
    },
    get length() {
      check();
      return editor.length;
    },
    readRange(a, b) {
      check();
      return editor.readRange(a, b);
    },
    read() {
      check();
      return editor.read();
    },
    mark(id, revision) {
      check();
      return editor.mark(id, revision);
    },
    detail(delta, id) {
      check();
      return editor.detail(delta, id);
    },
    boundaries(at) {
      check();
      return editor.boundaries(at);
    },
    marks() {
      check();
      return editor.marks();
    },
    intersect(a, b) {
      check();
      return editor.intersect(a, b);
    },
    scalarAt(unit) {
      check();
      return editor.scalarAt(unit);
    },
    unitAt(gap) {
      check();
      return editor.unitAt(gap);
    },
    dispatch(cmd, base, origin) {
      check();
      return editor.dispatch(cmd, base, origin);
    },
    subscribe(fn, closed, fail) {
      check();
      return track(editor.subscribe(fn, closing(closed), failure(fail)));
    },
    subscribeOwner(field, fn, closed, fail) {
      check();
      return track(editor.subscribeOwner(field, fn, closing(closed), failure(fail)));
    },
  });
}
