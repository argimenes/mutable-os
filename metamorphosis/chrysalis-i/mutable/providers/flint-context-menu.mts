/** Translate a Flint gesture into controls for the exact Ink Text occurrence.
 * The mounted editor supplies scalar gaps. The Document lease owns every write.
 * Glossary. [Captured invocation](../../../ontology/glossary.md#term-captured-invocation) — one target and owner version.
 * [Text gap](../../../ontology/glossary.md#term-text-gap) — Unicode scalar boundary from the start of a Block here.
 */
import { ghostControls } from './flint-ghost.mts';
import { captureInvocation, type Resource } from '@metamorphosis/chrysalis-i1/application';
import type { ApplicationContext } from '@metamorphosis/chrysalis-i1/desktop';
import type { FormattingPreview, PresentationInspection, TextSurface } from '@metamorphosis/chrysalis-i1/html';
import type { Ref } from '../../sdk.ts';
import { prepareCharacterPlacement } from './flint-ink-authoring.mts';
import { inkBlocks, inkMarks, isInkWebLocator } from '../../extensions/ink-repertoire.mts';
import { inkChildrenAllowed, inkComposeGrid, inkComposeTabs } from '../../extensions/ink-repertoire-commands.mts';
import { types } from '../../extensions/foundation.ts';
import { openMentionReview } from './flint-reviewed-mentions.mts';
import { editionProperties } from '../../media/vocabulary.mjs';
import { createInkDrawerProviders, mayAssociateInkNote } from '../annotation-drawer/providers.mts';
import {
  contextMenuPoint, discoverContextControls, isContextMenuKey,
  type ContextControl, type ContextMenuRequest,
} from './context-menu.mts';
import { prepareGridDraft, prepareTabsDraft, draftInput } from './ink-context-drafts.mts';
import { report } from '../ui.mjs';
import { isCabinetKnowledgeTarget } from '../../media/knowledge-reference.mjs';
import type { KnowledgeRecord } from '../knowledge-contracts.mts';
import { contextualScryKey, openSelectedPassageScry } from './scry-context.mts';
import { mountAnnotationDial } from './annotation-dial.mts';
import { adjustScryPassage, readScryPassage } from './scry-source.mts';
import { createLiveLinkedTextDemand } from './scry-link-text.mts';

/** Identity-bearing definitions used in both the local toolbar and the menu.
 * Each mount supplies its own capture and state. */
export const formattingControls = Object.freeze([
  { id: 'ink/format-bold', label: 'Bold', glyph: 'bold', type: editionProperties.bold },
  { id: 'ink/format-italic', label: 'Italic', glyph: 'italic', type: editionProperties.italics },
  { id: 'ink/format-underline', label: 'Underline', glyph: 'underline', type: types.underlineBlue },
]);

/** Prepare a range operation at the selected Block and exact owner revision. */
export function writeInkRange(lease: Resource, source: Ref, range: { start: number; end: number },
  mark: { type: string; value: string | boolean | Record<string, string>; meta?: Record<string, import('@metamorphosis/chrysalis-i1').JsonValue> }, revision: number, signal: AbortSignal) {
  signal.throwIfAborted();
  if (lease.revision !== revision) throw Error('Source changed. Reopen the interaction.');
  const { anchor } = prepareCharacterPlacement(lease, source.id, { kind: 'range', ...range });
  return lease.semantics.dispatch({ kind: 'createProperty', owner: { kind: 'block', block: source.id },
    ...mark, segments: [{ block: source.id, anchor }] }, revision, signal);
}

/** Read a single exactly matched mark for a toggle. Partial coverage cannot
 * authorise removing the entire selected property. */
function exactFormattingMark(lease: Resource, source: Ref, range: { start: number; end: number }, type: string) {
  return lease.semantics.query(source.id, { kind: 'intersect', ...range }).find(({ header, segment }) =>
    header.type === type && segment.anchor.kind === 'range' && segment.anchor.start === range.start &&
    segment.anchor.end === range.end);
}

/** Toggle only the exact eligible occurrence and segment. Shared property
 * segments outside this range retain their own coverage. */
