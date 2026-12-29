import type { OccurrenceInputEffects, OccurrenceInputParticipant, InputSettlement } from './occurrence-input-effects.ts';
/**
 * Translate native editing in one mounted text occurrence into commands for its shared
 * native writer. DOM offsets, including directed selection and composition drafts, are
 * UTF-16 gaps. Only committed commands cross into scalar coordinates and history. Delta
 * delivery synchronously repairs the native Text node.
 *
 * Glossary
 * [Occurrence](../../ontology/glossary.md#term-occurrence) — one mounted view of a Text Block.
 * [UTF-16 gap](../../ontology/glossary.md#term-utf16-unit) — boundary in the browser Text node measured in code units.
 * [Scalar gap](../../ontology/glossary.md#term-text-gap) — model boundary between Unicode scalars.
 * [Anchor/head](../../ontology/glossary.md#concept-selection) — fixed and moving ends of a directed selection.
 * [IME draft](../../ontology/glossary.md#term-ime) — browser-owned provisional composition before commit.
 */
import { trackVerticalCaret } from './vertical-caret.ts';
import { createTextProjection, type TextProjection } from './text-projection.ts';
import { bindOccurrenceSelection, type SelectionUnits } from './occurrence-selection.ts';
import type {
  BlockAddress,
  BlockScalarGap,
  Delta,
  Direction,
  Editor,
  NavigationIntent,
} from '../sdk.ts';

const arrows: Readonly<Record<string, Direction | undefined>> = {
  ArrowLeft: 'left',
  ArrowRight: 'right',
  ArrowUp: 'up',
  ArrowDown: 'down',
};
/** Map a selection endpoint through a committed splice in one coordinate unit
 * throughout. Gaps inside or touching the replacement land at its right edge. */
function rebaseSelectionGap(
  gap: number,
  at: number,
  removed: number,
  inserted: number,
): number {
  if (gap < at) {
    return gap;
  }
  if (gap > at + removed) {
    return gap + inserted - removed;
  }
  return at + inserted;
}
/** Optional host integrations borrowed for the lifetime of a single native text surface.
 * A standalone view installs its own keyboard listener and can use event clipboard data. */
interface NativeInputHost {
  /** Return a current viewport caret rectangle for this occurrence, in CSS pixels.
   * Undefined leaves native navigation in charge until a coherent measurement exists. */
  exactCaret?: (unit: number) => Pick<DOMRect, 'top' | 'bottom' | 'left'> | undefined;
  /** Carry a physical column across vertical transfers when the host selects shaped navigation. */
  navigationScrollport?: HTMLElement;
  /** Suspend exact geometry while the native IME owns provisional DOM. A false transition
   * follows canonical recovery or terminal disposal, including when the eventual write refuses. */
  compositionChanged?: (active: boolean) => void;
  /** Optional host clipboard used while the captured revision, focus and selection remain current. */
  clipboard?: Pick<Clipboard, 'readText' | 'writeText'>;
  /** Occurrence-local navigation hooks for crossing or remembering a text boundary. */
  navigation?: {
    /** Offer a native boundary crossing at the supplied scalar gap to the navigation host. True claims the key. */
    move(intent: NavigationIntent, gap: BlockScalarGap, column?: number): boolean;
    /** Record the collapsed Block-local scalar gap for later re-entry into this occurrence. */
    remember(gap: BlockScalarGap): void;
  };
  /** True when the host routes keyboard events and needs a selection bookmark on blur. */
  externalKeys?: boolean;
  /** Retain the directed selection through a focus transfer at the same owner revision. */
  rememberSelectionOnBlur?: boolean;
  /** Rebase a dormant pane's scalar selection while its exact Text occurrence lives. */
  retainSelectionThroughEdits?: boolean;
  /** Owner of structural history bookmarks for the invoking window, when supplied. */
  historyFocus?: {
    /** Identity used to confine a structural history bookmark to this mounted presentation. */
    scope: object;
    /** Return focus and a directed scalar selection to the bookmark’s mounted Block after history replay. */
    restore(bookmark: import('../sdk.ts').FocusBookmark): void;
  };
}

