/** Own one open Drawer session and its exact native targets. The Edition lends
 * the active surface, geometry and Document lease. The Drawer owns only
 * presentation, a revision-pinned draft, and abortable interactions.
 * Glossary. [Occurrence](../../../ontology/glossary.md#term-occurrence).
 * [Standoff Property](../../../ontology/glossary.md#concept-standoff-property).
 */
import { readQualification } from '../../media/entity-qualification.mjs';
import { entityTypes } from '../../extensions/edition-mentions.mjs';
import { batch, createComponent, createMemo, createRoot, createSignal } from 'solid-js';
import { render } from 'solid-js/web';
import { readCharacterStandoff, type JsonValue, type SegmentHit, type SemanticCommand } from '../../index.ts';
import type { TextSurface, PresentationInspection } from '../../html.ts';
import type { DrawerEditionSource } from '../../extensions/edition.mts';
import { commandKey } from '../../application/commands.mts';
import { AnnotationDrawer } from './AnnotationDrawer.generated.js';
import { captureInvocationRegion, insideInvocationRegion, proposeCharacterEdit, revalidateInvocationRegion, type CharacterEdit } from './operations.mts';
import { measureDrawerPlacement } from './placement.mts';
import type {
  AnnotationDrawerController, AnnotationDrawerProviders, CapturedDrawerAction, DrawerField, DrawerMark,
  DrawerPlacement, StyledLabel,
} from './annotation-drawer-contracts.mts';

/** Drafts pin the revision and operation captured on explicit entry, never the current row. */
interface Draft {
  readonly revision: number;
  readonly fields: readonly DrawerField[];
  command(fields: readonly DrawerField[]): SemanticCommand;
}

/** Expose a lazy Edition command. A closed Drawer owns no DOM observations or
 * segmentation. The old session is retired before another opens. */
export function createAnnotationDrawer(source: DrawerEditionSource, providers: AnnotationDrawerProviders) {
  let closeSession: (() => void) | undefined;
  return {
    get isOpen() { return !!closeSession; },
    toggle() {
      if (closeSession) {
        if (source.selected()?.composing() || source.scroll.ownerDocument.activeElement?.closest('.annotation-fields'))
          return true;
        source.scroll.querySelector<HTMLElement>('.annotation-mark-label[aria-pressed="true"], .annotation-glyph:not(:disabled)')?.focus();
        return true;
      }
      const surface = source.selected();
      const selection = surface?.selection();
      const inspection = surface && source.inspection(surface);
      if (!surface || !selection || !inspection || surface.composing() || source.signal.aborted) return false;
      closeSession = createRoot(dispose => openDrawer(source, providers, surface, inspection, selection, () => {
        closeSession = undefined;
        dispose();
      }));
      return true;
    },
    close() { closeSession?.(); },
  };
}

/** Join a single invocation to the native source, create its Semantex view and
 * install only open-session observers. All coordinates used for discovery are
 * exact native scalar gaps. Mutation translates from logical character gaps. */
