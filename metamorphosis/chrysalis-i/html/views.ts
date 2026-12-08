import type { MarkStyle } from './text-view.ts';
import type { Editor, Ref, Runtime } from '../sdk.ts';

// The HTML host binds a registered type to its view. A view receives only its
// own surface, text capability (on request), role traversal and disposal.
export interface ViewPort {
  host: HTMLElement;
  markStyles(): readonly MarkStyle[];
  invalidate(reason: unknown): void;
  children(role: string, host: HTMLElement): void;
  editor(): Editor;
  onClose(dispose: () => void): void;
}
type View = (port: ViewPort) => void;
export function createViews() {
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
      runtime: Pick<Runtime, 'editor' | 'targets' | 'type'> & {
        onClose?(dispose: () => void): () => void;
      },
      root: Ref,
      surface: HTMLElement,
    ) {
      const cleanups = new Set<() => void>();
      let live = true;
      let staleNotice: HTMLElement | undefined;
      function check() {
        if (!live) throw Error('unmounted editor');
      }
      function onClose(fn: () => void) {
        check();
        cleanups.add(fn);
        return () => cleanups.delete(fn);
      }
      const ancestors = new Set<string>();
      function mount(ref: Ref, host: HTMLElement) {
        const key = JSON.stringify([ref.owner, ref.id]);
        if (ancestors.has(key)) throw Error('recursive presentation');
        const type = runtime.type(ref),
          view = views.get(type);
        if (!view) throw Error('missing view: ' + type);
        ancestors.add(key);
        let bound: Editor | undefined;

        view({
          host,
          markStyles: () => [...styles.values()],
          invalidate,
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
          children(role, target) {
            check();
            for (const child of runtime.targets(ref, role)) mount(child, target);
          },
        });
        ancestors.delete(key);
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
        const failures: unknown[] = [];
        for (const fn of [...cleanups].reverse()) {
          try {
            fn();
          } catch (error) {
            failures.push(error);
          }
        }
        cleanups.clear();
        surface.replaceChildren();
        if (failures.length) throw new AggregateError(failures, 'view disposal failed');
      }
      try {
        if (runtime.onClose) onClose(runtime.onClose(dispose));
        mount(root, surface);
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
