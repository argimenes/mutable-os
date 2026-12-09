/**
 * Project a Text Block into one browser Text node with CSS Highlight ranges and an
 * inspector. Text and mark IDs come from the writer. DOM ranges, caption rows, event
 * handlers and frame requests belong to this occurrence. Only changed IDs and a visible
 * inspector band participate in ordinary typing.
 *
 * Glossary
 * [Mark](../../ontology/glossary.md#term-property) — one semantic annotation range in Block-local scalar gaps.
 * [Highlight](../../ontology/glossary.md#term-highlight) — named browser set of DOM ranges in UTF-16 offsets.
 * [Inspector](../../ontology/glossary.md#term-inspector) — paged caption list for annotation IDs.
 * [Preview](../../ontology/glossary.md#term-preview) — caller-owned temporary ranges.
 * [Frame](../../ontology/glossary.md#term-animation-frame) — one animation-frame repair of queued IDs.
 */
import type { AnnotationType, BlockScalarGap, PropertySegmentSnapshot, RetrievedBlock } from '../sdk.ts';
import { createMarkHighlight, reconcileHighlightEndpoints } from './mark-highlight.ts';
import type { ViewPort } from './views.ts';
import { inspector as mountRangeInspector } from './inspector.ts';
import { bindNativeEditingGateway } from './gateway.ts';

export interface MarkStyle {
  /** Annotation definition whose key selects this presentation style. */
  type: AnnotationType;
  /** CSS Custom Highlight registry name shared by ranges of this style. */
  highlight: string;
}
/** Host access to one mounted editor. Selection, restore and preview use Block-local scalar
 * gaps. hit accepts viewport CSS pixels. signal expires all occurrence-owned interactions. */
export interface TextSurface {
  /** Editable DOM surface from which native input and viewport hit testing originate. */
  element: HTMLElement;
  /** Mount-root element distinguishing this presentation from other views of the same Block. */
  occurrence: HTMLElement;
  /** Occurrence-checked port into the canonical text Block and its owner. */
  editor: ReturnType<ViewPort['editor']>;
  /** Mount-owned lifetime signal; abort invalidates captured interaction sources. */
  signal: AbortSignal;
  /** Read directed scalar endpoints for this occurrence, or undefined if no current selection can be recovered. */
  selection():
    | {
        /** Fixed Block-local scalar gap in the directed selection. */
        anchor: BlockScalarGap;
        /** Moving Block-local scalar gap, which may precede the anchor. */
        head: BlockScalarGap;
      }
    | undefined;
  /** Convert a viewport point in CSS pixels into a Block-local scalar gap; undefined when the point is outside this text. */
  hit(x: number, y: number): BlockScalarGap | undefined;
  /** Focus this occurrence and restore the supplied directed scalar gaps, clamped to the current text length. */
  restore(anchor: BlockScalarGap, head: BlockScalarGap): void;
  /** Add temporary CSS Highlight ranges for these scalar intervals. Return the cleanup for just this preview. */
  preview(
    scalarRanges: readonly {
      /** Inclusive start scalar gap of this temporary interval. */
      start: BlockScalarGap;
      /** Exclusive end scalar gap of this temporary interval. */
      end: BlockScalarGap;
    }[],
  ): () => void;
  /** True while native IME owns a provisional draft in this occurrence. */
  composing(): boolean;
  /** Offer a physical keyboard event to the occurrence’s native editing gateway. */
  keydown(event: KeyboardEvent): void;
}
export interface TextViewOptions {
  /** Return the opaque history and input scope for this mount root. */
  keyScope?(occurrence: HTMLElement): object;
  /** Restore a structural bookmark through this occurrence’s host after history replay. */
  restoreFocus?(occurrence: HTMLElement, bookmark: import('../sdk.ts').FocusBookmark): void;
  /** Receive the mounted input adapter so the host can register scoped gestures and menus. */
  surface?(surface: TextSurface): void;
  /** Owner dirty/history indicators are displayed unless this option is false. */
  showOwnerStatus?: boolean;
  /** Optional plain-text clipboard adapter for asynchronous native clipboard operations. */
  clipboard?: Pick<Clipboard, 'readText' | 'writeText'>;
}
/** Present a saved Block interval as native read-only text. Its single text node preserves
 * shaping across overlapping effects. Resolve visible scalar gaps to native offsets once,
 * and use the same registered highlight allocator as the live Text view. Cleanup is registered
 * before binding effects so a failed mount releases the ranges installed so far. */