export function toggleInkFormatting(lease: Resource, source: Ref, range: { start: number; end: number },
  type: string, revision: number, signal: AbortSignal) {
  signal.throwIfAborted();
  if (lease.revision !== revision) throw Error('Source changed. Reopen the interaction.');
  const hit = exactFormattingMark(lease, source, range, type);
  if (!hit) return writeInkRange(lease, source, range, { type, value: true }, revision, signal);
  const property = lease.semantics.property(hit.header.id);
  return lease.semantics.dispatch(property?.segments.length === 1
    ? { kind: 'removeProperty', property: hit.header.id }
    : { kind: 'removeSegment', property: hit.header.id, segment: hit.segment.id }, revision, signal);
}

/** An inactive tab can stay connected under its hidden layout. Check only on
 * contextual demand. A peer may hold focus while this Text stays eligible. */
function isFlintTextVisible(element: HTMLElement) {
  return element.isConnected && !element.closest('[hidden],[inert]');
}

const alignmentProperty = 'mutable/block-alignment@1';
const alignmentChoices = ['left', 'center', 'right'] as const;

type PaletteAction = Extract<ContextControl, { kind: 'action' }>;
type PaletteRow = Extract<ContextControl, { kind: 'group' | 'segment' }> & { items: readonly PaletteAction[] };

/** Capture the Flint Palette for one mounted Text and its directed scalar gaps.
 * Return a preparation closure with no target input. On reveal, verify the
 * original Text and sample formatting and alignment. Each action checks the
 * same capture again before using the existing writer. Focusing a peer leaves
 * Center addressed to the original eligible Block. Hiding its tab refuses it. */
/* <site id="flint.prepare-text-palette" contributes="assertion:InstrumentPresentationIndependence assertion:ContextMenuInvocationIdentity assertion:ContextMenuComposition"/> */
export function bindFlintTextPalette(
  lease: Resource,
  surface: TextSurface,
  selection: { readonly anchor: number; readonly head: number },
) {
  const source = { ...surface.editor.target };
  const { epoch, revision } = lease;
  const { anchor, head } = selection;
  const range = { start: Math.min(anchor, head), end: Math.max(anchor, head) };
  const { signal, element } = surface;
  function requirePaletteSource(presentation?: AbortSignal) {
    presentation?.throwIfAborted();
    if (signal.aborted || lease.closed) throw Error('Invoking occurrence closed');
    if (!isFlintTextVisible(element)) throw Error('The invoking Text is no longer visible');
    if (lease.epoch !== epoch || lease.revision !== revision) throw Error('Source changed. Reopen the interaction.');
    const target = surface.editor.target;
    if (source.owner !== lease.owner || target.owner !== source.owner || target.id !== source.id)
      throw Error('The invoking Text does not match this Palette');
  }
  return function prepareFlintTextPalette(): readonly PaletteRow[] {
    requirePaletteSource();
    if (!Number.isSafeInteger(range.start) || !Number.isSafeInteger(range.end) ||
        range.start < 0 || range.start >= range.end || range.end > surface.editor.length)
      throw Error('Select text in the invoking TextBlock first');

    const alignment = lease.blockProperties(source).find(property => property.type === alignmentProperty)?.value ?? 'left';
    return [
      { id: 'ink/text-formatting', label: 'Formatting', kind: 'segment', direction: 'row',
        items: formattingControls.map(control => ({
          ...control, kind: 'action', iconOnly: true,
          state: { kind: 'toggle', checked: !!exactFormattingMark(lease, source, range, control.type) },
          run(scope) {
            requirePaletteSource(scope);
            toggleInkFormatting(lease, source, range, control.type, revision, AbortSignal.any([signal, scope]));
          },
        })),
      },
      { id: 'ink/alignment', label: 'Alignment', kind: 'group', direction: 'row',
        items: alignmentChoices.map(value => ({
          id: `ink/align-${value}`, label: `Align ${value}`, glyph: `align-${value}`, kind: 'action', iconOnly: true,
          state: { kind: 'choice', checked: alignment === value },
          run(scope) {
            requirePaletteSource(scope);
            lease.changeBlockProperty(source, { kind: 'set', type: alignmentProperty, value }, revision);
          },
        })),
      },
    ];
  };
}