function openDrawer(
  source: DrawerEditionSource, providers: AnnotationDrawerProviders, surface: TextSurface,
  inspection: PresentationInspection, selection: NonNullable<ReturnType<TextSurface['selection']>>,
  retired: () => void,
) {
  const { lease, scroll } = source;
  const document = scroll.ownerDocument;
  const host = document.createElement('div');
  host.className = 'annotation-drawer-host';
  scroll.append(host);
  const local = new AbortController();
  const sourceLife = AbortSignal.any([source.signal, surface.signal]);
  const signal = AbortSignal.any([local.signal, sourceLife]);
  const frame = inspection.frame.reactions();
  const updateKey = {};
  const placementKey = {};
  const block = surface.editor.target.id;
  const title = (type: string) => providers.title(type, source.annotationLabel(type));
  const queryCaret = (gap: number) => lease.semantics.query(block, { kind: 'at', at: gap });
  const invocationHits = queryCaret(selection.head);
  let region = captureInvocationRegion(surface, selection.head, invocationHits.map(hit => hit.segment.anchor));
  /** Last measured/source caret of this session, including while source focus is lent. */
  let gap = selection.head;
  let directed = selection;
  let withdrawn = false;
  /** Last intentional focus owner. Replacing a rendered control can transiently
   * leave the browser at body; only an actual focus or pointer transfer changes ownership. */
  let drawerOwnsFocus = false;
  let disposeView: (() => void) | undefined;
  let releasePreview: (() => void) | undefined;
  let previewed = '';
  const [hits, setHits] = createSignal<readonly SegmentHit[]>([]);
  const [marks, setMarks] = createSignal<readonly DrawerMark[]>([]);
  const [activeId, setActiveId] = createSignal<number>();
  const [active, setActive] = createSignal<SegmentHit>();
  const [moreOpen, setMore] = createSignal(false);
  const [draft, setDraft] = createSignal<Draft>();
  const [feedback, report] = createSignal('');
  const [placement, place] = createSignal<DrawerPlacement>({ left: 8, top: 8, width: 400, maxHeight: 200, docked: true });
  const rows = new Map<number, {
    row: DrawerMark; setStyle(style: StyledLabel): void; signature: string;
    registration?: ReturnType<DrawerEditionSource['visual']>; releaseRegistration?: () => void;
  }>();
  const demand = inspection.requestFragments(frame, { start: gap, end: gap }, schedulePlacement);

  /** Read installed shapes and final scrollport placement on the shared frame.
   * Publish only a changed rectangle to avoid perturbing native layout. */
  function schedulePlacement() {
    frame.enqueue('measure', placementKey, () => {
      const panel = host.firstElementChild;
      const height = Math.max(82, panel?.getBoundingClientRect().height ?? 82);
      const next = measureDrawerPlacement(source, inspection, demand, hits(), height);
      frame.enqueue('paint', placementKey, () => {
        if (Object.keys(next).some(key => next[key as keyof DrawerPlacement] !== placement()[key as keyof DrawerPlacement])) place(next);
      });
    });
  }

  /** Close only this session. Restore a current source selection after explicit
   * dismissal from Drawer controls. Outside actions keep their own focus. */
  function close(restore = false) {
    if (withdrawn) return;
    withdrawn = true;
    const returnFocus = restore && host.contains(document.activeElement) && !sourceLife.aborted &&
      source.selected() === surface && !scroll.closest('[hidden]');
    const original = returnFocus ? directed : undefined;
    local.abort();
    frame.dispose();
    for (const entry of rows.values()) entry.releaseRegistration?.();
    rows.clear();
    releasePreview?.();
    disposeView?.();
    host.remove();
    retired();
    if (original) surface.restore(original.anchor, original.head);
  }

  function run(action: () => void) {
    if (signal.aborted) return;
    try {
      report('');
      action();
    } catch (error) {
      report(error instanceof Error ? error.message : String(error));
    }
  }
  /** Return focus to a persistent Drawer command before an inner control retires.
   * Text and other Instruments keep their focus when they initiated dismissal. */
  function finishInnerPanel(finish: () => void) {
    const focusWasHere = host.contains(document.activeElement);
    finish();
    if (focusWasHere) host.querySelector<HTMLElement>('[data-command="ellipsis"], .annotation-mark-label, [data-command="close"]')?.focus();
  }
  /* <site id="drawer.dispatch-exact-edit" contributes="assertion:AnnotationDrawerExactEdit"/> */
  function commit(command: SemanticCommand, revision: number) {
    if (signal.aborted) throw Error('This Drawer has closed.');
    lease.semantics.dispatch(command, revision, signal);
    refresh(true);
  }
  function hitFor(segment: number | undefined) {
    return segment === undefined ? undefined : lease.semantics.segment(segment);
  }
  function requireActive() {
    const hit = hitFor(activeId());
    if (!hit) throw Error('Choose a live annotation.');
    return hit;
  }
  function updatePreview(hit?: SegmentHit) {
    const anchor = hit?.segment.block === block && hit.segment.anchor.kind === 'range' &&
      host.contains(document.activeElement) ? hit.segment.anchor : undefined;
    const next = anchor ? anchor.start + ':' + anchor.end : '';
    if (next === previewed) return;
    previewed = next;
    releasePreview?.();
    releasePreview = anchor ? surface.preview([anchor]) : undefined;
  }
  function choose(segment: number) {
    if (draft() || signal.aborted) return;
    setActiveId(segment);
    refresh(true);
  }

  /** Resolve a provider's detached label or the admitted constant visual sample.
   * Keyed rows survive caret movement. Capture neither an authored renderer nor
   * any fabricated metadata, lease or source for the visual sample. */
  /* <site id="drawer.reuse-detached-label" contributes="assertion:AnnotationDrawerLabelPresentation"/> */
  function refreshRows(localHits: readonly SegmentHit[]) {
    const visible = new Map<number, SegmentHit>();
    for (const hit of localHits) if (!visible.has(hit.header.id)) visible.set(hit.header.id, hit);
    const next: DrawerMark[] = [];
    for (const [id, hit] of visible) {
      const state = entityTypes.includes(hit.header.type) ? readQualification(hit.header) : undefined;
      const label = title(hit.header.type) + (state ? ' · '+state.nomination+' · '+(state.certainty ?? 'unassessed') : '');
      const registration = source.visual(hit.header.type);
      const visual = registration?.provider;
      const override = providers.lookup(hit.header.type)?.label?.(hit.header.value, label);
      const style: StyledLabel = override ?? {
        text: label,
        weight: visual && 'run' in visual ? visual.run.fontWeight : undefined,
        slant: visual && 'run' in visual ? visual.run.fontStyle : undefined,
        colour: visual && 'run' in visual ? visual.run.color : undefined,
        stroke: visual && 'render' in visual ? visual.labelStroke : undefined,
      };
      const signature = JSON.stringify(style);
      let entry = rows.get(id);
      if (!entry) {
        const [presentation, setStyle] = createSignal(style);
        const row = {
          identity: String(id), presentation,
          selected: () => active()?.header.id === id,
          select() {
            const piece = hits().find(current => current.header.id === id);
            if (piece) choose(piece.segment.id);
          },
        };
        entry = { row, setStyle, signature };
        rows.set(id, entry);
      } else if (entry.signature !== signature) {
        entry.signature = signature;
        entry.setStyle(style);
      }
      if (entry.registration !== registration) {
        entry.releaseRegistration?.();
        entry.registration = registration;
        entry.releaseRegistration = registration?.onWithdraw(() => {
          frame.enqueue('layout', updateKey, () => refresh());
        });
      }
      next.push(entry.row);
    }
    for (const [id, entry] of rows) if (!visible.has(id)) {
      entry.releaseRegistration?.();
      rows.delete(id);
    }
    setMarks(next);
  }

  /** Requery only one local exact caret. While the Drawer is being operated,
   * keep the selected authored target even after it leaves the caret. */
  /* <site id="drawer.refresh-original-region" contributes="assertion:AnnotationDrawerOccurrence assertion:AnnotationDrawerScopedInput"/> */
  function refresh(retain = false, initial?: readonly SegmentHit[]) {
    if (signal.aborted) return;
    if (scroll.closest('[hidden]')) return close();
    const selected = source.selected();
    const focus = document.activeElement;
    const drawerFocus = drawerOwnsFocus || host.contains(focus);
    if (!drawerFocus && focus === selected?.element && selected) {
      const current = selected.selection();
      if (selected.composing()) return;
      if (!current || !insideInvocationRegion(region, selected, current.head)) return close();
      directed = current;
      gap = current.head;
    }
    const localHits = initial ?? queryCaret(gap);
    const current = hitFor(activeId());
    const keep = current && (retain || drawerFocus || draft() || localHits.some(hit => hit.segment.id === current.segment.id));
    const next = keep ? current : localHits[0];
    const displayed = next && !localHits.some(hit => hit.header.id === next.header.id) ? [...localHits, next] : localHits;
    batch(() => {
      setHits(localHits);
      setActiveId(next?.segment.id);
      setActive(next);
      refreshRows(displayed);
    });
    if (drawerFocus) updatePreview(next);
    const nextDemand = { start: gap, end: gap };
    if (measuredGap !== gap || measuredRevision !== lease.revision) {
      measuredGap = gap;
      measuredRevision = lease.revision;
      demand.update(nextDemand);
    }
    schedulePlacement();
  }
  let measuredGap = gap;
  let measuredRevision = lease.revision;
  const queue = () => frame.enqueue('layout', updateKey, () => refresh());
  document.addEventListener('selectionchange', queue, { signal });
  scroll.addEventListener('scroll', schedulePlacement, { signal, passive: true });
  document.defaultView?.addEventListener('resize', schedulePlacement, { signal });
  frame.own(inspection.observeGeometry(schedulePlacement));
  frame.own(surface.editor.subscribe(delta => {
    for (const splice of delta.splices ?? (delta.splice ? [delta.splice] : [])) {
      const revalidated = revalidateInvocationRegion(region, directed, splice);
      if (!revalidated) return close();
      region = revalidated.region;
      directed = revalidated.selection;
      gap = directed.head;
    }
    queue();
  }));
  document.addEventListener('focusin', event => {
    const target = event.target;
    drawerOwnsFocus = host.contains(target as Node);
    if (drawerOwnsFocus) return queue();
    if (source.selected()?.element === target) {
      updatePreview();
      queue();
    } else if (!draft()) close();
  }, { signal });
  document.addEventListener('pointerdown', event => {
    const target = event.target as Node;
    drawerOwnsFocus = host.contains(target);
    if (!drawerOwnsFocus && !surface.element.contains(target) && !draft()) close();
  }, { signal });
  sourceLife.addEventListener('abort', () => close(), { signal: local.signal, once: true });

  /** Resolve Escape in the inner UI before dismissal. Text borrows only this key. */
  function escape() {
    if (draft()) finishInnerPanel(() => setDraft(undefined));
    else if (moreOpen()) finishInnerPanel(() => setMore(false));
    else close(true);
  }
  source.borrowInput({ handle(key) {
    if (key.gesture !== 'Escape') return 'delegate';
    escape();
    return 'consume';
  } }, signal);
  host.addEventListener('keydown', event => {
    if (event.defaultPrevented || event.isComposing || event.keyCode === 229) return;
    const field = event.target instanceof HTMLElement && !!event.target.closest('input, select, textarea');
    if (event.key === 'Escape') {
      event.preventDefault();
      event.stopPropagation();
      escape();
    } else if (!field && (event.metaKey || event.ctrlKey) && event.key.toLowerCase() === 'z') {
      event.preventDefault();
      event.stopPropagation();
      run(() => lease.dispatch(surface.editor.target, commandKey(event.shiftKey ? 'redo' : 'undo'), {},
        { epoch: lease.epoch, revision: lease.revision }));
    } else if (!field && (event.key === 'ArrowLeft' || event.key === 'ArrowRight')) {
      const button = event.target instanceof HTMLElement ? event.target : undefined;
      if (button?.matches('.annotation-mark-label')) {
        const buttons = Array.from(host.querySelectorAll<HTMLButtonElement>('.annotation-mark-label'));
        const next = buttons[buttons.indexOf(button as HTMLButtonElement) + (event.key === 'ArrowLeft' ? -1 : 1)];
        event.preventDefault();
        next?.focus();
        next?.click();
      } else if (button?.dataset.group === 'move') {
        event.preventDefault();
        move(event.altKey ? (event.key === 'ArrowLeft' ? 'previous-word' : 'next-word')
          : (event.key === 'ArrowLeft' ? 'earlier' : 'later'));
      }
    }
  }, { signal });

  /** Prepare and commit a single exact native extent edit. Acquire character
   * positions only for this edit, independently of caret following. */
  function move(edit: CharacterEdit) {
    run(() => {
      if (draft()) throw Error('Apply or cancel the current draft first.');
      const { segment, header } = requireActive();
      const editor = lease.editor({ owner: lease.owner, id: segment.block });
      const characters = readCharacterStandoff(editor, lease.revision);
      const anchor = proposeCharacterEdit(characters, segment.anchor, edit, editor);
      commit({ kind: 'setAnchor', block: segment.block, property: header.id, segment: segment.id, anchor }, characters.revision);
    });
  }

  function beginValueEdit(hit: SegmentHit) {
    const provider = providers.lookup(hit.header.type);
    const field = provider?.valueField?.(hit.header.value);
    if (!field || !provider?.valueFromField) return;
    const convert = provider.valueFromField;
    setMore(true);
    setDraft({ revision: lease.revision, fields: [field],
      command: ([input]) => ({ kind: 'updateProperty', property: hit.header.id, value: convert(input.value) }) });
  }

  function beginExtentEdit() {
    run(() => {
      const { header, segment } = requireActive();
      const editor = lease.editor({ owner: lease.owner, id: segment.block });
      const characters = readCharacterStandoff(editor, lease.revision);
      const current = characters.readAnchor(segment.anchor);
      const exact = current.kind === 'exact' ? current.anchor : undefined;
      if (!exact) report('The saved endpoint is inside a character. Enter an exact destination to retarget it.');
      const field = (key: string, label: string, value: number | undefined): DrawerField =>
        ({ key, label, kind: 'number', value: value === undefined ? '' : String(value) });
      const fields = segment.anchor.kind === 'point'
        ? [field('start', 'Character gap', exact?.kind === 'point' ? exact.at : undefined),
           { key: 'affinity', label: 'Insertion affinity', kind: 'select' as const, value: segment.anchor.affinity,
             options: [{ value: 'before', label: 'Before' }, { value: 'after', label: 'After' }] }]
        : [field('start', 'Start character gap', exact?.kind === 'range' ? exact.start : undefined),
           field('end', 'End character gap (exclusive)', exact?.kind === 'range' ? exact.end : undefined)];
      setDraft({ fields, revision: characters.revision, command(values) {
        if (values.some(value => !value.value.trim())) throw Error('Enter each requested boundary.');
        const start = Number(values[0].value);
        const anchor = segment.anchor.kind === 'range'
          ? characters.toScalarAnchor({ kind: 'range', start, end: Number(values[1].value) })
          : characters.toScalarAnchor({ kind: 'point', at: start, affinity: values[1].value === 'before' ? 'before' : 'after' });
        return { kind: 'setAnchor', property: header.id, segment: segment.id, block: segment.block, anchor };
      } });
    });
  }

  function beginAnchor() {
    run(() => {
      const revision = lease.revision;
      const at = gap;
      const characters = readCharacterStandoff(surface.editor, revision);
      if (characters.toCharacterGap(at) === undefined) throw Error('Choose a whole-character caret gap.');
      const options = providers.anchors(lease, surface.editor.target);
      if (!options.length) throw Error('There is no eligible note on this Page.');
      setMore(true);
      setDraft({ revision, fields: [{ key: 'anchor', label: 'Link existing note', kind: 'select', value: '',
        options: options.map((option, index) => ({ value: String(index), label: option.label })) }],
        command([choice]) {
          const selected = choice.value && options[Number(choice.value)];
          if (!selected) throw Error('Choose an eligible note.');
          return { kind: 'createProperty', owner: { kind: 'block', block }, type: selected.type, value: selected.value,
            segments: [{ block, anchor: characters.toScalarAnchor({ kind: 'point', at: characters.toCharacterGap(at)!, affinity: 'after' }) }] };
        } });
    });
  }

  function applyField() {
    run(() => {
      const current = draft();
      if (!current) return;
      const command = current.command(current.fields);
      const receipt = lease.semantics.dispatch(command, current.revision, signal);
      finishInnerPanel(() => setDraft(undefined));
      if (command.kind === 'createProperty') {
        const created = lease.semantics.property(receipt.property);
        setActiveId(created?.segments[0]?.id);
      }
      refresh();
    });
  }

  const property = createMemo(() => {
    const hit = active();
    return hit && lease.semantics.property(hit.header.id);
  });
  const caption = createMemo(() => {
    const hit = active();
    if (!hit) return '';
    if (hit.segment.anchor.kind === 'point') return title(hit.header.type);
    const { start, end } = hit.segment.anchor;
    return lease.editor({ owner: lease.owner, id: hit.segment.block }).readRange(start, Math.min(end, start + 56));
  });
  const canEdit = () => !!active() && !draft();
  const hasRange = () => active()?.segment.anchor.kind === 'range';

  /** Capture the original header, segment and revision for an independent type
   * action. Row/caret updates do not affect it. Native authority can still refuse
   * stale or retired requests at the point of delivery. */
  /* <site id="drawer.capture-targeted-action" contributes="assertion:AnnotationDrawerTypedFields"/> */
  function capturedAction(hit: SegmentHit): CapturedDrawerAction {
    const revision = lease.revision;
    const epoch = lease.epoch;
    return { hit, caption: caption(), signal: sourceLife,
      report(reason) {
        if (!signal.aborted) report(reason instanceof Error ? reason.message : String(reason));
      },
      updateValue(value) {
        sourceLife.throwIfAborted();
        const current = lease.semantics.segment(hit.segment.id);
        if (lease.closed || lease.epoch !== epoch || lease.revision !== revision ||
            current?.header.id !== hit.header.id || current.header.type !== hit.header.type ||
            current.segment.block !== hit.segment.block) throw Error('The originating annotation changed or retired.');
        lease.semantics.dispatch({ kind: 'updateProperty', property: hit.header.id, value }, revision, sourceLife);
      },
    };
  }
  const inlineActions = createMemo(() => {
    const hit = active();
    if (!hit) return [];
    const provider = providers.lookup(hit.header.type);
    const actions = (provider?.actions?.(capturedAction(hit)) ?? []).map(action => ({
      ...action, enabled: () => !draft() && action.enabled(), run: () => run(action.run),
    }));
    if (provider?.valueField) actions.push({
      identity: 'value', glyph: () => 'colour', name: () => 'Edit annotation value',
      enabled: () => !draft(), run: () => run(() => beginValueEdit(requireActive())),
    });
    return actions;
  });
  const controller: AnnotationDrawerController = {
    placement, hasMarks: () => marks().length > 0, marks,
    activeCaption: caption, activeDetail: () => {
      const hit = active();
      if ((property()?.segments.length ?? 0) > 1) return 'Shared annotation';
      if (hit?.segment.anchor.kind === 'point')
        return hit.segment.anchor.affinity === 'before' ? 'Before insertion' : 'After insertion';
      return '';
    },
    inlineActions, canClose: () => true, close: () => { if (draft()) finishInnerPanel(() => setDraft(undefined)); else close(true); },
    hasRangeExtentActions: hasRange,
    canMovePreviousWord: canEdit, movePreviousWord: () => move('previous-word'),
    canMoveEarlier: canEdit, moveEarlier: () => move('earlier'),
    canMoveLater: canEdit, moveLater: () => move('later'),
    canMoveNextWord: canEdit, moveNextWord: () => move('next-word'),
    canExtend: canEdit, extend: event => move(event.shiftKey ? 'extend-start' : 'extend-end'),
    canShorten: canEdit, shorten: event => move(event.shiftKey ? 'shorten-start' : 'shorten-end'),
    canExtendStart: () => canEdit() && hasRange(), extendStart: () => move('extend-start'),
    canShortenStart: () => canEdit() && hasRange(), shortenStart: () => move('shorten-start'),
    canShowMore: () => !!active(), toggleMore: () => { if (!draft()) setMore(!moreOpen()); },
    empty: () => !marks().length, emptyCaption: () => 'Annotations at caret', emptyDetail: () => '',
    canAddAnchor: () => !draft() && !active() && providers.canAnchor(lease, surface.editor.target), addAnchor: beginAnchor, moreOpen,
    fields: () => draft()?.fields ?? [],
    editField({ key, value }) {
      setDraft(current => current && ({ ...current, fields: current.fields.map(field => field.key === key ? { ...field, value } : field) }));
    },
    applyField, cancelField: () => finishInnerPanel(() => setDraft(undefined)),
    hasLinkedSegments: () => (property()?.segments.length ?? 0) > 1,
    segments: () => (property()?.segments ?? []).map((segment, index) => ({
      id: segment.id, label: 'Segment ' + (index + 1), selected: segment.id === activeId(),
    })),
    selectSegment: choose,
    canRemoveSegment: canEdit,
    removeSegment: () => run(() => {
      const { header, segment } = requireActive();
      commit({ kind: 'removeSegment', property: header.id, segment: segment.id }, lease.revision);
    }),
    singleSegment: () => (property()?.segments.length ?? 0) === 1,
    canRemoveAnnotation: canEdit,
    removeAnnotation: () => run(() => {
      const { header } = requireActive();
      if ((property()?.segments.length ?? 0) > 1 && !document.defaultView?.confirm('Remove the whole annotation and all its segments?')) return;
      commit({ kind: 'removeProperty', property: header.id }, lease.revision);
    }),
    canReveal: () => {
      const block = active()?.segment.block;
      return block !== undefined && (source.canRevealBlock?.(block) ?? !!source.surfaceFor(block));
    },
    reveal: () => run(() => {
      const segment = requireActive().segment;
      const destination = source.revealBlock?.(segment.block) ?? source.surfaceFor(segment.block);
      if (!destination) throw Error('This segment is not mounted in this Edition.');
      const { anchor } = segment;
      destination.restore(anchor.kind === 'range' ? anchor.start : anchor.at, anchor.kind === 'range' ? anchor.end : anchor.at);
    }),
    canEditExtent: canEdit, editExtent: beginExtentEdit, feedback,
  };
  disposeView = render(() => createComponent(AnnotationDrawer, { controller }), host);
  // Secondary panel growth and text layout both use the existing frame cadence.
  const size = new ResizeObserver(schedulePlacement);
  size.observe(host.firstElementChild!);
  size.observe(scroll);
  frame.own(() => size.disconnect());
  const selectionHits = selection.anchor === selection.head ? invocationHits : lease.semantics.query(block, {
    kind: 'intersect', start: Math.min(selection.anchor, selection.head), end: Math.max(selection.anchor, selection.head),
  });
  refresh(false, selectionHits);
  return () => close();
}