function mountRetrievedText(port: ViewPort, snapshot: RetrievedBlock, styles: readonly MarkStyle[]) {
  const element = port.host.ownerDocument.createElement('div');
  element.className = 'flow';
  const node = port.host.ownerDocument.createTextNode(snapshot.text);
  element.append(node);
  port.host.append(element);
  port.presentBlockProperties?.({ content: element, semantics: element });
  const byType = new Map(styles.map((style) => [style.type.key, style.highlight]));
  const contributions: { name: string; range: Range; group: Highlight }[] = [];
  port.onClose(() => {
    for (const { name, range, group } of contributions) {
      group.delete(range);
      if (!group.size && CSS.highlights.get(name) === group) CSS.highlights.delete(name);
    }
  });
  if (!snapshot.segments.length || !globalThis.CSS?.highlights) return;
  const offsets = [0];
  let units = 0;
  for (const scalar of snapshot.text) {
    units += scalar.length;
    offsets.push(units);
  }
  for (const { header, segment } of snapshot.segments) {
    const { anchor } = segment;
    const name = byType.get(header.type);
    if (!name || anchor.kind === 'point') continue;
    const effect = createMarkHighlight(name);
    if (!effect) continue;
    contributions.push({ name, ...effect });
    const start = Math.max(snapshot.interval.start, anchor.start) - snapshot.interval.start;
    const end = Math.min(snapshot.interval.end, anchor.end) - snapshot.interval.start;
    reconcileHighlightEndpoints(effect.range, node, offsets[start], offsets[end]);
  }
}

/** Install editing, highlights and inspector for this port. Read the whole Block once on
 * mount. Subscribe to synchronous text deltas and coalesce range repair within one frame. */
