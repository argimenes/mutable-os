/**
 * Translate native editing in one mounted text occurrence into commands for its shared
 * Document writer. DOM offsets, including directed selection and composition drafts, are
 * UTF-16 gaps. Only committed commands cross into scalar coordinates and history. Delta
 * delivery synchronously repairs the native Text node.
 *
 * Glossary
 * Occurrence — one mounted view of a Text Block.
 * UTF-16 gap — boundary in the browser Text node measured in code units.
 * Scalar gap — model boundary between Unicode scalars.
 * Anchor/head — fixed and moving ends of a directed selection.
 * IME draft — browser-owned provisional composition before commit.
 */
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
/** Map a selection endpoint through a committed splice. Gaps inside or touching the
 * replacement land at its right edge; later gaps shift by the change in UTF-16 length. */
function rebaseUtf16Gap(gap: number, at: number, removed: number, inserted: number) {
  if (gap < at) {
    return gap;
  }
  if (gap > at + removed) {
    return gap + inserted - removed;
  }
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
  let composing = false;
  let compositionRevision = 0;
  let compositionSelection: SelectionUnits | undefined;
  let dispatchingHere = false;
  let mounted = true;
  const occurrence = {};
  let typingGroup = {};
  let clipboardGeneration = 0;
  const endTypingGroup = () => {
    typingGroup = {};
    clipboardGeneration++;
  };
  for (const name of ['blur', 'pointerdown', 'compositionstart', 'copy', 'cut', 'paste']) {
    surface.addEventListener(name, endTypingGroup, options);
  }
  /** Break the typing group and dispatch against the current owner revision. Restore the
   * origin-specific structural bookmark or native UTF-16 selection from the receipt. */
  function history(kind: 'undo' | 'redo') {
    endTypingGroup();
    try {
      const receipt = editor.dispatch({ kind }, editor.revision, {
        occurrence,
        scope: historyFocus?.scope,
      });
      if (receipt.focus) {
        historyFocus?.restore(receipt.focus);
      } else if (receipt.selection) {
        setDomSelection(...receipt.selection);
      }
    } catch (error) {
      report(String(error));
    }
  }
  /** Accept a Text-node offset or a boundary of its containing surface. Container boundaries
   * map to the start or end of the only Text node. */
  function textOffset(container: Node | null, unit: number) {
    if (container === node) {
      return unit;
    }
    if (container === surface) {
      return unit ? node.length : 0;
    }
    throw Error('selection outside the editor');
  }
  /** Read both directed endpoints only when this occurrence contains them. Return UTF-16
   * units as supplied by the DOM. */
  function readDomSelection(): SelectionUnits | undefined {
    const sel = window.getSelection();
    if (!sel || !surface.contains(sel.anchorNode) || !surface.contains(sel.focusNode)) {
      return;
    }
    return {
      anchor: textOffset(sel.anchorNode, sel.anchorOffset),
      head: textOffset(sel.focusNode, sel.focusOffset),
    };
  }
  /** Preserve direction, and leave an already matching native selection alone to avoid
   * disturbing the caret. */
  function setDomSelection(anchor: number, head: number) {
    const nativeSelection = window.getSelection();
    if (
      nativeSelection?.anchorNode === node &&
      nativeSelection.focusNode === node &&
      nativeSelection.anchorOffset === anchor &&
      nativeSelection.focusOffset === head
    ) {
      return;
    }
    nativeSelection?.setBaseAndExtent(node, anchor, node, head);
  }
  /** Submit an ordered UTF-16 selection as a Block-local scalar replacement. The synchronous
   * delta patches text before this call positions the caret. Record both native selections
   * for undo and report refusal locally. */
  function replace(
    startUnit: number,
    endUnit: number,
    text: string,
    base = editor.revision,
    typing = false,
  ) {
    if (!typing) {
      endTypingGroup();
    }
    const before = readDomSelection();
    const afterUnit = startUnit + text.length;
    dispatchingHere = true;
    try {
      editor.dispatch(
        { kind: 'replace', start: editor.scalarAt(startUnit), end: editor.scalarAt(endUnit), text },
        base,
        {
          occurrence,
          typingGroup: typing ? typingGroup : undefined,
          before: before && [before.anchor, before.head],
          after: [afterUnit, afterUnit],
        },
      );
      setDomSelection(afterUnit, afterUnit);
    } catch (error) {
      report(String(error));
    } finally {
      dispatchingHere = false;
    }
  }
  /** Sort the occurrence’s directed DOM endpoints in UTF-16 units for slicing. Preserve the
   * original direction separately when recording undo or structural focus. */
  function orderedDomSelection() {
    const directedUnits = readDomSelection();
    if (!directedUnits) {
      return;
    }
    return [
      Math.min(directedUnits.anchor, directedUnits.head),
      Math.max(directedUnits.anchor, directedUnits.head),
    ] as const;
  }
  /** Rebuild the native projection after provisional composition or an uncancellable native
   * edit. Full text and highlight recovery is confined to this boundary. */
  function restoreCanonicalText() {
    node.data = editor.read();
    surface.replaceChildren(node);
    refreshRanges();
  }
  /** Patch accepted UTF-16 text synchronously. Rebase a remote selection, while a local
   * caller positions its own caret. A concurrent edit invalidates an active native
   * composition draft. */
  function applyEditorDelta(delta: Delta) {
    if (composing) {
      composing = false;
      compositionSelection = undefined;
      // The native composition may have split or replaced the Text node.
      restoreCanonicalText();
      surface.blur();
      report('Composition cancelled after a concurrent edit.');
      return;
    }
    const splice = delta.splice;
    if (!splice) {
      return;
    }
    const directedSelection = dispatchingHere ? undefined : readDomSelection();
    node.replaceData(splice.unit, splice.removed.length, splice.inserted);
    if (directedSelection) {
      setDomSelection(
        rebaseUtf16Gap(
          directedSelection.anchor,
          splice.unit,
          splice.removed.length,
          splice.inserted.length,
        ),
        rebaseUtf16Gap(
          directedSelection.head,
          splice.unit,
          splice.removed.length,
          splice.inserted.length,
        ),
      );
    }
  }
  /** Keep provisional composition native. For committed input, use the browser target range or directed selection and dispatch one admitted text or history command. */
  function handleBeforeInput(event: Event) {
    const eventData = event as InputEvent;
    if (eventData.defaultPrevented || (composing && eventData.isComposing)) {
      return;
    }
    eventData.preventDefault();
    const range = eventData.getTargetRanges()[0];
    let bounds = range
      ? [
          textOffset(range.startContainer, range.startOffset),
          textOffset(range.endContainer, range.endOffset),
        ]
      : orderedDomSelection();
    if (!bounds) {
      return;
    }
    if (
      !range &&
      bounds[0] === bounds[1] &&
      /^delete(Content|Word)(Backward|Forward)$/.test(eventData.inputType)
    ) {
      // Chromium's plaintext-only host can omit target ranges. Ask its native
      // caret engine for the neighbouring grapheme/word, including shaped runs.
      const at = bounds[0];
      const backward = eventData.inputType.endsWith('Backward');
      if ((backward && at === 0) || (!backward && at === node.length)) {
        return;
      }
      const sel = window.getSelection()!;
      sel.modify(
        'extend',
        backward ? 'backward' : 'forward',
        eventData.inputType.includes('Word') ? 'word' : 'character',
      );
      bounds = orderedDomSelection() ?? bounds;
      setDomSelection(at, at);
    }
    switch (eventData.inputType) {
      case 'insertText':
      case 'insertReplacementText':
        if (eventData.data !== null) {
          replace(
            bounds[0],
            bounds[1],
            eventData.data,
            editor.revision,
            eventData.inputType === 'insertText' && bounds[0] === bounds[1],
          );
        }
        break;
      case 'insertParagraph':
      case 'insertLineBreak':
        replace(bounds[0], bounds[1], '\n');
        break;
      case 'historyUndo':
      case 'historyRedo':
        history(eventData.inputType === 'historyUndo' ? 'undo' : 'redo');
        break;
      default:
        if (eventData.inputType.startsWith('delete')) {
          replace(bounds[0], bounds[1], '');
        }
    }
  }
  surface.addEventListener('beforeinput', handleBeforeInput, options);
  surface.addEventListener(
    'input',
    () => {
      if (!composing) {
        restoreCanonicalText();
      } // recover an uncancellable browser edit
    },
    options,
  );
  surface.addEventListener('dragstart', (event) => event.preventDefault(), options);
  surface.addEventListener('drop', (event) => event.preventDefault(), options);
  /** Offer a collapsed boundary caret to Block navigation only after native shaped-text
   * movement is exhausted. Horizontal bidi and vertical line geometry are consulted only for
   * the relevant arrow. */
  function tryBoundaryNavigation(eventData: KeyboardEvent) {
    if (
      !navigation ||
      composing ||
      eventData.isComposing ||
      eventData.shiftKey ||
      eventData.ctrlKey ||
      eventData.metaKey ||
      eventData.altKey
    ) {
      return;
    }
    const direction = arrows[eventData.key];
    if (!direction) {
      return;
    }
    const directedSelection = readDomSelection();
    if (!directedSelection || directedSelection.head !== directedSelection.anchor) {
      return;
    }
    const unit = directedSelection.head;
    const horizontal = direction === 'left' || direction === 'right';
    if (horizontal && unit !== 0 && unit !== node.length) {
      return;
    }
    const style = getComputedStyle(surface);
    if (style.writingMode !== 'horizontal-tb') {
      return;
    }
    let advance = direction === 'down' || (direction === 'right') !== (style.direction === 'rtl');
    if (horizontal && node.length) {
      // At a logical endpoint a bidi run can still have a native visual neighbour.
      // Consult the browser's shaped caret before offering a Block transition.
      const sel = window.getSelection()!;
      sel.modify('move', direction as 'left' | 'right', 'character');
      const nativeMoved = surface.contains(sel.focusNode) && readDomSelection()?.head !== unit;
      setDomSelection(unit, unit);
      if (nativeMoved) {
        return;
      }
      advance = unit === node.length;
    } else if (!horizontal) {
      advance = direction === 'down';
      if (node.length && unit !== (advance ? node.length : 0)) {
        // A collapsed range gives the browser-shaped line box for one UTF-16 gap.
        const caretRect = (unitOffset: number) => {
          const range = new Range();
          range.setStart(node, unitOffset);
          range.collapse(true);
          return range.getBoundingClientRect();
        };
        // Layout can round two caret rectangles on the same line differently.
        // One CSS pixel is the existing comparison tolerance, not a line-height assumption.
        const sameLineTolerancePx = 1;
        const current = caretRect(unit);
        const edge = caretRect(advance ? node.length : 0);
        if (
          !current.height ||
          !edge.height ||
          Math.abs(current.top - edge.top) > sameLineTolerancePx
        ) {
          return;
        }
      }
    }
    const gap = editor.scalarAt(unit);
    navigation.remember(gap);
    if (navigation.move({ direction, advance }, gap)) {
      eventData.preventDefault();
    }
  }
  let remembered: { anchor: number; head: number; revision: number } | undefined;
  if (navigation || externalKeys) {
    surface.addEventListener(
      'blur',
      () => {
        const directedSelection = readDomSelection();
        if (!mounted || composing || !directedSelection) {
          return;
        }
        const head = editor.scalarAt(directedSelection.head);
        if (externalKeys) {
          remembered = {
            anchor: editor.scalarAt(directedSelection.anchor),
            head,
            revision: editor.revision,
          };
        }
        navigation?.remember(head);
      },
      options,
    );
  }
  /** Break adjacent typing on navigation or command keys, offer arrows to boundary navigation
   * and handle native undo/redo through the Document’s shared history. */
  function keydown(eventData: KeyboardEvent) {
    if (eventData.defaultPrevented) {
      return;
    }
    if (
      eventData.ctrlKey ||
      eventData.metaKey ||
      /^(Arrow|Home|End|Page|Tab|Escape)/.test(eventData.key)
    ) {
      endTypingGroup();
    }
    if (arrows[eventData.key]) {
      tryBoundaryNavigation(eventData);
    }
    if (
      composing ||
      eventData.isComposing ||
      !(eventData.ctrlKey || eventData.metaKey) ||
      eventData.key.toLowerCase() !== 'z'
    ) {
      return;
    }
    eventData.preventDefault();
    history(eventData.shiftKey ? 'redo' : 'undo');
  }
  if (!externalKeys) {
    surface.addEventListener('keydown', keydown, options);
  }
  /** Write a nonempty native selection to the event clipboard. Leave browser behavior intact when data cannot be supplied. */
  function copySelectedText(eventData: ClipboardEvent) {
    if (eventData.defaultPrevented || composing || !eventData.clipboardData) {
      return;
    }
    const bounds = orderedDomSelection();
    if (!bounds || bounds[0] === bounds[1]) {
      return;
    }
    try {
      eventData.clipboardData.setData(
        'text/plain',
        node.substringData(bounds[0], bounds[1] - bounds[0]),
      );
      eventData.preventDefault();
    } catch (error) {
      report(String(error));
    }
  }
  surface.addEventListener('copy', copySelectedText, options);
  /** Capture the revision, selection, focus and request generation before clipboard I/O.
   * Discard stale results, normalise pasted newlines and mutate only after successful
   * transfer. */
  async function transferClipboard(kind: 'cut' | 'paste', bounds: readonly [number, number]) {
    if (!clipboard) {
      return;
    }
    const base = editor.revision;
    const generation = clipboardGeneration;
    const source = readDomSelection();
    if (!source) {
      return;
    }
    try {
      const text = kind === 'paste' ? await clipboard.readText() : '';
      if (kind === 'cut') {
        await clipboard.writeText(node.substringData(bounds[0], bounds[1] - bounds[0]));
      }
      if (
        !mounted ||
        composing ||
        generation !== clipboardGeneration ||
        editor.revision !== base ||
        surface.ownerDocument.activeElement !== surface
      ) {
        return;
      }
      const current = readDomSelection();
      if (current?.anchor === source.anchor && current.head === source.head) {
        replace(...bounds, text.replace(/\r\n?/g, '\n'), base);
      }
    } catch (error) {
      if (mounted && generation === clipboardGeneration) {
        report(String(error));
      }
    }
  }
  /** Capture the selected passage. Use asynchronous clipboard access for trusted events when available. Delete only after clipboard writing succeeds. */
  function cutSelectedText(eventData: ClipboardEvent) {
    if (eventData.defaultPrevented) {
      return;
    }
    eventData.preventDefault();
    const bounds = orderedDomSelection();
    if (!bounds || bounds[0] === bounds[1] || composing) {
      return;
    }
    if (clipboard && (eventData.isTrusted || !eventData.clipboardData)) {
      void transferClipboard('cut', bounds);
      return;
    }
    if (!eventData.clipboardData) {
      return;
    }
    try {
      eventData.clipboardData.setData(
        'text/plain',
        node.substringData(bounds[0], bounds[1] - bounds[0]),
      );
      replace(...bounds, '');
    } catch (error) {
      report(String(error));
    }
  }
  surface.addEventListener('cut', cutSelectedText, options);
  /** Use event text when available; otherwise start a versioned clipboard read. Only plain text crosses the command boundary. */
  function pastePlainText(eventData: ClipboardEvent) {
    if (eventData.defaultPrevented) {
      return;
    }
    eventData.preventDefault();
    const bounds = orderedDomSelection();
    if (!bounds || composing) {
      return;
    }
    if (!eventData.clipboardData) {
      void transferClipboard('paste', bounds);
      return;
    }
    if (eventData.clipboardData.types.includes('text/plain')) {
      replace(...bounds, eventData.clipboardData.getData('text/plain').replace(/\r\n?/g, '\n'));
    }
  }
  surface.addEventListener('paste', pastePlainText, options);
  surface.addEventListener(
    'compositionstart',
    () => {
      compositionSelection = readDomSelection();
      composing = true;
      compositionRevision = editor.revision;
    },
    options,
  );
  /** Discard the provisional DOM, restore the captured direction and submit committed composition text at its initial revision. A concurrent delta already cancels this session. */
  function commitComposition(eventData: CompositionEvent) {
    if (!composing || !mounted) {
      return;
    }
    composing = false;
    const directedUnits = compositionSelection;
    compositionSelection = undefined;
    restoreCanonicalText();
    if (!directedUnits) {
      return;
    }
    setDomSelection(directedUnits.anchor, directedUnits.head);
    if (eventData.data) {
      replace(
        Math.min(directedUnits.anchor, directedUnits.head),
        Math.max(directedUnits.anchor, directedUnits.head),
        eventData.data,
        compositionRevision,
      );
    }
  }
  surface.addEventListener('compositionend', commitComposition, options);
  return {
    apply: applyEditorDelta,
    keydown,
    selected: orderedDomSelection,
    /** Return directed scalar gaps for command invocation. While focus is elsewhere, a blur
     * bookmark is usable only at the same revision. */
    directed() {
      const directedUnits = readDomSelection();
      if (directedUnits) {
        return {
          anchor: editor.scalarAt(directedUnits.anchor),
          head: editor.scalarAt(directedUnits.head),
        };
      }
      if (
        surface.ownerDocument.activeElement !== surface &&
        remembered?.revision === editor.revision
      ) {
        return { anchor: remembered.anchor, head: remembered.head };
      }
    },
    /** Restore a structural bookmark in scalar gaps, clamped to the current Block length before
     * converting to DOM offsets. */
    restoreSelection(anchor: number, head: number) {
      surface.focus();
      setDomSelection(
        editor.unitAt(Math.min(anchor, editor.length)),
        editor.unitAt(Math.min(head, editor.length)),
      );
    },
    /** Focus a Block entry point or remembered scalar gap. Clamp the latter to the current text
     * length and translate to its UTF-16 caret offset. */
    focus(position: 'start' | 'end' | number) {
      surface.focus();
      const gap =
        position === 'start'
          ? 0
          : position === 'end'
            ? editor.length
            : Math.min(position, editor.length);
      const unit = editor.unitAt(gap);
      setDomSelection(unit, unit);
    },
    history,
    get composing() {
      return composing;
    },
    dispose() {
      mounted = false;
      events.abort();
    },
  };
}
