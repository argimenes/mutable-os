/**
 * Project a Text Block into native text runs with registered drawing, CSS Highlights and an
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
import type {
  AnnotationType,
  BlockScalarGap,
  PropertySegmentSnapshot,
  RetrievedBlock,
  SourceInterval,
} from '../sdk.ts';
import { readCharacterStandoff } from '../sdk.ts';
import { createMarkHighlight, reconcileHighlightEndpoints } from './mark-highlight.ts';
import type { ViewPort } from './views.ts';
import { inspector as mountRangeInspector } from './inspector.ts';
import { bindNativeEditingGateway } from './gateway.ts';

import { createTextProjection } from './text-projection.ts';
import { mountSegmentPresentation } from './segment-presentation.ts';
import type { FrameScope } from './frame-coordinator.ts';
import type { RenderSlice } from './standoff-rendering.ts';
import type { CellRunRead, CellRunRequest } from './cell-runs.ts';

/** Inspection of one mounted occurrence. Reading the latest published slice or
 * counters does not measure layout. Hosts can report layout changes they own. */
/** One display-only outcome of an exact native formatting toggle. Ranges are
 * half-open Block-local scalar gaps. Omitting a Segment does not retire its authored identity. */
export type FormattingPreview =
  | { readonly kind: 'add'; readonly type: string; readonly range: SourceInterval }
  | { readonly kind: 'omit'; readonly segment: number };

export interface PresentationInspection {
  /** Borrow one transient formatting contribution for this exact live mount and source revision.
   * Replace or clear it without writing the Document. Either lifetime retires the offer. */
  borrowFormattingPreview?(revision: number, lifetime: AbortSignal): {
    replace(effect?: FormattingPreview): void;
  };
  /** Release contextual placement on independent metric changes, rather than on its own preview. */
  observeIndependentLayout?(withdraw: () => void): () => void;

  /** Receive the mounted inventory and ordered immutable changes until release. Rows capture
   * the image at publication. Deferred consumers recheck slice(id) for present eligibility. */
  observeCurrent(
    owner: FrameScope,
    receive: (notice: import('./geometry-observation.ts').GeometryNotice) => void,
  ): () => void;
  /** Ask for a publication on recovery of this pending drawing, even for equal boxes.
   * The existing demand owns the measurement. Ordinary peeks subscribe to nothing. */
  requestCurrent(segment: string | number): void;
  /** Passive, cold enumeration for explicit cursor recovery. Cost follows mounted drawing bindings. */
  snapshot(): import('./geometry-observation.ts').GeometryNotice;
  /** Acquire raw physical fragments for a half-open source scalar interval at this revision.
   * A point uses equal gaps. Update repins. Optional changed runs in the owner’s Paint
   * after installation. Both component and occurrence retire the handle. */
  requestFragments(
    owner: FrameScope,
    interval: SourceInterval,
    changed?: () => void,
  ): {
    /** Replace the demand with current source coordinates. */ update(
      interval: SourceInterval,
    ): void;
    /** End this demand without affecting coincident consumers. */ release(): void;
    /** Passive latest measurement, absent after expiry or source revision change. */
    read(): import('./occurrence-geometry.ts').GeometrySnapshot | undefined;
  };
  /** Read detached linguistic runs at the supplied live source revision. Invoke
   * in an eligible Measure reaction on this inspection's frame. A targeted word
   * has bounded source context. An explicit inventory can read this whole Block.
   * Returned rectangles describe this occurrence at that reaction only. */
  readCellRuns(request: CellRunRequest, revision: number): CellRunRead;
  /** Map already measured occurrence-local CSS boxes to viewport coordinates
   * using the installed presentation transform within one measure reaction. */
  projectViewportBoxes(): ((box: { x: number; y: number; width: number; height: number }) => DOMRect) | undefined;
  /** A scheduling lifetime for host consumers, independent of the geometry writer. */
  frame: FrameScope;
  /** Observe changed or removed Segment identities. Subscribe before initial
   * measurement to observe the first generation. Returns this observer's withdrawal. */
  observeGeometry(
    receive: (changed: readonly (string | number)[]) => void,
    failed?: (reason: unknown) => void,
  ): () => void;
  /** Native content surface, uniquely scoped to this mount. */
  surface: HTMLElement;
  /** Cumulative work since this mount was created. */
  metrics(): Readonly<Record<string, number>>;
  /** Latest coherent drawing for a source Segment, absent until measured or after disposal. */
  slice(segment: string | number): RenderSlice | undefined;
  /** Source Segment IDs with fragments sharing the final visible stroke lane. */
  overflowSegments(): readonly (string | number)[];
  /** Request a new generation when the host changes local layout. */
  invalidateLayout(): void;
}
/** One borrowed browser Range plus its current native endpoints in this occurrence. */
interface PositionedHighlight {
  /** Inclusive UTF-16 gap in the occurrence's concatenated Text nodes. */
  start: number;
  /** Exclusive UTF-16 gap in the same occurrence. */
  end: number;
  /** The browser object contributed by this preview or saved mark. */
  range: Range;
}
export interface MarkStyle {
  /** Annotation definition whose key selects this presentation style. */
  type: AnnotationType;
  /** CSS Custom Highlight registry name shared by ranges of this style. */
  highlight: string;
}
/** Host access to one mounted editor. Selection, restore and preview use Block-local scalar
 * gaps. hit accepts viewport CSS pixels. signal expires all occurrence-owned interactions. */
