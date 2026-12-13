/** State and commands shared by stock CARDex and the isolated generated view.
 * All reads are explicit and scoped to the current intent. Canonical writes
 * use the dedicated Graph port and its established receipt.
 *
 * Glossary
 * [Occurrence](../../ontology/glossary.md#term-occurrence) — one mounted Edition.
 * [Standoff Property](../../ontology/glossary.md#concept-standoff-property) — a persisted source mark.
 */
import { cabinetKnowledgeTarget, isCabinetKnowledgeTarget } from '../media/knowledge-reference.mjs';
import { latestQuery } from './ui.mjs';

const markNamespace = 'mutable/enrolled-standoff@1';
const emptyPage = () => ({ status: '', rows: [], hasNext: false, hasPrevious: false });
const emptyDraft = () => ({ role: '', term: '', candidates: [], status: '' });
const named = (target, label = target.id) => ({ target, label });

/** Own one panel's selection and detached query results. The definition shares
 * only unresolved immutable logical requests by durable Cabinet. */
export function createStandoffExplorer({ reader, writer, edition, openKnowledge, lifetime, recovery }) {
  const scope = reader.lifetime ? AbortSignal.any([lifetime, reader.lifetime]) : lifetime;
  const currentRead = latestQuery(scope);
  const currentSearch = latestQuery(scope);
  /** Keep scoped failures in this panel's status instead of the Desktop notice. */
  function readWithinIntent(schedule, load, show, failure = showError) {
    return schedule(async signal => {
      try { return { value: await load(signal) }; }
      catch (error) { return { error }; }
    }, reply => reply.error ? failure(reply.error) : show(reply.value));
  }
  const read = (load, show, failure) => readWithinIntent(currentRead, load, show, failure);
  const search = (load, show) => readWithinIntent(currentSearch, load, show);
  const observers = new Set();
  /** The selected mark identity invalidates late detail and command publication. */
  let selection = 0;
  let cabinet, live, record, selectedAddress, lastObservation, selectedGraphTarget, pageReceipt;
  let mode = 'authored-target', page = emptyPage(), cursors = [undefined];
  let draft, pending, busy = false, panelStatus = '', inverseStatus = '', candidates = [];
  function changed() { for (const receive of observers) receive(); }
  function showError(error) { if (!scope.aborted) { panelStatus = error.message; changed(); } }
  scope.addEventListener('abort', () => {
    candidates = []; live = record = selectedAddress = lastObservation = draft = undefined;
    page = emptyPage();
    panelStatus = 'Reopen CARDex to acquire the current Cabinet.';
    changed();
    observers.clear();
  }, { once: true });

  async function identity(signal) {
    const id = await reader.referenceCabinet(signal);
    signal?.throwIfAborted();
    cabinet = id;
    pending ??= recovery.get(id);
    return id;
  }
  function liveFromEdition(address = selectedAddress) {
    if (!address || !cabinet || scope.aborted) return;
    try { return edition()?.resolve(address, cabinet); }
    catch { return undefined; }
  }
  function readMark(query, signal) { return reader.standoff(query, signal); }
  function useRecord(value) {
    record = value ?? undefined;
    if (record) {
      selectedAddress = record.source;
      live = liveFromEdition();
    }
  }
  function selectLive(choice) {
    if (busy || scope.aborted) return;
    const version = ++selection;
    selectedAddress = choice;
    record = lastObservation = draft = undefined;
    live = choice;
    panelStatus = 'Checking enrolment.';
    changed();
    return read(signal => readMark({ kind: 'source', document: choice.document, property: choice.property }, signal), value => {
      if (selection !== version) return;
      useRecord(value);
      panelStatus = record ? 'Enrolled annotation' : 'Annotation has no Graph enrolment.';
      changed();
    }).catch(showError);
  }
  function selectMark(target) {
    if (busy || scope.aborted || target.cabinet !== cabinet || target.namespace !== markNamespace) return;
    const version = ++selection;
    candidates = [];
    live = record = selectedAddress = lastObservation = draft = undefined;
    panelStatus = 'Reading Graph annotation.';
    changed();
    return read(signal => readMark({ kind: 'record', id: target.id }, signal), value => {
      if (selection !== version) return;
      useRecord(value);
      panelStatus = record ? 'Enrolled annotation' : 'Enrolled annotation unavailable.';
      changed();
    }).catch(showError);
  }
  function currentSource() {
    if (!selectedAddress) return;
    // Recompute local eligibility only on actions. The detached display may
    // show a captured excerpt, but navigation and writing never use its extent.
    if (live) return { ...selectedAddress, scope: 'Exact in the lending Ink Edition at capture',
      status: 'verified-live', observation: live.binding ? 'Acknowledged at capture · Navigation rechecks the mark' : 'Observed at capture · Save before enrolment',
      excerpt: live.excerpt, authoredTarget: named(live.target) };
    if (!record) return;
    const { source } = record;
    const status = lastObservation?.status ?? (source.observed === 'withdrawn' ? 'withdrawn' : 'stale');
    const note = status === 'verified-saved' ? 'Observed exact saved source' :
      status === 'withdrawn' ? 'Absent in the last verified saved image' :
      status === 'unavailable' ? 'Source was unavailable on explicit refresh' : 'Last saved observation, current location unverified';
    return { document: source.document, property: source.property, scope: source.key,
      status, observation: note,
      ...(source.authoredEntity && { authoredTarget: named(cabinetKnowledgeTarget(cabinet, 'entities', source.authoredEntity)) }) };
  }
  function graphMark(id) { return { cabinet, namespace: markNamespace, id }; }
  function readPage(index) {
    if (!selectedGraphTarget || busy || scope.aborted) return;
    const target = selectedGraphTarget.target, queryMode = mode, after = cursors[index];
    const version = ++selection;
    inverseStatus = 'Reading enrolled annotations.';
    changed();
    return read(async signal => {
      if (target.cabinet !== await identity(signal)) throw Error('Select a record in this Cabinet.');
      return readMark({ kind: 'inverse', mode: queryMode, target, limit: 12,
        ...(after && { after, revision: pageReceipt?.revision }) }, signal);
    }, result => {
      if (version !== selection) return;
      pageReceipt = result;
      cursors.length = index + 1;
      if (result.next) cursors.push(result.next);
      const rows = result.rows.map(row => ({ target: graphMark(row.id),
        label: row.label + ' · ' + row.id, status: row.observed === 'withdrawn' ? 'withdrawn' : 'stale' }));
      inverseStatus = result.status === 'stale' ? 'Graph changed. Run the inverse query again.' :
        rows.length ? 'Enrolled marks only' : 'No enrolled marks match.';
      page = { rows, status: inverseStatus, hasNext: !!result.next, hasPrevious: index > 0 };
      pageIndex = index;
      changed();
    }, error => { if (!scope.aborted) { inverseStatus = error.message; changed(); } });
  }
  let pageIndex = 0;
  function resetPage() {
    ++selection;
    cursors = [undefined]; pageIndex = 0;
    pageReceipt = undefined;
    page = emptyPage();
    inverseStatus = 'Enrolled marks only';
  }
  function selectInverseTarget(target) { selectedGraphTarget = target; resetPage(); changed(); }

  /** Keep the exact immutable operation before dispatch. A late acknowledgement
   * may establish an outcome while the panel is gone; the next acquisition can
   * recover it without rereading a physical source. */
  async function submit(change) {
    if (!writer || !cabinet || busy || scope.aborted) return;
    if (change) {
      if (pending) return;
      pending = { change: Object.freeze(structuredClone(change)), origin: writer.captureOrigin() };
      recovery.set(cabinet, pending);
    }
    if (!pending) return;
    const held = pending, version = selection, address = selectedAddress;
    busy = true;
    panelStatus = 'Awaiting the Graph writer.';
    changed();
    try {
      const result = await writer.write(held.change, held.origin);
      if (scope.aborted) return;
      if (recovery.get(cabinet) === held) recovery.delete(cabinet);
      pending = undefined;
      if (version !== selection) return;
      draft = undefined;
      const markId = held.change.kind === 'enrol' ? result.id : held.change.markId;
      await read(signal => readMark({ kind: 'record', id: markId }, signal), value => {
        if (version !== selection || selectedAddress !== address) return;
        useRecord(value);
        panelStatus = held.change.kind === 'enrol' ? 'Annotation enrolled.' : 'Enrichment committed.';
      });
    } catch (error) {
      if (scope.aborted) return;
      if (error.code !== 'uncertain') {
        if (recovery.get(cabinet) === held) recovery.delete(cabinet);
        pending = undefined;
      }
      panelStatus = error.code === 'uncertain' ? 'Outcome unconfirmed. Retry the unchanged request.' : error.message;
    } finally { busy = false; if (!scope.aborted) changed(); }
  }
  function changeDraft(fields) {
    if (!draft || busy || pending || scope.aborted) return;
    Object.assign(draft, fields);
    changed();
  }
  const editable = () => !!writer && !busy && !pending && !scope.aborted;
  const canAdd = () => !!record && editable();
  const canCommit = () => canAdd() && !!draft?.selected && !!draft.role.trim();
  const canWithdraw = () => canAdd() && !!draft?.id;
  const controller = {
    observe(receive) { observers.add(receive); return () => observers.delete(receive); },
    selectInverseTarget,
    candidates: () => candidates,
    selectCaptured: property => {
      const candidate = candidates.find(candidate => candidate.property === property);
      if (candidate) return selectLive(candidate);
    },
    canLeave: () => !busy && !pending,
    panelStatus: () => panelStatus,
    source: currentSource,
    canCapture: () => !!reader.standoff && !busy && !scope.aborted,
    async capture() {
      if (!controller.canCapture()) return;
      const lending = edition();
      const version = ++selection;
      try {
        const key = await identity(scope);
        if (version !== selection) return;
        candidates = lending?.capture(key) ?? [];
        if (candidates.length === 1) return selectLive(candidates[0]);
        selectedAddress = record = live = lastObservation = draft = undefined;
        panelStatus = candidates.length ? 'Choose the exact overlapping annotation.' : 'Select a native Entity-reference annotation in Ink.';
        changed();
      } catch (error) { showError(error); }
    },
    canEnrol: () => !!live?.binding && !record && editable(),
    enrol() {
      if (!controller.canEnrol()) return;
      const current = liveFromEdition();
      if (!current?.binding || current.binding.token !== live.binding.token || current.binding.key !== live.binding.key) {
        panelStatus = 'Saved source changed. Capture the annotation again.';
        changed();
        return;
      }
      return submit({ kind: 'enrol', operationId: crypto.randomUUID(), binding: current.binding, property: current.property });
    },
    inverseQuery: () => ({ target: selectedGraphTarget, mode, status: inverseStatus }),
    setInverseMode(next) { if (next !== mode && !busy) { mode = next; resetPage(); changed(); } },
    canRunInverse: () => !!selectedGraphTarget && !busy && !scope.aborted,
    runInverse() { resetPage(); return readPage(0); },
    page: () => page,
    inspectMark: selectMark,
    nextPage: () => { if (page.hasNext) return readPage(pageIndex + 1); },
    previousPage: () => { if (page.hasPrevious) return readPage(pageIndex - 1); },
    record: () => record && { target: graphMark(record.id), source: currentSource(),
      associationsComplete: record.associationsComplete,
      associations: record.associations.map(relation => ({ id: relation.id, role: relation.role,
        target: named(cabinetKnowledgeTarget(cabinet, relation.family, relation.targetId), relation.label), canEdit: editable() })) },
    openKnowledge(target) { if (!busy && !scope.aborted) openKnowledge(target); },
    editAssociation(id) {
      const relation = record?.associations.find(row => row.id === id);
      if (!relation || !canAdd()) return;
      draft = { ...emptyDraft(), id, revision: relation.revision, role: relation.role,
        selected: named(cabinetKnowledgeTarget(cabinet, relation.family, relation.targetId), relation.label) };
      changed();
    },
    canRefresh: () => !!record && editable(),
    async refreshSource() {
      if (!controller.canRefresh()) return;
      const id = record.id, version = selection, local = liveFromEdition();
      try {
        const observation = await writer.refresh(id, local?.binding);
        if (version !== selection || scope.aborted) return;
        lastObservation = observation;
        live = liveFromEdition();
        await read(signal => readMark({ kind: 'record', id }, signal), value => {
          if (version !== selection) return;
          useRecord(value);
          panelStatus = observation.message ?? (observation.status === 'withdrawn' ? 'Saved withdrawal verified.' : 'Saved observation refreshed.');
          changed();
        });
      } catch (error) { showError(error); }
    },
    canNavigate: () => !!selectedAddress && !scope.aborted,
    navigateSource() {
      try {
        const lending = edition();
        if (!lending || !liveFromEdition()) throw Error('Open the exact source Document in Ink to navigate its current mark.');
        lending.navigate(selectedAddress, cabinet);
      } catch (error) { showError(error); }
    },
    canAdd,
    newAssociation() { if (canAdd()) { draft = emptyDraft(); changed(); } },
    hasDraft: () => !!draft || !!pending,
    draft: () => ({ ...emptyDraft(), ...draft, editable: editable(), canCancel: !!draft && editable(),
      canSearch: editable() && !!draft?.term.trim() }),
    setRole: role => changeDraft({ role }),
    setTargetTerm: term => changeDraft({ term, selected: undefined, candidates: [] }),
    searchTargets() {
      if (!controller.draft().canSearch) return;
      const editing = draft, term = editing.term.trim();
      return search(async signal => {
        const results = await Promise.all(['entities', 'claims'].map(family => reader.search(family, { term, limit: 8 }, signal)));
        return results.flatMap(result => result.rows).filter(row => row.target?.cabinet === cabinet && !row.deleted)
          .map(row => named(row.target, row.name));
      }, choices => {
        if (draft !== editing || editing.term.trim() !== term) return;
        changeDraft({ candidates: choices, status: choices.length ? 'Choose a qualified target.' : 'No available target matches.' });
      }).catch(showError);
    },
    selectTarget(target) {
      if (!isCabinetKnowledgeTarget(target, target?.family) || target.cabinet !== cabinet) return;
      const selected = draft?.candidates.find(item => item.target.id === target.id && item.target.family === target.family);
      if (selected) changeDraft({ selected });
    },
    canCommit,
    commit() {
      if (canCommit()) return submit({ kind: 'associate', operationId: crypto.randomUUID(), markId: record.id,
        ...(draft.id && { associationId: draft.id }), expected: draft.revision ?? null,
        target: draft.selected.target, role: draft.role.trim() });
    },
    canWithdraw,
    withdraw() {
      if (canWithdraw()) return submit({ kind: 'withdraw', operationId: crypto.randomUUID(), markId: record.id,
        associationId: draft.id, expected: draft.revision });
    },
    canRecover: () => !!pending && !busy && !scope.aborted,
    recover: () => submit(),
    cancel() { if (editable()) { draft = undefined; changed(); } },
  };
  return controller;
}
