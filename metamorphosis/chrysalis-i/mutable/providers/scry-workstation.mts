/** Present one Scry session and keep its current page, exact inspection and
 * explicit action state separate. Graph reads and native writes pass through
 * admitted ports. Glossary. [Captured invocation](../../../ontology/glossary.md#term-captured-invocation)
 * pins the source. [Entity / Mention](../../../ontology/glossary.md#concept-entity)
 * distinguishes the canonical candidate and authored result. */
import { isCabinetKnowledgeTarget, entityReferenceKey } from '@metamorphosis/chrysalis-i1/knowledge/identity';
import type { KnowledgeReader, KnowledgeRecord, KnowledgeTarget } from '../knowledge-contracts.mts';
import { el, observeKnowledgeCommits, report } from '../ui.mjs';
import type { ScryEdgeMotion, ScryPassage, ScrySource } from './scry-source.mts';
import { assembleScryRanks, readScryRankPage, sameRankDemand, type LinkedGroup, type LiveLinkedTextDemand, type ScryRankAssembly } from './scry-link-text.mts';
import type { installScryInputProvider, ScryMode } from './scry-input.mts';
import { placeScryPanel, type ScryWindowAccess } from './scry-window.mts';
import { resolveAuthoringEntity } from '../semantic-authoring.mjs';
import { confirmScryMention, type ScryCreationRequest, type ScryEntityCreator, type ScryRecovery } from './scry-operations.mts';

interface ScryPanelAccess extends ScryWindowAccess {
  /** Pinned Graph read acquisition. */
  readonly knowledge: KnowledgeReader;
  /** May acquire only the creation facade, and only on explicit entry/retry. */
  readonly borrowCreator: () => ScryEntityCreator;
  /** Detached recovery owner, independent of this mounted panel. */
  readonly recovery: ScryRecovery;
  /** Shared owner, independent of this mounted session. */
  readonly input: ReturnType<typeof installScryInputProvider>;
}

/** Mount detached controls for one captured passage. Search and selection changes replace
 * the intent object. A Link checks it again after exact Graph lookup and before Flint admission.
 * A submitted creation settles independently into recovery, then attempts ordinary Link only
 * when the original intent still holds. A retry only prepares a fresh explicit Link. */