export interface TextSurface {
  /** Optional occurrence-local typed-input, receipt and generated effect UI. */
  inputEffects?: import('./occurrence-input-effects.ts').OccurrenceInputEffects;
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
  /** Focus this occurrence and restore directed scalar gaps clamped to current
   * Text length. A pane can request its existing scroll position. */
  restore(anchor: BlockScalarGap, head: BlockScalarGap, preventScroll?: boolean): void;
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
  /** Present live source deltas without an input gateway, authoring tools or native editable surface. */
  readOnly?: boolean;
  /** Offer replacement and local mark creation without removal or owner history controls. */
  restrictedCommands?: boolean;
  /** Recheck narrow live write access on focus or refusal. Admission remains
   * with the source and can still refuse the proposed edit. */
  permitsMountedEditing?: () => boolean;
  /** Use a shaped horizontal CSS-pixel column for vertical entry into another Text Block.
   * Older consumers can continue requesting their scalar-gap transfer policy. */
  navigationScrollport?:HTMLElement;
  /** Observe the same scoped presentation capability for live and retrieved occurrences. */
  presentation?(inspection: PresentationInspection, block: string): void;
  /** Report an isolated drawing provider failure to the host. */
  rendererFailed?(type: string, reason: unknown): void;
  /** Return the opaque history and input scope for this mount root. */
  keyScope?(occurrence: HTMLElement): object;
  /** Allow a borrower to read the last directed selection after focus transfer. */
  rememberSelectionOnBlur?: boolean;
  /** Rebase the dormant scalar bookmark while the pane retains this occurrence. */
  retainSelectionThroughEdits?: boolean;
  /** Restore a structural bookmark through this occurrence’s host after history replay. */
  restoreFocus?(occurrence: HTMLElement, bookmark: import('../sdk.ts').FocusBookmark): void;
  /** Receive the mounted input adapter so the host can register scoped gestures and menus. */
  surface?(surface: TextSurface, inspection?: PresentationInspection): void;
  /** Owner dirty/history indicators are displayed unless this option is false. */
  showOwnerStatus?: boolean;
  /** Optional plain-text clipboard adapter for asynchronous native clipboard operations. */
  clipboard?: Pick<Clipboard, 'readText' | 'writeText'>;
}
/** Install native runs and registered drawings on an immutable saved interval.
 * Build the scalar-to-native gap table once for the visible text. The snapshot
 * supplies semantics throughout the occurrence lifetime, including after source edits. */
