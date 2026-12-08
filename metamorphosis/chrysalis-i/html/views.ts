import type { Editor, Ref, Runtime } from '../sdk.ts';

// The HTML host binds a registered type to its view. A view receives only its
// own surface, text capability (on request), role traversal and disposal.
export interface ViewPort {
  host: HTMLElement;
  children(role: string, host: HTMLElement): void;
  editor(): Editor;
  onClose(dispose: () => void): void;
}
type View = (port: ViewPort) => void;
export function createViews() {
  const views = new Map<string, View>();
  return {
    register(type: string, view: View) {
      if (views.has(type)) throw Error('duplicate view');
      views.set(type, view);
    },
    mount(runtime: Runtime, root: Ref, surface: HTMLElement) {
      const cleanups = new Set<() => void>();
      let live = true;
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
          editor: () => {
            check();
            return (bound ??= mountedEditor(runtime.editor(ref), check, onClose));
          },
          onClose,
          children(role, target) {
            check();
            for (const child of runtime.targets(ref, role)) mount(child, target);
          },
        });
        ancestors.delete(key);
      }
      function dispose() {
        if (!live) return;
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
): Editor {
  return Object.freeze<Editor>({
    target: editor.target,
    get revision() {
      check();
      return editor.revision;
    },
    get dirty() {
      check();
      return editor.dirty;
    },
    read() {
      check();
      return editor.read();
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
    dispatch(cmd, base) {
      check();
      return editor.dispatch(cmd, base);
    },
    subscribe(fn, closed) {
      check();
      const off = editor.subscribe(fn, closed);
      const forget = onClose(off);
      return () => {
        forget();
        off();
      };
    },
  });
}
