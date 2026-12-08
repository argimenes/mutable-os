import type { Delta, Editor } from '../sdk.ts';
import { CellRuns } from './cell-runs.ts';
export interface Cell {
  readonly scalar: string;
}
// Reads by an earlier subscriber may occur before this subscriber's turn.
// Catch up from the same accepted delta before raising a page from current text.
export function materialiseCells(editor: Editor) {
  const runs = new CellRuns(editor.length, (a, b) => editor.readRange(a, b));
  let revision = editor.revision,
    release: (() => void) | undefined;
  function apply(delta?: Delta) {
    if (!delta || delta.revision <= revision) return;
    const s = delta.splice;
    if (s) runs.splice(s.at, s.removedScalars, s.insertedScalars);
    revision = delta.revision;
  }
  function clear() {
    release = undefined;
    runs.close();
  }
  release = editor.subscribe(apply, clear, clear);
  return Object.freeze({
    get length() {
      if (release) apply(editor.publishing);
      return runs.length;
    },
    at(i: number) {
      if (release) apply(editor.publishing);
      return runs.at(i);
    },
    dispose() {
      release?.();
      clear();
    },
  });
}