function mountRetrievedText(
  port: ViewPort,
  snapshot: RetrievedBlock,
  styles: readonly MarkStyle[],
  options: TextViewOptions,
) {
  const element = port.host.ownerDocument.createElement('div');
  element.className = 'flow';
  port.host.append(element);
  const projection = createTextProjection(element, snapshot.text);
  port.onClose(() => projection.dispose());
  const offsets = [0];
  for (const scalar of snapshot.text) offsets.push(offsets[offsets.length - 1] + scalar.length);
  const unitAt = (gap: number) => offsets[gap - snapshot.interval.start];
  const bridge =
    port.standoffPresentation &&
    mountSegmentPresentation({
      port,
      surface: element,
      container: port.host,
      projection,
      unitAt,
      prepare: () => {},
      failed: options.rendererFailed,
    });
  port.presentBlockProperties?.({
    content: element,
    semantics: element,
    invalidateLayout: bridge?.geometry.invalidateLayout,
    deferLateLayout: bridge?.deferLateLayout,
  });
  for (const hit of snapshot.segments) bridge?.stageHit(hit);
  bridge?.reconcileNativeDeclarations();
  if (bridge) options.presentation?.(bridge.inspection, port.ref.id);
  const byType = new Map(styles.map((style) => [style.type.key, style.highlight]));
  const contributions: (PositionedHighlight & {
    /** Registry key under which this saved mark contributes its Range. */
    name: string;
    /** Shared style group. Teardown removes only this contribution. */
    group: Highlight;
  })[] = [];
  const stop = projection.subscribeRepartition((from, to, styleOnly) => {
    if (!styleOnly) bridge?.geometry.invalidateText(from);
    for (const entry of contributions) {
      if (entry.end >= from && entry.start <= to)
        reconcileHighlightEndpoints(entry.range, projection, entry.start, entry.end);
    }
  });
  port.onClose(() => {
    stop();
    for (const { name, range, group } of contributions) {
      group.delete(range);
      if (!group.size && CSS.highlights.get(name) === group) CSS.highlights.delete(name);
    }
  });
  for (const { header, segment } of snapshot.segments) {
    const { anchor } = segment;
    const name = byType.get(header.type);
    if (!name || anchor.kind === 'point') continue;
    const effect = createMarkHighlight(name);
    if (!effect) continue;
    const start = unitAt(Math.max(snapshot.interval.start, anchor.start));
    const end = unitAt(Math.min(snapshot.interval.end, anchor.end));
    contributions.push({ name, ...effect, start, end });
    reconcileHighlightEndpoints(effect.range, projection, start, end);
  }
}

/** Install editing, highlights and inspector for this port. Read the whole Block once on
 * mount. Subscribe to synchronous text deltas and coalesce range repair within one frame. */
