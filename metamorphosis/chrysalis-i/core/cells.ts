import type { Editor } from '../sdk.ts';

export interface Cell {
  readonly scalar: string;
}
// Explicit, disposable occurrence for consumers that actually need Cell identity.
export function materialiseCells(editor: Editor) {
  const create = (text: string) => Array.from(text, (scalar) => Object.freeze({ scalar }));
  let cells = create(editor.read());
  const release = editor.subscribe(
    ({ splice }) => {
      if (!splice) return;
      const cutEnd = splice.at + Array.from(splice.removed).length;
      cells = cells.slice(0, splice.at).concat(create(splice.inserted), cells.slice(cutEnd));
    },
    () => {
      cells = [];
    },
  );
  return Object.freeze({
    get length() {
      return cells.length;
    },
    at: (index: number) => cells[index] as Cell | undefined,
    dispose() {
      release();
      cells = [];
    },
  });
}
