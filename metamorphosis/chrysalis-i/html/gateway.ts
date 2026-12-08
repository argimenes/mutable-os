import type { Delta, Editor } from '../sdk.ts';

interface SelectionUnits {
  anchor: number;
  head: number;
}
function mapUnit(gap: number, at: number, removed: number, inserted: number) {
  if (gap < at) return gap;
  if (gap > at + removed) return gap + inserted - removed;
  return at + inserted;
}
// All DOM/native input translation lives at the occurrence. One Text node lets
// the browser shape runs, maintain bidi order and supply grapheme deletion ranges.
export function bindInput(
  surface: HTMLElement,
  node: Text,
  editor: Editor,
  report: (error: string) => void,
  refreshRanges: () => void,
) {
  const events = new AbortController();
  const options = { signal: events.signal };
  let composing = false,
    compositionBase = 0,
    draft: SelectionUnits | undefined;
  let local = false,
    live = true;
  function offset(container: Node | null, unit: number) {
    if (container === node) return unit;
    if (container === surface) return unit ? node.length : 0;
    throw Error('selection outside the editor');
  }
  function selection(): SelectionUnits | undefined {
    const sel = window.getSelection();
    if (!sel || !surface.contains(sel.anchorNode) || !surface.contains(sel.focusNode)) return;
    return {
      anchor: offset(sel.anchorNode, sel.anchorOffset),
      head: offset(sel.focusNode, sel.focusOffset),
    };
  }
  function select(anchor: number, head: number) {
    const selection = window.getSelection();
    if (
      selection?.anchorNode === node &&
      selection.focusNode === node &&
      selection.anchorOffset === anchor &&
      selection.focusOffset === head
    )
      return;
    selection?.setBaseAndExtent(node, anchor, node, head);
  }
  function replace(a: number, b: number, text: string, base = editor.revision) {
    local = true;
    try {
      editor.dispatch(
        { kind: 'replace', start: editor.scalarAt(a), end: editor.scalarAt(b), text },
        base,
      );
      select(a + text.length, a + text.length);
    } catch (error) {
      report(String(error));
    } finally {
      local = false;
    }
  }
  function selected() {
    const s = selection();
    if (!s) return;
    return [Math.min(s.anchor, s.head), Math.max(s.anchor, s.head)] as const;
  }
  function restore() {
    node.data = editor.read();
    surface.replaceChildren(node);
    refreshRanges();
  }
  function apply(delta: Delta) {
    if (composing) {
      composing = false;
      draft = undefined;
      // The native composition may have split or replaced the Text node.
      restore();
      surface.blur();
      report('Composition cancelled after a concurrent edit.');
      return;
    }
    const s = delta.splice;
    if (!s) return;
    const caret = local ? undefined : selection();
    node.replaceData(s.unit, s.removed.length, s.inserted);
    if (caret)
      select(
        mapUnit(caret.anchor, s.unit, s.removed.length, s.inserted.length),
        mapUnit(caret.head, s.unit, s.removed.length, s.inserted.length),
      );
  }
  surface.addEventListener(
    'beforeinput',
    (event) => {
      const e = event as InputEvent;
      if (composing && e.isComposing) return;
      e.preventDefault();
      const range = e.getTargetRanges()[0];
      let bounds = range
        ? [
            offset(range.startContainer, range.startOffset),
            offset(range.endContainer, range.endOffset),
          ]
        : selected();
      if (!bounds) return;
      if (
        !range &&
        bounds[0] === bounds[1] &&
        /^delete(Content|Word)(Backward|Forward)$/.test(e.inputType)
      ) {
        // Chromium's plaintext-only host can omit target ranges. Ask its native
        // caret engine for the neighbouring grapheme/word, including shaped runs.
        const at = bounds[0],
          backward = e.inputType.endsWith('Backward');
        if ((backward && at === 0) || (!backward && at === node.length)) return;
        const sel = window.getSelection()!;
        sel.modify(
          'extend',
          backward ? 'backward' : 'forward',
          e.inputType.includes('Word') ? 'word' : 'character',
        );
        bounds = selected() ?? bounds;
        select(at, at);
      }
      switch (e.inputType) {
        case 'insertText':
        case 'insertReplacementText':
          if (e.data !== null) replace(bounds[0], bounds[1], e.data);
          break;
        case 'insertParagraph':
        case 'insertLineBreak':
          replace(bounds[0], bounds[1], '\n');
          break;
        case 'historyUndo':
        case 'historyRedo':
          editor.dispatch(
            { kind: e.inputType === 'historyUndo' ? 'undo' : 'redo' },
            editor.revision,
          );
          break;
        default:
          if (e.inputType.startsWith('delete')) replace(bounds[0], bounds[1], '');
      }
    },
    options,
  );
  surface.addEventListener(
    'input',
    () => {
      if (!composing) restore(); // recover an uncancellable browser edit
    },
    options,
  );
  surface.addEventListener('dragstart', (event) => event.preventDefault(), options);
  surface.addEventListener('drop', (event) => event.preventDefault(), options);
  surface.addEventListener(
    'keydown',
    (e) => {
      if (composing || e.isComposing || !(e.ctrlKey || e.metaKey) || e.key.toLowerCase() !== 'z')
        return;
      e.preventDefault();
      editor.dispatch({ kind: e.shiftKey ? 'redo' : 'undo' }, editor.revision);
    },
    options,
  );
  surface.addEventListener(
    'paste',
    (e) => {
      e.preventDefault();
      const b = selected();
      if (b && !composing && e.clipboardData) replace(...b, e.clipboardData.getData('text/plain'));
    },
    options,
  );
  surface.addEventListener(
    'compositionstart',
    () => {
      draft = selection();
      composing = true;
      compositionBase = editor.revision;
    },
    options,
  );
  surface.addEventListener(
    'compositionend',
    (e) => {
      if (!composing || !live) return;
      composing = false;
      const s = draft;
      draft = undefined;
      restore();
      if (!s) return;
      select(s.anchor, s.head);
      if (e.data)
        replace(Math.min(s.anchor, s.head), Math.max(s.anchor, s.head), e.data, compositionBase);
    },
    options,
  );
  return {
    apply,
    selected,
    get composing() {
      return composing;
    },
    dispose() {
      live = false;
      events.abort();
    },
  };
}
