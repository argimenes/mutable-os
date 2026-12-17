/** Stock contextual Scry runs as a headless Application with a borrowed Context Menu child.
 * Placement and native source admission remain with the invoking Flint occurrence.
 * Glossary. [Occurrence](../../../ontology/glossary.md#term-occurrence) owns one mounted source.
 * [Text gap](../../../ontology/glossary.md#term-text-gap) is a Block-local scalar boundary at capture.
 * [Viewport](../../../ontology/glossary.md#term-viewport) placement below uses CSS pixels. */
import { lookupRegistry } from '@metamorphosis/chrysalis-i1/application';
import type { ApplicationContext, ApplicationDefinition } from '@metamorphosis/chrysalis-i1/desktop';
import { editionPorts } from '@metamorphosis/chrysalis-i1/edition';
import { isCabinetKnowledgeTarget } from '@metamorphosis/chrysalis-i1/knowledge/identity';
import type { PresentationInspection } from '@metamorphosis/chrysalis-i1/html';
import type { KnowledgeReader, KnowledgeRecord, KnowledgeTarget } from '../knowledge-contracts.mts';
import { el, observeKnowledgeCommits, report } from '../ui.mjs';
import type { ContextInstrumentHost } from './context-menu.mts';
import { confirmScryMention, createScryRecovery,
  type ScryCreationRequest, type ScryEntityCreator, type ScryRecovery } from './scry-operations.mts';

export const contextualScryKey = 'mutable/scry-contextual@1';
const contextualOffer = Symbol('Flint selected-passage Scry offer');

interface ScrySource {
  /** Original menu child and borrowing lifetime. */
  readonly host: ContextInstrumentHost;
  /** CSS-pixel placement is constrained to this invoking pane. */
  readonly pane: HTMLElement;
  /** Accepted Measure and projection for this occurrence only. */
  readonly inspection: PresentationInspection;
  /** Directed selection head in Block-local scalar gaps at capture. */
  readonly head: number;
  /** Detached captured wording, independent of all search and draft state. */
  readonly excerpt: string;
  /** Check exact source, visible occurrence and original admission before authoring. */
  requireSource(): void;
  /** Borrow existing source highlighting for the child lifetime. */
  preview(): () => void;
  /** Receive source withdrawal while the child is open. Return its cleanup. */
  observeWithdrawal(withdraw: () => void): () => void;
  /** One native exact-range authoring operation. The Document owns its receipt. */
  write(target: KnowledgeTarget): void;
}

/** Launch directly on Flint's saved publication identity. A resident standalone Scry
 * cannot intercept this offer. Invalid launch leaves the invoking Context Menu usable. */
export function openSelectedPassageScry(context: ApplicationContext, source: ScrySource) {
  void context.launch(contextualScryKey, { sourceId: context.id, argument: { [contextualOffer]: source } })
    .catch(error => source.host.refuse(String(error?.message ?? error)));
}

/** Install an independent reader and a just-in-time creator. The definition owns detached
 * recovery across these temporary instances; the Graph Gateway still decides each grant. */
