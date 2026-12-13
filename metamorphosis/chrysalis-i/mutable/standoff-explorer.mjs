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
  const currentRefresh = latestQuery(scope);
  const currentInverse = latestQuery(scope);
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
  /** This presentation turn owns publication for the selected mark. An explicit
   * mutation takes a new turn so an earlier detail read cannot hide its result. */
  let selection = 0;
  let cabinet, live, record, selectedAddress, lastObservation, selectedGraphTarget;
  let mode = 'authored-target', page = emptyPage();
  /** The current inverse session owns an opaque revision and a keyset cursor
   * per zero-based page. Its first cursor is undefined, including on return.
   * Replacing the session retires every cursor together. */
  let pageSession;
  /** The active capture owns detached rows in Edition order, keyed by qualified source address. */
  let captureChoices = new Map();
  let draft, busy = false, panelStatus = '', inverseStatus = '';
  /** One unsettled logical request for this Cabinet. A newly mounted receiver
   * may look up its receipt but cannot submit the previous receiver's effect. */
  let pending, receiptOnly = false;
  function changed() { for (const receive of observers) receive(); }
  function showError(error) { if (!scope.aborted) { panelStatus = error.message; changed(); } }
  scope.addEventListener('abort', () => {
    replaceCaptureChoices([]); live = record = selectedAddress = lastObservation = draft = undefined;
    pageSession = undefined;
    page = emptyPage();
    panelStatus = 'Reopen CARDex to acquire the current Cabinet.';
    changed();
    observers.clear();
  }, { once: true });

  /** Resolve the pinned reader's durable scope. Re-entry may discover exactly
   * one retained request without reading source bytes or granting a mutation. */
  async function identity(signal) {
    const id = await reader.referenceCabinet(signal);
    signal?.throwIfAborted();
    cabinet = id;
    if (!pending && recovery.has(id)) {
      pending = recovery.get(id);
      receiptOnly = true;
      panelStatus = 'Outcome unconfirmed. Retry the unchanged request.';
      changed();
    }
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
  /** Keep one detached choice per qualified source address while it survives
   * recapture. Each row resolves its current capture at dispatch, so reordering
   * or changing the referent label preserves both handle and exact selection. */
  /* <site id="standoff.retain-capture-choice-rows" contributes="assertion:CardexStandoffConstructivePresentationFidelity"/> */
  function replaceCaptureChoices(captures) {
    const previous = captureChoices;
    captureChoices = new Map(captures.map(capture => {
      const identity = JSON.stringify([cabinet, capture.document, capture.property]);
      const retained = previous.get(identity);
      if (retained) {
        retained.capture = capture;
        return [identity, retained];
      }
      // The row remains stable while its detached capture fields can be replaced.
      const choice = { capture, row: {
        identity,
        label: () => 'Select annotation ' + choice.capture.property + ' · ' + choice.capture.target.id,
        enabled: () => !scope.aborted && !busy && captureChoices.get(identity) === choice,
        select() { if (choice.row.enabled()) return selectLive(choice.capture); },
      } };
      return [identity, choice];
    }));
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
    replaceCaptureChoices([]);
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
  /** Describe the last explicit saved observation alongside any live capture.
   * The excerpt is detached and no display render resolves Ink geometry. */
  function currentSource() {
    if (!selectedAddress) return;
    if (live && !lastObservation) return { ...selectedAddress, scope: 'Exact in the lending Ink Edition at capture',
      status: 'verified-live', observation: live.binding ? 'Acknowledged at capture · Navigation rechecks the mark' : 'Observed at capture · Save before enrolment',
      excerpt: live.excerpt, authoredTarget: named(live.target) };
    if (!record) return;
    const { source } = record;
    const status = lastObservation?.status ?? (source.observed === 'withdrawn' ? 'withdrawn' : 'stale');
    const note = lastObservation?.note ?? (status === 'verified-saved' ? 'Observed exact saved source' :
      status === 'withdrawn' ? 'Absent in the last verified saved image' :
      status === 'unavailable' ? 'Source unavailable · Last verified observation retained' :
      'Last saved observation, current location unverified');
    return { document: source.document, property: source.property, scope: source.key,
      status, observation: note, excerpt: live?.excerpt,
      ...(source.authoredEntity && { authoredTarget: named(cabinetKnowledgeTarget(cabinet, 'entities', source.authoredEntity)) }) };
  }
  function graphMark(id) { return { cabinet, namespace: markNamespace, id }; }

  /** Read a page of the selected query using its session revision, even when
   * returning to the first page without a cursor. Failed reads retain the
   * currently qualified page. A stale response retires the whole session. */
  /* <site id="standoff.read-inverse-page" contributes="assertion:CardexStandoffInverseSessionCoherence"/> */
  function readPage(index) {
    const session = pageSession;
    if (!session || busy || scope.aborted) return;
    const { target, mode, revision, cursors } = session;
    const after = cursors[index];
    function showUnavailable(message) {
      if (pageSession !== session) return;
      inverseStatus = message;
      changed();
    }
    inverseStatus = 'Reading enrolled annotations.';
    changed();
    return readWithinIntent(currentInverse, async signal => {
      if (target.cabinet !== await identity(signal)) throw Error('Select a record in this Cabinet.');
      return readMark({ kind: 'inverse', mode, target, limit: 12,
        ...(after !== undefined && { after }), ...(revision !== undefined && { revision }) }, signal);
    }, result => {
      if (pageSession !== session) return;
      if (result?.status !== 'stale' && (result?.status !== 'available' || result.revision === undefined))
        return showUnavailable('Enrolled annotations unavailable.');
      if (result.status === 'stale' || (revision !== undefined && result.revision !== revision)) {
        clearInverseSession('Graph changed. Run the inverse query again.');
      } else {
        session.revision = result.revision;
        session.index = index;
        cursors.length = index + 1;
        if (result.next) cursors.push(result.next);
        const rows = result.rows.map(row => ({ target: graphMark(row.id),
          label: row.label + ' · ' + row.id, status: row.observed === 'withdrawn' ? 'withdrawn' : 'stale' }));
        inverseStatus = rows.length ? 'Enrolled marks only' : 'No enrolled marks match.';
        page = { rows, status: inverseStatus, hasNext: !!result.next, hasPrevious: index > 0 };
      }
      changed();
    }, error => showUnavailable('Enrolled annotations unavailable · ' + error.message));
  }

  /** Clear revision, rows and navigation together, retaining the query criteria. */
  function clearInverseSession(status = 'Enrolled marks only') {
    pageSession = undefined;
    page = emptyPage();
    inverseStatus = status;
  }
  function selectInverseTarget(target) { selectedGraphTarget = target; clearInverseSession(); changed(); }

  /** Retain the exact request and origin before dispatch. Only a still-eligible
   * receiver may consume its acknowledgement or publish the subsequent detail. */
  /* <site id="standoff.retain-writer-outcome" contributes="assertion:CardexStandoffActivationAndReceiptContinuity"/> */
  async function submit(change) {
    if (!writer || !cabinet || busy || scope.aborted) return;
    const recovering = !change;
    if (change) {
      if (pending) return;
      const image = structuredClone(change);
      if (image.kind === 'enrol') Object.freeze(image.binding);
      if (image.kind === 'associate') Object.freeze(image.target);
      pending = Object.freeze({ change: Object.freeze(image), origin: writer.captureOrigin() });
      receiptOnly = false;
      recovery.set(cabinet, pending);
    }
    if (!pending) return;
    const held = pending, version = ++selection, address = selectedAddress;
    function clearPending() {
      if (recovery.get(cabinet) === held) recovery.delete(cabinet);
      pending = undefined;
      receiptOnly = false;
    }
    busy = true;
    panelStatus = 'Awaiting the Graph writer.';
    changed();
    try {
      const result = await writer.write(held.change, held.origin, receiptOnly);
      if (scope.aborted) return;
      clearPending();
      if (version !== selection) return;
      draft = undefined;
      const acknowledgement = recovering ? 'Original Standoff outcome confirmed.' :
        held.change.kind === 'enrol' ? 'Annotation enrolled.' : 'Enrichment committed.';
      panelStatus = acknowledgement;
      const markId = held.change.kind === 'enrol' ? result.id : held.change.markId;
      await read(signal => readMark({ kind: 'record', id: markId }, signal), value => {
        if (version === selection && selectedAddress === address) useRecord(value);
      }, error => { panelStatus = acknowledgement + ' · ' + error.message; });
    } catch (error) {
      if (scope.aborted) return;
      if (error.code === 'not-committed' || (!recovering && error.code !== 'uncertain')) clearPending();
      panelStatus = error.code === 'uncertain' ? 'Outcome unconfirmed. Retry the unchanged request.' :
        pending ? 'Outcome unconfirmed. ' + error.message : error.message;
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
    /** Explicit tab or inverse-inquiry entry discovers recovery under this acquisition. */
    enter() { return identity(scope).catch(showError); },
    hasMultipleCaptureChoices: () => captureChoices.size > 1,
    captureChoiceRows: () => Array.from(captureChoices.values(), choice => choice.row),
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
        const selected = lending?.capture(key) ?? [];
        replaceCaptureChoices(selected);
        if (selected.length === 1) return selectLive(selected[0]);
        selectedAddress = record = live = lastObservation = draft = undefined;
        panelStatus = selected.length ? 'Choose the exact overlapping annotation.' : 'Select a native Entity-reference annotation in Ink.';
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
    setInverseMode(next) { if (next !== mode && !busy) { mode = next; clearInverseSession(); changed(); } },
    canRunInverse: () => !!selectedGraphTarget && !busy && !scope.aborted,
    /** Start a new first page with no prior revision or cursor history. */
    runInverse() {
      if (!controller.canRunInverse()) return;
      clearInverseSession();
      pageSession = { target: selectedGraphTarget.target, mode, revision: undefined, index: 0, cursors: [undefined] };
      return readPage(0);
    },
    page: () => page,
    inspectMark: selectMark,
    nextPage: () => { if (page.hasNext) return readPage(pageSession.index + 1); },
    previousPage: () => { if (page.hasPrevious) return readPage(pageSession.index - 1); },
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
    /** Admit one refresh and its dependent detail read as a single latest intent.
     * The host can finish an older explicit verification. Only the eligible
     * intent may settle the presentation, including a refusal from either read. */
    /* <site id="standoff.refresh-observation-intent" contributes="assertion:CardexStandoffObservationIntentCoherence"/> */
    refreshSource() {
      if (!controller.canRefresh()) return;
      const id = record.id, version = selection, local = liveFromEdition();
      panelStatus = 'Verifying saved source.';
      changed();
      return readWithinIntent(currentRefresh, async signal => {
        const observation = await writer.refresh(id, local?.binding);
        signal.throwIfAborted();
        if (version !== selection) return;
        const updated = await readMark({ kind: 'record', id }, signal);
        if (!updated) throw Error('Enrolled annotation details are unavailable.');
        return { observation, updated };
      }, reply => {
        if (!reply || version !== selection) return;
        const { observation, updated } = reply;
        useRecord(updated);
        lastObservation = observation;
        panelStatus = observation.message ?? (observation.status === 'withdrawn' ? 'Saved withdrawal verified.' :
          observation.status === 'unavailable' ? 'Saved source unavailable.' : 'Saved observation refreshed.');
        changed();
      }, error => {
        if (version !== selection) return;
        lastObservation = { status: 'stale', note: 'Refresh unconfirmed · Last verified observation retained' };
        showError(error);
      });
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
    canRecover: () => !!writer && !!pending && !busy && !scope.aborted,
    recover: () => submit(),
    cancel() { if (editable()) { draft = undefined; changed(); } },
  };
  return controller;
}