export function mountText(
  port: ViewPort | import('./views.ts').IndependentTextPort,
  styles: readonly MarkStyle[] = port.markStyles(),
  options: TextViewOptions = {},
) {
  if (port.retrieved) return mountRetrievedText(port, port.retrieved, styles, options);
  // Only owned occurrences can lend a Document TextSurface to host commands.
  // Both addresses use the same native projection, toolbar and input gateway.
  const ownedEditor = 'independent' in port ? undefined : port.editor();
  const editor = ownedEditor ?? port.editor();
  const initialText = editor.read();
  const article = document.createElement('section');
  article.innerHTML =
    '<div class="tools"></div><div class="passage"><div class="flow" role="textbox" aria-label="Passage" aria-multiline="true" contenteditable="plaintext-only" spellcheck="false"></div></div><aside><h3>Standoff ranges</h3><ul></ul></aside><output aria-live="polite"></output>';
  port.host.append(article);
  // The semantic wrapper contains only the passage. Toolbar/inspector text stays outside its accessible heading.
  const editableSurface = article.querySelector<HTMLElement>('.flow')!;
  if (options.readOnly) {
    editableSurface.contentEditable = 'false';
    editableSurface.setAttribute('aria-readonly', 'true');
    editableSurface.tabIndex = 0;
  }
  const projection = createTextProjection(editableSurface, initialText);
  port.onClose(() => projection.dispose());
  const toolbar = article.querySelector('.tools')!;
  const list = article.querySelector('ul')!;
  const status = article.querySelector('output')!;
  const events = new AbortController();
  /** Reflect a permanent downgrade when the user enters the surface or a
   * proposed edit is refused. Keep the existing read and selection projection. */
  function reflectScopedPermission() {
    if (options.permitsMountedEditing?.() !== false) return;
    editableSurface.setAttribute('contenteditable', 'false');
    editableSurface.setAttribute('aria-readonly', 'true');
    editableSurface.tabIndex = 0;
    for (const button of toolbar.querySelectorAll('button')) button.disabled = true;
  }
  if (options.permitsMountedEditing)
    editableSurface.addEventListener('focus', reflectScopedPermission, { signal: events.signal });
  const styleByType = new Map(styles.map((style) => [style.type.key, style]));
  const rangeInspector = mountRangeInspector(list, editor, styleByType, events.signal,
    !options.readOnly && !options.restrictedCommands);
  const highlightsByMark = new Map<
    number,
    {
      /** Live browser Range tracking this mark inside this occurrence’s Text node. */
      range: Range;
      /** Shared CSS Highlight that contains this occurrence’s Range. */
      group: Highlight;
    }
  >();
  // Preview endpoints retain their own native-gap positions across a style run
  // split. Only currently acquired previews participate in a text replacement.
  const previews = new Set<PositionedHighlight>();
  let nativeDraft = false;
  const pendingMarkIds = new Set<number>();
  const retiredSegments = new Set<number>();
  const changedMarks = new Set<number>();
  const changedHeaders = new Set<number>();
  const membershipChanges = new Set<number>();
  const legacyFrameKey = {};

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
    reconcileHighlightEndpoints(
      entry.range,
      projection,
      editor.unitAt(mark.start),
      editor.unitAt(mark.end),
    );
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
    // Last: an independent style resolver may commit an edit. Its delta then
    // updates a completely installed native projection and its inspector.
    for (const mark of marks) bridge?.refreshMark(mark);
    bridge?.reconcileNativeDeclarations();
  }
  // One frame repairs live DOM range endpoints and inspector membership.
  // The accepted text patch itself happens synchronously in input.apply.
  function flushPendingMarkProjections() {
    if (input?.composing) {
      return;
    }
    for (const segment of retiredSegments) bridge?.retireSourceSegment(segment);
    for (const id of changedMarks) {
      const mark = editor.mark(id);
      if (mark) bridge?.refreshMark(mark);
    }
    for (const id of changedHeaders) bridge?.refreshHeader(id);
    retiredSegments.clear();
    changedMarks.clear();
    changedHeaders.clear();
    // Partition native text first. Its moved endpoints join the same Layout repair.
    bridge?.reconcileNativeDeclarations();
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
  const bridge =
    port.standoffPresentation &&
    mountSegmentPresentation({
      port,
      surface: editableSurface,
      container: editableSurface.parentElement!,
      projection,
      editor,
      provisional: () => nativeDraft,
      pendingHeader: (id) => changedHeaders.has(id),
      unitAt: (gap) => editor.unitAt(gap),
      prepare: flushPendingMarkProjections,
      failed: options.rendererFailed,
    });
  port.presentBlockProperties?.({
    content: editableSurface,
    semantics: editableSurface.parentElement!,
    invalidateLayout: bridge?.geometry.invalidateLayout,
    deferLateLayout: bridge?.deferLateLayout,
  });
  const input = options.readOnly ? undefined : bindNativeEditingGateway(
    editableSurface,
    projection,
    editor,
    (message) => {
      status.textContent = message;
      reflectScopedPermission();
    },
    rebuildHighlightsAndInspector,
    {
      compositionChanged(active: boolean) {
        nativeDraft = active;
        bridge?.geometry.invalidateLayout();
      },
      exactCaret: bridge?.geometry.caretViewportRect,
      navigationScrollport:options.navigationScrollport,
      clipboard: options.clipboard,
      navigation: port.navigation,
      externalKeys: !!options.keyScope,
      rememberSelectionOnBlur: options.rememberSelectionOnBlur,
      retainSelectionThroughEdits: options.retainSelectionThroughEdits,
      historyFocus: options.restoreFocus &&
        options.keyScope && {
          scope: options.keyScope(port.occurrence),
          restore: (bookmark) => options.restoreFocus!(port.occurrence, bookmark),
        },
    },
  );
  // A run split or join may detach both native endpoints of a prior highlight.
  // Repair the affected native interval using the writer's local interval index.
  const stopRepartition = projection.subscribeRepartition((from, to, styleOnly) => {
    // Native style reconciliation owns metric damage. Ranges still follow moved Text nodes.
    if (bridge && !styleOnly)
      bridge.geometry.invalidateText(bridge.geometry.hasDemand() ? paragraphStartBefore(from) : 0);
    for (const preview of previews) {
      if (preview.start <= to && preview.end >= from && preview.end <= projection.length())
        reconcileHighlightEndpoints(preview.range, projection, preview.start, preview.end);
    }
    if (!highlightsByMark.size) return;
    const start = editor.scalarAt(from),
      end = editor.scalarAt(to);
    for (const mark of editor.intersect(start, end)) pendingMarkIds.add(mark.id);
    for (const gap of [start, end]) for (const id of editor.boundaries(gap)) pendingMarkIds.add(id);
    scheduleRepair();
  });
  /** A hard line break proves the preceding paragraph cannot reflow. Probe at
   * most 1024 UTF-16 units; without a proved break the safe damage origin is zero. */
  function paragraphStartBefore(unit: number) {
    if (!bridge?.geometry.preservesHardBreaks()) return 0;
    const start = Math.max(0, unit - 1024);
    const newline = projection.substringData(start, unit - start).lastIndexOf('\n');
    return newline < 0 ? 0 : start + newline + 1;
  }
  if (bridge) options.presentation?.(bridge.inspection, port.ref.id);
  if (input) port.navigation?.target(input);
  if (input && ownedEditor) options.surface?.({
    ...(!options.restrictedCommands && {inputEffects:input.inputEffects}),
    keydown: input.keydown,
    element: editableSurface,
    occurrence: port.occurrence,
    editor: ownedEditor,
    signal: events.signal,
    selection: input.directed,
    restore: input.restoreSelection,
    composing: () => input.composing,
    hit(x, y) {
      const caret = editableSurface.ownerDocument.caretRangeFromPoint(x, y);
      if (caret && editableSurface.contains(caret.startContainer)) {
        try {
          return editor.scalarAt(projection.offsetAt(caret.startContainer, caret.startOffset));
        } catch {
          return undefined;
        }
      }
    },
    /** Borrow the shared transient highlight group. Own only this call’s Range objects and
     * remove them on explicit release or occurrence abort. */
    preview(spans) {
      const name = 'chrysalis-preview';
      const group = CSS.highlights.get(name) ?? new Highlight();
      const owned = spans.map((span) => {
        const entry = {
          range: new Range(),
          start: editor.unitAt(span.start),
          end: editor.unitAt(span.end),
        };
        reconcileHighlightEndpoints(entry.range, projection, entry.start, entry.end);
        previews.add(entry);
        group.add(entry.range);
        return entry;
      });
      CSS.highlights.set(name, group);
      /** Delete only the temporary ranges created by this preview. Remove an empty group only
       * if the shared registry still points to the same group. */
      function clear() {
        for (const entry of owned) {
          previews.delete(entry);
          group.delete(entry.range);
        }
        if (!group.size && CSS.highlights.get(name) === group) {
          CSS.highlights.delete(name);
        }
        events.signal.removeEventListener('abort', clear);
      }
      events.signal.addEventListener('abort', clear, { once: true });
      return clear;
    },
  }, bridge?.inspection);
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
  if (input && !options.restrictedCommands) list.addEventListener(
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
  if (input) for (const style of styles) {
    appendToolbarButton('Mark ' + style.type.label, () => {
      const selectionUtf16Range = input.selected();
      if (!selectionUtf16Range || selectionUtf16Range[0] === selectionUtf16Range[1]) {
        throw Error('Select text in the passage first.');
      }
      // Native selection can stop inside a logical character. Validate the
      // captured source interval without moving the selection or snapping it.
      const characters = readCharacterStandoff(editor);
      const selectedCharacters = characters.requireCharacterAnchor({
        kind: 'range',
        start: editor.scalarAt(selectionUtf16Range[0]),
        end: editor.scalarAt(selectionUtf16Range[1]),
      });
      const placement = characters.toScalarAnchor(selectedCharacters);
      if (placement.kind !== 'range') throw Error('Select a text range.');
      editor.dispatch(
        {
          kind: 'annotate',
          start: placement.start,
          end: placement.end,
          type: style.type.key,
        },
        characters.revision,
      );
    });
  }
  if (input && !options.restrictedCommands) for (const kind of ['undo', 'redo'] as const) {
    appendToolbarButton(kind === 'undo' ? 'Undo' : 'Redo', () => input.history(kind));
  }
  function refreshHistoryAndDirtyIndicators() {
    status.textContent =
      'Revision ' + editor.revision + ' · ' + (editor.dirty ? 'Modified' : 'Unmodified');
  }
  /** Patch the text first. Queue property IDs with explicit changes and surviving boundaries
   * collapsed by the DOM splice. Current positions are resolved on the eventual frame. */
  const release = editor.subscribe((delta) => {
    const replacements = delta.splices ?? (delta.splice ? [delta.splice] : []);
    if (bridge && replacements.length)
      bridge.geometry.invalidateText(
        bridge.geometry.hasDemand() ? paragraphStartBefore(Math.min(...replacements.map(splice => splice.unit))) : 0,
      );
    for (const { unit, removed, inserted } of previews.size ? replacements : []) {
      // Match the native Range replacement rule. A gap in the deleted text
      // collapses to its left edge. A later gap follows the UTF-16 length change.
      const rebase = (gap: number) =>
        gap <= unit
          ? gap
          : gap <= unit + removed.length
            ? unit
            : gap + inserted.length - removed.length;
      for (const preview of previews) {
        preview.start = rebase(preview.start);
        preview.end = rebase(preview.end);
      }
    }
    if (input) input.apply(delta);
    else if (delta.splices) projection.replaceSurroundData(delta.splices);
    else if (delta.splice) projection.replaceData(delta.splice.unit, delta.splice.removed.length, delta.splice.inserted);
    for (const header of delta.headers ?? []) {
      changedHeaders.add(header);
      bridge?.prepareHeaderStyle(header);
    }
    for (const change of delta.properties) {
      const id = 'before' in change ? change.before.id : change.after.id;
      pendingMarkIds.add(id);
      if (bridge) {
        bridge.invalidateRunChange(('before' in change ? change.before : change.after).type);
        if ('before' in change) bridge.invalidateAnchor(change.before.segment);
        if (change.kind === 'retired') retiredSegments.add(change.before.segment);
        else changedMarks.add(id);
      }
      if (change.kind !== 'reanchored') {
        membershipChanges.add(id);
      }
    }
    // replaceData collapses endpoints in the cut onto its left edge. Surviving
    // logical endpoints following the insertion at its right edge need repair.
    const finalSeams = replacements.map((seam, index) => {
      const later = replacements[index + 1];
      const at = later && later.at < seam.at ? seam.at + later.insertedScalars - later.removedScalars : seam.at;
      return { at, insertedScalars: seam.insertedScalars };
    });
    for (const seam of finalSeams) if (seam.insertedScalars) {
      for (const id of editor.boundaries(seam.at + seam.insertedScalars)) pendingMarkIds.add(id);
    }
    captionsDirty ||= delta.properties.length > 0 || finalSeams.some(seam => rangeInspector.affected(seam.at));
    bridge?.acknowledgeRevision(delta.revision);
    if (pendingMarkIds.size || changedHeaders.size || captionsDirty) scheduleRepair();
  });
  /** The feature-off presenter also uses the host cadence for its legacy
   * highlight and inspector repairs. Only the enabled presenter requests geometry. */
  function scheduleRepair() {
    if (bridge) bridge.geometry.requestFrame();
    else port.frame.enqueue('layout', legacyFrameKey, flushPendingMarkProjections);
  }
  if (options.showOwnerStatus !== false) {
    refreshHistoryAndDirtyIndicators();
    editor.subscribeOwner('revision', refreshHistoryAndDirtyIndicators);
    editor.subscribeOwner('dirty', refreshHistoryAndDirtyIndicators);
  }
  /** Cancel pending visual work before releasing editor subscriptions, input listeners and
   * highlights. A highlight style group can also be in use by another occurrence. */
  port.onClose(() => {
    pendingMarkIds.clear();
    membershipChanges.clear();
    stopRepartition();
    events.abort();
    release();
    input?.dispose();
    for (const id of highlightsByMark.keys()) {
      removeHighlight(id);
    }
    for (const { highlight } of styles) {
      if (globalThis.CSS?.highlights?.get(highlight)?.size === 0) {
        CSS.highlights.delete(highlight);
      }
    }
  });
  rebuildHighlightsAndInspector();
}