export function mountScryPassagePanel(source: ScrySource, access: ScryPanelAccess) {
  const { host } = source;
  const { signal, knowledge, recovery } = access;
  const node = el('section', 'scry-passage');
  node.setAttribute('role', 'dialog');
  node.setAttribute('aria-label', 'Entity Linking Window');
  let passage = source.passage;
  const excerpt = el('p', 'scry-source', passage.wording);
  const selectedSource = el('div', 'scry-selected-source');
  selectedSource.append(el('strong', '', 'Selected Text'), excerpt);
  const query = el('input');
  query.type = 'search';
  query.value = passage.wording;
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

  /** The existing bounded Graph page keeps detached summaries only. Each
   * search owns a cancellable request and one forward/backward continuation. */
  const pageSize = 20;
  /** Replaced at each effective candidate request and checked after every wait. */
  let pagingRequest: AbortController | undefined;
  /** Native acquisition belongs to the eligible live scope, independently
   * of a superseded query. The current rank and groups belong to its result. */
  let liveScope: AbortController | undefined;
  let liveDemand: LiveLinkedTextDemand | undefined;
  let liveRank: ScryRankAssembly | undefined;
  let linkedGroups: ReadonlyMap<string, LinkedGroup> | undefined;
  function retireLiveDemand() {
    liveScope?.abort();
    liveScope = undefined;
    liveDemand = undefined;
    liveRank = undefined;
    linkedGroups = undefined;
  }
  signal.addEventListener('abort', retireLiveDemand, { once: true });
  /** Continuation tokens describe the full admitted Graph observation. */
  let previousCursor: string | undefined, nextCursor: string | undefined;
  let loading = false;
  /** Page-local cursor into the detached visible rows. Highlight is read-only. */
  let displayedRows: readonly KnowledgeRecord[] = [];
  let highlight = 0;
  let following = true;
  let detailsRequest: AbortController | undefined;
  let preview: { wording: string; key: string } | undefined;
  let mode: ScryMode = 'query';
  /** Current authorial generation. Query or action changes invalidate older waits. */
  let intent = {};
  let chosen: KnowledgeTarget | undefined;
  let chosenLabel = '';
  let busy = false;
  let cabinet: string | undefined;
  let writer: ScryEntityCreator | undefined;
  let recoveryTarget: ReturnType<ScryRecovery['read']>;
  let refit = (_passage?: ScryPassage) => {};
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
  const previous = button('Previous page', () => search(false, previousCursor));
  const next = button('Next page', () => search(false, nextCursor));
  const retrySearch = button('Retry search', () => search(false));
  retrySearch.hidden = true;
  const link = button('Link', () => {
    if (chosen) return linkTarget(chosen, chosenLabel, intent, recoveryTarget);
  });
  const create = button('Create Entity…', openDraft);
  const detail = button('Details', () => inspectSelection('detail'));
  const review = button('Review Completion…', () => inspectSelection('replacement'));
  const replace = button('Complete and Link', commitReplacement);
  const selectedEntity = el('p', 'scry-coverage');
  selectedEntity.hidden = true;
  const detailView = el('div', 'scry-detail');
  detailView.hidden = true;
  const replacementView = el('div', 'scry-replacement');
  replacementView.hidden = true;
  const modeControl = button('Command Mode', () => selectMode(mode === 'query' ? 'command' : 'query'));
  const commandPad = el('button', 'scry-command-target', 'Command navigation');
  commandPad.type = 'button';
  commandPad.hidden = true;
  const designate = el('select');
  designate.setAttribute('aria-label', 'Designated command');
  for (const [key, title] of [['', 'Choose action'], ['link', 'Link'], ['replace', 'Complete and Link']])
    designate.append(option(key, title));
  const command = el('div', 'scry-actions scry-commandbar');
  command.hidden = true;
  command.append(field('Command Enter', designate), commandPad);
  designate.addEventListener('change', () => {
    replaceIntent();
    if (designate.value) commandPad.focus({ preventScroll: true });
  }, { signal });

  function option(value: string, label: string) {
    const item = el('option', '', label);
    item.value = value;
    return item;
  }
  function picker(label: string, items: readonly (readonly [string, string])[]) {
    const select = el('select');
    select.setAttribute('aria-label', label);
    for (const [value, title] of items) select.append(option(value, title));
    return select;
  }
  const scope = picker('Scope', [['cabinet','Cabinet'],['live','Opened Document']]);
  const matchField = picker('Field', [['name','Name'],['linked-text','Linked Text'],['alias','Alias'],['name-or-alias','Name or alias']]);
  matchField.options[1].disabled = true;
  matchField.options[1].title = 'Linked Text is available in Opened Document';
  const match = picker('Match', [['contains','Contains'],['exact','Exact']]);
  const order = picker('Order', [['name','Name'],['type','Kind']]);
  const unit = picker('Boundary unit', [['grapheme','Grapheme'],['word','Word']]);
  const follow = button('Resume Follow', () => {
    following = true;
    updateFollow();
    if (query.value !== passage.wording) {
      query.value = lastQuery = passage.wording;
      search(true);
    }
  });
  const sourceControls = el('div', 'scry-actions scry-source-controls');
  for (const edge of ['start', 'end'] as const) {
    for (const direction of ['previous', 'next'] as const) {
      const control = button(edge + (direction === 'previous' ? ' ←' : ' →'), () => moveEdge(edge, direction));
      control.setAttribute('aria-label', 'Move ' + edge + ' ' + direction);
      sourceControls.append(control);
    }
  }
  const followLabel = el('span', 'scry-coverage', 'Following source');
  sourceControls.append(unit, followLabel, follow);
  const toolbar = el('div', 'scry-actions scry-toolbar');
  toolbar.append(scope, matchField, match, order, modeControl);
  for (const control of [scope, matchField, match, order]) {
    control.addEventListener('change', () => {
      if (control === scope) {
        matchField.options[1].disabled = scope.value !== 'live';
        if (scope.value !== 'live') retireLiveDemand();
      }
      search(true);
    }, { signal });
  }
  function updateFollow() {
    followLabel.textContent = following ? 'Following source' : 'Independent query';
    follow.disabled = following;
  }
  function moveEdge(edge: ScryEdgeMotion['edge'], direction: ScryEdgeMotion['direction']) {
    const changed = source.adjust(passage, { edge, direction, unit: unit.value === 'word' ? 'word' : 'grapheme' });
    if (!changed) { message('No eligible boundary in that direction.'); return; }
    passage = changed;
    excerpt.textContent = passage.wording;
    replaceIntent();
    clearPreview();
    refit(passage);
    if (following && query.value !== passage.wording) {
      query.value = lastQuery = passage.wording;
      search(true);
    }
  }
  const cancel = button('Cancel', () => access.dismiss(true));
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
  buttons.append(cancel, create, detail, review, link, replace);
  replace.classList.add('scry-confirm');
  node.append(el('strong', 'scry-heading', 'Entity Linking Window'), selectedSource, sourceControls, field('Find Entity', query),
    toolbar, command, coverage, list, paging, selectedEntity, detailView, replacementView, recoveryView, draft, outcome, buttons);

  /** Update control eligibility from the active invocation and its same-Cabinet recovery.
   * Existing-Entity linking remains available while a detached operation is incomplete. */
  function renderActions() {
    const active = cabinet ? recovery.read(cabinet) : undefined;
    create.hidden = !draft.hidden;
    link.hidden = !draft.hidden;
    create.disabled = busy || !cabinet || Boolean(active);
    link.disabled = busy || loading || !chosen || !draft.hidden;
    submit.disabled = busy || !writer || !name.value.trim() || Boolean(active);
    detail.disabled = review.disabled = busy || loading || !chosen || !draft.hidden;
    detail.hidden = review.hidden = !draft.hidden;
    replace.hidden = !preview || !draft.hidden;
    replace.disabled = busy || loading || !chosen || !preview;
    designate.options[1].disabled = link.disabled;
    designate.options[2].disabled = replace.disabled;
    previous.disabled = loading || !previousCursor;
    next.disabled = loading || !nextCursor;
    previous.hidden = !previousCursor;
    next.hidden = !nextCursor;
    paging.hidden = !previousCursor && !nextCursor && retrySearch.hidden;
    node.dataset.drafting = String(!draft.hidden);
  }

  function nominate(target: KnowledgeTarget | undefined, label = '') {
    replaceIntent();
    clearPreview();
    detailView.hidden = true;
    chosen = target;
    chosenLabel = label;
    selectedEntity.hidden = !target;
    selectedEntity.textContent = target ? `Selected Entity · ${label} · ${target.id.slice(-8)}` : '';
    recoveryTarget = undefined;
    for (const row of list.querySelectorAll('button')) row.setAttribute('aria-pressed', String(row.dataset.key === entityReferenceKey(target)));
    renderActions();
  }

  /** Resolve the current query. A live native demand can outlast one query,
   * while every presentation result and Graph page belongs to its own request. */
  function search(intentChanged: boolean, after?: string) {
    if (signal.aborted) return;
    const isLive = scope.value === 'live';
    const linked = matchField.value === 'linked-text';
    const term = query.value;
    const browse = isLive && !term;
    const linkedExact = match.value === 'exact';
    if (intentChanged || linked) {
      nominate(undefined);
      list.replaceChildren();
      displayedRows = [];
    }
    pagingRequest?.abort();
    const request = new AbortController();
    pagingRequest = request;
    const interest = AbortSignal.any([signal, request.signal]);
    loading = false;
    previousCursor = nextCursor = undefined;
    retrySearch.hidden = true;
    if (!isLive && (linked || !term)) {
      coverage.textContent = linked
        ? 'Linked Text is available in Opened Document. Choose that scope or another field.'
        : 'Enter words to search Cabinet Entities.';
      renderActions();
      return;
    }
    loading = true;
    coverage.textContent = isLive ? 'Reading Opened Document references…' : 'Searching Cabinet Entities…';
    const field: 'name' | 'alias' | 'name-or-alias' = matchField.value === 'name' || matchField.value === 'alias' ? matchField.value :
      linked ? 'name' : 'name-or-alias';
    const filter = {
      term: linked ? '' : term,
      field: browse ? 'name' as const : field,
      match: linked || browse ? 'contains' as const : match.value === 'exact' ? 'exact' as const : 'contains' as const,
      sort: order.value === 'type' ? 'type' as const : 'name' as const,
    };
    renderActions();
    void (async () => {
      source.requireSource();
      const identity = cabinet ?? await knowledge.referenceCabinet?.(interest);
      interest.throwIfAborted();
      source.requireSource();
      if (!identity) throw Error('Canonical Cabinet unavailable.');
      let unsupported = 0;
      let groups: ReadonlyMap<string, LinkedGroup> | undefined;
      let page;
      if (isLive) {
        if (!liveDemand) {
          liveScope = new AbortController();
          liveDemand = source.liveDemand(identity, AbortSignal.any([signal, liveScope.signal]));
        }
        const demand = liveDemand;
        const membership = await demand.membership();
        interest.throwIfAborted();
        let members: ReadonlyMap<string, KnowledgeTarget> = membership.targets;
        unsupported = membership.unsupported;
        if (linked && !browse) {
          coverage.textContent = 'Matching linked wording…';
          const observed = await demand.match(term, linkedExact, interest);
          interest.throwIfAborted();
          groups = observed.groups;
          unsupported = observed.unsupported;
          members = observed.targets;
        }
        coverage.textContent = 'Ordering observed Entities…';
        const prior = liveRank;
        const rank = prior && await sameRankDemand(prior, members, filter, interest)
          ? prior : await assembleScryRanks(knowledge, members, filter, interest);
        interest.throwIfAborted();
        source.requireSource();
        liveRank = rank;
        page = await readScryRankPage(knowledge, rank, after === undefined ? 0 : Number(after), pageSize, interest);
      } else {
        page = await knowledge.search('entities', {
          term, limit: pageSize, sort: filter.sort,
          canonical: { field: filter.field, match: filter.match, ...(after && { after }) },
        }, interest);
      }
      interest.throwIfAborted();
      source.requireSource();
      linkedGroups = groups;
      previousCursor = page.previous;
      nextCursor = page.next;
      const unavailable = unsupported + (page.unresolved ?? 0);
      const label = browse ? (page.total === 1 ? 'Opened Document Entity' : 'Opened Document Entities')
        : `${isLive ? 'Opened Document' : 'Cabinet'} ${page.total === 1 ? 'match' : 'matches'}`;
      coverage.textContent = (page.total === undefined ? 'Coverage unavailable' : `${page.total} ${label}`) +
        (unavailable ? ` · Partial coverage (${unsupported} unsupported or unread references; ${page.unresolved ?? 0} unresolved Entities)` : '') +
        (page.total !== undefined && page.rows.length < page.total ? ` · Showing ${page.rows.length} of ${page.total}` : '') +
        (isLive ? ' · Includes unsaved references' : '');
      const active = node.ownerDocument.activeElement;
      const focusKey = active instanceof HTMLElement && list.contains(active) ? active.dataset.key : undefined;
      displayedRows = page.rows;
      highlight = 0;
      const rows = displayedRows.map(renderCandidate);
      list.replaceChildren(...rows);
      if (focusKey) (rows.find(row => row.dataset.key === focusKey) ?? query).focus({ preventScroll: true });
      paintHighlight();
    })().catch((error: { code?: string; message?: string }) => {
      if (interest.aborted) return;
      if (error.code === 'changed') {
        liveRank = undefined;
        nominate(undefined);
        if (!isLive && after) { search(false); return; }
      }
      nominate(undefined);
      linkedGroups = undefined;
      displayedRows = [];
      list.replaceChildren();
      coverage.textContent = 'Search unavailable. ' + String(error.message ?? error);
      retrySearch.hidden = false;
    }).finally(() => {
      if (pagingRequest !== request || signal.aborted) return;
      loading = false;
      renderActions();
    });
  }

  function paintHighlight() {
    Array.from(list.querySelectorAll('button')).forEach((row, position) => {
      row.dataset.highlighted = String(highlight === position);
    });
  }

  function nominateRecord(record: KnowledgeRecord | undefined) {
    const target = record?.target;
    if (!loading && record && !record.deleted && target && isCabinetKnowledgeTarget(target, 'entities'))
      nominate(Object.freeze({ ...target }), record.name);
  }
  function renderCandidate(record: KnowledgeRecord, position: number) {
    const { target } = record;
    const key = entityReferenceKey(target);
    const row = button('', () => { highlight = position; paintHighlight(); nominateRecord(record); });
    row.disabled = record.deleted === true || !isCabinetKnowledgeTarget(target, 'entities');
    row.dataset.id = record.id;
    row.dataset.key = key;
    row.className = 'scry-candidate';
    row.setAttribute('aria-pressed', String(entityReferenceKey(chosen) === key));
    const forms = record.matchingForms?.map(form => form.kind === 'name' ? 'Name: ' + form.wording
      : `Alias (${form.origin}): ${form.wording}`) ?? [];
    row.append(el('strong', '', record.name), el('span', 'scry-candidate-kind',
      [record.type, ...forms, record.id.slice(-8)].filter(Boolean).join(' · ')));
    if (record.description) row.append(el('span', 'scry-description', record.description));
    const group = key && linkedGroups?.get(key);
    if (group) {
      row.append(el('span', 'scry-candidate-kind', `Linked Text · ${group.count} matching range${group.count === 1 ? '' : 's'}`));
      for (const example of group.examples) row.append(el('span', 'scry-description', example.wording + (example.clipped ? '…' : '')));
    }
    return row;
  }

  function clearPreview() {
    detailsRequest?.abort();
    preview = undefined;
    replacementView.hidden = true;
    designate.value = '';
    renderActions();
  }

  /** Perform one exact read for structured detail or a material replacement
   * preview. Neither viewing action grants native write authority. */
  async function inspectSelection(purpose: 'detail' | 'replacement') {
    const target = chosen;
    if (!target || busy || loading) return;
    source.requireSource();
    const gesture = intent;
    detailsRequest?.abort();
    const request = new AbortController();
    detailsRequest = request;
    const interest = AbortSignal.any([request.signal, signal]);
    const record = await resolveAuthoringEntity(knowledge, { id: target.id, cabinet: target.cabinet, target }, interest);
    interest.throwIfAborted();
    source.requireSource();
    if (intent !== gesture) return;
    if (purpose === 'replacement') {
      showPreview(record.name, target);
    } else {
      const close = button('Close Details', () => { request.abort(); detailView.hidden = true; detail.focus(); });
      const detailFields = [el('strong', '', record.name),
        el('p', '', [record.type, target.cabinet, target.namespace, target.family, record.id, record.description].filter(Boolean).join(' · '))];
      const group = linkedGroups?.get(entityReferenceKey(target)!);
      if (group && liveDemand) {
        const demand = liveDemand;
        for (const example of group.examples) {
          const extent = example.extent;
          detailFields.push(el('p', '', `Document ${extent.owner} · revision ${extent.revision} · Property ${extent.property} · Segment ${extent.segment} · Block ${extent.block} · [${extent.start}, ${extent.end})`));
          detailFields.push(el('p', '', example.wording + (example.clipped ? '…' : '')));
          if (example.clipped) {
            const full = button('Read full linked wording', async () => {
              const wording = await demand.exampleWording(example, interest);
              interest.throwIfAborted();
              source.requireSource();
              if (intent === gesture) full.replaceWith(el('p', '', wording));
            });
            detailFields.push(full);
          }
        }
      }
      detailView.replaceChildren(...detailFields, close);
      detailView.hidden = false;
      close.focus({ preventScroll: true });
    }
  }

  function showPreview(wording: string, target: KnowledgeTarget) {
    if (typeof wording !== 'string' || !wording.length || !wording.isWellFormed())
      throw Error('No eligible plain preferred name.');
    preview = { wording, key: entityReferenceKey(target)! };
    replacementView.textContent = `Replace “${passage.wording}” with “${wording}”`;
    replacementView.hidden = false;
    designate.value = '';
    renderActions();
  }

  /** Re-read canonical wording at an explicit gesture. A changed material
   * preview clears designation and leaves both native effects untouched. */
  async function commitReplacement() {
    if (!chosen || !preview || busy) return;
    const target = chosen, approved = preview, gesture = intent, captured = passage;
    busy = true;
    renderActions();
    try {
      const record = await resolveAuthoringEntity(knowledge, { id: target.id, cabinet: target.cabinet, target }, signal);
      signal.throwIfAborted();
      source.requireSource();
      if (intent !== gesture || passage !== captured || approved.key !== entityReferenceKey(record.target))
        throw Error('The confirmed source or Entity changed.');
      if (record.name !== approved.wording) {
        showPreview(record.name, target);
        message('The preferred name changed. Review the new wording and confirm again.');
        return;
      }
      source.write(target, captured, signal, record.name === captured.wording ? undefined : record.name);
      report('Passage linked to ' + record.name);
      access.dismiss(true);
    } finally {
      busy = false;
      if (!signal.aborted) renderActions();
    }
  }

  /** Only an explicit eligible confirmation enters the shared exact referent path. */
  async function linkTarget(target: KnowledgeTarget, label: string, gesture: object, receipt?: typeof recoveryTarget) {
    if (busy || signal.aborted) return;
    const captured = passage;
    busy = true;
    if (node.ownerDocument.activeElement === link) cancel.focus({ preventScroll: true });
    renderActions();
    try {
      await confirmScryMention({ reader: knowledge, target, signal,
        current: () => intent === gesture && passage === captured,
        write: target => source.write(target, captured, signal) });
      if (receipt) recovery.dismissReceipt(receipt);
      if (!signal.aborted) {
        report(receipt ? 'Entity created and passage linked' : 'Passage linked to ' + label);
        access.dismiss(true);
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
    name.value = query.value.trim() || passage.wording.trim();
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
    following = false;
    updateFollow();
    search(true);
  }
  query.addEventListener('input', searchEditedQuery, { signal });
  query.addEventListener('compositionend', searchEditedQuery, { signal });
  name.addEventListener('input', () => { replaceIntent(); renderActions(); }, { signal });
  description.addEventListener('input', replaceIntent, { signal });
  updateFollow();
  renderActions();

  /** Start I/O only after the contextual placement has been admitted. */
  function startLookup() {
    activation.enter(mode);
    query.focus({ preventScroll: true });
    observeKnowledgeCommits(knowledge, (event: { kind: string; id?: string; target?: KnowledgeTarget }) => {
      if (event.kind !== 'entities') return;
      if (scope.value === 'live') {
        if (!liveRank) return;
        const key = entityReferenceKey(event.target ?? event.id, cabinet);
        if (key && !liveRank.members.has(key)) return;
        liveRank = undefined;
        if (key === entityReferenceKey(chosen)) nominate(undefined);
      }
      search(false);
    }, signal);
    search(false);
    void knowledge.referenceCabinet?.(signal).then(identity => {
      if (signal.aborted) return;
      cabinet = identity;
      recovery.observe(identity, renderRecovery, signal);
      renderRecovery();
    }).catch(error => message(String(error?.message ?? error)));
  }

  function selectMode(next: ScryMode) {
    if (mode === next) return;
    mode = next;
    replaceIntent();
    const inCommand = mode === 'command';
    command.hidden = commandPad.hidden = !inCommand;
    designate.value = '';
    modeControl.textContent = inCommand ? 'Query Mode' : 'Command Mode';
    activation.enter(mode);
    (inCommand ? commandPad : query).focus({ preventScroll: true });
  }
  /** Route only a local focused target that owns this session's keyboard
   * claim. Native controls keep their normal actions and composition. */
  const activation = access.input.open(signal, (currentMode, event) => {
    const target = event.target;
    if (!(target instanceof HTMLElement) || !node.contains(target) ||
        target !== node.ownerDocument.activeElement || event.defaultPrevented || event.isComposing ||
        event.keyCode === 229 || event.key === 'Process' || event.key === 'Dead' ||
        event.getModifierState('AltGraph') || event.altKey || event.ctrlKey || event.metaKey)
      return 'delegate';
    if (event.key === 'Escape') {
      if (!draft.hidden) closeDraft.click();
      else if (!detailView.hidden) { detailsRequest?.abort(); detailView.hidden = true; detail.focus(); }
      else if (preview) { clearPreview(); review.focus(); }
      else if (currentMode === 'command') selectMode('query');
      else access.dismiss(true);
      return 'consume';
    }
    if (event.key === 'Enter' && event.repeat &&
        (target === query || target === commandPad || target instanceof HTMLButtonElement)) return 'suppress';
    if (currentMode === 'query' && target === query && event.key === 'Enter' && displayedRows[highlight]) {
      nominateRecord(displayedRows[highlight]);
      return 'consume';
    }
    if (currentMode === 'command' && target === commandPad) {
      if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
        highlight = Math.min(Math.max(0, displayedRows.length - 1),
          Math.max(0, highlight + (event.key === 'ArrowDown' ? 1 : -1)));
        paintHighlight();
        const row = list.children[highlight];
        row?.scrollIntoView({ block: 'nearest' });
        return 'consume';
      }
      if (event.key === ' ' && displayedRows[highlight]) {
        nominateRecord(displayedRows[highlight]);
        return 'consume';
      }
      if (event.key === 'Enter') {
        if (designate.value === 'link' && !link.disabled) link.click();
        if (designate.value === 'replace' && !replace.disabled) replace.click();
        return 'consume';
      }
    }
    return 'native';
  });
  refit = placeScryPanel(source, access, {
    node, route: activation.route, startLookup, query,
  });
}
