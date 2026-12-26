/** Present one Scry session and keep its current page, exact inspection and
 * explicit action state separate. Graph reads and native writes pass through
 * admitted ports. Glossary. [Captured invocation](../../../ontology/glossary.md#term-captured-invocation)
 * pins the source. [Entity / Mention](../../../ontology/glossary.md#concept-entity)
 * distinguishes the canonical candidate and authored result. */
import { isCabinetKnowledgeTarget, entityReferenceKey } from '@metamorphosis/chrysalis-i1/knowledge/identity';
import type { KnowledgeReader, KnowledgeRecord, KnowledgeTarget } from '../knowledge-contracts.mts';
import { el, observeKnowledgeCommits, report } from '../ui.mjs';
import type { ScryEdgeMotion, ScryPassage, ScrySource } from './scry-source.mts';
import { assembleScryRanks, canonicalScryQuery, readScryRankPage, sameRankDemand, type CanonicalFilter, type LinkedGroup, type LiveLinkedTextDemand, type ScryRankAssembly } from './scry-link-text.mts';
import { SavedLinkedDemand, type SavedEvidenceGroup } from './scry-saved-linked-text.mts';
import type { installScryInputProvider, ScryMode } from './scry-input.mts';
import { mountCandidateElection } from './scry-election.mjs';
import { mountReferenceInspector } from './scry-references.mjs';
import { mountMentionReview } from './scry-reviewed-mentions.mts';
import { placeScryPanel, type ScryWindowAccess } from './scry-window.mts';
import { resolveAuthoringEntity } from '../semantic-authoring.mjs';
import { confirmScryMention, type ScryCreationRequest, type ScryEntityCreator, type ScryRecovery } from './scry-operations.mts';

/** A Folio passage lends native edge motion and an owned-text review.
 * Its private source retains the writer and all placement authority. */
interface SpatialSource extends Pick<ScrySource,'passage'|'requireSource'|'liveDemand'|'adjust'> {
  /** Freeze only the adjusted passage. Suppression can change during review. */
  reviewMentions(passage: ScryPassage, cabinet: string, suppress: () => boolean):
    ReturnType<ScrySource['reviewMentions']>;
  /** Mount once against the selected range in its live Leaf. */
  place(ui: Parameters<typeof placeScryPanel>[2]): () => void;
  /** Report current edit admission independently of Knowledge access. */
  canEdit(): boolean;
  /** Explain a skip before confirmation without installing anything. */
  checkDirect(target: KnowledgeTarget, suppress: boolean): void;
  /** One prepared native creation for all explicitly checked local results. */
  retainCandidates(targets: readonly KnowledgeTarget[], suppress: boolean, signal: AbortSignal): unknown;
  /** One observation or one decision, tied to the publisher's native capture. */
  readonly references: ReturnType<typeof import('./reference-decisions.mjs').referenceInspector>;
  /** Repeat admission under the exact policy the author confirmed. */
  writeDirect(target: KnowledgeTarget, suppress: boolean, lifetime: AbortSignal, retain?: boolean): void;
}

interface ScryPanelAccess extends Pick<ScryWindowAccess,'signal'|'dismiss'> {
  /** Only the Edition presenter requests this placement handoff. */
  readonly showWindow?: ScryWindowAccess['showWindow'];
  /** Pinned Graph read acquisition. */
  readonly knowledge: KnowledgeReader;
  /** May acquire only the creation facade, and only on explicit entry/retry. */
  readonly borrowCreator?: () => ScryEntityCreator;
  /** Detached recovery owner, independent of this mounted panel. */
  readonly recovery: ScryRecovery;
  /** Shared owner, independent of this mounted session. */
  readonly input: ReturnType<typeof installScryInputProvider>;
}

/** Detached current search observation owned by one live ELW request.
 * Source authority and nomination remain separate and must be rechecked. */
interface ScrySettledObservation {
  /** Canonical predicate and effective global order used to obtain the page. */ readonly filter: CanonicalFilter;
  /** Exact raw query wording as authored in the input. */ readonly term: string;
  /** Durable Cabinet qualification from the admitted Knowledge reader. */ readonly cabinet: string;
  /** Actual query scope, independent of the selected source wording. */ readonly scope: 'cabinet' | 'live';
  /** SQL connection/revision stamp; absent only if empty native demand did not require Graph. */ readonly consistency?: string;
  /** Current saved native observation, independent of canonical stamp. */ readonly saved?: SavedLinkedDemand;
  /** True only when distinct eligible coverage is complete and applicable. */ readonly complete: boolean;
  /** Observed distinct canonical count; absent when the provider cannot establish it. */ readonly total?: number;
}

/** Mount detached controls for one captured passage. Search and selection changes replace
 * the intent object. A Link checks it again after exact Graph lookup and before editor admission.
 * A submitted creation settles independently into recovery, then attempts ordinary Link only
 * when the original intent still holds. A retry only prepares a fresh explicit Link. */