type ShowMenu = (request: ContextMenuRequest, source: AbortSignal) => boolean;

/** Bind physical context-menu gestures to one mounted native Text and return
 * the explicit Entity Linking Window invocation for Flint's toolbar. Pointer
 * selection is captured before secondary-pointer focus changes. The direct
 * callback returns false for an unavailable or empty selection. Both routes
 * capture the local scalar range and native revision on invocation only.
 * Ordinary typing never reads menu selections, providers or geometry here. */
/* <site id="flint.capture-context-invocation" contributes="assertion:ContextMenuInvocationIdentity assertion:ContextMenuScopedLifetime"/> */
export function bindFlintContextMenu(ctx: ApplicationContext, lease: Resource, surface: TextSurface,
  pane: HTMLElement, show: ShowMenu, presentation: {
    /** Geometry and formatting preview from this mounted occurrence. */
    inspection?: PresentationInspection;
    /** Window-owned draft survives dismissal of this occurrence. */
    notes: ReturnType<typeof import('./flint-notes.mts').createFlintNotes>;
    /** Only the current tab can nominate a new source point. */
    activeNoteSource(): boolean;
    /** Use this exact occurrence and scalar selection for keyboard inspection and return. */
    revealGhost(id: string, opener: TextSurface, input: {anchor:number;head:number}, segment?: number): void;
    /** Edition's logical scope and already mounted preview surface. */
    walk(root: Ref): ReturnType<typeof import('../../extensions/edition.mts').walkOwnedEditionBlocks>;
    surfaceFor(block: string): TextSurface | undefined;
    /** Legacy lexical references inherit a Cabinet only from a verified bound client. */
    legacyCabinetBound(): boolean;
    /** Explicit gestures alone request local Entity hits. */
    pivotControls?(hit: number, pointer?: { x: number; y: number }): ContextControl[];
    /** Temporary ELW Window can outlive its menu. */
    holdContextSpace?(lifetime: AbortSignal): void;
  },
) {
  const { element, signal } = surface;
  const { inspection, legacyCabinetBound } = presentation;
  let bookmark: { revision: number; pointer: number; selection: ReturnType<TextSurface['selection']> } | undefined;
  element.addEventListener('pointerdown', event => {
    if (event.button === 2 && !surface.composing()) bookmark = { revision: lease.revision, pointer: event.pointerId, selection: surface.selection() };
  }, { signal, capture: true });
  /** Resolve one trusted local target before any transfer of focus. */
  function openMenu(event?: MouseEvent | KeyboardEvent) {
    const direct = event === undefined;
    if (event?.defaultPrevented || surface.composing() || pane.hidden || signal.aborted || !isFlintTextVisible(element) ||
      event?.target instanceof Element && event.target.closest('input,select,textarea,[data-native-context-menu]')) return false;
    const pointer = event !== undefined && 'clientX' in event;
    const previous = bookmark;
    bookmark = undefined;
    const matches = pointer && previous && 'pointerId' in event && previous.pointer === event.pointerId && previous.revision === lease.revision;
    const selection = (matches ? previous.selection : surface.selection());
    const hit = pointer ? surface.hit(event.clientX, event.clientY) : selection?.head;
    if (hit === undefined) return false;
    const start = Math.min(selection?.anchor ?? hit, selection?.head ?? hit);
    const end = Math.max(selection?.anchor ?? hit, selection?.head ?? hit);
    const inSelection = !!selection && start !== end && (!pointer || (hit >= start && hit < end));
    const input = inSelection ? { ...selection, hit } : { anchor: hit, head: hit, hit };
    if (direct && !inSelection) return false;
    const source = surface.editor.target;
    try {
      const capture = captureInvocation(lease, source, input, signal);
      const revision = capture.expected.revision;
      let restorableRevision = revision;
      let restorableSelection = input;
      const range = { start, end };
      /** The menu and Flint toolbar use the same captured-source control,
       * including native effect admission and the existing compact host. */
      function entityLinkControl(): ContextControl {
        return inspection && ctx.discover().some(definition => definition.key === contextualScryKey)
          ? { id: 'ink/link-entity', label: 'Link to Entity…', glyph: 'search', kind: 'instrument' as const,
            open(host: import('./context-menu.mts').ContextInstrumentHost) {
              /** Only Flint holds the native lease. Capture stays exact while search owns focus.
               * A successful synchronous admission advances only the focus bookmark. */
              let admittingMention = false;
              const requireSource = () => {
                if (signal.aborted || lease.closed || !isFlintTextVisible(element) || surface.composing() ||
                    lease.epoch !== capture.expected.epoch || lease.revision !== revision ||
                    surface.editor.target.id !== source.id || surface.editor.target.owner !== source.owner)
                  throw Error('The source selection changed. Select the passage again.');
              };
              requireSource();
              openSelectedPassageScry(ctx, {
                host, pane, inspection, lifetime: signal, holdContextSpace: presentation.holdContextSpace,
                passage: readScryPassage(surface.editor, input.anchor, input.head),
                requireSource,
                preview: passage => { requireSource(); return surface.preview([passage]); },
                adjust(passage, motion) {
                  requireSource();
                  const moved = adjustScryPassage(surface.editor, passage, motion);
                  if (moved) restorableSelection = { ...input, anchor: moved.anchor, head: moved.head };
                  return moved;
                },
                reviewMentions(passage, cabinet) {
                  requireSource();
                  return openMentionReview({
                    lease, source, passage, cabinet, legacyBound: legacyCabinetBound(), requireSource,
                    walk: presentation.walk,
                    preview(range) {
                      const view = source.id === range.block ? surface : presentation.surfaceFor(range.block);
                      if (view && !view.signal.aborted && isFlintTextVisible(view.element) &&
                          view.editor.target.owner === lease.owner) return view.preview([range]);
                    },
                    install(target, ranges, lifetime) {
                      requireSource();
                      admittingMention = true;
                      try {
                        const receipt = lease.semantics.createRangeProperties({
                          type: editionProperties.entityReference, value: { ...target }, ranges,
                        }, revision, AbortSignal.any([signal, lifetime]));
                        restorableRevision = receipt.revision;
                      } finally { admittingMention = false; }
                    },
                  });
                },
                liveDemand(cabinet, lifetime) {
                  requireSource();
                  return createLiveLinkedTextDemand(lease, cabinet, legacyCabinetBound(), requireSource, lifetime);
                },
                observeWithdrawal(withdraw) {
                  return lease.subscribeOwner('revision', () => { if (!admittingMention) withdraw(); });
                },
                restore() {
                  if (signal.aborted || lease.closed || !isFlintTextVisible(element) ||
                      lease.epoch !== capture.expected.epoch || lease.revision !== restorableRevision)
                    return;
                  surface.restore(restorableSelection.anchor, restorableSelection.head, true);
                },
                write(target, passage, lifetime, replacement) {
                  requireSource();
                  admittingMention = true;
                  try {
                    const property = { type: editionProperties.entityReference, value: { ...target } };
                    const scope = AbortSignal.any([signal, lifetime]);
                    const receipt = replacement === undefined
                      ? writeInkRange(lease, source, passage, property, revision, scope)
                      : lease.semantics.replaceAndAnnotate({ target: source, epoch: capture.expected.epoch,
                        revision, anchor: passage.anchor, head: passage.head, lifetime: scope }, replacement, property);
                    if (!receipt.changed) throw Error('The native writer did not install a Mention.');
                    restorableRevision = receipt.revision;
                    if (replacement !== undefined) {
                      const end = passage.start + [...replacement].length;
                      const reverse = passage.anchor > passage.head;
                      restorableSelection = { ...input, anchor: reverse ? end : passage.start,
                        head: reverse ? passage.start : end };
                    }
                  } finally {
                    admittingMention = false;
                  }
                },
              });
            },
          } : { id: 'ink/link-entity', label: 'Link to Entity…', glyph: 'search', kind: 'action' as const, run() {
            // Independent Flint compositions can omit contextual authoring and
            // continue using the already supported candidate-only handoff.
            return ctx.open({ kind: 'mutable/entity-candidate@1', value: {
              signal, label: surface.editor.readRange(start, end), choose(record: KnowledgeRecord) {
                if (record.deleted || !isCabinetKnowledgeTarget(record.target, 'entities'))
                  throw Error('Choose an available Cabinet Entity');
                writeInkRange(lease, source, range, { type: editionProperties.entityReference, value: { ...record.target } }, revision, signal);
              },
            } });
          } };
      }
      function restoreFocus() {
        if (signal.aborted || lease.closed || pane.hidden || !isFlintTextVisible(element)) return;
        if (lease.revision === restorableRevision) surface.restore(restorableSelection.anchor, restorableSelection.head, true);
        else element.focus({ preventScroll: true });
      }
      if (direct) {
        const link = entityLinkControl();
        if (link.kind !== 'instrument') return false;
        return show({ point: contextMenuPoint(undefined, element), items: [link],
          initialInstrument: link.id, restoreFocus, reportFailure: report }, signal);
      }
      const items: ContextControl[] = presentation.pivotControls?.(hit, pointer ? { x: event.clientX, y: event.clientY } : undefined) ?? [];
      if (presentation.activeNoteSource()) items.push(...ghostControls(lease, source, input, {
        reveal: (id, segment) => presentation.revealGhost(id, surface, input, segment),
        current() {
          signal.throwIfAborted();
          if (!presentation.activeNoteSource() || pane.hidden || surface.composing() ||
              !isFlintTextVisible(element) || surface.editor.target.id !== source.id ||
              lease.epoch !== capture.expected.epoch || lease.revision !== revision)
            throw Error('Reopen the interaction at a current passage.');
        },
        installed(gap) {
          report(inSelection ? 'Passage retained as Ghost Text.' : 'Restored a copy of Ghost Text.');
          restorableRevision = revision + 1;
          restorableSelection = {anchor:gap,head:gap,hit:gap};
        },
      }));
      if (inSelection) {
        items.push({ id: 'ink/text-palette', label: 'Palette', kind: 'children',
          items: bindFlintTextPalette(lease, surface, input) });
        if (inspection?.borrowFormattingPreview) {
          items.push({ id: 'ink/annotation-dial', label: 'Annotation Dial…', kind: 'instrument',
            open(host) {
              // Retain the existing exact match and writer path. A character table
              // is needed only once for an added preview at this same revision.
              let checkedAddition = false;
              const requireSource = () => {
                host.signal.throwIfAborted();
                if (signal.aborted || lease.closed || !isFlintTextVisible(element) || surface.composing())
                  throw Error('The invoking text is no longer available.');
                if (lease.epoch !== capture.expected.epoch || lease.revision !== revision)
                  throw Error('Source changed. Reopen the interaction.');
              };
              const actions = formattingControls.map(control => {
                const match = exactFormattingMark(lease, source, range, control.type);
                const preview: FormattingPreview = match
                  ? { kind: 'omit', segment: match.segment.id }
                  : { kind: 'add', type: control.type, range };
                return {
                  ...control, kind: 'action' as const, iconOnly: true,
                  state: { kind: 'toggle' as const, checked: !!match },
                  preview() {
                    requireSource();
                    if (preview.kind === 'add' && !checkedAddition) {
                      prepareCharacterPlacement(lease, source.id, { kind: 'range', ...range });
                      checkedAddition = true;
                    }
                    return preview;
                  },
                  run(scope: AbortSignal) {
                    requireSource();
                    toggleInkFormatting(lease, source, range, control.type, revision, AbortSignal.any([scope, signal]));
                  },
                };
              });
              mountAnnotationDial(host, { surface, inspection, pane, head: input.head,
                wordSide: input.head < input.anchor ? 'after' : 'before',
                lease, revision, requireSource, actions });
            },
          });
        }

        items.push({ id: 'ink/references', label: 'References', kind: 'segment', direction: 'row', items: [
          { id: 'ink/reference-url', label: 'Reference URL…', glyph: 'link', kind: 'panel', prepare(host, scope) {
            const address = draftInput(host, 'URL', 'url');
            return { label: 'Apply', apply() {
              if (!isInkWebLocator(address.value.trim())) throw Error('Enter an admitted web URL');
              writeInkRange(lease, source, range, { type: inkMarks.url, value: address.value.trim() }, revision, scope);
            } };
          } },
          entityLinkControl(),
        ] });
      } else {
        const createNote = presentation.notes.control(lease, source, hit, () => {
          signal.throwIfAborted();
          if (!presentation.activeNoteSource() || pane.hidden || surface.composing() ||
              !isFlintTextVisible(element) || lease.revision !== revision)
            throw Error('Choose a current Note source.');
        }, installed => { restorableRevision = installed; });
        if (createNote) items.push(createNote);
        const notes = createInkDrawerProviders(ctx).anchors(lease, source);
        if (notes.length) items.push({ id: 'ink/link-note', label: 'Link existing note…', glyph: 'link', kind: 'panel',
          prepare(host, scope) {
            const doc = host.ownerDocument;
            const note = doc.createElement('select'); note.setAttribute('aria-label', 'Note');
            for (const candidate of notes) note.add(new Option(candidate.label, String(candidate.value)));
            const affinity = doc.createElement('select'); affinity.setAttribute('aria-label', 'Affinity');
            affinity.add(new Option('After insertion', 'after')); affinity.add(new Option('Before insertion', 'before'));
            host.append(note, affinity);
            return { label: 'Apply', apply() {
              scope.throwIfAborted();
              if (lease.revision !== revision) throw Error('Source changed. Reopen the interaction.');
              if (!mayAssociateInkNote(lease, source, { owner: lease.owner, id: note.value })) throw Error('Choose a note on this Page');
              const { anchor } = prepareCharacterPlacement(lease, source.id, { kind: 'point', at: hit,
                affinity: affinity.value === 'before' ? 'before' : 'after' });
              lease.semantics.dispatch({ kind: 'createProperty', owner: { kind: 'block', block: source.id },
                type: inkMarks.note, value: note.value, segments: [{ block: source.id, anchor }] }, revision, scope);
            } };
          },
        });
      }
      const owner = lease.parent(source)?.parent;
      // A bare pointer hit in a root-level Text offers the discovered Block
      // actions. Keyboard invocation offers insertion even at a bare caret.
      const discoverOnly = !!(pointer && !items.length && owner && lease.type(owner) === types.document);
      if (!discoverOnly && owner && lease.revision === revision && inkChildrenAllowed(lease.type(owner), inkBlocks.grid)) {
        const structural = captureInvocation(lease, owner, {}, signal);
        const gridLifetime = structural.registration(inkComposeGrid);
        const tabsLifetime = structural.registration(inkComposeTabs);
        const children: ContextControl[] = [];
        if (gridLifetime) children.push({ id: inkComposeGrid, label: 'Grid…', glyph: 'grid', kind: 'panel', lifetime: gridLifetime,
          prepare: (host, scope) => prepareGridDraft(host, args => structural.invoke(inkComposeGrid, args, undefined, scope)) });
        if (tabsLifetime) children.push({ id: inkComposeTabs, label: 'Tabs…', glyph: 'window', kind: 'panel', lifetime: tabsLifetime,
          prepare: (host, scope) => prepareTabsDraft(host, args => structural.invoke(inkComposeTabs, args, undefined, scope)) });
        if (children.length) items.push({ id: 'ink/insert', label: 'Insert', glyph: 'plus', kind: 'children', items: () => children });
      }
      if (!discoverOnly) items.push({ id: 'flint/save-as', label: 'Save As…', glyph: 'copy', kind: 'action',
        unavailable: lease.stored ? undefined : 'Save this native Document first.',
        run(scope) {
          scope.throwIfAborted();
          if (pane.hidden || lease.closed) throw Error('The invoking Document is no longer selected');
          return ctx.execute('resource.save-as');
        } });
      if (!show({ point: contextMenuPoint(event, element), items, discover: () => discoverContextControls(capture),
        restoreFocus, reportFailure: report }, signal)) return false;
      event.preventDefault(); event.stopPropagation();
      return true;
    } catch (error) { if (direct) throw error; report(error); return false; }
  }
  element.addEventListener('contextmenu', openMenu, { signal });
  element.addEventListener('keydown', event => { if (isContextMenuKey(event)) openMenu(event); }, { signal });
  element.setAttribute('aria-keyshortcuts', 'Alt+Enter Shift+F10 ContextMenu');
  // Explicit action on this mounted Text; no observer or selection scan during typing.
  return () => openMenu();
}
