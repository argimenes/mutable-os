/** Present one Scry session and keep its current page, exact inspection and
 * explicit action state separate. The Window I exploratory presentation organises
 * the same session's source, query, candidate and exact inspection; no additional
 * reader, provider or authorial state is acquired. Graph reads and native writes
 * pass through admitted ports. Glossary. [Captured invocation](../../../ontology/glossary.md#term-captured-invocation)
 * pins the source. [Entity / Mention](../../../ontology/glossary.md#concept-entity)
 * distinguishes the canonical candidate and authored result. */
import { isCabinetKnowledgeTarget, entityReferenceKey } from '@metamorphosis/chrysalis-i1/knowledge/identity';
import type { KnowledgeReader, KnowledgeRecord, KnowledgeTarget } from '../knowledge-contracts.mts';
import { el, observeKnowledgeCommits, report } from '../ui.mjs';
import { matchOpenedLinkText, type OpenedLinkTextMatch } from './scry-link-text.mts';
import type { ScryPassage, ScrySource } from './scry-source.mts';
import type { installScryInputProvider } from './scry-input.mts';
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
  const passage = source.passage;
  const excerpt = el('p', 'scry-source', passage.wording);
  // The source row displays the checked local passage; it takes no new snapshot.
  const sourceLine = el('div', 'scry-source-line');
  sourceLine.append(el('span', 'scry-section-label', 'Selected Text'), excerpt);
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
  const buttons = el('div', 'scry-actions scry-footer');
  const draft = el('section', 'scry-create');
  draft.hidden = true;
  const name = el('input');
  name.required = true;
  name.maxLength = 1000;
  const description = el('textarea');
  description.rows = 2;
  description.maxLength = 100000;
  const draftButtons = el('div', 'scry-actions');

  /** The existing bounded Graph page keeps detached summaries only. Each
   * search owns a cancellable request and one forward/backward continuation. */
  const pageSize = 20;
  /** Replaced at each effective candidate request and checked after every wait. */
  let pagingRequest: AbortController | undefined;
  /** One detached member set until scope or capture revision retires. */
  let liveMembers: ReturnType<ScrySource['liveMembership']> | undefined;
  /** One bounded local linked-wording observation, acquired only on an explicit
   * nonblank Opened Document Link Text request at the fixed source revision. */
  let linkedObservation: ReturnType<ScrySource['liveLinkText']> | undefined;
  /** Actual local source evidence for the last accepted canonical page's target set. */
  let linkedMatches = new Map<string, OpenedLinkTextMatch>();
  /** Continuation tokens describe the full admitted Graph observation. */
  let previousCursor: string | undefined, nextCursor: string | undefined;
  /** Search has begun but has not yet settled its current page. */
  let loading = false;
  /** Page-local cursor into the detached visible rows. Highlight is read-only. */
  let displayedRows: readonly KnowledgeRecord[] = [];
  let highlight = 0;
  /** True only for a settled complete empty page of the current nonblank query. */
  let settledEmpty = false;
  /** Exact raw term associated with the last accepted empty page. */
  let settledTerm: string | undefined;
  /** Native IME owns provisional input until compositionend. */
  let composingQuery = false;
  /** The actual current search generation, separate from authorial commitment. */
  let searchGeneration = 0;
  /** Cancels the one exact inspection associated with the current nomination. */
  let detailsRequest: AbortController | undefined;
  let preview: { wording: string; key: string } | undefined;
  /** Current authorial generation. Query or action changes invalidate older waits. */
  let intent = {};
  let chosen: KnowledgeTarget | undefined;
  let chosenLabel = '';
  /** One admitted authorial action or creator acquisition in flight. */
  let busy = false;
  /** Verified durable Cabinet identity for this reader and creator. */
  let cabinet: string | undefined;
  /** Narrow optional-form creator, discarded with its draft. */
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
    const group = el('label', 'scry-field');
    group.append(el('span', 'scry-field-label', label), field);
    return group;
  }
  const previous = button('Previous page', () => search(false, previousCursor));
  const next = button('Next page', () => search(false, nextCursor));
  const retrySearch = button('Retry search', () => search(false));
  retrySearch.hidden = true;
  const link = button('Link', () => {
    if (chosen) return linkTarget(chosen, chosenLabel, intent, recoveryTarget);
  });
  const create = button('Create with details…', openDraft);
  const directCreate = button('', () => submitCreation(query.value.trim(), '', true));
  directCreate.classList.add('scry-confirm');
  const detail = button('Details', () => inspectSelection('detail'));
  const review = button('Review Completion…', () => inspectSelection('replacement'));
  const replace = button('Complete and Link', commitReplacement);
  const detailView = el('div', 'scry-detail');
  detailView.hidden = true;
  const replacementView = el('div', 'scry-replacement');
  replacementView.hidden = true;
  /** Make field and scope visible without opening a dropdown. Native radio
   * groups provide their own focus and arrow-key behavior. */
  function choices(label: string, items: readonly (readonly [string, string])[]) {
    const group = el('fieldset', 'scry-choice');
    group.append(el('legend', '', label));
    const groupName = crypto.randomUUID();
    const controls = items.map(([value, title], index) => {
      const input = el('input');
      input.type = 'radio'; input.name = groupName; input.value = value; input.checked = index === 0;
      const item = el('label');
      item.append(input, document.createTextNode(title));
      group.append(item);
      return input;
    });
    return { group, get value() { return controls.find(control => control.checked)!.value; } };
  }
  const scope = choices('Scope', [['cabinet','Cabinet'],['live','Opened Document']]);
  const matchField = choices('Field', [['name','Name'],['link-text','Link Text'],['alias','Alias']]);
  const match = choices('Match', [['contains','Contains'],['exact','Exact']]);
  const sort = choices('Sort', [['name','By name'],['created','By date added']]);
  const order = choices('Order', [['asc','Ascending'],['desc','Descending']]);
  const sourceSection = el('section', 'scry-source-region');
  sourceSection.append(sourceLine);
  const queryLine = el('div', 'scry-query-line');
  const queryHeading = el('div', 'scry-query-heading');
  query.id = 'scry-query-' + crypto.randomUUID();
  const queryLabel = el('label', 'scry-field-label', 'Find Entity');
  queryLabel.htmlFor = query.id;
  queryHeading.append(queryLabel, create);
  queryLine.append(queryHeading, query);
  const toolbar = el('div', 'scry-actions scry-toolbar');
  toolbar.append(scope.group, matchField.group, match.group, sort.group, order.group);
  const creationActions = el('div', 'scry-actions scry-creation-actions');
  creationActions.append(directCreate);
  const searchSection = el('section', 'scry-search-region');
  searchSection.append(queryLine, toolbar, creationActions);
  for (const control of [scope.group, matchField.group, match.group, sort.group, order.group]) {
    control.addEventListener('change', () => {
      if (control === scope.group && scope.value !== 'live') liveMembers = undefined;
      search(true);
    }, { signal });
    // Pointer selection completes the native radio gesture before returning to
    // the query. Keyboard radio arrows retain their own focus and selection.
    // A subsequent focus move or dismissal wins over this scheduled handoff.
    control.addEventListener('click', event => {
      if (!(event instanceof MouseEvent) || event.detail === 0 || !(event.target instanceof HTMLElement)) return;
      const activatedRadio = event.target.closest('label')?.querySelector('input[type="radio"]');
      if (!activatedRadio) return;
      requestAnimationFrame(() => {
        if (!signal.aborted && draft.hidden && node.ownerDocument.activeElement === activatedRadio)
          query.focus({ preventScroll: true });
      });
    }, { signal });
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
  const results = el('section', 'scry-results');
  results.setAttribute('aria-label', 'Search results');
  results.append(coverage, list, paging);

  // The inspector renders only the existing nomination and exact observations.
  // Its DOM has the same lifetime as the panel and never owns a Knowledge read.
  const selectedName = el('p', 'scry-selected-name', 'Choose a candidate');
  const selectedKey = el('p', 'scry-selected-key');
  selectedKey.hidden = true;
  const summary = el('div', 'scry-selected-summary');
  summary.setAttribute('aria-live', 'polite');
  summary.append(el('span', 'scry-section-label', 'Selected Entity'), selectedName, selectedKey);
  const inspectActions = el('div', 'scry-actions scry-inspect-actions');
  inspectActions.append(detail, review);
  const inspector = el('section', 'scry-inspector');
  inspector.setAttribute('aria-label', 'Selected Entity and preparation');
  inspector.append(summary, inspectActions, detailView, replacementView);
  const workspace = el('div', 'scry-workspace');
  workspace.append(results, inspector);

  const secondaryActions = el('div', 'scry-actions scry-secondary-actions');
  secondaryActions.append(cancel);
  const commitActions = el('div', 'scry-actions scry-commit-actions');
  link.title = 'Link the selected passage, preserving its wording';
  replace.title = 'Replace the passage with the reviewed exact preferred name and link';
  replace.classList.add('scry-confirm');
  commitActions.append(link, replace);
  buttons.append(secondaryActions, commitActions);
  node.append(el('strong', 'scry-heading', 'Entity Linking Window'), sourceSection, searchSection,
    workspace, recoveryView, draft, outcome, buttons);

  /** Update control eligibility from the active invocation and its same-Cabinet recovery.
   * Existing-Entity linking remains available while a detached operation is incomplete. */
  function renderActions() {
    const active = cabinet ? recovery.read(cabinet) : undefined;
    create.hidden = !draft.hidden;
    directCreate.hidden = !settledEmpty || settledTerm !== query.value || composingQuery || !draft.hidden;
    creationActions.hidden = directCreate.hidden;
    directCreate.textContent = 'Create “' + query.value.trim() + '” and Link · Enter';
    directCreate.title = matchField.value === 'link-text'
      ? 'Create this preferred name after a settled zero of linked wording in the Opened Document.'
      : 'Create this preferred name and link the captured Selected Text.';
    directCreate.disabled = busy || loading || !cabinet || Boolean(active);

    link.hidden = !draft.hidden;
    create.disabled = busy || !cabinet || Boolean(active);
    link.disabled = busy || loading || !chosen || !draft.hidden;
    submit.disabled = busy || !writer || !name.value.trim() || !name.value.trim().isWellFormed() ||
      name.value.trim().length > name.maxLength || Boolean(active);
    detail.disabled = review.disabled = busy || !chosen || !draft.hidden;
    detail.hidden = review.hidden = !draft.hidden;
    replace.hidden = !preview || !draft.hidden;
    replace.disabled = busy || !chosen || !preview;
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
    recoveryTarget = undefined;
    // A prior selected page name remains visible even if a subsequent exact
    // observation supplies different preferred wording. Neither rewrites intent.
    selectedName.textContent = target ? label : 'Choose a candidate';
    selectedKey.textContent = target ? 'Entity · ' + target.id.slice(-8) : '';
    selectedKey.hidden = !target;
    for (const row of list.querySelectorAll('button')) row.setAttribute('aria-pressed', String(row.dataset.key === entityReferenceKey(target)));
    renderActions();
  }

  /** Read one canonical page. Reuse the live observation across all filters and
   * continuations at this source revision. Superseded asynchronous reads cannot
   * deliver into a new request, even when a previous combination returns. */
  function search(intentChanged: boolean, after?: string) {
    if (signal.aborted || composingQuery) return;
    const generation = ++searchGeneration;
    settledEmpty = false;
    settledTerm = undefined;
    if (intentChanged || after) {
      nominate(undefined);
      list.replaceChildren();
      displayedRows = [];
      linkedMatches = new Map();
    }
    pagingRequest?.abort();
    const request = new AbortController();
    pagingRequest = request;
    const interest = AbortSignal.any([signal, request.signal]);
    const term = query.value;
    const isLive = scope.value === 'live';
    const field = matchField.value;
    const linkText = field === 'link-text';
    const matchPolicy = match.value === 'exact' ? 'exact' : 'contains';
    const sortPolicy = sort.value === 'created' ? 'created' : 'name';
    const direction = order.value === 'desc' ? 'desc' : 'asc';
    const unavailableScope = linkText && !isLive;
    const invalidTerm = term.length > query.maxLength || !term.isWellFormed() || term.includes('\0');
    if (invalidTerm || unavailableScope || (!term.trim() && !isLive)) {
      loading = false;
      previousCursor = nextCursor = undefined;
      displayedRows = [];
      list.replaceChildren();
      linkedMatches = new Map();
      coverage.textContent = invalidTerm
        ? 'Search unavailable. Enter valid text of at most 1000 code units.'
        : unavailableScope
        ? 'Link Text is available in the Opened Document. Cabinet saved Link Text search requires a separate capability.'
        : 'Enter a name or choose Alias to search the Cabinet.';
      retrySearch.hidden = true;
      renderActions();
      return;
    }
    loading = true;
    previousCursor = nextCursor = undefined;
    retrySearch.hidden = true;
    coverage.textContent = isLive
      ? linkText && term.trim() ? 'Searching linked wording in the Opened Document…' : 'Reading Opened Document references…'
      : 'Searching Cabinet Entities…';
    renderActions();
    void (async () => {
      source.requireSource();
      const identity = cabinet ?? await knowledge.referenceCabinet?.(interest);
      interest.throwIfAborted();
      source.requireSource();
      if (!identity) throw Error('Canonical Cabinet unavailable.');
      // The local owner supplies actual linked wording. A blank Opened
      // Document query retains membership browse, including in Link Text.
      const linked = linkText && term.trim()
        ? linkedObservation ??= source.liveLinkText(identity)
        : undefined;
      const matches = linked ? matchOpenedLinkText(linked, term, matchPolicy) : new Map<string, OpenedLinkTextMatch>();
      const members = isLive && !linked ? liveMembers ??= source.liveMembership(identity) : undefined;
      const liveKeys = linked ? [...matches.values()].map(match => match.target) : members?.targets;
      const page = liveKeys?.length === 0 ? { rows: [], total: 0, unresolved: 0 } :
        await knowledge.search('entities', {
          // Matched linked target IDs are already constrained by native wording;
          // the Graph owner applies canonical eligibility, order and pagination.
          term: linked ? '' : term, limit: pageSize, sort: 'name',
          canonical: {
            field: field === 'alias' ? 'alias' : 'name',
            match: linked ? 'contains' : matchPolicy,
            orderBy: sortPolicy, direction,
            ...(liveKeys && { members: liveKeys }), ...(after && { after }),
          },
        }, interest);
      interest.throwIfAborted();
      source.requireSource();
      previousCursor = page.previous;
      nextCursor = page.next;
      linkedMatches = matches;
      const unavailable = (linked?.unsupported ?? members?.unsupported ?? 0) + (page.unresolved ?? 0);
      const partial = unavailable > 0 || !!linked?.truncated || page.unresolved === undefined;
      // A partial/unknown count never establishes zero, including scoped linked
      // wording discovery. The exact raw query still gates the gesture.
      settledTerm = term;
      settledEmpty = !partial && !composingQuery && generation === searchGeneration && !!term.trim() &&
        term.trim().isWellFormed() && term.trim().length <= query.maxLength &&
        page.total === 0 && page.rows.length === 0 && !after;
      coverage.textContent = describeSearchCoverage(page, isLive, partial, unavailable, !!linked?.truncated) +
        (isLive ? ' · Includes unsaved references' : '') +
        (isLive && !term.trim() ? ' · Current linked Entity membership' : '') +
        (linked && settledEmpty ? ' · No matching linked wording in this scope. An Entity with this name may exist; choose Name to search.' : '');
      const active = node.ownerDocument.activeElement;
      const focusKey = active instanceof HTMLElement && list.contains(active) ? active.dataset.key : undefined;
      if (chosen && !recoveryTarget && !preview && !busy &&
          !page.rows.some(record => entityReferenceKey(record.target) === entityReferenceKey(chosen) &&
            !record.deleted && record.name === chosenLabel)) nominate(undefined);
      displayedRows = page.rows;
      const nomineePosition = chosen
        ? displayedRows.findIndex(record => entityReferenceKey(record.target) === entityReferenceKey(chosen))
        : -1;
      highlight = Math.max(0, nomineePosition);
      const rows = displayedRows.map(renderCandidate);
      list.replaceChildren(...rows);
      if (focusKey) (rows.find(row => row.dataset.key === focusKey) ?? query).focus({ preventScroll: true });
      paintHighlight();
    })().catch((error: { code?: string; message?: string }) => {
      if (interest.aborted) return;
      if (after && error.code === 'changed') { search(false); return; }
      if (chosen && !busy) nominate(undefined);
      displayedRows = [];
      linkedMatches = new Map();
      list.replaceChildren();
      coverage.textContent = 'Search unavailable. ' + String(error.message ?? error);
      retrySearch.hidden = false;
    }).finally(() => {
      if (pagingRequest !== request || signal.aborted) return;
      loading = false;
      renderActions();
    });
  }

  /** Describe the qualified distinct-target observation without claiming
   * a complete denominator when a provider or native extent has a gap. */
  function describeSearchCoverage(page: { total?: number; rows: readonly KnowledgeRecord[] },
    isLive: boolean, partial: boolean, unavailable: number, truncated: boolean) {
    const where = isLive ? 'the Opened Document' : 'the Cabinet';
    const plural = (count: number) => count === 1 ? 'matching entity' : 'matching entities';
    if (partial || page.total === undefined) {
      const found = page.total ?? page.rows.length;
      const result = found > 0 ? `At least ${found} ${plural(found)} discovered in ${where}`
        : `No matches discovered in the available results for ${where}`;
      const gaps = [unavailable ? `${unavailable} unresolved or unsupported references` : '',
        truncated ? 'linked-wording inspection limit reached' : '',
        page.total === undefined ? 'exact total unavailable' : ''].filter(Boolean).join(', ');
      return result + ' · Partial or unknown coverage' + (gaps ? ' (' + gaps + ')' : '');
    }
    const total = page.total;
    return `${total} ${plural(total)} found in ${where}` +
      (page.rows.length < total ? ` · Showing ${page.rows.length} of ${total} ${plural(total)}` : '');
  }

  function paintHighlight() {
    Array.from(list.querySelectorAll('button')).forEach((row, position) => {
      row.dataset.highlighted = String(highlight === position);
    });
  }

  function nominateRecord(record: KnowledgeRecord | undefined) {
    const target = record?.target;
    if (record && !record.deleted && target && isCabinetKnowledgeTarget(target, 'entities')) {
      message('');
      nominate(Object.freeze({ ...target }), record.name);
    }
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
    // Display precisely the returned page evidence; a blank/missing match form
    // is not reconstructed from the query or used as proof of current name.
    const matchingForms = record.matchingForms ?? [];
    // The source-proven Name form may be represented by the identical visible
    // heading plus a Name match label. Different wording and every Alias
    // (including its actual origin) retain their own text.
    const sameNameMatch = matchingForms.some(form => form.kind === 'name' && form.wording === record.name);
    const forms = matchingForms.filter(form => form.kind !== 'name' || form.wording !== record.name)
      .map(form => form.kind === 'name' ? 'Name: ' + form.wording : `Alias match: ${form.wording} (${form.origin})`);
    const heading = el('span', 'scry-candidate-heading');
    heading.append(el('strong', 'scry-candidate-name', record.name), el('span', 'scry-candidate-kind',
      [record.type, record.id.slice(-8), sameNameMatch ? 'Name match' : ''].filter(Boolean).join(' · ')));
    row.append(heading);
    if (record.description) row.append(el('span', 'scry-description', record.description));
    if (forms.length) row.append(el('span', 'scry-candidate-match', forms.join(' · ')));
    const linkedEvidence = key ? linkedMatches.get(key) : undefined;
    if (linkedEvidence) {
      const wording = linkedEvidence.examples.map(example => {
        let snippet = '';
        let length = 0;
        for (const scalar of example.wording) {
          if (length === 160) return snippet + '…';
          snippet += scalar;
          length++;
        }
        return snippet;
      }).join(' · ');
      row.append(el('span', 'scry-candidate-match', 'Link Text match: ' + wording +
        (linkedEvidence.count > 1 ? ` · ${linkedEvidence.count} linked ranges` : '')));
    }
    if (record.addedUtc !== undefined)
      row.append(el('span', 'scry-candidate-match', record.addedUtc
        ? 'Added ' + record.addedUtc.replace('T', ' ').replace('Z', ' UTC')
        : 'Date added unknown'));
    return row;
  }

  function clearPreview() {
    detailsRequest?.abort();
    preview = undefined;
    replacementView.hidden = true;
    renderActions();
  }

  /** Perform one exact read for structured detail or a material replacement
   * preview. Neither viewing action grants native write authority. */
  async function inspectSelection(purpose: 'detail' | 'replacement') {
    const target = chosen;
    if (!target || busy) return;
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
    message('');
    if (purpose === 'replacement') {
      showPreview(record.name, target);
    } else {
      const close = button('Close Details', () => { detailView.hidden = true; detail.focus(); });
      const exactLabel = el('span', 'scry-section-label', 'Exact Entity');
      const exactName = el('strong', 'scry-exact-name', record.name);
      const identity = el('p', 'scry-exact-identity', [record.type, record.id].filter(Boolean).join(' · '));
      const description = el('p', 'scry-exact-description', record.description ?? '');
      detailView.replaceChildren(exactLabel, exactName, identity, description, close);
      const linkedEvidence = linkedMatches.get(entityReferenceKey(target)!);
      if (linkedEvidence && linkedObservation) {
        const provenance = el('div', 'scry-linked-provenance');
        provenance.append(el('strong', '', `${linkedEvidence.count} observed matching linked range${linkedEvidence.count === 1 ? '' : 's'}`));
        for (const example of linkedEvidence.examples) {
          provenance.append(el('p', 'scry-exact-description', example.wording),
            el('p', 'scry-exact-identity', `Opened Document ${linkedObservation.owner} · revision ${linkedObservation.revision} · Block ${example.block} · Property ${example.property} · scalar gaps [${example.start}, ${example.end})`));
        }
        detailView.insertBefore(provenance, close);
      }
      if (record.name !== chosenLabel)
        detailView.insertBefore(el('p', 'scry-name-change', 'Exact name differs from the nominated page name.'), close);
      detailView.hidden = false;
      close.focus({ preventScroll: true });
    }
  }

  function showPreview(wording: string, target: KnowledgeTarget) {
    if (typeof wording !== 'string' || !wording.length || !wording.isWellFormed())
      throw Error('No eligible plain preferred name.');
    preview = { wording, key: entityReferenceKey(target)! };
    // Keep the old nomination and current confirmed display distinct. Only
    // commitReplacement's existing exact reread decides whether the gesture is
    // still eligible; this presentation merely exposes the material difference.
    const from = el('div', 'scry-preview-value');
    from.append(el('span', 'scry-field-label', 'Current passage'), el('span', 'scry-preview-source', passage.wording));
    const to = el('div', 'scry-preview-value');
    to.append(el('span', 'scry-field-label', 'Exact preferred name'), el('strong', 'scry-preview-target', wording));
    replacementView.replaceChildren(el('span', 'scry-section-label', 'Replacement preview'), from, to);
    if (wording !== chosenLabel)
      replacementView.append(el('p', 'scry-name-change', 'Exact name differs from the nominated page name.'));
    if (wording === passage.wording)
      replacementView.append(el('p', 'scry-coverage', 'Wording already matches; confirmation links as written.'));
    replacementView.hidden = false;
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
    busy = true;
    renderActions();
    try {
      const creator = access.borrowCreator();
      if (await creator.identify() !== cabinet) throw Error('The creation grant belongs to a different Cabinet.');
      signal.throwIfAborted();
      source.requireSource();
      if (intent !== entry || recovery.read(cabinet)) return;
      writer = creator;
      name.value = query.value.trim() || passage.wording.trim();
      description.value = '';
      draft.hidden = false;
      refit();
      name.focus({ preventScroll: true });
    } finally {
      busy = false;
      if (!signal.aborted) renderActions();
    }
  }

  /** Freeze the fields and origin before dispatch. A confirmed receipt becomes
   * available to the same Cabinet even when this panel cannot show it. */
  async function submitDraft() {
    if (!writer) return;
    return submitCreation(name.value.trim(), description.value.trim(), false);
  }

  /** Both deliberate creation entrances freeze the proposed metadata, source
   * and authorial generation before obtaining the narrow creator. The zero
   * shortcut must still represent the current settled search at dispatch. */
  async function submitCreation(proposedName: string, proposedDescription: string, direct: boolean) {
    if (busy || !cabinet || !proposedName || !proposedName.isWellFormed() || proposedName.length > name.maxLength ||
        recovery.read(cabinet) || (direct && (!settledEmpty || settledTerm !== query.value || composingQuery || loading))) return;
    source.requireSource();
    const gesture = intent, generation = searchGeneration, cabinetIdentity = cabinet;
    busy = true;
    renderActions();
    let creator: ScryEntityCreator;
    let request: ScryCreationRequest | undefined;
    try {
      creator = direct ? access.borrowCreator() : writer!;
      if (await creator.identify() !== cabinetIdentity) throw Error('The creation grant belongs to a different Cabinet.');
      signal.throwIfAborted();
      source.requireSource();
      if (intent !== gesture || recovery.read(cabinetIdentity) ||
          (direct && (generation !== searchGeneration || !settledEmpty || settledTerm !== query.value || composingQuery || loading))) return;
      const origin = creator.captureOrigin();
      if (!origin) throw Error('Originating writer participation unavailable.');
      request = Object.freeze({
        cabinet: cabinetIdentity, id: crypto.randomUUID(), operationId: crypto.randomUUID(), expected: null, origin,
        name: proposedName, ...(proposedDescription && { description: proposedDescription }),
      });
    } catch (error) {
      message(String(error instanceof Error ? error.message : error));
      return;
    } finally {
      // Keep the guard on while a frozen request settles.
      if (!request) { busy = false; if (!signal.aborted) renderActions(); }
    }
    if (!request) return;
    if (node.ownerDocument.activeElement === submit || node.ownerDocument.activeElement === directCreate)
      cancel.focus({ preventScroll: true });
    message('Creating Entity…');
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
    if (composingQuery || (event as InputEvent).isComposing || query.value === lastQuery) return;
    lastQuery = query.value;
    search(true);
  }
  query.addEventListener('input', searchEditedQuery, { signal });
  query.addEventListener('compositionstart', () => {
    composingQuery = true;
    settledEmpty = false;
    pagingRequest?.abort();
    nominate(undefined);
    renderActions();
  }, { signal });
  query.addEventListener('compositionend', () => {
    composingQuery = false;
    lastQuery = query.value;
    search(true);
  }, { signal });
  name.addEventListener('input', () => { replaceIntent(); renderActions(); }, { signal });
  description.addEventListener('input', replaceIntent, { signal });
  renderActions();

  /** Start I/O only after the contextual placement has been admitted. */
  function startLookup() {
    activation.enter('query');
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

  /** Route only a local focused target that owns this session's keyboard
   * claim. Native controls keep their normal actions and composition. */
  const activation = access.input.open(signal, (_currentMode, event) => {
    const target = event.target;
    if (!(target instanceof HTMLElement) || !node.contains(target) ||
        target !== node.ownerDocument.activeElement || event.defaultPrevented || event.isComposing ||
        (target === query && composingQuery) ||
        event.keyCode === 229 || event.key === 'Process' || event.key === 'Dead' ||
        event.getModifierState('AltGraph') || event.altKey || event.ctrlKey || event.metaKey)
      return 'delegate';
    if (event.key === 'Escape') {
      if (!draft.hidden) closeDraft.click();
      else if (!detailView.hidden) { detailView.hidden = true; detail.focus(); }
      else access.dismiss(true);
      return 'consume';
    }
    const filterRadio = target instanceof HTMLInputElement && target.type === 'radio' && toolbar.contains(target);
    if (event.key === 'Enter' && event.repeat &&
        (target === query || target === name || filterRadio || target instanceof HTMLButtonElement)) return 'suppress';
    if (filterRadio && event.key === 'Enter') {
      query.focus({ preventScroll: true });
      return 'consume';
    }
    if (target === name && !draft.hidden && event.key === 'Enter') {
      if (!submit.disabled) submit.click();
      return 'consume';
    }
    // A result button's index belongs to the currently displayed page. Focus
    // alone is not nomination, and an obsolete or loading page cannot admit
    // an arrow or Enter effect. The query retains its focus during navigation.
    const rowPosition = target instanceof HTMLButtonElement
      ? Array.from(list.children).indexOf(target) : -1;
    const inResults = rowPosition >= 0;
    if ((target === query || inResults) && (event.key === 'ArrowDown' || event.key === 'ArrowUp') &&
        displayedRows.length) {
      if (loading || !draft.hidden) return 'consume';
      const step = event.key === 'ArrowDown' ? 1 : -1;
      let position = inResults ? rowPosition + step
        : chosen ? highlight + step : step === 1 ? 0 : displayedRows.length - 1;
      while (position >= 0 && position < displayedRows.length) {
        const row = list.children[position] as HTMLButtonElement;
        if (!row.disabled) {
          highlight = position;
          paintHighlight();
          nominateRecord(displayedRows[position]);
          if (inResults) row.focus({ preventScroll: true });
          row.scrollIntoView({ block: 'nearest' });
          break;
        }
        position += step;
      }
      return 'consume';
    }
    if (event.key === 'Enter' && (target === query || inResults)) {
      if (loading || !draft.hidden) return 'consume';
      if (inResults && target.dataset.key !== entityReferenceKey(chosen)) {
        // This explicit first Enter nominates the focused row only. A later
        // Enter on that nominee invokes the existing exact Link admission.
        if (!(target as HTMLButtonElement).disabled) target.click();
      } else if (!link.disabled) link.click();
      else if (target === query && !directCreate.hidden && !directCreate.disabled) directCreate.click();
      else if (displayedRows.length && !chosen) message('Choose a result with ↑/↓ or click it to nominate.');
      return 'consume';
    }
    return 'native';
  });
  refit = placeScryPanel(source, access, {
    node, route: activation.route, startLookup, query,
  });
}