export function createContextualScryDefinition(
  reader: (context: ApplicationContext, signal: AbortSignal) => KnowledgeReader,
  creator: (context: ApplicationContext, signal: AbortSignal) => ScryEntityCreator,
): ApplicationDefinition {
  const recovery = createScryRecovery();
  return {
    key: contextualScryKey, title: 'Scry', launcher: false, persistent: false,
    presentation: 'headless', requires: [editionPorts.passages.key],
    start(context, input) {
      const source = (input.argument as { [contextualOffer]?: ScrySource })?.[contextualOffer];
      if (!source || !input.sourceId) throw Error('Scry needs an eligible Flint selection.');
      const signal = AbortSignal.any([source.host.signal, context.sourceSignal]);
      signal.throwIfAborted();
      const knowledge = reader(context, signal);
      // A submitted Graph operation needs its live authenticated receiver only
      // until the guarded receipt has been detached. The menu and native borrow
      // expire immediately, and the handoff to EntityWriter still checks them.
      let settlingCreation = false;
      function retireSettledApplication() {
        if (signal.aborted && !settlingCreation && !context.signal.aborted) void context.close().catch(report);
      }
      function borrowCreator(): ScryEntityCreator {
        signal.throwIfAborted();
        const port = creator(context, context.signal);
        return {
          identify: port.identify,
          captureOrigin: port.captureOrigin,
          async create(request) {
            signal.throwIfAborted();
            settlingCreation = true;
            try {
              const record = await port.create(request, signal);
              // The guarded facade itself expires with this Application.
              return { id: record.id, name: record.name, ...(record.target && { target: { ...record.target } }) };
            } catch (error) {
              if ((error as { name?: unknown })?.name === 'AbortError')
                throw Object.assign(Error('Creation acknowledgement unavailable.'), { code: 'uncertain' });
              throw error;
            } finally {
              settlingCreation = false;
              retireSettledApplication();
            }
          },
        };
      }
      mountScryPassagePanel(source, { signal, knowledge, recovery, borrowCreator });
      signal.addEventListener('abort', retireSettledApplication, { once: true });
      context.sourceSignal.addEventListener('abort', () => source.host.close(false), { once: true });
      // An expired source can retire the presentation without suppressing the
      // already submitted Graph receipt through the universal service guard.
      return { canClose: () => !settlingCreation };
    },
  };
}

interface ScryPanelAccess {
  /** Lifetime shared by the menu and authenticated Application borrow. */
  readonly signal: AbortSignal;
  /** Pinned Graph read acquisition. */
  readonly knowledge: KnowledgeReader;
  /** May acquire only the creation facade, and only on explicit entry/retry. */
  readonly borrowCreator: () => ScryEntityCreator;
  /** Detached recovery owner, independent of this mounted panel. */
  readonly recovery: ScryRecovery;
}

/** Mount detached controls for one captured passage. Search and selection changes replace
 * the intent object. A Link checks it again after exact Graph lookup and before Flint admission.
 * A submitted creation settles independently into recovery, then attempts ordinary Link only
 * when the original intent still holds. A retry only prepares a fresh explicit Link. */
