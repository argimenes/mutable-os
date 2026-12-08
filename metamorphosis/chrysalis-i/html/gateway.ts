import type { Delta, Direction, Editor, NavigationIntent } from '../sdk.ts';

const arrows: Readonly<Record<string, Direction | undefined>> = {
  ArrowLeft: 'left',
  ArrowRight: 'right',
  ArrowUp: 'up',
  ArrowDown: 'down',
};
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
// One mounted occurrence owns this native selection and composition session.
// Convert native UTF-16 offsets at the command boundary. The Document writer
// owns committed text and history across all occurrences.
export function bindInput(
  surface: HTMLElement,
  node: Text,
  editor: Editor,
  report: (error: string) => void,
  refreshRanges: () => void,
  clipboard?: Pick<Clipboard, 'readText' | 'writeText'>,
  navigation?: {
    move(intent: NavigationIntent, gap: number): boolean;
    remember(gap: number): void;
  },
  externalKeys = false,
  historyFocus?: { scope: object; restore(bookmark: import('../sdk.ts').FocusBookmark): void },
) {
  const events = new AbortController();
  const options = { signal: events.signal };
  let composing = false,
    compositionBase = 0,
    draft: SelectionUnits | undefined;
  let local = false,
    live = true;
  const occurrence = {};
  let typingGroup = {};
  let clipboardGeneration = 0;
  const breakTyping = () => {
    typingGroup = {};
    clipboardGeneration++;
  };
  for (const name of ['blur', 'pointerdown', 'compositionstart', 'copy', 'cut', 'paste'])
    surface.addEventListener(name, breakTyping, options);
  function history(kind: 'undo' | 'redo') {
    breakTyping();
    try {
      const receipt = editor.dispatch({ kind }, editor.revision, {
        occurrence,
        scope: historyFocus?.scope,
      });
      if (receipt.focus) historyFocus?.restore(receipt.focus);
      else if (receipt.selection) select(...receipt.selection);
    } catch (error) {
      report(String(error));
    }
  }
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
  function replace(a: number, b: number, text: string, base = editor.revision, typing = false) {
    if (!typing) breakTyping();
    const before = selection();
    local = true;
    try {
      editor.dispatch(
        { kind: 'replace', start: editor.scalarAt(a), end: editor.scalarAt(b), text },
        base,
        {
          occurrence,
          typingGroup: typing ? typingGroup : undefined,
          before: before && [before.anchor, before.head],
          after: [a + text.length, a + text.length],
        },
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
      if (e.defaultPrevented || (composing && e.isComposing)) return;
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
          if (e.data !== null)
            replace(
              bounds[0],
              bounds[1],
              e.data,
              editor.revision,
              e.inputType === 'insertText' && bounds[0] === bounds[1],
            );
          break;
        case 'insertParagraph':
        case 'insertLineBreak':
          replace(bounds[0], bounds[1], '\n');
          break;
        case 'historyUndo':
        case 'historyRedo':
          history(e.inputType === 'historyUndo' ? 'undo' : 'redo');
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
  function arrow(e: KeyboardEvent) {
    if (
      !navigation ||
      composing ||
      e.isComposing ||
      e.shiftKey ||
      e.ctrlKey ||
      e.metaKey ||
      e.altKey
    )
      return;
    const direction = arrows[e.key];
    if (!direction) return;
    const caret = selection();
    if (!caret || caret.head !== caret.anchor) return;
    const unit = caret.head;
    const horizontal = direction === 'left' || direction === 'right';
    if (horizontal && unit !== 0 && unit !== node.length) return;
    const style = getComputedStyle(surface);
    if (style.writingMode !== 'horizontal-tb') return;
    let advance = direction === 'down' || (direction === 'right') !== (style.direction === 'rtl');
    if (horizontal && node.length) {
      // At a logical endpoint a bidi run can still have a native visual neighbour.
      // Consult the browser's shaped caret before offering a Block transition.
      const sel = window.getSelection()!;
      sel.modify('move', direction as 'left' | 'right', 'character');
      const nativeMoved = surface.contains(sel.focusNode) && selection()?.head !== unit;
      select(unit, unit);
      if (nativeMoved) return;
      advance = unit === node.length;
    } else if (!horizontal) {
      advance = direction === 'down';
      if (node.length && unit !== (advance ? node.length : 0)) {
        const line = (at: number) => {
          const r = new Range();
          r.setStart(node, at);
          r.collapse(true);
          return r.getBoundingClientRect();
        };
        const current = line(unit),
          edge = line(advance ? node.length : 0);
        if (!current.height || !edge.height || Math.abs(current.top - edge.top) > 1) return;
      }
    }
    const gap = editor.scalarAt(unit);
    navigation.remember(gap);
    if (navigation.move({ direction, advance }, gap)) e.preventDefault();
  }
  let remembered: { anchor: number; head: number; revision: number } | undefined;
  if (navigation || externalKeys)
    surface.addEventListener(
      'blur',
      () => {
        const caret = selection();
        if (!live || composing || !caret) return;
        const head = editor.scalarAt(caret.head);
        if (externalKeys)
          remembered = { anchor: editor.scalarAt(caret.anchor), head, revision: editor.revision };
        navigation?.remember(head);
      },
      options,
    );
  function keydown(e: KeyboardEvent) {
    if (e.defaultPrevented) return;
    if (e.ctrlKey || e.metaKey || /^(Arrow|Home|End|Page|Tab|Escape)/.test(e.key)) breakTyping();
    if (arrows[e.key]) arrow(e);
    if (composing || e.isComposing || !(e.ctrlKey || e.metaKey) || e.key.toLowerCase() !== 'z')
      return;
    e.preventDefault();
    history(e.shiftKey ? 'redo' : 'undo');
  }
  if (!externalKeys) surface.addEventListener('keydown', keydown, options);
  surface.addEventListener(
    'copy',
    (e) => {
      if (e.defaultPrevented || composing || !e.clipboardData) return;
      const b = selected();
      if (!b || b[0] === b[1]) return;
      try {
        e.clipboardData.setData('text/plain', node.substringData(b[0], b[1] - b[0]));
        e.preventDefault();
      } catch (error) {
        report(String(error));
      }
    },
    options,
  );
  async function transfer(kind: 'cut' | 'paste', bounds: readonly [number, number]) {
    if (!clipboard) return;
    const base = editor.revision,
      generation = clipboardGeneration,
      source = selection();
    if (!source) return;
    try {
      const text = kind === 'paste' ? await clipboard.readText() : '';
      if (kind === 'cut')
        await clipboard.writeText(node.substringData(bounds[0], bounds[1] - bounds[0]));
      if (
        !live ||
        composing ||
        generation !== clipboardGeneration ||
        editor.revision !== base ||
        surface.ownerDocument.activeElement !== surface
      )
        return;
      const current = selection();
      if (current?.anchor === source.anchor && current.head === source.head)
        replace(...bounds, text.replace(/\r\n?/g, '\n'), base);
    } catch (error) {
      if (live && generation === clipboardGeneration) report(String(error));
    }
  }
  surface.addEventListener(
    'cut',
    (e) => {
      if (e.defaultPrevented) return;
      e.preventDefault();
      const b = selected();
      if (!b || b[0] === b[1] || composing) return;
      if (clipboard && (e.isTrusted || !e.clipboardData)) {
        void transfer('cut', b);
        return;
      }
      if (!e.clipboardData) return;
      try {
        e.clipboardData.setData('text/plain', node.substringData(b[0], b[1] - b[0]));
        replace(...b, '');
      } catch (error) {
        report(String(error));
      }
    },
    options,
  );
  surface.addEventListener(
    'paste',
    (e) => {
      if (e.defaultPrevented) return;
      e.preventDefault();
      const b = selected();
      if (!b || composing) return;
      if (!e.clipboardData) {
        void transfer('paste', b);
        return;
      }
      if (e.clipboardData.types.includes('text/plain'))
        replace(...b, e.clipboardData.getData('text/plain').replace(/\r\n?/g, '\n'));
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
    keydown,
    selected,
    directed() {
      const s = selection();
      if (s) return { anchor: editor.scalarAt(s.anchor), head: editor.scalarAt(s.head) };
      if (
        surface.ownerDocument.activeElement !== surface &&
        remembered?.revision === editor.revision
      )
        return { anchor: remembered.anchor, head: remembered.head };
    },
    restoreSelection(anchor: number, head: number) {
      surface.focus();
      select(
        editor.unitAt(Math.min(anchor, editor.length)),
        editor.unitAt(Math.min(head, editor.length)),
      );
    },
    focus(position: 'start' | 'end' | number) {
      surface.focus();
      const gap =
        position === 'start'
          ? 0
          : position === 'end'
            ? editor.length
            : Math.min(position, editor.length);
      const unit = editor.unitAt(gap);
      select(unit, unit);
    },
    history,
    get composing() {
      return composing;
    },
    dispose() {
      live = false;
      events.abort();
    },
  };
}
