# Verbatim semantic inspection

All source excerpts below are from candidate executable `3b39867ee791b0d1dacb40e958a088c0563c4a3a`. Links locate the exact first line. The code blocks preserve repository text. Each accompanying paragraph describes its decision site, with behavioural evidence recorded separately in the [scenario ledger](scenarios.md).

## CARDex activation and recovered entry

CardexStandoffActivationAndReceiptContinuity · CardexStandoffInstrumentBoundary. A tab and an inverse entry each mount a scoped receiver and explicitly check the durable Cabinet. An occurrence can release the renderer independently. [Candidate source, line 57](https://github.com/argimenes/mutable-os/blob/3b39867ee791b0d1dacb40e958a088c0563c4a3a/metamorphosis/chrysalis-i/mutable/cardex.mjs#L57)

```js
  /** Open the scoped consumer and check recovery for its pinned Cabinet. */
  function exploreStandoff(start) {
    if (!service.editionStandoff || !reader.standoff || !mayNavigate()) return;
    closeStandoff();
    claimDraft?.close();
    claimDraft = undefined;
    kind = 'standoff';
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
```

## CARDex retirement policy

CardexStandoffActivationAndReceiptContinuity. The host shutdown path used by Workspace retirement can leave the already retained Standoff request with the definition. The ordinary window-close and tab-navigation guards remain in force. The host uses the same reason for full shutdown. [Candidate source, line 445](https://github.com/argimenes/mutable-os/blob/3b39867ee791b0d1dacb40e958a088c0563c4a3a/metamorphosis/chrysalis-i/mutable/cardex.mjs#L445)

```js
    // Workspace retirement uses the host shutdown reason. Standoff has already
    // retained the immutable request by Cabinet. Ordinary close and navigation
    // still leave the recovery command in reach, and other drafts keep their guards.
    canClose: (_closing, reason) => mayNavigate(reason === 'shutdown'),
```

## Durable scope discovery

CardexStandoffActivationAndReceiptContinuity. The key is the durable Cabinet ID obtained through the pinned reader. A pending request from a previous receiver is eligible for receipt lookup only. [Candidate source, line 61](https://github.com/argimenes/mutable-os/blob/3b39867ee791b0d1dacb40e958a088c0563c4a3a/metamorphosis/chrysalis-i/mutable/standoff-explorer.mjs#L61)

```js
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
```

## Retained writer request and successor acknowledgement

anchor:standoff.retain-writer-outcome · CardexStandoffActivationAndReceiptContinuity · CardexStandoffEnrichmentAuthority. The request is detached and frozen before I/O. The retired receiver cannot consume the recovery entry or publish; a fresh receiver keeps uncertainty until an admitted outcome or definite absence. [Candidate source, line 209](https://github.com/argimenes/mutable-os/blob/3b39867ee791b0d1dacb40e958a088c0563c4a3a/metamorphosis/chrysalis-i/mutable/standoff-explorer.mjs#L209)

```js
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
```

## Pinned writer dispatch

CardexStandoffActivationAndReceiptContinuity · ContinuousKnowledgeCapabilityEligibility. The outgoing write uses the exact acquired Cabinet ticket. Current participation and original origin are separate. The receipt-only delivery option does not bypass capability admission. [Candidate source, line 199](https://github.com/argimenes/mutable-os/blob/3b39867ee791b0d1dacb40e958a088c0563c4a3a/metamorphosis/chrysalis-i/mutable/persistent-knowledge.mjs#L199)

```js
    if (role === 'standoff-writer') return {
      lifetime: owner,
      captureOrigin: readParticipation,
      /** Forward a Standoff request under a fresh ticket when needed. Receipt
       * lookup for a retired receiver cannot admit a new canonical effect. */
      async write(change, origin, receiptOnly = false) {
        const participation = readParticipation();
        const { cabinet } = await acquireTicket();
        return invoke('knowledge-standoff-write', { cabinet, change, participation, origin: origin ?? participation,
          ...(receiptOnly && { receiptOnly: true }) });
      },
      async refresh(markId, binding) {
        const { cabinet } = await acquireTicket();
        return invoke('knowledge-standoff-refresh', { cabinet, markId, binding });
      },
    };
```

## Lost acknowledgement classification

CardexStandoffActivationAndReceiptContinuity · KnowledgeWriteOutcome. An unreadable Standoff write acknowledgement is uncertain. A decoded native refusal is handled by the ordinary response path. [Candidate source, line 75](https://github.com/argimenes/mutable-os/blob/3b39867ee791b0d1dacb40e958a088c0563c4a3a/metamorphosis/chrysalis-i/mutable/transport.mjs#L75)

```js
      if (['knowledge-write', 'knowledge-confirm-reference', 'knowledge-commit-claim', 'knowledge-standoff-write'].includes(op) &&
          response?.status !== 403)
        throw Object.assign(Error('Knowledge acknowledgement lost. Retry the same unchanged operation.', { cause }), {
          code: 'uncertain',
        });
```

## Native ingress and source staging

CardexStandoffActivationAndReceiptContinuity · CardexStandoffObservationIntentCoherence. The writer ticket and active Cabinet gate explicit operation and refresh. After asynchronous source staging the service checks eligibility again. Receipt-only recovery skips staging even for enrolment. [Candidate source, line 137](https://github.com/argimenes/mutable-os/blob/3b39867ee791b0d1dacb40e958a088c0563c4a3a/metamorphosis/chrysalis-i/mutable/cabinet-service.mjs#L137)

```js
    if (op === 'knowledge-standoff-read' || op === 'knowledge-standoff-write' || op === 'knowledge-standoff-refresh') {
      if (cabinet !== root.knowledge.cabinet) throw Error('Choose the active Cabinet');
      if (op === 'knowledge-standoff-read') return root.knowledge.readStandoff(query);
      if (root.knowledgeTickets.get(ticket) !== 'standoff-writer') throw Error('Standoff writer capability required');
      const { observeCardexSavedMark } = await import('../host/cardex-standoff.mjs');
      const inputs = { folder: root.folder, activation: id, cabinet };
      if (op === 'knowledge-standoff-refresh') {
        const mark = root.knowledge.readStandoff({ kind: 'record', id: request.markId });
        if (!mark) throw Error('Enrolled Standoff source unavailable');
        let observation;
        try {
          observation = await observeCardexSavedMark({ ...inputs, binding: request.binding,
            known: mark.source, property: mark.source.property });
        } catch (error) {
          eligible();
          return { status: 'unavailable', message: error.message };
        }
        root.knowledge.refreshStandoff(mark.id, observation, eligible);
        return { status: observation.status };
      }
      if (!change || Object.hasOwn(change, 'actorGuid')) throw Error('Supply an attributed Standoff command');
      const participation = identity?.captureWrite(request.participation, request.origin);
      const staged = { receiptOnly: request.receiptOnly === true };
      if (change.kind === 'enrol' && !staged.receiptOnly) {
        if (!change.binding) throw Error('Select the acknowledged saved source');
        try {
          staged.observation = await observeCardexSavedMark({ ...inputs, binding: change.binding, property: change.property });
        } catch (error) { staged.error = error; }
      }
      try {
        // The source read may have yielded to Cabinet or writer retirement.
        // Refuse before touching a released store and recheck inside the ledger.
        eligible();
        const result = root.knowledge.commitStandoff(change, eligible, participation, staged);
        if (!staged.receiptOnly) recoverKnowledgeAudit(root.knowledge);
        return result;
      } catch (error) {
        if (/^SQLITE_(IOERR|FULL|CORRUPT|CANTOPEN)/.test(error.code ?? ''))
          throw Object.assign(Error('Standoff commitment could not be confirmed'), { code: 'uncertain', cause: error });
        throw error;
      }
    }
```

## Established commitment and native admission

anchor:standoff.qualify-writer-receipt · CardexStandoffActivationAndReceiptContinuity · CardexStandoffObservationIntentCoherence. Break at operationOutcome to distinguish absence and uncertainty. The original Actor and logical request reach canonical replay. Fresh enrolment verifies the staged saved generation and fresh participation inside the canonical boundary. [Candidate source, line 228](https://github.com/argimenes/mutable-os/blob/3b39867ee791b0d1dacb40e958a088c0563c4a3a/metamorphosis/chrysalis-i/host/cabinet-knowledge.mjs#L228)

```js
      /** Reuse the canonical ledger and declared participation. A retry checks
       * the original request and does not require the earlier file to survive. */
      /* <site id="standoff.qualify-writer-receipt" contributes="assertion:CardexStandoffActivationAndReceiptContinuity"/> */
      commitStandoff(change, eligible, participation, staged) {
        verifyCurrentStore();
        const { kind, operationId } = change;
        const prior = foundation.operationOutcome(operationId);
        if (prior.status === 'unavailable') throw authorityError('uncertain', prior.diagnostics.join(' · '));
        const retry = prior.status === 'committed';
        if (staged?.receiptOnly && !retry)
          throw authorityError('not-committed', 'No committed Standoff outcome was found for this request.');
        const actor = retry ? undefined : participation?.actor;
        if (!retry && !actor) throw Error('Select a Profile with a declared Actor before committing.');
        const request = { kind, operationId, actorGuid: retry ? prior.actorGuid : actor.id };
        if (kind === 'enrol') {
          const { document, token } = change.binding ?? {};
          Object.assign(request, { document, property: change.property, savedGeneration: token });
        } else if (kind === 'associate' || kind === 'withdraw') {
          const { markId, associationId, expected } = change;
          Object.assign(request, { markId, associationId, expected });
          if (kind === 'associate') {
            if (!isCabinetKnowledgeTarget(change.target, change.target?.family) || change.target.cabinet !== cabinet)
              throw Error('Choose an exact enrichment target in this Cabinet');
            const { family, id } = change.target;
            Object.assign(request, { target: { family, id }, role: change.role });
          }
        } else throw Error('Unknown Standoff write');
        function check() {
          eligible();
          verifyCurrentStore();
          participation?.check();
          if (retry) return;
          participation.checkOrigin();
          if (kind === 'enrol') {
            if (staged?.error) throw staged.error;
            if (staged?.observation?.status !== 'verified-saved')
              throw Error('The exact saved source mark is unavailable');
            staged.observation.verify();
          }
        }
        return foundation.commitStandoff(request, { check, actor, observation: staged?.observation });
      },
      /** Publish only the explicit saved observation after Cabinet and file
       * admission. This refresh does not alter independently owned Graph data. */
      refreshStandoff(id, observation, eligible) {
        return foundation.refreshStandoff(id, observation, () => {
          eligible();
          verifyCurrentStore();
          observation.verify();
        });
      },
```

## Named saved generation

CardexStandoffObservationIntentCoherence · CardexStandoffWitnessMaintenance. The host compares the exact path, device/inode and file version around decoding and returns the same synchronous verification for installation. [Candidate source, line 23](https://github.com/argimenes/mutable-os/blob/3b39867ee791b0d1dacb40e958a088c0563c4a3a/metamorphosis/chrysalis-i/host/historical-reference-source.mjs#L23)

```js
  const location = await folder.resolve(key);
  const before = fs.lstatSync(location, { bigint: true });
  if (!before.isFile()) throw Error('Expected a saved Document');
  const image = await selectLocalFile(location);
  function verifyCurrentSource() {
    folder.verifyRootAtCommit();
    if (fs.realpathSync(location) !== location ||
        !sameVersion(before, fs.lstatSync(location, { bigint: true })))
      throw Error('Source Document changed. Reopen it and inspect the reference again.');
  }
  verifyCurrentSource();
  if (!observeCurrent && token !== image.token) throw Error('The opened Document differs from the saved source. Reopen it.');
  const decoded = await interpret(image.bytes);
  verifyCurrentSource();
  if (decoded?.owner !== document) throw Error('Saved Document identity or format changed');
  return { key, document, token: image.token, decoded, verifyCurrentSource };
```

## Canonical receipt match and effect admission

CardexStandoffActivationAndReceiptContinuity · GatewayParticipationAuthority. The canonical transaction runs admission and matches the stored original request before it can enter the mutating branch. [Candidate source, line 68](https://github.com/argimenes/mutable-os/blob/3b39867ee791b0d1dacb40e958a088c0563c4a3a/src/knowledge-sqlite/canonical-ledger.mjs#L68)

```js
  mutate(request,perform,check=()=>{},declaredActor){
   const serialized=JSON.stringify(request);if(Buffer.byteLength(serialized)>32768)throw Error('Canonical request budget exceeded');
   const operationId=guid(request.operationId);if(request.actorGuid!=null)guid(request.actorGuid);
   return db.transaction(()=>{
    check();const prior=receipt(operationId);
    if(prior){if(prior.payload.request!==serialized)throw Error('Mutation retry differs from original');return {...prior.payload.result,revision:sqlRevision(db)};}
```

## Conditional refresh and captured evidence

anchor:standoff.refresh-observation-intent · CardexStandoffObservationIntentCoherence. One latest intent owns the explicit verify and dependent read through final publication. The selection turn also fences the status when another command owns the mark. [Candidate source, line 327](https://github.com/argimenes/mutable-os/blob/3b39867ee791b0d1dacb40e958a088c0563c4a3a/metamorphosis/chrysalis-i/mutable/standoff-explorer.mjs#L327)

```js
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
```

## Captured excerpt and saved status

CardexStandoffObservationIntentCoherence · CardexStandoffWitnessMaintenance. The display combines a saved observation or last recorded status with a detached capture. The native Edition has the separate command that revalidates navigation. [Candidate source, line 141](https://github.com/argimenes/mutable-os/blob/3b39867ee791b0d1dacb40e958a088c0563c4a3a/metamorphosis/chrysalis-i/mutable/standoff-explorer.mjs#L141)

```js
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
```

## Native observation installation

anchor:cardex-standoff.refresh-derived-membership · CardexStandoffObservationIntentCoherence · CardexStandoffWitnessMaintenance. The SQLite transaction checks the named generation on both sides of the replaceable witness installation. Enrichment is not in this transaction. [Candidate source, line 164](https://github.com/argimenes/mutable-os/blob/3b39867ee791b0d1dacb40e958a088c0563c4a3a/src/knowledge-sqlite/cardex-standoff.mjs#L164)

```js
/** Install an independently verified saved projection. Refusal leaves the last
 * observation and every independent Graph row intact. */
/* <site id="cardex-standoff.refresh-derived-membership" contributes="assertion:CardexStandoffWitnessMaintenance"/> */
export function refreshCardexStandoff(db, id, source, check) {
  return db.transaction(() => {
    check();
    const mark = markById(db, id);
    if (!mark || mark.documentGuid !== source.document || mark.propertyId !== source.property)
      throw Error('Enrolled Standoff source changed');
    installObservation(db, id, source);
    check();
  }).immediate();
}
```

## Inverse session receipt and cursor history

anchor:standoff.read-inverse-page · CardexStandoffInverseSessionCoherence. Even an undefined first key carries the retained revision. Stale retires the whole session and an unavailable continuation leaves the existing page intact. [Candidate source, line 161](https://github.com/argimenes/mutable-os/blob/3b39867ee791b0d1dacb40e958a088c0563c4a3a/metamorphosis/chrysalis-i/mutable/standoff-explorer.mjs#L161)

```js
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
```

## Bounded native keyset and eligibility revision

anchor:cardex-standoff.read-enrolled-scope · CardexStandoffInverseSessionCoherence · CardexStandoffInverseInquiry. The SQLite read checks a named revision even without a key. Separate indexed predicates bind the two target roles, with one extra row used to determine continuation. [Candidate source, line 41](https://github.com/argimenes/mutable-os/blob/3b39867ee791b0d1dacb40e958a088c0563c4a3a/src/knowledge-sqlite/cardex-standoff.mjs#L41)

```js
    if (request.kind === 'inverse') {
      const { mode, target, after, revision } = request;
      const limit = request.limit ?? 12;
      historicalGuid(target.id);
      if ((mode !== 'authored-target' && mode !== 'enrichment-target') ||
          !['entities', 'claims'].includes(target.family) || !Number.isInteger(limit) || limit < 1 || limit > 32)
        throw Error('Choose an admitted inverse Standoff query');
      if (after !== undefined) guid(after);
      const current = sqlRevision(db);
      if (revision !== undefined && revision !== current)
        return { status: 'stale', coverage: 'enrolled-only', rows: [] };
      const rows = mode === 'authored-target'
        ? target.family === 'claims' ? [] : db.prepare(`
            SELECT markGuid AS id, fileKey AS label, observed FROM CardexStandoffWitness
            WHERE authoredEntityGuid=? AND markGuid>? ORDER BY markGuid LIMIT ?
          `).all(target.id, after ?? '', limit + 1)
        : db.prepare(`
            SELECT selected.markGuid AS id, w.fileKey AS label, w.observed FROM (
              SELECT DISTINCT markGuid FROM CardexStandoffRelation
              WHERE ${target.family === 'claims' ? 'targetClaimGuid' : 'targetEntityGuid'}=? AND markGuid>?
              ORDER BY markGuid LIMIT ?
            ) selected JOIN CardexStandoffWitness w ON w.markGuid=selected.markGuid ORDER BY selected.markGuid
          `).all(target.id, after ?? '', limit + 1);
      const page = rows.slice(0, limit);
      return { status: 'available', coverage: 'enrolled-only', rows: page, revision: current,
        ...(rows.length > limit && { next: page.at(-1).id }) };
    }
```

## Stable exact capture choices

anchor:standoff.retain-capture-choice-rows · CardexStandoffConstructivePresentationFidelity. Cabinet, Document and Property qualify a row identity. A surviving row updates the detached capture, and a retired row cannot select. [Candidate source, line 88](https://github.com/argimenes/mutable-os/blob/3b39867ee791b0d1dacb40e958a088c0563c4a3a/metamorphosis/chrysalis-i/mutable/standoff-explorer.mjs#L88)

```js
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
```

## Constructive condition, iteration and referent command

CardexStandoffConstructivePresentationFidelity. The existing Semantex grammar owns repetition and conditional display. The source card receives the shared exact Knowledge callback. [Candidate source, line 13](https://github.com/argimenes/mutable-os/blob/3b39867ee791b0d1dacb40e958a088c0563c4a3a/metamorphosis/chrysalis-i/experiments/semantex-i/StandoffExplorer.stx#L13)

```xml
      <stx:when test="controller.hasMultipleCaptureChoices">
        <StandoffCaptureChoiceList>
          <stx:each source="controller.captureChoiceRows" as="choice" key="identity">
            <StandoffCaptureChoiceButton stx:bind-label="choice.label" stx:bind-enabled="choice.enabled" stx:bind-onRun="choice.select"/>
          </stx:each>
        </StandoffCaptureChoiceList>
      </stx:when>
      <StandoffSourceCard stx:bind-source="controller.source" stx:bind-onTarget="controller.openKnowledge"/>
```

## Generated presentation adapter

CardexStandoffConstructivePresentationFidelity · CardexStandoffInstrumentBoundary. Solid maps by stable controller handle. The adapter only supplies reactive accessors and lifecycle disposal. [Candidate source, line 22](https://github.com/argimenes/mutable-os/blob/3b39867ee791b0d1dacb40e958a088c0563c4a3a/metamorphosis/chrysalis-i/experiments/semantex-i/standoff-view.tsx#L22)

```tsx
  const stop = render(() => {
    const output: StandoffExplorerController = {
      ...controller,
      hasMultipleCaptureChoices: observe(controller.hasMultipleCaptureChoices),
      // Solid maps by handle identity. Each retained wrapper keeps the label and
      // enabled state reactive when the same exact capture is updated or moved.
      captureChoiceRows: mapArray(observe(controller.captureChoiceRows), choice => ({
        identity: choice.identity, label: observe(choice.label), enabled: observe(choice.enabled), select: choice.select,
      })),
      panelStatus: observe(controller.panelStatus), source: observe(controller.source),
      canCapture: observe(controller.canCapture), canEnrol: observe(controller.canEnrol),
      inverseQuery: observe(controller.inverseQuery), canRunInverse: observe(controller.canRunInverse),
      page: observe(controller.page), record: observe(controller.record), canRefresh: observe(controller.canRefresh),
      canNavigate: observe(controller.canNavigate), canAdd: observe(controller.canAdd), hasDraft: observe(controller.hasDraft),
      draft: observe(controller.draft), canCommit: observe(controller.canCommit),
      canWithdraw: observe(controller.canWithdraw), canRecover: observe(controller.canRecover),
    };
    return <StandoffExplorer controller={output} />;
  }, host);
  return () => { stop(); unobserve(); };
```

## Mounted pre-admission and acknowledgement barrier

CardexStandoffFinal.SwitchBeforeAdmission · CardexStandoffFinal.SwitchAfterCommitBeforeAcknowledgement. This is two distinct test boundaries. Holding before forwarding prevents ingress; Route.fetch returns the actual host acknowledgement before the test decides when to deliver it. [Candidate source, line 140](https://github.com/argimenes/mutable-os/blob/3b39867ee791b0d1dacb40e958a088c0563c4a3a/metamorphosis/chrysalis-i/qualification/cardex-standoff-i/cabinet-receipt-browser.mjs#L140)

```js
  /** Delay only the next native Standoff write at the selected HTTP boundary.
   * Fetch sends the real immutable request and returns the actual host response. */
  async function installWriteBarrier(delivery, waitForRelease = true) {
    const entered = Promise.withResolvers(), release = Promise.withResolvers(), finished = Promise.withResolvers();
    releases.push(release.resolve);
    let wireRequest;
    const routeWrite = async route => {
      const request = route.request().postDataJSON();
      if (wireRequest || request.op !== 'knowledge-standoff-write') return route.fallback();
      wireRequest = route.request();
      try {
        if (delivery === 'pre-admission') {
          entered.resolve(request);
          await release.promise;
        }
        const response = await route.fetch();
        if (delivery !== 'pre-admission') {
          entered.resolve(request);
          if (waitForRelease) await release.promise;
        }
        const value = await response.json();
        if (delivery === 'lost-acknowledgement') await route.abort('connectionreset');
        else await route.fulfill({ response });
        finished.resolve({ status: response.status(), value });
      } catch (error) {
        entered.reject(error);
        finished.reject(error);
      }
    };
    await page.route('**/file', routeWrite);
    return { entered: entered.promise, release: release.resolve,
      async finish() {
        const outcome = await finished.promise;
        await page.unroute('**/file', routeWrite);
        return outcome;
      },
      async replayReceipt() {
        const { 'content-length': _length, ...headers } = await wireRequest.allHeaders();
        const response = await page.request.post(wireRequest.url(), { headers, data: wireRequest.postDataJSON() });
        return { status: response.status(), value: await response.json() };
      },
    };
  }
```

## Held source delivery control

CardexStandoffFinal.OverlappingObservationDelivery. Actual native responses settle in one order and reach the controller in another. The fixture compares the unavailable state after releasing the obsolete successful response. [Candidate source, line 386](https://github.com/argimenes/mutable-os/blob/3b39867ee791b0d1dacb40e958a088c0563c4a3a/metamorphosis/chrysalis-i/test/cardex-standoff.test.mjs#L386)

```js
  const oldSuccess = holdRefresh = holdNextNativeOutcome();
  t.after(oldSuccess.release);
  const first = controller.refreshSource();
  assert.equal((await oldSuccess.entered).result.status, 'verified-saved');
  await fs.rename(stored, parked);
  await controller.refreshSource();
  assert.equal(controller.source().status, 'unavailable');
  const statusUnavailable = controller.panelStatus();
  oldSuccess.release();
  await first;
  assert.equal(controller.source().status, 'unavailable', 'an older successful observation republished');
  assert.equal(controller.panelStatus(), statusUnavailable);
  assert.equal((await f.read(recordQuery)).source.observed, 'verified-saved');
  controller.navigateSource();
  assert.equal(navigations, 1);

  const oldUnavailable = holdRefresh = holdNextNativeOutcome();
  t.after(oldUnavailable.release);
  const second = controller.refreshSource();
  assert.equal((await oldUnavailable.entered).result.status, 'unavailable');
  await fs.rename(parked, stored);
  await controller.refreshSource();
  oldUnavailable.release();
  await second;
  assert.equal(controller.source().status, 'verified-saved', 'an older unavailable observation republished');

  const oldFailure = holdRefresh = holdNextNativeOutcome();
  t.after(oldFailure.release);
  refusedTicket = expiredWriter.ticket;
  const refused = controller.refreshSource();
  assert.match((await oldFailure.entered).error.message, /capability retired/);
  await controller.refreshSource();
  oldFailure.release();
  await refused;
  assert.equal(controller.panelStatus(), 'Saved observation refreshed.');
```

## Stale-page adverse discriminator

CardexStandoffFinal.StalePaginationRetirement. A stale view has no previous or next action. Executing the old command entry points still sends no requests. [Candidate source, line 533](https://github.com/argimenes/mutable-os/blob/3b39867ee791b0d1dacb40e958a088c0563c4a3a/metamorphosis/chrysalis-i/test/cardex-standoff.test.mjs#L533)

```js
  const staleControls = { previous: controller.page().hasPrevious, next: controller.page().hasNext };
  const count = requests.length;
  await controller.previousPage();
  await controller.nextPage();
  t.diagnostic(JSON.stringify({ firstPageReturnRevision, revision, staleControls, requestsAfterStale: requests.slice(count) }));
  assert.deepEqual({ firstPageReturnRevision, staleControls, requestsAfterStale: requests.slice(count) }, {
    firstPageReturnRevision: revision, staleControls: { previous: false, next: false }, requestsAfterStale: [],
  });
```

## Constructive translator quality gates

CardexStandoffFinal.GeneratedOverlapAndReferentParity. Deterministic output and typed negative controls qualify compilation. The actual browser paths qualify the native outcomes separately. [Candidate source, line 92](https://github.com/argimenes/mutable-os/blob/3b39867ee791b0d1dacb40e958a088c0563c4a3a/metamorphosis/chrysalis-i/experiments/semantex-i/compiler.test.py#L92)

```python
    def test_standoff_compiles_exact_capture_choices_and_referent_navigation(self):
        name = 'StandoffExplorer.stx'
        source = (HERE / name).read_text()
        generated, trace = compile_instrument(name, source)
        self.assertEqual((generated, trace), compile_instrument(name, source))
        self.assertIn('<For each={controller.captureChoiceRows()}>', generated)
        self.assertIn('<Show when={controller.hasMultipleCaptureChoices()}>', generated)
        self.assertIn('onTarget={controller.openKnowledge}', generated.split('<StandoffSourceCard', 1)[1].split('/>', 1)[0])
        for valid, invalid, diagnostic in [
            ('key="identity"', 'key="label"', 'identity key'),
            ('choice.label"', 'choice.select"', 'Binding type'),
            ('stx:bind-onTarget="controller.openKnowledge"', 'stx:bind-onTarget="controller.enrol"', 'Binding type'),
        ]:
            with self.subTest(invalid=invalid):
                self.assertIn(valid, source)
                with self.assertRaisesRegex(CompileError, rf'{name}:[0-9]+:[0-9]+: .*{diagnostic}'):
                    compile_instrument(name, source.replace(valid, invalid, 1))
```

## Glossary

- [Semantic inspection](../../../ontology/glossary.md#term-qualification) — verbatim source observations at an identified executable, alongside independently recorded behavioural checks.
- [Revision](../../../ontology/glossary.md#term-revision) — an opaque query or per-record concurrency witness in the boundary that supplies it.
- [Occurrence](../../../ontology/glossary.md#term-occurrence) — one mounted consumer with independently retired presentation state.