function mountScryPassagePanel(source: ScrySource, access: ScryPanelAccess) {
  const { host } = source;
  const { signal, knowledge, recovery } = access;
  const node = el('section', 'scry-passage');
  node.setAttribute('role', 'dialog');
  node.setAttribute('aria-label', 'Link Entity');
  const excerpt = el('p', 'scry-source', source.excerpt);
  const query = el('input');
  query.type = 'search';
  query.value = source.excerpt.trim().slice(0, 1000);
  query.maxLength = 1000;
  const list = el('div', 'scry-candidates');
  list.setAttribute('aria-label', 'Entity candidates');
  const coverage = el('p', 'scry-coverage');
  coverage.setAttribute('role', 'status');
  const outcome = el('p', 'scry-outcome');
  outcome.setAttribute('role', 'status');
  const recoveryView = el('div', 'scry-recovery');
  const paging = el('div', 'scry-actions scry-paging');
  const buttons = el('div', 'scry-actions');
  const draft = el('section', 'scry-create');
  draft.hidden = true;
  const name = el('input');
  name.required = true;
  const description = el('textarea');
  description.rows = 2;
  const draftButtons = el('div', 'scry-actions');

  /** A page of detached rows. The page size bounds presentation and optional details. */
  const pageSize = 20;
  const registry = lookupRegistry<Awaited<ReturnType<KnowledgeReader['search']>>>();
  let offset = 0;
  let hasNext = false;
  let loading = false;
  const unregister = registry.register('entities', async (term, scope) => [
    await knowledge.search('entities', { term, offset, limit: pageSize, candidateDetails: true }, scope),
  ]);
  const lookup = registry.session(signal);
  signal.addEventListener('abort', unregister, { once: true });

  /** Changing user intent invalidates an earlier gesture even when the visible field returns to A. */
  let intent = {};
  let chosen: KnowledgeTarget | undefined;
  let chosenLabel = '';
  let busy = false;
  let cabinet: string | undefined;
  let writer: ScryEntityCreator | undefined;
  let recoveryTarget: ReturnType<ScryRecovery['read']>;
  let refit = () => {};
  const replaceIntent = () => { intent = {}; };
  const message = (text: string) => { if (!signal.aborted) outcome.textContent = text; };

  function button(label: string, click: () => unknown) {
    const control = el('button', '', label);
    control.type = 'button';
    control.addEventListener('click', () => {
      if (signal.aborted) return;
      try { Promise.resolve(click()).catch(error => message(String(error?.message ?? error))); }
      catch (error) { message(error instanceof Error ? error.message : String(error)); }
    });
    return control;
  }
  function field(label: string, field: HTMLElement) {
    const group = el('label', 'scry-field', label);
    group.append(field);
    return group;
  }
  const previous = button('Previous page', () => { offset -= pageSize; search(true); });
  const next = button('Next page', () => { offset += pageSize; search(true); });
  const retrySearch = button('Retry search', () => search(false));
  retrySearch.hidden = true;
  const link = button('Link', () => {
    if (chosen) return linkTarget(chosen, chosenLabel, intent, recoveryTarget);
  });
  const create = button('Create Entity…', openDraft);
  const cancel = button('Cancel', () => host.close(true));
  const submit = button('Create and Link', submitDraft);
  const closeDraft = button('Back to Entity search', () => {
    replaceIntent();
    draft.hidden = true;
    writer = undefined;
    renderActions();
    refit();
    query.focus({ preventScroll: true });
  });
  link.classList.add('scry-confirm');
  submit.classList.add('scry-confirm');
  draftButtons.append(closeDraft, submit);
  draft.append(el('strong', '', 'New Entity'), field('Preferred name', name), field('Description (optional)', description), draftButtons);
  paging.append(previous, next, retrySearch);
  buttons.append(cancel, create, link);
  node.append(el('strong', 'scry-heading', 'Link Entity'), el('span', '', 'Selected passage'), excerpt, field('Find Entity', query),
    coverage, list, paging, recoveryView, draft, outcome, buttons);

  /** Update control eligibility from the active invocation and its same-Cabinet recovery.
   * Existing-Entity linking remains available while a detached operation is incomplete. */
  function renderActions() {
    const active = cabinet ? recovery.read(cabinet) : undefined;
    create.hidden = !draft.hidden;
    link.hidden = !draft.hidden;
    create.disabled = busy || !cabinet || Boolean(active);
    link.disabled = busy || !chosen || !draft.hidden;
    submit.disabled = busy || !writer || !name.value.trim() || Boolean(active);
    previous.disabled = loading || offset === 0;
    next.disabled = loading || !hasNext;
    node.dataset.drafting = String(!draft.hidden);
  }

  function nominate(target: KnowledgeTarget | undefined, label = '') {
    replaceIntent();
    chosen = target;
    chosenLabel = label;
    recoveryTarget = undefined;
    for (const row of list.querySelectorAll('button')) row.setAttribute('aria-pressed', String(row.dataset.id === target?.id));
    renderActions();
  }

  /** Replace one bounded page. A change in Graph membership refreshes the page without
   * changing an independently explicit confirmation. Intent changes come from the author. */
  function search(intentChanged: boolean) {
    if (intentChanged) nominate(undefined);
    const term = query.value.trim();
    loading = true;
    retrySearch.hidden = true;
    if (intentChanged) list.replaceChildren();
    coverage.textContent = 'Searching Cabinet Entities…';
    renderActions();
    void lookup.search('entities', term, ([page]) => {
      loading = false;
      hasNext = page.total === undefined ? page.hasMore === true : offset + page.rows.length < page.total;
      const total = page.total;
      coverage.textContent = total !== undefined
        ? (page.rows.length ? `${offset + 1}–${offset + page.rows.length} of ${total} Cabinet matches`
          : total ? `No records on this page · ${total} Cabinet matches` : '0 Cabinet matches')
        : `${page.rows.length} returned · ${hasNext ? 'more matches available' : 'total coverage unavailable'}`;
      const prior = node.ownerDocument.activeElement instanceof HTMLElement ? node.ownerDocument.activeElement : undefined;
      const focusedId = prior && list.contains(prior) ? prior.dataset.id : undefined;
      const rows = page.rows.map(renderCandidate);
      list.replaceChildren(...rows);
      if (focusedId) (rows.find(row => row.dataset.id === focusedId) ?? query).focus({ preventScroll: true });
      renderActions();
    }, error => {
      loading = false;
      hasNext = false;
      list.replaceChildren();
      coverage.textContent = 'Cabinet search unavailable. ' + String(error instanceof Error ? error.message : error);
      retrySearch.hidden = false;
      renderActions();
    });
  }
  function renderCandidate(record: KnowledgeRecord) {
    const { target } = record;
    const eligible = !record.deleted && isCabinetKnowledgeTarget(target, 'entities');
    const row = button('', () => { if (eligible) nominate(Object.freeze({ ...target! }), record.name); });
    row.disabled = !eligible;
    row.dataset.id = record.id;
    row.className = 'scry-candidate';
    row.setAttribute('aria-pressed', String(chosen?.id === record.id));
    row.append(el('strong', '', record.name), el('span', 'scry-candidate-kind',
      [record.type, record.aliases?.[0] && 'Alias: ' + record.aliases[0], record.id.slice(-8)].filter(Boolean).join(' · ')));
    if (record.description) row.append(el('span', 'scry-description', record.description));
    return row;
  }

  /** Only an explicit eligible confirmation enters the shared exact referent path. */
  async function linkTarget(target: KnowledgeTarget, label: string, gesture: object, receipt?: typeof recoveryTarget) {
    if (busy || signal.aborted) return;
    busy = true;
    if (node.ownerDocument.activeElement === link) cancel.focus({ preventScroll: true });
    renderActions();
    try {
      await confirmScryMention({ reader: knowledge, target, signal, current: () => intent === gesture,
        write: source.write });
      if (receipt) recovery.dismissReceipt(receipt);
      if (!signal.aborted) {
        report(receipt ? 'Entity created and passage linked' : 'Passage linked to ' + label);
        host.close(true);
      }
    } catch (error) {
      message((receipt ? 'Entity created · passage not linked. ' : '') +
        String(error instanceof Error ? error.message : error));
    } finally {
      busy = false;
      if (!signal.aborted) renderActions();
    }
  }

  /** Acquire the narrow role only after deliberate entry. Its Cabinet must be the
   * same durable identity as the current reader before a draft becomes actionable. */
  async function openDraft() {
    if (busy || !cabinet || recovery.read(cabinet)) return;
    source.requireSource();
    replaceIntent();
    const entry = intent;
    const creator = access.borrowCreator();
    if (await creator.identify() !== cabinet) throw Error('The creation grant belongs to a different Cabinet.');
    signal.throwIfAborted();
    if (intent !== entry || recovery.read(cabinet)) return;
    writer = creator;
    name.value = query.value.trim() || source.excerpt.trim();
    description.value = '';
    draft.hidden = false;
    renderActions();
    refit();
    name.focus({ preventScroll: true });
  }

  /** Freeze the fields and origin before dispatch. A confirmed receipt becomes
   * available to the same Cabinet even when this panel cannot show it. */
  async function submitDraft() {
    if (busy || !writer || !cabinet || !name.value.trim() || recovery.read(cabinet)) return;
    source.requireSource();
    const creator = writer;
    const origin = creator.captureOrigin();
    if (!origin) throw Error('Originating writer participation unavailable.');
    const gesture = intent;
    const request: ScryCreationRequest = Object.freeze({
      cabinet, id: crypto.randomUUID(), operationId: crypto.randomUUID(), expected: null, origin,
      name: name.value.trim(), ...(description.value.trim() && { description: description.value.trim() }),
    });
    busy = true;
    if (node.ownerDocument.activeElement === submit) cancel.focus({ preventScroll: true });
    message('Creating Entity…');
    renderActions();
    let state;
    try {
      state = await recovery.submit(request, creator.create);
    } catch (error) {
      message('Entity not created. ' + String(error instanceof Error ? error.message : error));
    } finally {
      busy = false;
      if (!signal.aborted) renderActions();
    }
    if (signal.aborted || !state) return;
    draft.hidden = true;
    writer = undefined;
    renderActions();
    refit();
    if (state.phase === 'confirmed') {
      message('Entity created · passage not linked');
      if (gesture === intent) await linkTarget(state.target, request.name, gesture, state);
    } else message('Creation unconfirmed. Inspect the recovery choices.');
  }

  /** Reopening observes only the admitted Cabinet. Retry keeps the original
   * operation and origin. Use created Entity sets a nomination and awaits Link. */
  function renderRecovery() {
    const state = cabinet ? recovery.read(cabinet) : undefined;
    const controls: HTMLElement[] = [];
    if (state?.phase === 'pending') controls.push(el('p', '', 'Entity creation submitted · awaiting acknowledgement'));
    if (state?.phase === 'unconfirmed') controls.push(
      el('p', '', 'Creation unconfirmed · ' + state.request.name),
      button('Retry submitted creation', async () => {
        const creator = access.borrowCreator();
        query.focus({ preventScroll: true });
        await recovery.submit(state.request, creator.create, state);
        message('Check the current creation outcome.');
      }),
      button('Abandon retry…', () => {
        if (host.document.defaultView?.confirm('Abandon recovery? This operation may already have committed. Inspect current Entity records before submitting another creation.') &&
            recovery.abandon(state))
          message('Retry abandoned. Inspect current Entity records before creating again.');
      }),
    );
    if (state?.phase === 'confirmed') controls.push(
      el('p', '', 'Entity created · passage not linked · ' + state.request.name),
      button('Use created Entity', () => {
        draft.hidden = true;
        writer = undefined;
        nominate(state.target, state.request.name);
        recoveryTarget = state;
        message('Created Entity selected · confirm Link to use this passage.');
        link.focus({ preventScroll: true });
        refit();
      }),
      button('Dismiss creation receipt', () => recovery.dismissReceipt(state)),
    );
    recoveryView.replaceChildren(...controls);
    renderActions();
  }

  let lastQuery = query.value;
  function searchEditedQuery(event: Event) {
    if ((event as InputEvent).isComposing || query.value === lastQuery) return;
    lastQuery = query.value;
    offset = 0;
    search(true);
  }
  query.addEventListener('input', searchEditedQuery, { signal });
  query.addEventListener('compositionend', searchEditedQuery, { signal });
  name.addEventListener('input', () => { replaceIntent(); renderActions(); }, { signal });
  description.addEventListener('input', replaceIntent, { signal });
  renderActions();

  /** Start I/O only after the contextual placement has been admitted. */
  function startLookup() {
    query.focus({ preventScroll: true });
    observeKnowledgeCommits(knowledge, (event: { kind: string }) => { if (event.kind === 'entities') search(false); }, signal);
    search(false);
    void knowledge.referenceCabinet?.(signal).then(identity => {
      if (signal.aborted) return;
      cabinet = identity;
      recovery.observe(identity, renderRecovery, signal);
      renderRecovery();
    }).catch(error => message(String(error?.message ?? error)));
  }

  /** Text fields and real buttons retain native input. Escape is local only outside IME. */
  function routeScryKey(event: KeyboardEvent) {
    if (event.defaultPrevented || event.isComposing || event.keyCode === 229) return false;
    if (event.key !== 'Escape' || event.altKey || event.ctrlKey || event.metaKey) return false;
    host.close(true);
    return true;
  }
  refit = placeScryPanel({ source, node, signal, routeScryKey, startLookup });
}

