/** CARDex presents a supplied reader and independently available mutation ports.
 * Glossary
 * [Provider](../../ontology/glossary.md#term-provider) — source of the current Knowledge records.
 * [Uncertain write](../../ontology/glossary.md#term-uncertain-write) — a submitted operation whose outcome is unconfirmed.
 */
import { isCabinetKnowledgeTarget } from '@metamorphosis/chrysalis-i1/knowledge/identity';
import { action, el, input, latestQuery, mountKnowledgeAvailability, observeKnowledgeCommits } from './ui.mjs';
import { mountLibraryEntityCard, newEntityCardState, sameEntityCardTarget, presentLibraryCardMasthead } from './cardex-entity-card.mjs';
import { createCardexPickers, mountEntityNexus, mountRelationshipDraft } from './cardex-nexus.mjs';
import { mountClaimDraft, mountClaimInquiry } from './claim-instrument.mjs';
import { createStandoffExplorer } from './standoff-explorer.mjs';
import { mountSavedQueries, mountQueryMembership } from './inquiry-view.mjs';
import { mountStandoffPanel } from './standoff-panel.mjs';
import { decorateControl } from './icons.mjs';
import { createContextMenu, contextMenuPoint, isContextMenuKey } from './providers/context-menu.mts';

const legacyFamilies = ['entities', 'relationships', 'claims'];

/** Mount one catalogue with an optional Document summary. The definition owns
 * unresolved operations by durable Cabinet so forced retirement in this Desktop
 * can reopen the exact request. The returned review methods govern normal close. */