/** The browser owns provisional composition until cancellation or commit. Both values
 * describe the same compositionstart event and expire together before a writer dispatch. */
interface NativeComposition {
  /** Directed native endpoints in this Text node's UTF-16 units, absent if it held no selection. */
  selection: SelectionUnits | undefined;
  /** Shared owner revision at compositionstart, required for installing the final replacement. */
  revision: number;
}
// The occurrence projects one logical passage over native inline runs. The browser
// remains responsible for shaping, bidi navigation and grapheme deletion ranges.
// One mounted occurrence owns this native selection and composition session.
// Convert native UTF-16 offsets at the command boundary. The admitted writer
// owns committed text and history across all occurrences.
/** Bind native editing for this occurrence to its admitted writer. Convert UTF-16 selections at the command boundary and return handles for accepted deltas, focus, composition and disposal. */
export function bindNativeEditingGateway(
  surface: HTMLElement,
  source: Text | TextProjection,
  editor: Editor<BlockAddress>,
  report: (error: string) => void,
  refreshRanges: () => void,
  {
    clipboard,
    navigation,
    externalKeys = false,
    rememberSelectionOnBlur = false,
    retainSelectionThroughEdits = false,
    historyFocus,
    exactCaret,
    compositionChanged,
    navigationScrollport,
  }: NativeInputHost,
) {
  const projection = 'boundaryAt' in source ? source : createTextProjection(surface, source);
  const nativeSelection = bindOccurrenceSelection(surface, projection);
  const { convertDomBoundaryToTextOffset, readDirectedUtf16Selection, setDirectedUtf16Selection } =
    nativeSelection;
  const events = new AbortController();
  const options = { signal: events.signal };
  let composition: NativeComposition | undefined;
  let dispatchingHere = false;
  let participant: OccurrenceInputParticipant | undefined;
  let localAdmission = false;
  let localDelta: Delta<BlockAddress> | undefined;
  const settleEffect = (reason: InputSettlement) => participant?.settle(reason);
  function publishLocalReceipt(receipt: import('../sdk.ts').Receipt, kind: 'replace'|'undo'|'redo'|'surroundRange') {
    if (receipt.changed && participant?.observesReceipts()) participant.localReceipt({receipt, delta: localDelta, kind});
    localDelta = undefined;
  }
  let mounted = true;
  const occurrence = {};
  let typingGroup = {};
  let clipboardGeneration = 0;
  const breakTypingAndClipboardContinuity = () => {
    typingGroup = {};
    clipboardGeneration++;
  };
  for (const name of ['blur', 'pointerdown', 'compositionstart', 'copy', 'cut', 'paste']) {
    surface.addEventListener(name, breakTypingAndClipboardContinuity, options);
  }
  surface.addEventListener('blur', () => settleEffect('blur'), options);
  /** Break the typing group and dispatch against the current owner revision. Restore the
   * origin-specific structural bookmark or native UTF-16 selection from the receipt. */
  function dispatchHistoryAndRestoreSelection(kind: 'undo' | 'redo') {
    settleEffect('history');
    breakTypingAndClipboardContinuity();
    const priorAdmission = localAdmission;
    localAdmission = true;
    localDelta = undefined;
    try {
      const receipt = editor.dispatch({ kind }, editor.revision, {
        occurrence,
        scope: historyFocus?.scope,
      });
      if (receipt.focus) {
        historyFocus?.restore(receipt.focus);
      } else if (receipt.selection) {
        setDirectedUtf16Selection(...receipt.selection);
      }
      publishLocalReceipt(receipt, kind);
    } catch (error) {
      report(String(error));
    } finally { localAdmission = priorAdmission; localDelta = undefined; }
  }
  /** Submit an ordered UTF-16 selection as a Block-local scalar replacement. The synchronous
   * delta patches text before this call positions the caret. Record both native selections
   * for undo and report refusal locally. */
  function dispatchUtf16RangeReplacement(
    startUnit: number,
    endUnit: number,
    text: string,
    base = editor.revision,
    typing = false,
    placeCaret = true,
  ) {
    if (!typing) {
      breakTypingAndClipboardContinuity();
    }
    const before = readDirectedUtf16Selection();
    const afterUnit = startUnit + text.length;
    dispatchingHere = true;
    localAdmission = true;
    localDelta = undefined;
    try {
      const receipt = editor.dispatch(
        { kind: 'replace', start: editor.scalarAt(startUnit), end: editor.scalarAt(endUnit), text },
        base,
        {
          occurrence,
          typingGroup: typing ? typingGroup : undefined,
          before: before && [before.anchor, before.head],
          after: [afterUnit, afterUnit],
        },
      );
      if (placeCaret) setDirectedUtf16Selection(afterUnit, afterUnit);
      publishLocalReceipt(receipt, 'replace');
      return receipt;
    } catch (error) {
      report(String(error));
    } finally {
      dispatchingHere = false;
      localAdmission = false;
      localDelta = undefined;
    }
  }
  /** Sort the occurrence’s directed DOM endpoints in UTF-16 units for slicing. Preserve the
   * original direction separately when recording undo or structural focus. */
  function readOrderedUtf16Range() {
    const directedUnits = readDirectedUtf16Selection();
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
  function restoreSurfaceFromEditor(splice?: Delta['splice'], splices?: Delta['splices']) {
    const committed = editor.read();
    if (splices) {
      let before = committed;
      for (const seam of [splices[1], splices[0]])
        before = before.slice(0, seam.unit) + seam.removed + before.slice(seam.unit + seam.inserted.length);
      projection.recover(before);
      projection.replaceSurroundData(splices);
    } else if (splice) {
      const before =
        committed.slice(0, splice.unit) +
        splice.removed +
        committed.slice(splice.unit + splice.inserted.length);
      projection.recover(before);
      projection.replaceData(splice.unit, splice.removed.length, splice.inserted);
    } else {
      projection.recover(committed);
    }
    refreshRanges();
  }
  /** Patch accepted UTF-16 text synchronously. Rebase a remote selection, while a local
   * caller positions its own caret. A concurrent edit invalidates an active native
   * composition draft. */
  function reconcileNativeTextWithDelta(delta: Delta<BlockAddress>) {
    if (localAdmission && participant?.observesReceipts()) localDelta = delta;
    const replacements = delta.splices ?? (delta.splice ? [delta.splice] : []);
    if (retainSelectionThroughEdits && remembered) {
      for (const { at, removedScalars, insertedScalars } of replacements) {
        remembered.anchor = rebaseSelectionGap(remembered.anchor, at, removedScalars, insertedScalars);
        remembered.head = rebaseSelectionGap(remembered.head, at, removedScalars, insertedScalars);
      }
    }
    if (composition) {
      if (!localAdmission && participant?.observesReceipts()) participant.withdrawn();
      endCompositionAndRestoreProjection(delta.splice, delta.splices);
      surface.blur();
      report('Composition cancelled after a concurrent edit.');
      return;
    }
    if (!replacements.length) return;
    const ownsNativeSelection = !retainSelectionThroughEdits || surface.ownerDocument.activeElement === surface;
    const directedSelection = dispatchingHere || !ownsNativeSelection ? undefined : readDirectedUtf16Selection();
    let anchor = directedSelection?.anchor, head = directedSelection?.head;
    // Remove the sparse effect shells before native RunDirectory mutation.
    // A successfully installed exact local receipt may renew them afterwards.
    projection.clearGeneratedRuns(true);
    if (delta.splices) projection.replaceSurroundData(delta.splices);
    else if (delta.splice) projection.replaceData(delta.splice.unit, delta.splice.removed.length, delta.splice.inserted);
    for (const replacement of replacements) {
      if (anchor !== undefined && head !== undefined) {
        anchor = rebaseSelectionGap(anchor, replacement.unit, replacement.removed.length, replacement.inserted.length);
        head = rebaseSelectionGap(head, replacement.unit, replacement.removed.length, replacement.inserted.length);
      }
    }
    if (anchor !== undefined && head !== undefined) setDirectedUtf16Selection(anchor, head);
    if (!localAdmission && participant?.observesReceipts()) participant.withdrawn();
  }
  /** Keep provisional composition native. For committed input, use the browser target range or directed selection and dispatch one admitted text or history command. */
  function handleBeforeInput(event: Event) {
    const eventData = event as InputEvent;
    if (eventData.defaultPrevented || (composition && eventData.isComposing)) {
      return;
    }
    eventData.preventDefault();
    let range: StaticRange|undefined = eventData.getTargetRanges()[0];
    let bounds;
    try {
      bounds = range
        ? [
            convertDomBoundaryToTextOffset(range.startContainer, range.startOffset),
            convertDomBoundaryToTextOffset(range.endContainer, range.endOffset),
          ]
        : readOrderedUtf16Range();
    } catch (error) {
      // Provisional descendants do not carry canonical Block coordinates. Refuse
      // a stale target range without dispatching a partial replacement.
      report(String(error));
      return;
    }
    if (!bounds) {
      return;
    }
    if (participant && !eventData.isComposing) {
      const result = participant.beforeInput({event:eventData,start:editor.scalarAt(bounds[0]),end:editor.scalarAt(bounds[1]),revision:editor.revision});
      if (result === 'consume') return;
      if (result === 'recompute') {
        range = undefined;
        bounds = readOrderedUtf16Range();
        if (!bounds) return;
      }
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
      if ((backward && at === 0) || (!backward && at === projection.length())) {
        return;
      }
      const sel = surface.ownerDocument.getSelection()!;
      sel.modify(
        'extend',
        backward ? 'backward' : 'forward',
        eventData.inputType.includes('Word') ? 'word' : 'character',
      );
      bounds = readOrderedUtf16Range() ?? bounds;
      setDirectedUtf16Selection(at, at);
    }
    switch (eventData.inputType) {
      case 'insertText':
      case 'insertReplacementText':
        if (eventData.data !== null) {
          dispatchUtf16RangeReplacement(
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
        dispatchUtf16RangeReplacement(bounds[0], bounds[1], '\n');
        break;
      case 'historyUndo':
      case 'historyRedo':
        dispatchHistoryAndRestoreSelection(eventData.inputType === 'historyUndo' ? 'undo' : 'redo');
        break;
      default:
        if (eventData.inputType.startsWith('delete')) {
          dispatchUtf16RangeReplacement(bounds[0], bounds[1], '');
        }
    }
  }
  surface.addEventListener('beforeinput', handleBeforeInput, options);
  surface.addEventListener(
    'input',
    () => {
      if (!composition) {
        restoreSurfaceFromEditor();
      } // recover an uncancellable browser edit
    },
    options,
  );
  surface.addEventListener('dragstart', (event) => event.preventDefault(), options);
  surface.addEventListener('drop', (event) => event.preventDefault(), options);
  const column =
    navigationScrollport &&
    trackVerticalCaret(
      surface,
      projection,
      nativeSelection,
      navigationScrollport,
      caretRect,
      events.signal,
    );
  /** Read just the requested current UTF-16 gap. A renderer may supply its existing
   * geometry cache. Standalone native surfaces can measure their own one-point range. */
  function caretRect(unit: number) {
    if (exactCaret) return exactCaret(unit);
    const boundary = projection.boundaryAt(unit),
      range = surface.ownerDocument.createRange();
    range.setStart(boundary.node, boundary.offset);
    range.collapse(true);
    return range.getBoundingClientRect();
  }
  /** Offer a collapsed boundary caret to Block navigation only after native shaped-text
   * movement is exhausted. Horizontal bidi and vertical line geometry are consulted only for
   * the relevant arrow. */
  function tryBoundaryNavigation(eventData: KeyboardEvent) {
    if (
      !navigation ||
      composition ||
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
    const directedSelection = readDirectedUtf16Selection();
    if (!directedSelection || directedSelection.head !== directedSelection.anchor) {
      return;
    }
    const unit = directedSelection.head;
    const horizontal = direction === 'left' || direction === 'right';
    if (horizontal && unit !== 0 && unit !== projection.length()) {
      return;
    }
    const style = getComputedStyle(surface);
    if (style.writingMode !== 'horizontal-tb') {
      return;
    }
    let advance = direction === 'down' || (direction === 'right') !== (style.direction === 'rtl');
    const entryColumn = horizontal ? undefined : column?.preferredAt(unit, eventData.repeat);
    if (horizontal && projection.length()) {
      // At a logical endpoint a bidi run can still have a native visual neighbour.
      // Consult the browser's shaped caret before offering a Block transition.
      const sel = surface.ownerDocument.getSelection()!;
      sel.modify('move', direction as 'left' | 'right', 'character');
      const nativeMoved =
        surface.contains(sel.focusNode) && readDirectedUtf16Selection()?.head !== unit;
      setDirectedUtf16Selection(unit, unit);
      if (nativeMoved) {
        return;
      }
      advance = unit === projection.length();
    } else if (!horizontal) {
      advance = direction === 'down';
      if (projection.length() && unit !== (advance ? projection.length() : 0)) {
        // A collapsed range gives the browser-shaped line box for one UTF-16 gap.
        // Layout can round two caret rectangles on the same line differently.
        // One CSS pixel is the existing comparison tolerance, not a line-height assumption.
        const sameLineTolerancePx = 1;
        const current = caretRect(unit);
        const edge = caretRect(advance ? projection.length() : 0);
        if (!current || !edge || current.bottom <= current.top || edge.bottom <= edge.top) return;
        if (Math.abs(current.top - edge.top) > sameLineTolerancePx) {
          if (column?.resumeClippedColumn(advance, unit)) eventData.preventDefault();
          return;
        }
      }
    }
    const gap = editor.scalarAt(unit);
    navigation.remember(gap);
    if (navigation.move({ direction, advance }, gap, entryColumn)) {
      eventData.preventDefault();
    }
  }
  let remembered:
    | {
        /** Saved fixed scalar endpoint from the last selection before blur. */
        anchor: number;
        /** Saved moving scalar endpoint, preserving backwards selections. */
        head: number;
        /** Owner revision at capture for an ordinary revocable blur bookmark. */
        revision: number;
      }
    | undefined;
  if (navigation || externalKeys || rememberSelectionOnBlur) {
    surface.addEventListener(
      'blur',
      () => {
        const directedSelection = readDirectedUtf16Selection();
        if (!mounted || composition || !directedSelection) {
          if (rememberSelectionOnBlur) remembered = undefined;
          return;
        }
        const head = editor.scalarAt(directedSelection.head);
        if (externalKeys || rememberSelectionOnBlur) {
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
    if (participant && !eventData.isComposing && !composition && participant.keydown(eventData)) {
      eventData.preventDefault();
      return;
    }
    if (
      eventData.ctrlKey ||
      eventData.metaKey ||
      /^(Arrow|Home|End|Page|Tab|Escape)/.test(eventData.key)
    ) {
      breakTypingAndClipboardContinuity();
    }
    if (
      !['ArrowUp', 'ArrowDown'].includes(eventData.key) ||
      eventData.shiftKey ||
      eventData.altKey ||
      eventData.ctrlKey ||
      eventData.metaKey
    )
      column?.clear();
    if (arrows[eventData.key]) {
      tryBoundaryNavigation(eventData);
    }
    if (
      composition ||
      eventData.isComposing ||
      !(eventData.ctrlKey || eventData.metaKey) ||
      eventData.key.toLowerCase() !== 'z'
    ) {
      return;
    }
    eventData.preventDefault();
    dispatchHistoryAndRestoreSelection(eventData.shiftKey ? 'redo' : 'undo');
  }
  if (!externalKeys) {
    surface.addEventListener('keydown', keydown, options);
  }
  /** Write a nonempty native selection to the event clipboard. Leave browser behavior intact when data cannot be supplied. */
  function copySelectedText(eventData: ClipboardEvent) {
    if (eventData.defaultPrevented || composition || !eventData.clipboardData) {
      return;
    }
    const bounds = readOrderedUtf16Range();
    if (!bounds || bounds[0] === bounds[1]) {
      if (projection.hasGeneratedRuns() && bounds) {
        eventData.clipboardData.setData('text/plain','');
        eventData.preventDefault();
      }
      return;
    }
    try {
      eventData.clipboardData.setData(
        'text/plain',
        projection.substringData(bounds[0], bounds[1] - bounds[0]),
      );
      eventData.preventDefault();
    } catch (error) {
      report(String(error));
    }
  }
  surface.addEventListener('copy', () => settleEffect('clipboard'), options);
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
    const source = readDirectedUtf16Selection();
    if (!source) {
      return;
    }
    try {
      const text = kind === 'paste' ? await clipboard.readText() : '';
      if (kind === 'cut') {
        await clipboard.writeText(projection.substringData(bounds[0], bounds[1] - bounds[0]));
      }
      if (
        !mounted ||
        composition ||
        generation !== clipboardGeneration ||
        editor.revision !== base ||
        surface.ownerDocument.activeElement !== surface
      ) {
        return;
      }
      const current = readDirectedUtf16Selection();
      if (current?.anchor === source.anchor && current.head === source.head) {
        dispatchUtf16RangeReplacement(...bounds, text.replace(/\r\n?/g, '\n'), base);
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
    const bounds = readOrderedUtf16Range();
    if (!bounds || bounds[0] === bounds[1] || composition) {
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
        projection.substringData(bounds[0], bounds[1] - bounds[0]),
      );
      dispatchUtf16RangeReplacement(...bounds, '');
    } catch (error) {
      report(String(error));
    }
  }
  surface.addEventListener('cut', () => settleEffect('clipboard'), options);
  surface.addEventListener('cut', cutSelectedText, options);
  /** Use event text when available; otherwise start a versioned clipboard read. Only plain text crosses the command boundary. */
  function pastePlainText(eventData: ClipboardEvent) {
    if (eventData.defaultPrevented) {
      return;
    }
    eventData.preventDefault();
    const bounds = readOrderedUtf16Range();
    if (!bounds || composition) {
      return;
    }
    if (!eventData.clipboardData) {
      void transferClipboard('paste', bounds);
      return;
    }
    if (eventData.clipboardData.types.includes('text/plain')) {
      dispatchUtf16RangeReplacement(
        ...bounds,
        eventData.clipboardData.getData('text/plain').replace(/\r\n?/g, '\n'),
      );
    }
  }
  surface.addEventListener('paste', () => settleEffect('clipboard'), options);
  surface.addEventListener('paste', pastePlainText, options);
  surface.addEventListener(
    'compositionstart',
    () => {
      settleEffect('composition');
      projection.clearGeneratedRuns();
      composition = { selection: readDirectedUtf16Selection(), revision: editor.revision };
      projection.suspendStyles();
      compositionChanged?.(true);
    },
    options,
  );
  /** Restore admissible native boundaries before announcing the IME handoff. The session
   * expires even if recovery throws. Subsequent committed edits follow the regular writer path. */
  function endCompositionAndRestoreProjection(splice?: Delta['splice'], splices?: Delta['splices']) {
    composition = undefined;
    try {
      restoreSurfaceFromEditor(splice, splices);
    } finally {
      compositionChanged?.(false);
    }
  }
  /** Discard the provisional DOM, restore the captured direction and submit committed composition text at its initial revision. A concurrent delta already cancels this session. */
  function commitComposition(eventData: CompositionEvent) {
    if (!composition || !mounted) {
      return;
    }
    const { selection: directedUnits, revision } = composition;
    endCompositionAndRestoreProjection();
    if (!directedUnits) {
      return;
    }
    setDirectedUtf16Selection(directedUnits.anchor, directedUnits.head);
    if (eventData.data) {
      dispatchUtf16RangeReplacement(
        Math.min(directedUnits.anchor, directedUnits.head),
        Math.max(directedUnits.anchor, directedUnits.head),
        eventData.data,
        revision,
      );
    }
  }
  surface.addEventListener('compositionend', commitComposition, options);
  const inputEffects: OccurrenceInputEffects = {
    register(next) {
      if (participant) throw Error('Occurrence already has an input effect participant');
      participant = next;
      return () => { if (participant === next) { participant = undefined; projection.clearGeneratedRuns(); } };
    },
    dispatching: () => localAdmission,
    literal(start, end, text, revision) {
      if (editor.revision !== revision || !mounted) return;
      return dispatchUtf16RangeReplacement(editor.unitAt(start),editor.unitAt(end),text,revision,false,
        surface.ownerDocument.activeElement === surface);
    },
    surround(start,end,prefix,suffix,revision) {
      if (editor.revision !== revision || !mounted) return;
      breakTypingAndClipboardContinuity();
      const before = readDirectedUtf16Selection();
      const after = editor.unitAt(end) + prefix.length + suffix.length;
      localAdmission = dispatchingHere = true;
      localDelta = undefined;
      try {
        const receipt = editor.dispatch({kind:'surroundRange',start,end,prefix,suffix},revision,{
          occurrence,before:before && [before.anchor,before.head],after:[after,after],
        });
        setDirectedUtf16Selection(after,after);
        publishLocalReceipt(receipt,'surroundRange');
        return receipt;
      } catch(error) { report(String(error)); }
      finally { localAdmission = dispatchingHere = false; localDelta=undefined; }
    },
    settle: settleEffect,
    setRuns(items) {
      projection.setGeneratedRuns(items.map(item=>({element:item.element,unit:editor.unitAt(item.gap)})));
    },
    side: projection.generatedSide,
    place: projection.placeGeneratedSide,
  };
  return {
    inputEffects,
    apply: reconcileNativeTextWithDelta,
    keydown,
    selected: readOrderedUtf16Range,
    /** Read directed scalar gaps for this surface. An ordinary blur bookmark
     * expires with its revision. A retained pane rebases its own bookmark. */
    directed() {
      const bookmark = remembered && (retainSelectionThroughEdits || remembered.revision === editor.revision)
        ? remembered : undefined;
      if (rememberSelectionOnBlur && surface.ownerDocument.activeElement !== surface &&
          bookmark)
        return { anchor: bookmark.anchor, head: bookmark.head };
      const directedUnits = readDirectedUtf16Selection();
      if (directedUnits) {
        return {
          anchor: editor.scalarAt(directedUnits.anchor),
          head: editor.scalarAt(directedUnits.head),
        };
      }
      if (
        surface.ownerDocument.activeElement !== surface &&
        bookmark
      ) {
        return { anchor: bookmark.anchor, head: bookmark.head };
      }
    },
    /** Restore a structural bookmark in scalar gaps, clamped to the current Block length before
     * converting to DOM offsets. */
    restoreSelection(anchor: BlockScalarGap, head: BlockScalarGap, preventScroll = false) {
      surface.focus({ preventScroll });
      setDirectedUtf16Selection(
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
      setDirectedUtf16Selection(unit, unit);
    },
    focusVertical: column?.enter,
    history: dispatchHistoryAndRestoreSelection,
    get composing() {
      return composition !== undefined;
    },
    dispose() {
      settleEffect('dispose');
      participant?.withdrawn();
      participant = undefined;
      mounted = false;
      events.abort();
      if (composition) {
        composition = undefined;
        compositionChanged?.(false);
      }
    },
  };
}