/** Fit one bounded rectangular child to the visible exact head measured by Flint.
 * Measure reads one fragment and the current clipping bounds. Paint installs positions and
 * the existing source preview. Only the open interaction observes independent layout. */
function placeScryPanel({ source, node, signal, routeScryKey, startLookup }: {
  source: ScrySource; node: HTMLElement; signal: AbortSignal;
  routeScryKey: (event: KeyboardEvent) => boolean; startLookup: () => void;
}) {
  const { host, pane, inspection, head } = source;
  const frame = inspection.frame.reactions();
  const placement = {};
  const windowPane = pane.closest('.pane');
  const demand = inspection.requestFragments(frame, { start: head, end: head }, schedulePlacement);
  let presented = false;
  signal.addEventListener('abort', () => { demand.release(); frame.dispose(); }, { once: true });

  function schedulePlacement() {
    frame.enqueue('measure', placement, () => {
      if (signal.aborted) return;
      try {
        source.requireSource();
        const image = demand.read();
        if (image?.status === 'pending') return;
        const project = inspection.projectViewportBoxes();
        if (!project || image?.status !== 'exact' || image.fragments.length !== 1)
          throw Error('The selected passage is no longer visible.');
        const caret = project(image.fragments[0]);
        const box = pane.getBoundingClientRect();
        const clip = windowPane?.getBoundingClientRect() ?? box;
        const viewport = host.document.documentElement;
        const bounds = {
          left: Math.max(0, box.left, clip.left) + 6, top: Math.max(0, box.top, clip.top) + 6,
          right: Math.min(viewport.clientWidth, box.right, clip.right) - 6,
          bottom: Math.min(viewport.clientHeight, box.bottom, clip.bottom) - 6,
        };
        const fit = fitScryPanel(caret, bounds, node.dataset.drafting === 'true');
        frame.enqueue('paint', placement, () => {
          if (signal.aborted) return;
          try {
            source.requireSource();
            Object.assign(node.style, { left: fit.x + 'px', top: fit.y + 'px',
              width: fit.width + 'px', maxHeight: fit.height + 'px' });
            if (presented) return;
            const clearPreview = source.preview();
            const stopSource = source.observeWithdrawal(() => host.close(false));
            const resize = new ResizeObserver(schedulePlacement);
            resize.observe(pane);
            const move = new MutationObserver(schedulePlacement);
            if (windowPane) move.observe(windowPane, { attributes: true, attributeFilter: ['style', 'hidden', 'inert', 'data-active'] });
            host.document.addEventListener('scroll', event => {
              if (event.target === host.document || event.target instanceof Element && event.target.contains(pane))
                schedulePlacement();
            }, { signal, capture: true, passive: true });
            signal.addEventListener('abort', () => {
              clearPreview(); stopSource(); resize.disconnect(); move.disconnect();
            }, { once: true });
            presented = true;
            host.present(node, routeScryKey, startLookup);
          } catch (error) { refusePlacement(error); }
        });
      } catch (error) {
        frame.enqueue('paint', placement, () => { if (!signal.aborted) refusePlacement(error); });
      }
    });
  }
  function refusePlacement(error: unknown) {
    if (presented) host.close(false);
    else host.refuse(error instanceof Error ? error.message : String(error));
  }
  schedulePlacement();
  return schedulePlacement;
}