export function mountText(
  port: ViewPort,
  styles: readonly MarkStyle[] = port.markStyles(),
  options: TextViewOptions = {},
) {
  if (port.retrieved) return mountRetrievedText(port, port.retrieved, styles);
  const editor = port.editor();
  const initialText = editor.read();
  const article = document.createElement('section');
  article.innerHTML =
    '<div class="tools"></div><div class="passage"><div class="flow" role="textbox" aria-label="Passage" aria-multiline="true" contenteditable="plaintext-only" spellcheck="false"></div></div><aside><h3>Standoff ranges</h3><ul></ul></aside><output aria-live="polite"></output>';
  port.host.append(article);
  // The semantic wrapper contains only the passage. Toolbar/inspector text stays outside its accessible heading.
  const editableSurface = article.querySelector<HTMLElement>('.flow')!;
  port.presentBlockProperties?.({ content: editableSurface, semantics: editableSurface.parentElement! });
  const node = document.createTextNode(initialText);
  editableSurface.append(node);
  const toolbar = article.querySelector('.tools')!;
  const list = article.querySelector('ul')!;
  const status = article.querySelector('output')!;
  const events = new AbortController();
  const styleByType = new Map(styles.map((style) => [style.type.key, style]));
  const rangeInspector = mountRangeInspector(list, editor, styleByType, events.signal);
  const highlightsByMark = new Map<
    number,
    {
      /** Live browser Range tracking this mark inside this occurrence’s Text node. */
      range: Range;
      /** Shared CSS Highlight that contains this occurrence’s Range. */
      group: Highlight;
    }
  >();
  const pendingMarkIds = new Set<number>();
  const membershipChanges = new Set<number>();
  let frame: number | undefined;
  let captionsDirty = false;
  function removeHighlight(id: number) {
    const entry = highlightsByMark.get(id);
    if (entry) {
      entry.group.delete(entry.range);
      highlightsByMark.delete(id);
    }
  }
  /** Maintain one live DOM Range for the mark ID in its shared style group. Convert current
   * scalar endpoints to native offsets and write only changed endpoints. */
  function reconcileMarkHighlight(mark: PropertySegmentSnapshot) {
    let entry = highlightsByMark.get(mark.id);
    if (!entry) {
      const style = styleByType.get(mark.type);
      if (!style) return;
      entry = createMarkHighlight(style.highlight);
      if (!entry) return;
      highlightsByMark.set(mark.id, entry);
    }
    reconcileHighlightEndpoints(entry.range, node, editor.unitAt(mark.start), editor.unitAt(mark.end));
  }
  /** Recreate all known ranges and inspector membership after mount or native projection
   * recovery. Normal committed typing uses the incremental subscriber below. */
  function rebuildHighlightsAndInspector() {
    pendingMarkIds.clear();
    membershipChanges.clear();
    for (const id of highlightsByMark.keys()) {
      removeHighlight(id);
    }
    const marks = editor.marks();
    for (const mark of marks) {
      reconcileMarkHighlight(mark);
    }
    rangeInspector.reset(marks);
    captionsDirty = false;
  }
  // One frame repairs live DOM range endpoints and inspector membership.
  // The accepted text patch itself happens synchronously in input.apply.
  function flushPendingMarkProjections() {
    frame = undefined;
    if (input.composing) {
      return;
    }
    for (const id of pendingMarkIds) {
      // A later splice may have translated this ID since the frame was queued.
      const mark = editor.mark(id);
      if (mark) {
        reconcileMarkHighlight(mark);
      } else {
        removeHighlight(id);
      }
      if (membershipChanges.has(id)) {
        rangeInspector.member(id, !!mark);
      }
    }
    pendingMarkIds.clear();
    membershipChanges.clear();
    if (captionsDirty) {
      rangeInspector.render();
    }
    captionsDirty = false;
  }
  const input = bindNativeEditingGateway(
    editableSurface,
    node,
    editor,
    (message) => {
      status.textContent = message;
    },
    rebuildHighlightsAndInspector,
    {
      clipboard: options.clipboard,
      navigation: port.navigation,
      externalKeys: !!options.keyScope,
      historyFocus: options.restoreFocus &&
        options.keyScope && {
          scope: options.keyScope(port.occurrence),
          restore: (bookmark) => options.restoreFocus!(port.occurrence, bookmark),
        },
    },
  );
  port.navigation?.target(input);
  options.surface?.({
    keydown: input.keydown,
    element: editableSurface,
    occurrence: port.occurrence,
    editor,
    signal: events.signal,
    selection: input.directed,
    restore: input.restoreSelection,
    composing: () => input.composing,
    hit(x, y) {
      const caret = editableSurface.ownerDocument.caretRangeFromPoint(x, y);
      if (caret?.startContainer === node) {
        return editor.scalarAt(caret.startOffset);
      }
    },
    /** Borrow the shared transient highlight group. Own only this call’s Range objects and
     * remove them on explicit release or occurrence abort. */
    preview(spans) {
      const name = 'chrysalis-preview';
      const group = CSS.highlights.get(name) ?? new Highlight();
      const owned = spans.map((span) => {
        const range = new Range();
        range.setStart(node, editor.unitAt(span.start));
        range.setEnd(node, editor.unitAt(span.end));
        return range;
      });
      CSS.highlights.set(name, group);
      for (const range of owned) {
        group.add(range);
      }
      /** Delete only the temporary ranges created by this preview. Remove an empty group only
       * if the shared registry still points to the same group. */
      function clear() {
        for (const range of owned) {
          group.delete(range);
        }
        if (!group.size && CSS.highlights.get(name) === group) {
          CSS.highlights.delete(name);
        }
        events.signal.removeEventListener('abort', clear);
      }
      events.signal.addEventListener('abort', clear, { once: true });
      return clear;
    },
  });
  /** Keep focus in the passage during toolbar presses so the action reads its selection.
   * Report command refusals in the occurrence output. */
  function appendToolbarButton(label: string, action: () => void) {
    const el = document.createElement('button');
    el.textContent = label;
    el.addEventListener('mousedown', (e) => e.preventDefault(), { signal: events.signal });
    el.addEventListener(
      'click',
      () => {
        try {
          action();
        } catch (error) {
          status.textContent = String(error);
        }
      },
      { signal: events.signal },
    );
    toolbar.append(el);
  }
  list.addEventListener(
    'click',
    (event) => {
      const target = event.target;
      if (!(target instanceof HTMLButtonElement)) {
        return;
      }
      const id = Number(target.closest('li')?.dataset.id);
      try {
        editor.dispatch({ kind: 'remove', id }, editor.revision);
      } catch (error) {
        status.textContent = String(error);
      }
    },
    { signal: events.signal },
  );
  for (const style of styles) {
    appendToolbarButton('Mark ' + style.type.label, () => {
      const selectionUtf16Range = input.selected();
      if (!selectionUtf16Range || selectionUtf16Range[0] === selectionUtf16Range[1]) {
        throw Error('Select text in the passage first.');
      }
      editor.dispatch(
        {
          kind: 'annotate',
          start: editor.scalarAt(selectionUtf16Range[0]),
          end: editor.scalarAt(selectionUtf16Range[1]),
          type: style.type.key,
        },
        editor.revision,
      );
    });
  }
  for (const kind of ['undo', 'redo'] as const) {
    appendToolbarButton(kind === 'undo' ? 'Undo' : 'Redo', () => input.history(kind));
  }
  rebuildHighlightsAndInspector();
  function refreshHistoryAndDirtyIndicators() {
    status.textContent =
      'Revision ' + editor.revision + ' · ' + (editor.dirty ? 'Modified' : 'Unmodified');
  }
  /** Patch the text first. Queue property IDs with explicit changes and surviving boundaries
   * collapsed by the DOM splice. Current positions are resolved on the eventual frame. */
  const release = editor.subscribe((delta) => {
    input.apply(delta);
    for (const change of delta.properties) {
      const id = 'before' in change ? change.before.id : change.after.id;
      pendingMarkIds.add(id);
      if (change.kind !== 'reanchored') {
        membershipChanges.add(id);
      }
    }
    // replaceData collapses endpoints in the cut onto its left edge. Surviving
    // logical endpoints following the insertion at its right edge need repair.
    const splice = delta.splice;
    if (splice?.insertedScalars) {
      for (const id of editor.boundaries(splice.at + splice.insertedScalars)) {
        pendingMarkIds.add(id);
      }
    }
    captionsDirty ||=
      delta.properties.length > 0 || (!!splice && rangeInspector.affected(splice.at));
    if ((pendingMarkIds.size || captionsDirty) && frame === undefined) {
      frame = requestAnimationFrame(() => {
        try {
          flushPendingMarkProjections();
        } catch (reason) {
          port.invalidate(reason);
        }
      });
    }
  });
  if (options.showOwnerStatus !== false) {
    refreshHistoryAndDirtyIndicators();
    editor.subscribeOwner('revision', refreshHistoryAndDirtyIndicators);
    editor.subscribeOwner('dirty', refreshHistoryAndDirtyIndicators);
  }
  /** Cancel pending visual work before releasing editor subscriptions, input listeners and
   * highlights. A highlight style group can also be in use by another occurrence. */
  port.onClose(() => {
    if (frame !== undefined) {
      cancelAnimationFrame(frame);
    }
    pendingMarkIds.clear();
    membershipChanges.clear();
    events.abort();
    release();
    input.dispose();
    for (const id of highlightsByMark.keys()) {
      removeHighlight(id);
    }
    for (const { highlight } of styles) {
      if (globalThis.CSS?.highlights?.get(highlight)?.size === 0) {
        CSS.highlights.delete(highlight);
      }
    }
  });
}