export function mountCardex(panel, service, signal, inspectDocument, recovery = new Map(), claimRecovery = new Map()) {
  panel.classList.add('cardex');
  const showMenu = createContextMenu(panel.ownerDocument, signal);
  // Published result rows retire together on replacement or view exit.
  let recordRows;
  const { reader, entityWriter, claimWriter, relationshipWriter, inquiryReader, inquiryWriter } = service;
  // The revision-checked writer and the session editor expose different operations.
  const sessionWrite = !entityWriter && service.write?.bind(service);
  const families = reader.families ?? legacyFamilies;
  const nativeNexus = !!reader.cardexRead;
  const pickers = nativeNexus ? createCardexPickers(panel,reader,signal) : undefined;
  let nexus, entityContext, entityDetail, claimOrigin, traitPage, returnFocusId;
  // Retained only while visiting this Entity's exact connected record or draft.
  let entityCardState;
  const relationshipRecovery = service.relationshipRecovery ?? new Map();
  const tabs = el('nav', 'card-tabs'),
    tools = el('div', 'card-tools'),
    term = input('Search records'),
    filter = el('select'),
    sort = el('select'),
    rows = el('div', 'records'),
    pager = el('div', 'pager'),
    detail = el('div', 'record-form'),
    notice = el('p'),
    recover = el('div', 'operation-recovery');
  const queryNotice = el('p');
  queryNotice.setAttribute('role', 'status');
  tabs.setAttribute('aria-label', 'CARDex views');
  filter.setAttribute('aria-label', 'Record status');
  sort.setAttribute('aria-label', 'Sort records by');
  for (const value of nativeNexus ? ['Active', 'Deleted', 'All'] : ['Active', 'Deleted']) filter.add(new Option(value));
  for (const [value,label] of nativeNexus ? [['name','Name'],['type','Type'],['created','Date Added']] : [['name','name'],['type','type'],['id','id']]) sort.add(new Option(label,value));
  const direction = el('select');
  direction.setAttribute('aria-label','Sort direction');
  direction.add(new Option('Ascending','asc')); direction.add(new Option('Descending','desc'));
  direction.hidden = !nativeNexus;
  notice.setAttribute('role', 'status');
  const size = 12;
  const lookup = latestQuery(signal);
  const lookupDetail = latestQuery(signal);
  let kind = families[0] ?? 'document';
  const viewButtons = new Map();
  let offset = 0;
  // The current pane object guards asynchronous detail and save publication.
  let form;
  // Only one active submission per mounted window. Before dispatch it moves into
  // the definition's recovery map. Refusal or acknowledgement retires that entry.
  let attempt;
  let busy = false;
  let ready = !entityWriter;
  let cabinet;
  // Monotonic close revision. An outstanding attempt changing during a host guard
  // invalidates the old decision, even if the panel returns to an idle state.
  let closeRevision = 0;
  const claimInquiry = el('section');
  claimInquiry.setAttribute('aria-label', 'Qualified Claim inquiry');
  let inquiry;
  let claimDraft;
  let standoffPanel;
  let standoffScope;
  // The visible Inquiry screen and Entity membership each own detached reads.
  let savedQueryScope, membershipScope;
  let searchTurn = 0;
  function retireInquiryViews() {
    savedQueryScope?.abort();
    membershipScope?.abort();
    savedQueryScope = membershipScope = undefined;
    ++searchTurn;
  }
  function inquiryLifetime(view) {
    const profile = service.inquiryParticipation?.();
    return AbortSignal.any([signal, view.signal, inquiryReader.lifetime, ...(profile ? [profile] : [])]);
  }
  function openSavedQueries(start) {
    if (!inquiryReader || !mayNavigate()) return;
    closeStandoff();
    closeNexus();
    retireInquiryViews();
    claimDraft?.close();
    claimDraft = undefined;
    form = undefined;
    recordRows?.abort();
    selectCardexView('queries');
    tools.hidden = claimInquiry.hidden = rows.hidden = pager.hidden = true;
    detail.replaceChildren();
    notice.textContent = '';
    savedQueryScope = new AbortController();
    mountSavedQueries(detail, { reader: inquiryReader, writer: inquiryWriter,
      lifetime: inquiryLifetime(savedQueryScope), start, openEntity(target) {
        selectFamily('entities');
        if (kind === 'entities') return inspectRecord('entities', target);
      } });
  }

  /** Submit the explicit Entity Search. Let the ordinary page settle before
   * sending auxiliary recording work. Typing and peeking stay read-only.
   * Each gesture captures its own request and originating participation. */
  /* <site id="inquiry.submit-explicit-entity-search" contributes="assertion:IndependentInquirySurvival assertion:InquirySovereignCapability assertion:InquiryBoundedWork"/> */
  async function submitEntitySearch() {
    if (kind !== 'entities' || !inquiryWriter || signal.aborted) return;
    const turn = ++searchTurn;
    const change = { kind: 'issue', operationId: crypto.randomUUID(),
      definition: filter.value === 'All' ? {profile:'native-entity-search@2',term:term.value,status:'all'} :
        {profile:'native-entity-search@1',term:term.value,deleted:filter.selectedIndex===1} };
    offset = 0;
    const current = () => !signal.aborted && kind === 'entities' && searchTurn === turn;
    let origin, captureError;
    try { origin = inquiryWriter.captureOrigin(); }
    catch (error) { captureError = error; }
    queryNotice.textContent = 'Recording Search history.';
    await refresh();
    if (signal.aborted) return;
    try {
      if (captureError) throw captureError;
      const outcome = await inquiryWriter.write(change, origin);
      if (!current()) return;
      queryNotice.textContent = outcome.status === 'recorded' ? 'Search recorded · ' + outcome.memberCount + ' Entities.' :
        'Search history not recorded · ' + outcome.message;
      queryNotice.append(' ', action('Open recorded Query', () => openSavedQueries({ id: outcome.queryId })));
    } catch (error) {
      if (current()) queryNotice.textContent = 'Search history unavailable · ' + error.message;
    }
  }
  const submitSearch = decorateControl(action(nativeNexus?'Record search':'Search', submitEntitySearch), 'search');
  if (nativeNexus) submitSearch.classList.add('cardex-primary');
  /** Open the scoped consumer and check recovery for its pinned Cabinet. */
  function exploreStandoff(start) {
    if (!service.editionStandoff || !reader.standoff || !mayNavigate()) return;
    closeStandoff();
    closeNexus();
    retireInquiryViews();
    claimDraft?.close();
    claimDraft = undefined;
    recordRows?.abort();
    selectCardexView('standoff');
    form = undefined;
    detail.replaceChildren();
    notice.textContent = '';
    tools.hidden = claimInquiry.hidden = rows.hidden = pager.hidden = true;
    standoffScope = new AbortController();
    const lifetime = AbortSignal.any([signal, standoffScope.signal]);
    const controller = createStandoffExplorer({ reader, writer: service.standoffWriter,
      edition: service.editionStandoff, lifetime, recovery: service.standoffRecovery ?? new Map(),
      openKnowledge(target) {
        selectFamily(target.family);
        if (kind === target.family) return inspectRecord(target.family, target);
      },
    });
    standoffPanel = controller;
    const dispose = (service.presentStandoff ?? mountStandoffPanel)(detail, controller, lifetime);
    lifetime.addEventListener('abort', dispose, { once: true });
    if (start) controller.selectInverseTarget(start);
    void controller.enter();
  }
  function closeStandoff() {
    standoffScope?.abort();
    standoffScope = standoffPanel = undefined;
  }

  function closeNexus() {
    nexus?.close(); nexus=undefined; entityDetail=false; entityContext=undefined; entityCardState=undefined;
  }
  function returnToCatalogue() {
    if(!mayNavigate())return;
    returnFocusId=entityContext?.id;
    closeNexus(); form=undefined; detail.replaceChildren(); rows.hidden=false;
    tools.hidden=pager.hidden=false; refresh(); term.focus();
  }
  function backToEntity() {
    if(entityContext) {
      const selected=entityContext; selectCardexView('entities');
      return inspectRecord('entities',selected.target);
    }
    returnToCatalogue();
  }
  function mayNavigate(retainStandoffRequest = false) {
    if (form?.dirty && nativeNexus && !busy && !attempt) {
      if(!confirm('Discard this unsaved Entity draft?'))return false;
      form.dirty=false;
    }
    if (!busy && !attempt && (!claimDraft || claimDraft.canLeave()) &&
        (retainStandoffRequest || !standoffPanel || standoffPanel.canLeave())) return true;
    notice.textContent = busy ? 'Wait for the submitted operation' : 'Retry or abandon the unconfirmed operation first';
    return false;
  }

  function renderRecovery() {
    recover.replaceChildren();
    if (!attempt || busy) return;
    recover.append(
      el('p', '', 'Unconfirmed operation · ' + (attempt.fields.name ?? attempt.id)),
      action('Retry submitted operation', () => submitEntity(attempt)),
      action('Abandon retry', () => {
        if (busy || !attempt) return;
        if (!globalThis.confirm('Abandon recovery? The submitted operation may already have committed.')) return;
        recovery.delete(cabinet);
        attempt = undefined;
        closeRevision++;
        renderRecovery();
        notice.textContent = 'Retry abandoned. Inspect the current records before submitting another operation.';
        refresh();
      }),
    );
  }

  /** Dispatch that logical operation and keep an immutable retry image before
   * I/O. An outgoing result may retire recovery without publishing into a closed panel. */
  /* <site id="cardex.retain-uncertain-operation" contributes="assertion:UncertainMutationContinuity assertion:VerticalAttributedCommitmentContinuity"/> */
  async function submitEntity(request) {
    if (signal.aborted || !ready || busy || (attempt && attempt !== request)) return;
    const retry = !!attempt;
    busy = true;
    closeRevision++;
    attempt = request;
    recovery.set(cabinet, request);
    renderRecovery();
    let installed;
    try {
      installed = await entityWriter.write('entities', { ...request.fields, id: request.id }, {
        operationId: request.operationId, expected: request.expected, origin: request.origin,
      });
      // If this panel retired, leave the request available to the next panel.
      // Retrying its established receipt provides the successor an acknowledgement.
      if (!signal.aborted && recovery.get(cabinet) === request) recovery.delete(cabinet);
      attempt = undefined;
      if (!signal.aborted) notice.textContent = retry ? 'Entity saved · original outcome confirmed' : 'Entity saved';
    } catch (error) {
      if (!retry && error.code !== 'uncertain') {
        if (!signal.aborted && recovery.get(cabinet) === request) recovery.delete(cabinet);
        attempt = undefined;
      }
      if (!signal.aborted) notice.textContent = error.message;
    } finally {
      busy = false;
      closeRevision++;
      if (!signal.aborted) {
        if (installed) {
          // The receipt describes the established operation. Another writer may
          // already have advanced the Entity while this form was awaiting it.
          // Reuse the exact current reader so the historical revision is never
          // installed as an editable form, even if the notice arrived while busy.
          if(form)form.dirty=false;
          void inspectRecord('entities', installed, notice.textContent);
          refresh();
        }
        renderRecovery();
      }
    }
  }

  /** Select exact record details. A superseded form or retired Window cannot
   * publish a late result, including after a participant navigation. When
   * acknowledging a write, keep the outcome visible even if the exact read fails. */
  /* <site id="cardex.inspect-current-record" contributes="assertion:VerticalArchitecturalRealisationTrace assertion:VerticalAttributedCommitmentContinuity assertion:RealignmentInstrumentScopedDelivery"/> */
  function inspectRecord(family, target, acknowledgement = '') {
    if (!mayNavigate()) return;
    membershipScope?.abort();
    membershipScope = undefined;
    nexus?.close(); nexus=undefined;
    claimDraft?.close();
    claimDraft = undefined;
    const key = target?.target ?? (target?.namespace ? target : target?.id ?? target);
    const pending = { id: key?.id ?? key, target: key?.namespace ? key : undefined };
    form = pending;
    detail.replaceChildren();
    if(nativeNexus){
      entityDetail=true; tools.hidden=rows.hidden=pager.hidden=claimInquiry.hidden=true;
      detail.append(action(entityContext&&family!=='entities'?'Back to Entity':'Back to Entities',family==='entities'?returnToCatalogue:backToEntity));
    }
    return lookupDetail(async scope => {
      try {
        const result = reader.inspect ? await reader.inspect(family, key, scope, undefined,
          family === 'entities' && !nativeNexus ? 0 : undefined)
          : { record: (await reader.resolve([key], scope)).get(key) };
        return result;
      } catch (error) {
        return { status: 'unavailable', message: error.message };
      }
    }, result => {
      if (form !== pending) return;
      const { record, status, message } = result;
      const diagnostic = message ?? (status && status !== 'resolved' ? 'Record ' + status : '');
      notice.textContent = [acknowledgement, diagnostic].filter(Boolean).join(' · ');
      if (!record) return;
      if (typeof key === 'object' && key?.family &&
          (!record.target || record.target.family !== key.family || record.target.namespace !== key.namespace ||
            record.target.cabinet !== key.cabinet || record.target.id !== key.id)) {
        notice.textContent = 'The selected record is unavailable in this Cabinet.';
        return;
      }
      const editable = family === 'entities' && status !== 'retired' && entityWriter &&
        isCabinetKnowledgeTarget(record.target, 'entities') &&
        record.target.cabinet === cabinet && record.target.id === record.id &&
        /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(record.id);
      if (nativeNexus && family === 'entities') {
        entityContext = record;
        form = { id: record.id, target: record.target };
        if (!sameEntityCardTarget(entityCardState, record.target)) entityCardState = newEntityCardState(record.target);
        const lifetime = reader.lifetime ? AbortSignal.any([signal, reader.lifetime]) : signal;
        nexus = mountLibraryEntityCard(detail, {
          record, reader, lifetime, followSource: service.followSource, state: entityCardState, scrollHost: panel,
          back: returnToCatalogue, edit: editable ? () => renderForm(record) : undefined,
          mountOverview(container, tabLifetime, pages) {
            const overview = mountEntityNexus(container, { reader, entity: record, lifetime: tabLifetime, pages,
              open: inspectRecord,
              newClaim: claimWriter ? trait => beginClaimDraft(undefined, false, { seed: record, fixedKind: trait ? 'Trait' : undefined }) : undefined,
              connectClaim: trait => pickers.pickClaims(trait, row => connectExistingClaim(record, row)),
              newRelation: relationshipWriter ? () => openRelationshipDraft(record) : undefined,
              connectRelation: () => pickers.pickRelationships(record, row => connectExistingRelation(record, row)),
            });
            const actions = el('div', 'cardex-contextual-actions');
            appendInspectionActions(actions, family, record, status);
            container.append(actions);
            return overview;
          },
          mountQueries: inquiryReader && isCabinetKnowledgeTarget(record.target, 'entities') ?
            (container, tabScope, panelState, settled) => mountQueryMembership(container, {
              reader: inquiryReader, lifetime: inquiryLifetime(tabScope), target: record.target,
              openQuery: openSavedQueries, panelState, settled,
            }) : undefined,
        });
        return;
      }
      if (editable) renderForm(record);
      else {
        renderInspection(family, result);
        if (nativeNexus) detail.prepend(action(entityContext ? 'Back to Entity' : 'Back to catalogue', backToEntity));
      }
      if (nativeNexus && relationshipWriter && family === 'relationships' && result.complete && isCabinetKnowledgeTarget(record.target,'relationships'))
        detail.append(action('Edit Relationship', () => openRelationshipDraft(entityContext, record)));
      if (result.savedSources) mountSavedSources(key, result.savedSources);
      if (inquiryReader && family === 'entities' && isCabinetKnowledgeTarget(record.target, 'entities')) {
        membershipScope = new AbortController();
        mountQueryMembership(detail, { reader: inquiryReader, lifetime: inquiryLifetime(membershipScope),
          target: record.target, openQuery: openSavedQueries });
      }
      if (claimWriter && family === 'claims' && status === 'resolved' && result.complete !== false)
        detail.append(action(record.type==='Trait'?'Edit Trait':'Edit Claim', () => beginClaimDraft(result,false,{fixedKind:record.type==='Trait'?'Trait':undefined})));
      appendInspectionActions(detail, family, record, status);
    });
  }

  /** Keep the previously admitted independent navigation actions available
   * in the active Entity Overview or ordinary exact record inspection. */
  function appendInspectionActions(container, family, record, status) {
    if (service.editionStandoff && reader.standoff && status === 'resolved' && record.target &&
        (family === 'claims' || family === 'entities'))
      container.append(action('Explore enrolled annotations', () => exploreStandoff({ target: record.target, label: record.name })));
    if (inquiry && family === 'entities' && record.target) {
      container.append(action('Use as Claim participant', () => {
        selectFamily('claims');
        inquiry.selectMember(record, 'participant');
      }));
      if (record.type === 'Concept') container.append(action('Use as Claim qualifier', () => {
        selectFamily('claims');
        inquiry.selectMember(record, 'qualifier');
      }));
    }
  }

  /** Show the Entity's saved witnesses alongside its record. The existing
   * detail request owns paging, so choosing another Entity retires late replies.
   *
   * Pseudocode
   * Display each source filename and its Text Block. A native range can show
   * its exact gaps, while an older Codex row keeps its historical identity.
   * If a saved projection is incomplete, say so even when the page is empty.
   */
  function mountSavedSources(target, firstPage, container=detail) {
    const sources = el('section');
    sources.setAttribute('aria-label', 'Saved mentions');
    container.append(sources);
    /* <site id="cardex.render-saved-source-coverage" contributes="assertion:SavedEntityCorpusDiscovery"/> */
    function renderPage({ rows, coverage, next }) {
      sources.replaceChildren(el('h4', '', 'Saved mentions'));
      if (coverage === 'current' && !rows.length) sources.append(el('p', '', 'No indexed saved mentions.'));
      if (coverage !== 'current') sources.append(el('p', '', 'Saved mention coverage is ' + coverage + '.'));
      const list = el('ul');
      for (const row of rows) {
        const sourceName = row.title && row.title !== row.path ? row.title + ' (' + row.path + ')' : row.path;
        const location = row.blocks.join(', ');
        const range = row.coordinate ? ' [' + row.startGap + ', ' + row.endGap + ')' :
          row.kind === 'native' ? ' · exact range coverage unavailable' : '';
        list.append(el('li', '', [sourceName, location + range, row.kind === 'historical' ? 'Codex' : 'Native']
          .filter(Boolean).join(' · ')));
      }
      if (rows.length) sources.append(list);
      if (next !== null) sources.append(action('More saved mentions', () => {
        if (!sources.isConnected) return;
        return lookupDetail(scope => reader.inspect('entities', target, scope, undefined, next), result => {
          if (sources.isConnected && result.savedSources) renderPage(result.savedSources);
        });
      }));
    }
    renderPage(firstPage);
  }

  /** Render detached record data. A resolved endpoint opens the Entity through
   * the same exact reader path used by catalogue rows. */
  function renderInspection(family, { record, complete }) {
    form = { id: record.id, target: record.target };
    detail.replaceChildren(el('h3', '', record.name));
    if(!nativeNexus)detail.append(el('small','',record.id));
    if (record.type) detail.append(el('p', '', record.type));
    if (record.description) detail.append(el('p', '', record.description));
    if (record.expression && record.expression !== record.name) detail.append(el('p', '', record.expression));
    for (const member of [...(record.participants ?? []), ...(record.qualifiers ?? []), ...(record.endpoints ?? [])]) {
      const role = record.type === 'Trait' && member.role === 'type-of' ? 'Characteristic' : member.role ?? 'Unspecified role';
      const row = el('p', '', role + ' · ');
      if (member.status === 'resolved' && families.includes('entities') && reader.inspect) row.append(action(member.name ?? member.target.id, () => {
        if (!mayNavigate()) return;
        selectFamily('entities');
        return inspectRecord('entities', member.target);
      }));
      else row.append([member.name, member.status, member.target.id].filter(Boolean).join(' · '));
      if (member.time?.expression) row.append(' · ' + member.time.expression);
      if (member.time?.precision) row.append(' · ' + member.time.precision);
      if (member.incidence?.attributes) {
        const provenance = el('details');
        provenance.append(el('summary', '', 'Incidence provenance'),
          el('pre', '', JSON.stringify(member.incidence.attributes, null, 2)));
        row.append(provenance);
      }
      detail.append(row);
    }
    if (complete === false) detail.append(el('p', '', 'Some attached records are outside this inspection window'));
    if (family !== 'entities') {
      const metadata = el('details');
      metadata.append(el('summary', '', 'Attribution, source and evidence'),
        el('pre', '', JSON.stringify({
          target: record.target, revision: record.revision, attribution: record.attribution,
          attributes: record.attributes, evidence: record.evidence,
        }, null, 2)));
      detail.append(metadata);
    }
  }

  /** Display the form allowed by the active writer. Session edits use their
   * existing fields and actions. Canonical field protection belongs to the store. */
  function renderForm(record = {}) {
    membershipScope?.abort();
    membershipScope = undefined;
    nexus?.close(); nexus=undefined;
    if(nativeNexus){entityDetail=true;tools.hidden=rows.hidden=pager.hidden=claimInquiry.hidden=true;}
    const editing = { id: record.id, target: record.target, dirty: false };
    form = editing;
    detail.replaceChildren(el('h3', '', nativeNexus ? record.id ? 'Edit Entity' : 'New Entity' : record.id ? 'Record details' : 'New record'));
    const fields = new Map();
    const keys = kind === 'entities' ? ['type', ...(sessionWrite ? ['aliases'] : []), 'description']
      : kind === 'relationships' ? ['subject', 'object'] : ['type', 'qualifiers'];
    for (const key of ['name', ...keys]) {
      const value = key === 'qualifiers' ? JSON.stringify(record.qualifiers ?? [])
        : key === 'aliases' ? (record.aliases ?? []).join(', ') : (record[key] ?? '');
      const field = input(key, value);
      field.disabled = !!record[key + 'Protected'];
      field.oninput = () => { editing.dirty = true; };
      fields.set(key, field);
      const label = el('label', '', key);
      label.append(field);
      detail.append(label);
    }
    if (record.id && !nativeNexus) detail.append(el('small', '', record.id));
    if(nativeNexus)detail.append(action('Cancel',()=>record.id?backToEntity():returnToCatalogue()));
    detail.append(action(nativeNexus ? record.id?'Save':'Create' : 'Apply changes', () => {
      if (signal.aborted || busy || form !== editing) return;
      const patch = Object.fromEntries([...fields].map(([key, field]) => [key, field.value.trim()]));
      if (sessionWrite) {
        if (patch.aliases !== undefined) patch.aliases = patch.aliases.split(',').map(alias => alias.trim()).filter(Boolean);
        if (patch.qualifiers !== undefined) patch.qualifiers = JSON.parse(patch.qualifiers);
        sessionWrite(kind, { ...patch, id: record.id });
        detail.replaceChildren();
        return;
      }
      for (const [key, field] of fields)
        if (field.disabled || (record.id && patch[key] === (record[key] ?? ''))) delete patch[key];
      if (!Object.keys(patch).length) return;
      if (attempt && JSON.stringify(attempt.fields) !== JSON.stringify(patch)) {
        notice.textContent = 'Retry the submitted values or explicitly abandon the unconfirmed operation.';
        return;
      }
      return submitEntity(attempt ?? {
        id: record.id ?? crypto.randomUUID(), operationId: crypto.randomUUID(),
        expected: record.id ? record.revision : null, fields: patch, origin: entityWriter.captureOrigin?.(),
      });
    }));
    if (record.id && sessionWrite)
      detail.append(action(record.deleted ? 'Restore record' : 'Soft delete', () => {
        sessionWrite(kind, { id: record.id, deleted: !record.deleted });
        detail.replaceChildren();
      }));
  }

  function refresh() {
    recordRows?.abort();
    const family = kind;
    if(nativeNexus){
      const label=family==='entities'?'Find Entity':family==='traits'?'Find Trait':family==='claims'?'Find Claim':'Find Relation';
      term.setAttribute('aria-label',label);term.placeholder=label;
    }
    if(nativeNexus && entityDetail)return;
    submitSearch.hidden = queryNotice.hidden = !inquiryWriter || family !== 'entities';
    claimInquiry.hidden = family !== 'claims' || !reader.inquireClaims;
    const inspecting = family === 'document';
    tools.hidden = inspecting;
    pager.hidden = inspecting;
    if (inspecting) {
      void lookup(scope => inspectDocument?.(scope), data => {
        rows.replaceChildren(el('h3', '', data?.title ?? 'No open Document'));
        for (const reference of data?.rows ?? [])
          rows.append(el('p', '', reference.id + ' · ' + reference.count + ' local mentions'));
      });
      return;
    }
    sort.hidden = !sessionWrite && family !== 'entities';
    direction.hidden=!nativeNexus||family!=='entities';
    if(nativeNexus)for(const [index,group] of catalogueRadios.entries()){
      group.hidden=family!=='entities';
      const selected=[filter,sort,direction][index].value;
      for(const radio of group.querySelectorAll('input'))radio.checked=radio.value===selected;
    }
    filter.hidden = !sessionWrite && family !== 'entities';
    create.hidden = !(sessionWrite || entityWriter&&family==='entities' || nativeNexus&&claimWriter&&family==='traits' || nativeNexus&&relationshipWriter&&family==='relationships');
    if(nativeNexus)create.textContent=family==='traits'?'New Trait':family==='relationships'?'New Relation':'New Entity';
    create.disabled = !ready;
    return lookup(async scope => {
      try {
        if(family==='traits')return await reader.cardexRead({kind:'claims',claimKind:'Trait',expression:term.value,after:traitPage},scope);
        return await reader.search(family, {
          term: term.value, deleted: filter.selectedIndex === 1, sort: nativeNexus?'name':sort.value, offset, limit: size,
          ...(nativeNexus&&family==='entities'?{status:filter.value.toLowerCase(),orderBy:sort.value,direction:direction.value,candidateDetails:true}:{})
        }, scope);
      } catch (error) {
        if (!scope.aborted) notice.textContent = error.message;
      }
    }, result => {
      if (!result) return;
      recordRows = new AbortController();
      const rowLifetime = AbortSignal.any([signal, recordRows.signal, ...(reader.lifetime ? [reader.lifetime] : [])]);
      rows.replaceChildren();
      const entityTable=nativeNexus&&family==='entities';
      rows.classList.toggle('entity-table',entityTable);
      if(entityTable){
        const headings=el('div','entity-table-heading');
        for(const title of ['Name','Type','Date Added','Description'])headings.append(el('span','',title));
        rows.append(headings);
      }
      for (const record of result.rows) {
        const openRecord = () => {
          if (!mayNavigate()) return;
          if (sessionWrite) renderForm(record);
          else return inspectRecord(family==='traits'?'claims':family, record);
        };
        const row = action(entityTable?'':record.name, openRecord, 'record-row');
        bindRowMenu(row, rowLifetime, openRecord);
        if(entityTable){
          row.append(el('strong','',record.name),el('small','',record.type??''),
            el('small','',record.addedUtc?.slice(0,10)??'Unknown'),el('small','',record.description??''));
        }else row.append(el('small', '', record.type ?? (record.temporary ? 'Session record' : '')));
        rows.append(row);
        if(returnFocusId===record.id){row.focus({preventScroll:true});returnFocusId=undefined;}
      }
      const first = result.rows.length ? offset + 1 : 0;
      const end = offset + result.rows.length;
      pager.replaceChildren(
        action('Previous', () => { traitPage=undefined; offset = Math.max(0, offset - size); refresh(); }),
        el('small', '', first ? first + '–' + end + (result.total === undefined ? '' : ' of ' + result.total) : '0 records'),
        action('Next', () => {
          if(family==='traits'){if(result.next){traitPage=result.next;offset+=size;refresh();}return;}
          if (result.hasMore ?? end < result.total) { offset += size; refresh(); }
        }),
      );
    });
  }

  /** Offer only the captured result's existing reader action. The list's
   * generation and the Cabinet reader determine row eligibility. */
  /* <site id="cardex.offer-row-context" contributes="assertion:ContextMenuInvocationIdentity assertion:ContextMenuComposition"/> */
  function bindRowMenu(row, lifetime, openRecord) {
    function offer(event) {
      if (event.defaultPrevented || lifetime.aborted || !row.isConnected) return;
      try {
        if (!showMenu({ point: contextMenuPoint(event, row),
          items: [{ id: 'cardex/inspect-record', kind: 'action', label: 'Inspect record', glyph: 'inspect', run(scope) {
            scope.throwIfAborted();
            if (row.isConnected) return openRecord();
          } }],
          restoreFocus() { if (row.isConnected) row.focus({ preventScroll: true }); },
          reportFailure(reason) { notice.textContent = reason.message ?? String(reason); },
        }, lifetime)) return;
        event.preventDefault(); event.stopPropagation();
      } catch (error) { notice.textContent = error.message; }
    }
    row.addEventListener('contextmenu', offer, { signal: lifetime });
    row.addEventListener('keydown', event => { if (isContextMenuKey(event)) offer(event); }, { signal: lifetime });
    row.setAttribute('aria-keyshortcuts', 'Shift+F10 ContextMenu');
  }

  function selectFamily(family) {
    if (!mayNavigate()) return;
    closeStandoff();
    closeNexus();
    retireInquiryViews();
    queryNotice.replaceChildren();
    tools.hidden = claimInquiry.hidden = rows.hidden = pager.hidden = false;
    claimDraft?.close();
    claimDraft = undefined;
    selectCardexView(family);
    offset = 0; traitPage=undefined;
    term.value = '';
    filter.selectedIndex = 0;
    form = undefined;
    detail.replaceChildren();
    notice.textContent = '';
    refresh();
  }
  /** Reflect an admitted navigation in the view strip. Each existing caller
   * checks its own authority before asking this presentation to change tabs. */
  function selectCardexView(view) {
    kind = view;
    for (const [key, button] of viewButtons) {
      if (key === view) button.setAttribute('aria-current', 'true');
      else button.removeAttribute('aria-current');
    }
  }
  function appendViewButton(key, label, run) {
    const button = action(label, run);
    viewButtons.set(key, button);
    tabs.append(button);
  }
  for (const family of (nativeNexus ? ['entities','claims','relationships','traits','document'] : [...families,'document']))
    appendViewButton(family, family[0].toUpperCase() + family.slice(1), () => selectFamily(family));
  if (service.editionStandoff && reader.standoff) appendViewButton('standoff', 'Standoff', () => exploreStandoff());
  if (inquiryReader) {
    appendViewButton('queries', nativeNexus ? 'Queries' : 'Saved Queries', () => openSavedQueries());
    if (nativeNexus) viewButtons.get('queries').setAttribute('aria-label', 'Saved Queries');
  }
  selectCardexView(kind);
  const create = decorateControl(action(nativeNexus?'New Entity':'New record', () => { if (mayNavigate()) {
    if(nativeNexus&&kind==='traits')beginClaimDraft(undefined,false,{fixedKind:'Trait'});
    else if(nativeNexus&&kind==='relationships')openRelationshipDraft(undefined);
    else renderForm();
  } }), 'new-file');
  if (nativeNexus) create.classList.add('cardex-primary');
  function beginClaimDraft(inspection, fromPassage = false, options = {}) {
    if (!['claims','traits','entities'].includes(kind) || !claimWriter || !mayNavigate()) return;
    let passage;
    try { if (fromPassage) passage = service.captureClaimPassage(signal); }
    catch (error) { notice.textContent = error.message; return; }
    form = undefined;
    nexus?.close(); nexus=undefined;
    claimOrigin=entityContext;
    if(nativeNexus){entityDetail=true;tools.hidden=rows.hidden=pager.hidden=claimInquiry.hidden=true;}
    claimDraft?.close();
    claimDraft = mountClaimDraft(detail, {
      reader, writer: claimWriter, inspection, recovery: claimRecovery, lifetime: signal, passage, ...options,
      pickEntity:pickers?.pickEntity,
      captureEvidence: service.captureClaimPassage ? () => {
        const selected = service.captureClaimPassage(signal);
        if (!selected.savedClaimEvidence) throw Error('Select an exact saved passage.');
        return selected.savedClaimEvidence();
      } : undefined,
      changed() { closeRevision++; },
      async finished(record, belongsToDraft) {
        claimDraft = undefined;
        detail.replaceChildren();
        if(claimOrigin&&!passage){const selected=claimOrigin;claimOrigin=undefined;selectCardexView('entities');
          return inspectRecord('entities',selected.target,record?'Claim committed':'');}
        entityDetail=false;tools.hidden=rows.hidden=pager.hidden=false;
        if (record) {
          refresh();
          if (passage && belongsToDraft) {
            const cite = action('Cite committed Claim in captured passage', () => {
              try {
                passage.citeClaim(record.target, signal);
                cite.remove();
                notice.textContent = 'Claim cited in the Document. Save to persist the citation.';
              } catch (error) { notice.textContent = error.message; }
            });
            detail.append(el('p', '', 'Claim committed in the Graph.'), cite);
            return;
          }
          return inspectRecord('claims', record.target, 'Claim committed');
        }
      },
    });
  }
  async function connectExistingClaim(entity,row) {
    try{
      const inspection=await reader.inspect('claims',row.target,signal);
      if(signal.aborted||entityContext!==entity)return;
      if(inspection.status!=='resolved'||!inspection.complete)throw Error('Complete current Claim inspection required.');
      const preview=inspection.record;
      nexus?.close(); nexus=undefined;
      detail.replaceChildren(action('Back to Entity',backToEntity),el('h3','','Connect existing '+(preview.type??'Claim')),
        el('p','',preview.expression??preview.type??'Claim'));
      for(const member of [...preview.participants,...preview.qualifiers])
        detail.append(el('p','',(member.role??'Unspecified')+' · '+(member.name??'Unavailable Entity')));
      detail.append(el('p','','Evidence: '+preview.evidence.length+' recorded association(s)'));
      for(const evidence of preview.evidence)detail.append(el('p','',evidence.excerpt??'Recorded documentary association'));
      if(preview.attribution?.createdUtc)detail.append(el('p','','Recorded creation '+preview.attribution.createdUtc));
      const role=input('Connection role','Subject'),family=el('select');
      family.add(new Option('Participant','participant'));family.add(new Option('Qualifier','qualifier'));
      detail.append(role,family,action('Review connection',()=>{
        const list=family.value==='participant'?preview.participants:preview.qualifiers;
        if(list.some(member=>member.role===role.value&&member.target.id===entity.id)){
          notice.textContent='Already connected in this role.';return;
        }
        if(!role.value.trim()){notice.textContent='Choose an explicit role.';return;}
        beginClaimDraft(inspection,false,{addition:{role:role.value,family:family.value,target:entity.target,name:entity.name},
          fixedKind:preview.type==='Trait'?'Trait':undefined});
      }));
      if(preview.type==='Trait')detail.append(el('p','','Adding a Subject shares this statement, attribution and evidence.'),
        action('New distinct Trait',()=>beginClaimDraft(undefined,false,{seed:entity,fixedKind:'Trait'})));
    }catch(error){if(!signal.aborted)notice.textContent=error.message;}
  }
  function openRelationshipDraft(entity,record,type) {
    mountRelationshipDraft(panel,{reader,writer:relationshipWriter,entity,record,type,pickers,lifetime:signal,
      recovery:relationshipRecovery,finished(){if(entity&&nexus){nexus.refresh('relationships');notice.textContent='Relationship saved';}
        else if(entity)inspectRecord('entities',entity.target,'Relationship saved');
        else if(record)inspectRecord('relationships',record.target,'Relationship saved');else refresh();}});
  }
  async function connectExistingRelation(entity,row) {
    try {
      const result=await reader.inspect('relationships',row.target,signal);
      if(signal.aborted||entityContext!==entity)return;
      if(result.status!=='resolved'||!result.complete)throw Error('Current Relationship unavailable.');
      const record=result.record;
      if(record.endpoints.some(endpoint=>endpoint.target.id===entity.id))return inspectRecord('relationships',record.target);
      nexus?.close();nexus=undefined;
      renderInspection('relationships',result);
      detail.prepend(action('Back to Entity',backToEntity));
      detail.append(el('p','','A binary Relationship has two endpoints.'),
        action('New connection using this type',()=>openRelationshipDraft(entity,undefined,record.type)),
        action('Edit existing relation',()=>openRelationshipDraft(entity,record)));
    }catch(error){if(!signal.aborted)notice.textContent=error.message;}
  }
  if (reader.inquireClaims) inquiry = mountClaimInquiry(claimInquiry, reader, signal, target => inspectRecord('claims', target));
  if (claimWriter) claimInquiry.prepend(action('New Claim', () => beginClaimDraft(undefined,false,{fixedKind:kind==='traits'?'Trait':undefined})));
  if (service.captureClaimPassage) claimInquiry.prepend(action('Draft Claim from passage', () => beginClaimDraft(undefined, true)));
  function radioControls(select,label) {
    const group=el('fieldset','catalogue-radios');group.append(el('legend','',label));
    const name=crypto.randomUUID();
    for(const option of select.options){
      const radio=el('input');radio.type='radio';radio.name=name;radio.value=option.value;radio.checked=option.selected;
      radio.onchange=()=>{select.value=radio.value;select.onchange?.();};
      const item=el('label','',option.text);item.prepend(radio);group.append(item);
    }
    return group;
  }
  const catalogueRadios=nativeNexus?[radioControls(filter,'Status'),radioControls(sort,'Sort by'),radioControls(direction,'Direction')]:[];
  if(nativeNexus)tools.append(term,...catalogueRadios,create);
  else tools.append(term,filter,sort,direction,create);
  if(nativeNexus)tools.append(action('Refresh',()=>refresh()));
  if (inquiryWriter) tools.append(submitSearch, queryNotice);
  if (nativeNexus) {
    panel.classList.add('entity-nexus', 'library-card');
    const content = el('div', 'cardex-content');
    content.append(tools, claimInquiry, rows, pager, detail, recover, notice);
    panel.append(tabs, content);
    const availability = el('div', 'cardex-availability');
    content.append(availability);
    mountKnowledgeAvailability(availability, reader, signal);
    presentLibraryCardMasthead(panel, service.cabinetLabel, reader.lifetime ? AbortSignal.any([signal, reader.lifetime]) : signal);
  } else {
    panel.append(tabs, tools, claimInquiry, rows, pager, detail, recover, notice);
    mountKnowledgeAvailability(panel, reader, signal);
  }
  filter.onchange = sort.onchange = direction.onchange = term.oninput = () => {
    ++searchTurn;
    queryNotice.replaceChildren();
    offset = 0; traitPage=undefined;
    return refresh();
  };
  term.onkeydown = event => {
    if (event.key !== 'Enter' || event.isComposing || event.repeat || kind !== 'entities') return;
    event.preventDefault();
    if(nativeNexus)void refresh(); else if(inquiryWriter)void submitEntitySearch();
  };
  /* <site id="cardex.observe-record" consumes="concept:ObserveKnowledgeCommit" contributes="assertion:KnowledgeObserverEligibility assertion:QualifiedKnowledgeObservation"/> */
  observeKnowledgeCommits(reader, event => {
    if(nexus && ['claims','relationships'].includes(event.kind)){nexus.refresh(event.kind);return;}
    if (event.kind !== kind) return;
    const sameId = form?.id === (event.target?.id ?? event.id);
    if (sameId && (form.target || event.target)) {
      const inspected = form.target;
      const incoming = event.target;
      if (!inspected || !incoming || inspected.cabinet !== incoming.cabinet ||
          inspected.namespace !== incoming.namespace || inspected.family !== incoming.family ||
          inspected.id !== incoming.id) return;
    }
    refresh();
    // Entity notices can invalidate an editable Entity form. A Claim notice
    // refreshes discovery and leaves the Claim inspection and draft in their family.
    if (kind === 'entities' && entityWriter && sameId && !busy && !attempt) {
      if (form.dirty) notice.textContent = 'Entity changed. Reopen it before applying edits.';
      else return inspectRecord('entities', event.target ?? event.id);
    }
  }, signal);
  entityWriter?.identify().then(identity => {
    if (signal.aborted) return;
    cabinet = identity;
    attempt = recovery.get(identity);
    ready = true;
    create.disabled = false;
    if (attempt) closeRevision++;
    renderRecovery();
  }).catch(error => { if (!signal.aborted) notice.textContent = error.message; });
  refresh();
  return {
    // Workspace retirement uses the host shutdown reason. Standoff has already
    // retained the immutable request by Cabinet. Ordinary close and navigation
    // still leave the recovery command in reach, and other drafts keep their guards.
    canClose: (_closing, reason) => mayNavigate(reason === 'shutdown'),
    closeRevision: () => closeRevision,
    /** Admit an exact navigation request only through the receiver's reader. */
    inspectEntity(target) {
      signal.throwIfAborted();
      if (!isCabinetKnowledgeTarget(target, 'entities') || !reader.inspect || !families.includes('entities'))
        throw Error('Exact qualified Entity inspection unavailable');
      if (!mayNavigate()) return;
      if (kind !== 'entities') selectFamily('entities');
      return inspectRecord('entities', target);
    },
  };
}