/** Choose below, above or beside the head. Units are viewport CSS pixels.
 * Minimum sizes leave room for a field, visible status and scrollable controls. */
function fitScryPanel(caret: DOMRect, bounds: { left: number; top: number; right: number; bottom: number }, drafting: boolean) {
  const { left, top, right, bottom } = bounds;
  if (caret.left < left - 6 || caret.left > right + 6 || caret.bottom <= top - 6 || caret.top >= bottom + 6)
    throw Error('The selected passage is outside its visible pane.');
  const gap = 9;
  const width = Math.min(372, right - left);
  const preferredHeight = drafting ? 450 : 390;
  const minWidth = 252;
  const minHeight = 180;
  const below = bottom - caret.bottom - gap;
  const above = caret.top - top - gap;
  const x = Math.max(left, Math.min(caret.left - 12, right - width));
  if (width >= minWidth && Math.max(below, above) >= minHeight) {
    const useBelow = below >= preferredHeight || below >= above;
    const height = Math.min(preferredHeight, useBelow ? below : above);
    return { x, y: useBelow ? caret.bottom + gap : caret.top - gap - height, width, height };
  }
  const sideRight = right - caret.right - gap;
  const sideLeft = caret.left - left - gap;
  if (Math.max(sideRight, sideLeft) >= minWidth && bottom - top >= minHeight) {
    const sideWidth = Math.min(width, Math.max(sideRight, sideLeft));
    const height = Math.min(preferredHeight, bottom - top);
    return { x: sideRight >= sideLeft ? caret.right + gap : caret.left - gap - sideWidth,
      y: Math.max(top, Math.min(caret.top, bottom - height)), width: sideWidth, height };
  }
  throw Error('Scry needs more room beside the selected passage.');
}