export function mountScryPassagePanel(source: ScrySource | SpatialSource, access: ScryPanelAccess) {
  const spatial = 'place' in source ? source : undefined;
  const suppress = el('input');
  suppress.type = 'checkbox';
  suppress.checked = true;
  // An exclusion belongs to one nomination and policy, never the search.
  let exclusion = '';
  function requireCreator() {
    if (mentions || (spatial && !spatial.canEdit()) || !access.borrowCreator) throw Error('Creation unavailable.');
    return access.borrowCreator();
  }
  const { signal, knowledge, recovery } = access;
  const node = el('section', 'scry-passage');
  node.setAttribute('role', 'dialog');
  node.setAttribute('aria-label', 'Entity Linking Window');
  let passage = source.passage;
  const excerpt = el('p', 'scry-source', passage.wording);
  const selectedSource = el('div', 'scry-selected-source');
  selectedSource.append(el('strong', '', 'Selected Text'));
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
  name.maxLength = 1000;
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
  /** Exact qualified member demand of the current Graph acquisition, once native matching settles. */
  let activeRankMembers: ReadonlyMap<string, KnowledgeTarget> | undefined;
  let linkedGroups: ReadonlyMap<string, LinkedGroup> | undefined;
  /** One saved predicate demand and visible actual source examples. */
  let savedDemand: SavedLinkedDemand | undefined;
  let savedGroups: ReadonlyMap<string,SavedEvidenceGroup> | undefined;
  function retireSavedDemand() {savedDemand?.retire();savedDemand=undefined;savedGroups=undefined;}
  signal.addEventListener('abort',retireSavedDemand,{once:true});
  function retireLiveDemand() {
    liveScope?.abort();
    liveScope = undefined;
    liveDemand = undefined;
    liveRank = undefined;
    activeRankMembers = undefined;
    linkedGroups = undefined;
  }
  signal.addEventListener('abort', retireLiveDemand, { once: true });
  /** Continuation tokens describe the full admitted Graph observation. */
  let previousCursor: string | undefined, nextCursor: string | undefined;
  let loading = false;
  /** Settled result belongs to this exact request and native invocation.
   * A complete zero is distinct from a partial or unavailable observation. */
  let settlement: ScrySettledObservation | undefined;
  let composingQuery = false;
  /** Page-local cursor into the detached visible rows. Highlight is read-only. */
  let displayedRows: readonly KnowledgeRecord[] = [];
  let highlight = 0;
  let following = true;
  let detailsRequest: AbortController | undefined;
  let preview: { wording: string; key: string } | undefined;
  let mode: ScryMode = 'query';
  /** Current authorial generation. Query or action changes invalidate older waits. */
  // Separate Knowledge invalidation for transient elections. A creation
  // acknowledgement still follows the original independent receipt path.
  let electionBasis = {};
  let intent = {};
  /** Exists only during one creator dispatch; cancels pre-dispatch admission when its gesture expires. */
  let pendingCreationAdmission: AbortController | undefined;
  /** Exact ID submitted by this explicit creator gesture, until its receipt/link settles. */
  let pendingCreatedId: string | undefined;
  let chosen: KnowledgeTarget | undefined;
  let chosenLabel = '';
  let busy = false;
  let cabinet: string | undefined;
  let writer: ScryEntityCreator | undefined;
  let recoveryTarget: ReturnType<ScryRecovery['read']>;
  let refit = (_passage?: ScryPassage) => {};
  const replaceIntent = () => {
    pendingCreationAdmission?.abort();
    pendingCreationAdmission = undefined;
    pendingCreatedId = undefined;
    intent = {};
  };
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
  const retrySearch = button('Retry search', () => { message(''); search(false); });
  retrySearch.hidden = true;
  const link = button('Link', () => {
    if (chosen) return linkTarget(chosen, chosenLabel, intent, recoveryTarget);
  });
  let mentions: ReturnType<typeof mountMentionReview> | undefined;
  const reviewOthers = button('Review other mentions', beginMentionReview);
  const create = button('Create', openDraft);
  const directCreate = button('', createDirect);
  directCreate.classList.add('scry-confirm');
  directCreate.hidden = true;
  const detail = button('Details', () => inspectSelection('detail'));
  const review = button('Review Completion…', () => inspectSelection('replacement'));
  const replace = button('Complete and Link', commitReplacement);
  const selectedEntity = el('p', 'scry-coverage');
  selectedEntity.hidden = true;
  const detailView = el('div', 'scry-detail');
  detailView.hidden = true;
  const replacementView = el('div', 'scry-replacement');
  replacementView.hidden = true;
  const modeControl = button('Commands', () => selectMode(mode === 'query' ? 'command' : 'query'));
  modeControl.setAttribute('aria-pressed', 'false');
  const commandPad = el('button', 'scry-command-target', 'Command navigation');
  commandPad.type = 'button';
  commandPad.hidden = true;
  const designate = el('select');
  designate.setAttribute('aria-label', 'Designated command');
  for (const [key, title] of [['', 'Choose action'], ['link', 'Link'], ['replace', 'Complete and Link']])
    if (!spatial || key !== 'replace') designate.append(option(key, title));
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
  /** Native exclusive controls own their own keyboard selection. The group
   * name is unique to this mounted instance, even with multiple ELWs. */
  function choices(label: string, items: readonly (readonly [string, string])[]) {
    const group = el('fieldset', 'scry-choice');
    group.append(el('legend', '', label));
    const groupName = crypto.randomUUID();
    const controls = items.map(([value, title], index) => {
      const input = el('input');
      input.type = 'radio';
      input.name = groupName;
      input.value = value;
      input.checked = index === 0;
      const item = el('label');
      item.append(input, document.createTextNode(title));
      group.append(item);
      return input;
    });
    return { group, controls, get value() { return controls.find(control => control.checked)!.value; } };
  }
  const scope = choices('Scope', [['cabinet','Cabinet'],['live','Opened Document']]);
  const matchField = choices('Field', [['name','Name'],['linked-text','Linked Text'],['alias','Alias']]);
  const fieldAvailability = el('p', 'scry-field-availability');
  fieldAvailability.setAttribute('role', 'status');
  matchField.controls[1].checked = true;

  /** Pick the actual eligible field before dispatching the initial or changed
   * scope query. Capability absence has a visible fallback; reader failures
   * retain their own predicate and existing Retry outcome. */
  function reconcileFieldAvailability() {
    const linkedControl = matchField.controls[1];
    const available = scope.value === 'live' || Boolean(knowledge.savedLinkedText);
    linkedControl.disabled = !available;
    const explanation = available ? '' : 'Linked Text is available in Opened Document. Searching by the selected canonical field.';
    linkedControl.title = explanation;
    linkedControl.parentElement!.title = explanation;
    linkedControl.setAttribute('aria-description', explanation);
    if (!available && linkedControl.checked) matchField.controls[0].checked = true;
    fieldAvailability.textContent = explanation;
  }
  reconcileFieldAvailability();
  const match = choices('Match', [['contains','Contains'],['exact','Exact']]);
  const sort = choices('Sort', [['name','By name'],['created','By date added']]);
  const order = choices('Order', [['asc','Ascending'],['desc','Descending']]);
  const unit = choices('Boundary unit', [['word','Word'],['grapheme','Character']]);
  unit.group.classList.add('scry-boundary-unit');
  unit.controls[1].checked = true;
  const follow = button('Reset', () => {
    following = true;
    updateFollow();
    if (query.value !== passage.wording) {
      query.value = lastQuery = passage.wording;
      search(true);
    }
  });
  const sourceControls = el('div', 'scry-actions scry-source-controls');
  // These glyphs identify the affected endpoint. The accessible name and
  // title give the exact action without relying on interpretation of the icon.
  const endpointActions = [
    ['Expand', '⇥', 'end', 'next'],
    ['Compress', '⇤', 'end', 'previous'],
    ['Move start left', '←│', 'start', 'previous'],
    ['Move start right', '│→', 'start', 'next'],
  ] as const;
  for (const [label, icon, edge, direction] of endpointActions) {
    const control = button(icon, () => moveEdge(edge, direction));
    control.setAttribute('aria-label', label);
    control.title = label;
    sourceControls.append(control);
  }
  sourceControls.append(unit.group, follow);
  selectedSource.append(sourceControls, excerpt);
  const toolbar = el('div', 'scry-actions scry-toolbar');
  toolbar.append(scope.group, matchField.group, match.group, sort.group, order.group, modeControl);
  for (const control of [scope.group, matchField.group, match.group, sort.group, order.group]) {
    control.addEventListener('change', () => {
      if (control === scope.group) {
        reconcileFieldAvailability();
        if (scope.value !== 'live') retireLiveDemand();
      }
      search(true);
    }, { signal });
    // Return pointer-selected filters to the query after native selection;
    // keyboard radio navigation stays native, and later focus moves win.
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
  function updateFollow() {
    follow.disabled = following;
  }
  function moveEdge(edge: ScryEdgeMotion['edge'], direction: ScryEdgeMotion['direction']) {
    if (mentions) return;
    const changed = source.adjust(passage, { edge, direction, unit: unit.value === 'word' ? 'word' : 'grapheme' });
    if (!changed) { message('No eligible boundary in that direction.'); return; }
    passage = changed;
    excerpt.textContent = passage.wording;
    replaceIntent();
    clearPreview();
    refit(passage);
    if (spatial) { classifyNomination(); renderActions(); }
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
  buttons.append(cancel, reviewOthers, link, replace);
  replace.classList.add('scry-confirm');
  const queryHeading = el('div', 'scry-query-heading');
  query.id = 'scry-query-' + crypto.randomUUID();
  const queryLabel = el('label', '', 'Find Entity');
  queryLabel.htmlFor = query.id;
  queryHeading.append(query, create);
  const queryRegion = el('section', 'scry-search-region');
  queryRegion.append(queryLabel, queryHeading, toolbar, fieldAvailability, command, directCreate);
  const results = el('section', 'scry-results');
  results.append(coverage, list, paging);
  const inspector = el('section', 'scry-inspector');
  inspector.setAttribute('aria-label', 'Selected Entity and preparation');
  const inspectActions = el('div', 'scry-actions scry-inspect-actions');
  inspectActions.append(detail, review);
  inspector.append(selectedEntity, inspectActions, detailView, replacementView);
  const retain = button('Retain undecided',()=>{
    if (spatial && chosen && !retain.disabled) return linkTarget(chosen,chosenLabel,intent,undefined,undefined,true);
  });
  if (spatial) inspector.append(retain);
  const updateCandidates = spatial && mountCandidateElection(inspector,spatial,access,
    ()=>({passage,cabinet,gesture:intent,electionBasis,rows:displayedRows,observed:settlement,policy:suppress.checked,
      blocked:!spatial.canEdit() || !cabinet || !!mentions || busy || loading || !draft.hidden || !!recoveryTarget}),
    checkConsentObservation);
  const updateReferences = spatial && mountReferenceInspector(inspector,spatial,access,
    ()=>({passage,chosen,cabinet,gesture:intent,electionBasis,busy:busy || !!mentions}));
  const comparison = el('div', 'scry-workspace');
  comparison.append(results, inspector);
  const sourceRegion = el('div', 'scry-source-region');
  sourceRegion.append(selectedSource);
  node.append(el('strong', 'scry-heading', 'Entity Linking Window'), sourceRegion, queryRegion,
    comparison, recoveryView, draft, outcome, buttons);

  /** Keep completion and replacement out
   * of the focus order, command selector, keyboard shortcuts and DOM. */
  if (spatial) {
    for (const control of [replace, review, replacementView]) control.remove();
    const policy = el('label','scry-duplicate');
    policy.append(suppress, document.createTextNode(' Do not duplicate Links'));
    buttons.insertBefore(policy,link);
    if (!spatial.canEdit()) policy.before(el('span','','Read only'));
    suppress.addEventListener('change', () => {
      replaceIntent();
      classifyNomination();
      mentions?.policyChanged();
      renderActions();
    }, {signal});
  }

  /** Classify once for each new choice. The writer checks again after the
   * asynchronous target and observation reads, even on deliberate repeats. */
  function classifyNomination() {
    if (!spatial) return;
    exclusion = '';
    if (chosen) {
      try { spatial.checkDirect(chosen,suppress.checked); }
      catch (error) { exclusion = error instanceof Error ? error.message : String(error); }
    }
    message(exclusion);
  }

  /** Freeze adjusted Selected Text only on explicit entry. Entity lookup stays
   * live on the left. Review never inherits a creation or replacement gesture. */
  /* <site id="scry.enter-mention-review" contributes="assertion:ScryQuerySelectionIndependence assertion:FaithfulReferenceAuthorship"/> */
  function beginMentionReview() {
    if (mentions || busy || !chosen || !cabinet || recoveryTarget || !settlement) return;
    const reviewSource = 'place' in source
      ? source.reviewMentions(passage,cabinet,()=>suppress.checked)
      : source.reviewMentions(passage,cabinet);
    replaceIntent();
    clearPreview();
    detailView.hidden = true;
    selectMode('query');
    mentions = mountMentionReview({
      source: reviewSource, signal, wording: passage.wording, target: chosen, label: chosenLabel,
      changed: replaceIntent,
      back() {
        replaceIntent();
        node.insertBefore(sourceRegion, comparison);
        node.insertBefore(queryRegion, comparison);
        mentions?.close();
        mentions = undefined;
        renderActions();
        refit(passage);
        query.focus();
      },
      async confirm(write, count) {
        if (!chosen || !mentions || !settlement || busy) return;
        await linkTarget(chosen, chosenLabel, intent, undefined, { write, count });
      },
    });
    results.prepend(sourceRegion, queryRegion, mentions.nominee, mentions.context,
      el('small', 'scry-sharing', spatial ? 'Only owned text in this Document is searched.' :
        'Shared text changes in every view. Only owned text is searched.'));
    comparison.append(mentions.pane);
    buttons.append(mentions.footer);
    renderActions();
    refit(passage);
    mentions.text.focus();
  }

  /** Update control eligibility from the active invocation and its same-Cabinet recovery.
   * Existing-Entity linking remains available while a detached operation is incomplete. */
  function renderActions() {
    const active = cabinet ? recovery.read(cabinet) : undefined;
    create.hidden = !draft.hidden || !!spatial && !spatial.canEdit();
    directCreate.hidden = !canDirectCreate();
    directCreate.textContent = 'Create “' + query.value.trim() + '” and Link · Enter';
    directCreate.title = 'Create the preferred name after a complete scoped zero in ' +
      (scope.value === 'live' ? 'the Opened Document' : 'the Cabinet') + '; link the captured Selected Text.';
    directCreate.disabled = busy || !cabinet || Boolean(active);
    link.hidden = !draft.hidden;
    create.disabled = busy || !cabinet || Boolean(active);
    link.disabled = busy || loading || !chosen || !draft.hidden;
    submit.disabled = busy || !writer || !validName(name.value.trim()) || Boolean(active);
    detail.disabled = review.disabled = busy || loading || !chosen || !draft.hidden;
    detail.hidden = review.hidden = !draft.hidden;
    replace.hidden = !preview || !draft.hidden;
    replace.disabled = busy || loading || !chosen || !preview;
    if (spatial) {
      link.disabled ||= !!exclusion || !spatial.canEdit();
      retain.hidden = !chosen || !spatial.canEdit();
      retain.disabled = link.disabled || !!mentions || !!recoveryTarget || !settlement;
      updateReferences?.();
      updateCandidates?.();
    } else designate.options[2].disabled = replace.disabled;
    designate.options[1].disabled = link.disabled;
    previous.disabled = loading || !previousCursor;
    next.disabled = loading || !nextCursor;
    previous.hidden = !previousCursor;
    next.hidden = !nextCursor;
    paging.hidden = !previousCursor && !nextCursor && retrySearch.hidden;
    node.dataset.drafting = String(!draft.hidden);
    node.toggleAttribute('data-review', !!mentions);
    inspector.hidden = sourceControls.hidden = modeControl.hidden = recoveryView.hidden = !!mentions;
    reviewOthers.hidden = !!mentions || !draft.hidden;
    // An excluded original does not exclude eligible additions elsewhere.
    reviewOthers.disabled = (spatial ? busy || loading || !chosen || !spatial.canEdit() : link.disabled) ||
      !!recoveryTarget || !settlement;
    if (mentions) {
      create.hidden = directCreate.hidden = link.hidden = replace.hidden = true;
      link.disabled = replace.disabled = directCreate.disabled = create.disabled = true;
    } else results.querySelector('.scry-sharing')?.remove();
  }

  function nominate(target: KnowledgeTarget | undefined, label = '') {
    replaceIntent();
    clearPreview();
    detailView.hidden = true;
    chosen = target;
    chosenLabel = label;
    classifyNomination();
    mentions?.nominate(target, label);
    selectedEntity.hidden = !target;
    selectedEntity.textContent = target ? `Selected Entity · ${label} · ${target.id.slice(-8)}` : '';
    recoveryTarget = undefined;
    for (const row of list.querySelectorAll('button')) row.setAttribute('aria-pressed', String(row.dataset.key === entityReferenceKey(target)));
    renderActions();
  }

  /** Resolve the current query. A live native demand can outlast one query,
   * while every presentation result and Graph page belongs to its own request. */
  function withdrawSavedObservation(preserveCreation = false) {
    if(scope.value!=='cabinet'||matchField.value!=='linked-text')return;
    pagingRequest?.abort();savedDemand?.invalidate();savedGroups=undefined;settlement=undefined;displayedRows=[];
    if(!preserveCreation)nominate(undefined);
    list.replaceChildren();previousCursor=nextCursor=undefined;loading=false;
    coverage.textContent='Saved Linked Text changed · Retry search';retrySearch.hidden=false;renderActions();
  }
  function search(intentChanged: boolean, after?: string, coalesce=false) {
    if (signal.aborted || composingQuery) return;
    settlement = undefined;
    activeRankMembers = undefined;
    const isLive = scope.value === 'live';
    const linked = matchField.value === 'linked-text';
    const term = query.value;
    const browse = isLive && !term.trim();
    const linkedExact = match.value === 'exact';
    const savedLinked=!isLive&&linked;
    if(!savedLinked||savedDemand?.term!==term||savedDemand?.exact!==linkedExact)retireSavedDemand();
    if (intentChanged || after || (chosen && !recoveryTarget)) {
      if (intentChanged) message('');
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
    if (!validQuery(term) || (!isLive && ((linked && !knowledge.savedLinkedText) || !term.trim()))) {
      displayedRows = []; list.replaceChildren();
      coverage.textContent = !validQuery(term) ? 'Search unavailable. Enter valid wording of at most 1000 code units.' : linked
        ? (knowledge.savedLinkedText ? 'Enter words to search saved linked wording.' : 'Linked Text is available in Opened Document. Choose that scope or another field.')
        : 'Enter words to search Cabinet Entities.';
      renderActions();
      return;
    }
    loading = true;
    coverage.textContent = isLive ? 'Reading Opened Document references…' : savedLinked ? 'Searching saved linked wording…' : 'Searching Cabinet Entities…';
    const field = matchField.value === 'alias' ? 'alias' : 'name';
    const filter: CanonicalFilter = {
      term: linked || browse ? '' : term,
      field: browse ? 'name' : field,
      match: linked || browse ? 'contains' : match.value === 'exact' ? 'exact' : 'contains',
      sort: sort.value === 'created' ? 'created' : 'name',
      direction: order.value === 'desc' ? 'desc' : 'asc',
    };
    renderActions();
    void (async () => {
      if(savedLinked&&coalesce)await new Promise<void>(resolve=>{
        const done=()=>{clearTimeout(timer);interest.removeEventListener('abort',done);resolve();};
        const timer=setTimeout(done,120);interest.addEventListener('abort',done,{once:true});
      });
      interest.throwIfAborted();
      source.requireSource();
      const identity = cabinet ?? await knowledge.referenceCabinet?.(interest);
      interest.throwIfAborted();
      source.requireSource();
      if (!identity) throw Error('Canonical Cabinet unavailable.');
      let unsupported = 0;
      let groups: ReadonlyMap<string, LinkedGroup> | undefined;
      let savedExtentCount: number|undefined;
      let nativeComplete=true;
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
        activeRankMembers = members;
        const prior = liveRank;
        const rank = prior && await sameRankDemand(prior, members, filter, interest)
          ? prior : await assembleScryRanks(knowledge, members, filter, interest);
        interest.throwIfAborted();
        source.requireSource();
        liveRank = rank;
        page = await readScryRankPage(knowledge, rank, after === undefined ? 0 : Number(after), pageSize, interest);
      } else if(savedLinked) {
        const reader=knowledge.savedLinkedText;
        if(!reader)throw Error('Saved Linked Text unavailable');
        const demand=savedDemand??=new SavedLinkedDemand(reader,term,linkedExact,()=>withdrawSavedObservation());
        const observed=await demand.match(knowledge,filter,interest);
        interest.throwIfAborted();source.requireSource();
        coverage.textContent='Ordering observed Entities…';
        activeRankMembers=observed.members;
        page=await readScryRankPage(knowledge,observed.rank,after===undefined?0:Number(after),pageSize,interest);
        const examples=await demand.examples(page.rows.map(row=>row.target!),interest);
        interest.throwIfAborted();savedGroups=examples;
        savedExtentCount=observed.extentCount;
        nativeComplete=demand.coverage?.state==='complete';
        unsupported=demand.coverage?.omittedReferences??0;
      } else {
        const canonical = canonicalScryQuery(filter);
        page = await knowledge.search('entities', { ...canonical, limit: pageSize,
          canonical: { ...canonical.canonical!, ...(after && { after }) },
        }, interest);
      }
      interest.throwIfAborted();
      source.requireSource();
      linkedGroups = groups;
      previousCursor = page.previous;
      nextCursor = page.next;
      const unavailable = unsupported + (page.unresolved ?? 0);
      const complete = nativeComplete && unavailable === 0 && page.total !== undefined && page.unresolved !== undefined;
      settlement = { filter, term, cabinet: identity, scope: isLive ? 'live' : 'cabinet',
        consistency: page.consistency, complete, total: page.total, ...(savedLinked&&{saved:savedDemand}) };
      const location = isLive ? 'the Opened Document' : 'the Cabinet';
      const total = page.total ?? page.rows.length;
      const noun = browse ? (total === 1 ? 'entity' : 'entities')
        : (total === 1 ? 'matching entity' : 'matching entities');
      coverage.textContent = complete ? `${total} ${noun} found in ${location}`
        : `Observed ${total} ${noun} in ${location} · Partial or unknown coverage (${unsupported} unsupported or unread references; ${page.unresolved ?? 0} unresolved Entities)`;
      if(savedLinked){
        const native=savedDemand?.coverage;
        coverage.textContent=`${complete?'':'Observed '}${total} matching ${total===1?'Entity':'Entities'} · ${savedExtentCount??0} matching saved ${(savedExtentCount??0)===1?'range':'ranges'}`;
        if(!complete)coverage.textContent+=` · Partial coverage (${native?.withheldHeads??0} withheld sources; ${unsupported} unsupported references; ${page.unresolved??0} unresolved Entities${native?.moreUnknown?'; pending or unknown coverage':''})`;
      }
      if (page.total !== undefined && page.rows.length < page.total)
        coverage.textContent += ` · Showing ${page.rows.length} of ${page.total}`;
      if (isLive) coverage.textContent += ' · Includes unsaved references';
      if (linked && complete && total === 0 && !browse)
        coverage.textContent += ' · No matching linked wording in this scope. An Entity with this name may exist; choose Name to search.';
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
        if(savedLinked){savedDemand?.invalidate();savedGroups=undefined;}
        nominate(undefined);

      }
      nominate(undefined);
      linkedGroups = undefined;
      displayedRows = [];
      list.replaceChildren();
      settlement = undefined;
      coverage.textContent = error.code === 'changed' ? (savedLinked?'Saved Linked Text changed · Retry search':'Entity results changed. Retry search.') : 'Search unavailable. ' + String(error.message ?? error);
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
    if (!loading && settlement && record && !record.deleted && target && isCabinetKnowledgeTarget(target, 'entities'))
      nominate(Object.freeze({ ...target }), record.name);
  }
  /** Present one currently delivered record. Click nominates only; the
   * double-click must still belong to this exact mounted page row and its
   * current nomination. The Link control owns consent and synchronously
   * reserves the existing busy operation before awaiting an owner read. */
  function renderCandidate(record: KnowledgeRecord, position: number) {
    const { target } = record;
    const key = entityReferenceKey(target);
    // The current intent after this row's last eligible click belongs only
    // to this mounted page row and is released with it.
    let clickIntent: object | undefined;
    const row = button('', () => {
      if (!isCurrentRow()) return;
      // A different current row may still withdraw pending consent by
      // nomination. Repeated clicks on the busy nominee leave its action intact.
      if (busy && key === entityReferenceKey(chosen)) return;
      highlight = position;
      paintHighlight();
      nominateRecord(record);
      clickIntent = intent;
    });
    function isCurrentRow() {
      return !signal.aborted && !loading && draft.hidden && Boolean(settlement) &&
        displayedRows[position] === record && list.children[position] === row && !row.disabled;
    }
    row.addEventListener('dblclick', () => {
      if (busy || !isCurrentRow() || clickIntent !== intent || link.disabled || !key || key !== entityReferenceKey(chosen) || recoveryTarget) return;
      link.click();
    });
    row.disabled = record.deleted === true || !isCabinetKnowledgeTarget(target, 'entities');
    row.dataset.id = record.id;
    row.dataset.key = key;
    row.className = 'scry-candidate';
    row.setAttribute('aria-pressed', String(entityReferenceKey(chosen) === key));
    row.append(el('strong', '', record.name));
    if (record.description?.trim()) row.append(el('span', 'scry-description', record.description));
    const group = key ? (linkedGroups?.get(key) ?? savedGroups?.get(key)) : undefined;
    if (group?.examples.length) {
      // Existing examples are bounded. Deduplicate their displayed original
      // wording only; the group retains every observed extent count/identity.
      const displayedWording = [...new Set(group.examples.map(example =>
        example.wording + (example.clipped ? '…' : '')))].filter(Boolean);
      const continuation = group.count > group.examples.length ? ' · …' : '';
      if (displayedWording.length)
        row.append(el('span', 'scry-linked-wording', displayedWording.join(' · ') + continuation));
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
    const observed=settlement;
    if(observed?.saved){
      try{await observed.saved.check(interest);}catch(error){refuseChangedObservation(error,observed);throw error;}
    }
    interest.throwIfAborted();source.requireSource();
    if(intent!==gesture)return;
    if (purpose === 'replacement') {
      showPreview(record.name, target);
    } else {
      const close = button('Close Details', () => { request.abort(); detailView.hidden = true; detail.focus(); });
      const detailFields = [el('strong', '', record.name),
        el('p', '', [record.type, target.cabinet, target.namespace, target.family, record.id, record.description].filter(Boolean).join(' · '))];
      // Preserve the actual page's matched forms, date and coverage alongside
      // the independently checked exact record. No extra read for row metadata.
      const observedRecord = displayedRows.find(candidate => entityReferenceKey(candidate.target) === entityReferenceKey(target));
      if (observedRecord) {
        for (const form of observedRecord.matchingForms ?? []) {
          const label = form.kind === 'name' ? 'Name: ' : 'Alias (' + form.origin + '): ';
          detailFields.push(el('p', '', label + form.wording));
        }
        detailFields.push(el('p', '', observedRecord.addedUtc == null ? 'Date added unknown' : 'Date added ' + observedRecord.addedUtc));
      }
      const group = linkedGroups?.get(entityReferenceKey(target)!);
      if (group && liveDemand) {
        detailFields.push(el('p', '', 'Linked Text · ' + group.count + ' matching range' + (group.count === 1 ? '' : 's')));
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
      const saved=savedGroups?.get(entityReferenceKey(target)!);
      if(saved&&savedDemand){
        detailFields.push(el('p', '', 'Linked Text · ' + saved.count + ' matching saved range' + (saved.count === 1 ? '' : 's')));
        const demand=savedDemand;
        for(const example of saved.examples){
          const extent=example.extent;
          if(extent.title && extent.title !== extent.binding) detailFields.push(el('p', '', extent.title));
          detailFields.push(el('p','',`Saved ${extent.binding} · Document ${extent.owner} · scope ${extent.scope} · root ${extent.root} · generation ${extent.generation} · Property ${extent.property} · Segment ${extent.segment} · Block ${extent.block} · [${extent.start}, ${extent.end})`));
          const wording=el('p','',example.wording+(example.clipped?'…':''));detailFields.push(wording);
          if(example.nextStart!==undefined){
            let nextStart=example.nextStart;
            const more=button('Read more linked wording',async()=>{
              let part;
              try{part=await demand.example(target,extent,interest,nextStart);}catch(error){refuseChangedObservation(error,observed);throw error;}
              interest.throwIfAborted();source.requireSource();if(intent!==gesture)return;
              wording.textContent=wording.textContent!.replace(/…$/,'')+part.wording+(part.clipped?'…':'');
              if(part.nextStart===undefined)more.remove();else nextStart=part.nextStart;
            });detailFields.push(more);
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

  function validQuery(value: string) {
    return value.length <= query.maxLength && value.isWellFormed() && !value.includes('\0');
  }
  function validName(value: string) {
    return !!value && value.length <= name.maxLength && value.isWellFormed() && !value.includes('\0');
  }
  /** Only a current complete applicable zero can present the scoped shortcut. */
  function canDirectCreate() {
    return !mentions && (!spatial || spatial.canEdit()) && !!settlement?.complete && settlement.total === 0 && settlement.term === query.value &&
      settlement.scope === scope.value && settlement.cabinet === cabinet &&
      (settlement.scope === 'live' || settlement.consistency !== undefined) && !composingQuery &&
      !loading && draft.hidden && validName(query.value) && query.value.trim() === query.value &&
      !recovery.read(settlement.cabinet);
  }
  /** Check the captured SQL observation in a new rank-only owner request.
   * One exact target verifies current eligibility; empty keys verify only
   * the observation stamp. An empty admitted native set may have no prior stamp. */
  async function checkConsentObservation(observed: NonNullable<typeof settlement>, target?: KnowledgeTarget) {
    if (settlement !== observed) throw Error('Entity results changed. Retry search.');
    const query = canonicalScryQuery(observed.filter);
    const result = await knowledge.search('entities', {
      ...query, limit: 100, canonical: { ...query.canonical!, members: target ? [target] : [],
        rankOnly: true, consistency: observed.consistency, consent: true },
    }, signal);
    signal.throwIfAborted();
    source.requireSource();
    if (settlement !== observed || !result.consistency ||
        (observed.consistency !== undefined && result.consistency !== observed.consistency) ||
        result.rows.length || result.unresolved !== 0 || result.total !== (target ? 1 : 0) ||
        result.ranks?.length !== (target ? 1 : 0) ||
        (target && entityReferenceKey(result.ranks?.[0]?.target) !== entityReferenceKey(target)))
      throw Object.assign(Error('Entity results changed. Retry search.'), { code: 'changed' });
    if(observed.saved)await observed.saved.check(signal);
    signal.throwIfAborted();source.requireSource();
    if(settlement!==observed)throw Object.assign(Error('Entity results changed. Retry search.'),{code:'changed'});
  }
  /** Retire a stale candidate observation and expose an explicit retry.
   * Scoped independent creation receipts remain recoverable. */
  function refuseChangedObservation(error: unknown, observed: typeof settlement) {
    if (!observed || (error as {code?: string})?.code !== 'changed' || settlement !== observed) return;
    settlement = undefined;
    liveRank = undefined;
    if(observed.saved){savedDemand?.invalidate();savedGroups=undefined;}
    if (chosen && !recoveryTarget) nominate(undefined);
    list.replaceChildren(); displayedRows = [];
    previousCursor = nextCursor = undefined;
    coverage.textContent = 'Entity results changed. Retry search.';
    retrySearch.hidden = false;
  }

  /** Re-read canonical wording at an explicit gesture. A changed material
   * preview clears designation and leaves both native effects untouched. */
  async function commitReplacement() {
    if (!('write' in source) || !chosen || !preview || busy) return;
    const target = chosen, approved = preview, gesture = intent, captured = passage, observed = settlement;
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
      if (!recoveryTarget) {
        if (!observed?.consistency) throw Error('Entity results changed. Retry search.');
        await checkConsentObservation(observed, target);
      }
      if (intent !== gesture || passage !== captured) throw Error('The confirmed source or Entity changed.');
      source.write(target, captured, signal, record.name === captured.wording ? undefined : record.name);
      report('Passage linked to ' + record.name);
      access.dismiss(true);
    } catch (error) {
      refuseChangedObservation(error, observed);
      throw error;
    } finally {
      busy = false;
      if (!signal.aborted) renderActions();
    }
  }

  /** Only an explicit eligible confirmation enters the shared exact referent path. */
  async function linkTarget(target: KnowledgeTarget, label: string, gesture: object, receipt?: typeof recoveryTarget,
    batch?: { write(target: KnowledgeTarget): void; count: number }, retainUndecided=false) {
    if ((retainUndecided && (receipt || batch || recoveryTarget)) || !!batch !== !!mentions || (spatial && !batch && exclusion && !receipt)) return;
    const policy = suppress.checked;
    if (busy || signal.aborted) return;
    const captured = passage, observed = settlement;
    busy = true;
    if (node.ownerDocument.activeElement === link) cancel.focus({ preventScroll: true });
    renderActions();
    try {
      await confirmScryMention({ reader: knowledge, target, signal,
        current: () => intent === gesture && passage === captured && (!spatial || suppress.checked === policy),
        checkObservation: receipt ? undefined : async () => {
          if (!observed?.consistency) throw Error('Entity results changed. Retry search.');
          await checkConsentObservation(observed, target);
        },
        write: batch?.write ?? (target => {
          if ('writeDirect' in source) source.writeDirect(target,policy,signal,retainUndecided);
          else source.write(target,captured,signal);
        }) });
      if (receipt) recovery.dismissReceipt(receipt);
      if (!signal.aborted) {
        report(retainUndecided ? 'Undecided reference retained' : batch ? batch.count + ' mentions linked to ' + label + ' · Save to publish' :
          receipt ? 'Entity created and passage linked' : 'Passage linked to ' + label);
        access.dismiss(true);
      }
    } catch (error) {
      refuseChangedObservation(error, observed);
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
    if (busy || mentions || !cabinet || recovery.read(cabinet)) return;
    source.requireSource();
    nominate(undefined);
    const entry = intent;
    const creator = requireCreator();
    busy = true;
    renderActions();
    try {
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

  /** Explicit scoped zero shortcut. Capture the exact settlement and source
   * before identifying the writer, then verify a fresh owner stamp. */
  async function createDirect() {
    if (busy || !canDirectCreate() || !settlement || !cabinet) return;
    const observed = settlement, captured = passage, gesture = intent;
    const creator = requireCreator();
    busy = true;
    renderActions();
    try {
      if (await creator.identify() !== cabinet) throw Error('The creation grant belongs to a different Cabinet.');
      if (intent !== gesture || passage !== captured || settlement !== observed || !canDirectCreate()) return;
      await checkConsentObservation(observed);
      if (intent !== gesture || passage !== captured || !canDirectCreate()) return;
      await submitCreation(creator, observed.term, '', gesture);
    } catch (error) {
      refuseChangedObservation(error, observed);
      throw error;
    } finally {
      busy = false;
      if (!signal.aborted) renderActions();
    }
  }

  /** Submit independent authorial details. This deliberate action makes no
   * search-absence claim, and shares the exact immutable recovery operation. */
  async function submitDraft() {
    if (busy || !writer || !cabinet || !validName(name.value.trim()) || recovery.read(cabinet)) return;
    busy = true;
    renderActions();
    try {
      await submitCreation(writer, name.value.trim(), description.value.trim(), intent);
    } finally {
      busy = false;
      if (!signal.aborted) renderActions();
    }
  }

  /** Freeze the fields and original participation before dispatch. Keep a
   * confirmed receipt even when this panel can no longer link its source. */
  async function submitCreation(creator: ScryEntityCreator, preferredName: string, details: string, gesture: object) {
    source.requireSource();
    if (!cabinet || recovery.read(cabinet) || gesture !== intent) return;
    const origin = creator.captureOrigin();
    if (!origin) throw Error('Originating writer participation unavailable.');
    const request: ScryCreationRequest = Object.freeze({
      cabinet, id: crypto.randomUUID(), operationId: crypto.randomUUID(), expected: null, origin,
      name: preferredName, ...(details && { description: details }),
    });
    if (node.ownerDocument.activeElement === submit) cancel.focus({ preventScroll: true });
    message('Creating Entity…');
    renderActions();
    let state;
    const admission = new AbortController();
    pendingCreationAdmission = admission;
    pendingCreatedId = request.id;
    try {
      const interest = AbortSignal.any([signal, admission.signal]);
      state = await recovery.submit(request, operation => creator.create(operation, interest));
    } catch (error) {
      message('Entity not created. ' + String(error instanceof Error ? error.message : error));
    } finally {
      if (pendingCreationAdmission === admission) pendingCreationAdmission = undefined;
    }
    if (signal.aborted || !state) {pendingCreatedId=undefined;return;}
    draft.hidden = true;
    writer = undefined;
    busy = false;
    renderActions();
    refit();
    if (state.phase === 'confirmed') {
      message('Entity created · passage not linked');
      if (gesture === intent) await linkTarget(state.target, request.name, gesture, state);
    } else message('Creation unconfirmed. Inspect the recovery choices.');
    if(pendingCreatedId===request.id)pendingCreatedId=undefined;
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
        const creator = requireCreator();
        query.focus({ preventScroll: true });
        await recovery.submit(state.request, creator.create, state);
        message('Check the current creation outcome.');
      }),
      button('Abandon retry…', () => {
        if (node.ownerDocument.defaultView?.confirm('Abandon recovery? This operation may already have committed. Inspect current Entity records before submitting another creation.') &&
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
    following = false;
    updateFollow();
    search(true,undefined,true);
  }
  query.addEventListener('input', searchEditedQuery, { signal });
  query.addEventListener('compositionstart', () => {
    composingQuery = true;
    retireSavedDemand();
    settlement = undefined;
    pagingRequest?.abort();
    nominate(undefined);
    displayedRows = []; list.replaceChildren();
    coverage.textContent = 'Editing query…';
    renderActions();
  }, { signal });
  query.addEventListener('compositionend', () => {
    composingQuery = false;
    lastQuery = query.value;
    following = false;
    updateFollow();
    search(true);
  }, { signal });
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
      electionBasis = {};
      updateCandidates?.();
      updateReferences?.();
      if(scope.value==='cabinet'&&matchField.value==='linked-text'){
        // The immutable creator receipt independently governs the subsequent link.
        // Its own canonical commit retires search evidence, not its explicit gesture.
        withdrawSavedObservation(!!pendingCreatedId&&event.id===pendingCreatedId);return;
      }
      if (scope.value === 'live') {
        const key = entityReferenceKey(event.target ?? event.id, cabinet);
        if (!activeRankMembers) {
          // Native acquisition has not reached Graph yet. Retire an affected
          // reusable rank only; its eventual query starts at a new observation.
          if (!key || liveRank?.members.has(key)) liveRank = undefined;
          return;
        }
        if (key && !activeRankMembers.has(key)) return;
        liveRank = undefined;
        if (chosen && !recoveryTarget && key === entityReferenceKey(chosen)) nominate(undefined);
      }
      search(false);
    }, signal);
    search(false);
    void knowledge.referenceCabinet?.(signal).then(identity => {
      if (signal.aborted) return;
      cabinet = identity;
      if (spatial && !spatial.canEdit()) return;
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
    modeControl.setAttribute('aria-pressed', String(inCommand));
    activation.enter(mode);
    (inCommand ? commandPad : query).focus({ preventScroll: true });
  }
  /** Route only a local focused target that owns this session's keyboard
   * claim. Native controls keep their normal actions and composition. */
  const activation = access.input.open(signal, (currentMode, event) => {
    const target = event.target;
    if (!(target instanceof HTMLElement) || !node.contains(target) ||
        target !== node.ownerDocument.activeElement || event.defaultPrevented || event.isComposing ||
        (target === query && composingQuery) ||
        event.keyCode === 229 || event.key === 'Process' || event.key === 'Dead' ||
        event.getModifierState('AltGraph') || event.altKey || event.ctrlKey || event.metaKey)
      return 'delegate';
    if (event.key === 'Escape') {
      if (spatial && mentions) mentions.back.click();
      else if (!draft.hidden) closeDraft.click();
      else if (!detailView.hidden) { detailsRequest?.abort(); detailView.hidden = true; detail.focus(); }
      else if (preview) { clearPreview(); review.focus(); }
      else if (currentMode === 'command') selectMode('query');
      else access.dismiss(true);
      return 'consume';
    }
    const filterRadio = target instanceof HTMLInputElement && target.type === 'radio' && toolbar.contains(target);
    if (event.key === 'Enter' && event.repeat &&
        (target === query || target === name || filterRadio || target === commandPad || target instanceof HTMLButtonElement)) return 'suppress';
    if (filterRadio && event.key === 'Enter') {
      if (currentMode === 'command') selectMode('query');
      else query.focus({ preventScroll: true });
      return 'consume';
    }
    if (target === name && !draft.hidden && event.key === 'Enter') {
      if (!submit.disabled) submit.click();
      return 'consume';
    }
    // The page-local row index follows focused candidates, while query
    // navigation leaves focus in the editable input. Navigation never reads Graph.
    const rowPosition = target instanceof HTMLButtonElement ? Array.from(list.children).indexOf(target) : -1;
    const inResults = rowPosition >= 0;
    if ((target === query || inResults) && (event.key === 'ArrowDown' || event.key === 'ArrowUp') && displayedRows.length) {
      if (loading || !draft.hidden || !settlement) return 'consume';
      const step = event.key === 'ArrowDown' ? 1 : -1;
      let position = inResults ? rowPosition + step : chosen ? highlight + step : step === 1 ? 0 : displayedRows.length - 1;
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
        if (!(target as HTMLButtonElement).disabled) target.click();
      } else if (!link.disabled) link.click();
      else if (target === query && !directCreate.hidden && !directCreate.disabled) directCreate.click();
      else if (displayedRows.length && !chosen) message('Choose a result with ↑/↓ or click it to nominate.');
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
  const ui = { node, route: activation.route, startLookup, query };
  if ('place' in source) refit = source.place(ui);
  else if (access.showWindow) refit = placeScryPanel(source,{...access,showWindow:access.showWindow},ui);
  else throw Error('Scry presentation unavailable.');
}
