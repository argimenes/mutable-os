/** Qualify the production Graph and Document gateways with one disposable
 * Cabinet. The III-B transport seam delays authentic host responses and
 * notice delivery independently. The native index's existing beforeCommit
 * hook holds only the selected publication attempt.
 * Glossary. [Qualified identity](../../../ontology/glossary.md#term-qualified-identity)
 * names one Cabinet/family/GUID. [Witness](../../../ontology/glossary.md#term-witness)
 * records one scoped observation.
 */
import assert from 'node:assert/strict';
import { createHash, randomUUID } from 'node:crypto';
import * as fs from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import { setImmediate as nextTurn, setTimeout as pause } from 'node:timers/promises';
import Database from 'better-sqlite3';
import { newDocument } from '../../../chrysalis-i/application/index.mjs';
import { createApplicationHost } from '../../../chrysalis-i/desktop/host.mts';
import { createLocalIdentity } from '../../../chrysalis-i/host/local-identity.mjs';
import { localFolder } from '../../../chrysalis-i/host/folder.mjs';
import { mediaServices } from '../../../chrysalis-i/media/convert.mjs';
import { createDesktopFileService } from '../../../chrysalis-i/mutable/cabinet-service.mjs';
import { createDocumentGateway, readAssociatedEntities, requireDocumentGateway } from '../../../chrysalis-i/mutable/document-gateway.mts';
import { createGraphGateway, graphRead, graphReconcile, graphWrite } from '../../../chrysalis-i/mutable/graph-gateway.mjs';
import { createResourceService } from '../../../chrysalis-i/mutable/resources.mts';

const home = await fs.mkdtemp(path.join(os.tmpdir(), 'mutable-cache-graph-'));
const cabinet = path.join(home, 'Cabinet');
const nativeReplies = [];
const calls = [], physical = [], logical = [], notices = [], admittedNotices = [], responseGates = [];
const heldNotices = [], subscribers = new Set(), ticketLabels = new Map();
const report = {};
let holdNoticeFor, holdPublication, resources, prepared, host, service, identity, index;
const sha = bytes => createHash('sha256').update(bytes).digest('hex');
const evidence = { evidence: 'observed' };
const qualifyCorrection = process.argv.includes('--delivery-correction');
const markType = 'legacy/entity-reference@1';

/** Keep an authentic completed reply blocked on its original transport interest. */
function holdResponse(id) {
  const entered = Promise.withResolvers(), release = Promise.withResolvers();
  const gate = { id, entered, release, consumed: false };
  responseGates.push(gate);
  return gate;
}

function publishNotice(event) {
  admittedNotices.push(event);
  for (const receive of subscribers) receive(event);
}

/** Seed authored marks in a native fixture before any Document is admitted. */
async function seedDocument(key, refs) {
  const image = newDocument(randomUUID(), 'A small overlapping Document.');
  image.standoff = refs.map((value, n) => ({
    id: 'p' + String(n).padStart(3, '0'), type: markType, value, meta: {},
    segments: [{ id: 's' + n, block: 'text', anchor: { kind: 'range', start: 0, end: 1 } }],
  }));
  const wire = JSON.stringify(image);
  await fs.writeFile(path.join(cabinet, key), wire);
  return { key, owner: image.owner, token: sha(wire) };
}

/** Observe established saved heads through the same read-only SQLite seam
 * used by the Loading witness. No background work is added to the application. */
async function waitForHead(owner, token) {
  const stop = Date.now() + 12000;
  while (Date.now() < stop) {
    if (index.prepare('SELECT generation FROM NativeStandoffSource WHERE document=?').get(owner)?.generation === token) return;
    await pause(25);
  }
  assert.fail('Saved fixture generation did not publish');
}

try {
  await fs.mkdir(path.join(cabinet, '.mutable'), { recursive: true });
  identity = await createLocalIdentity(await localFolder(path.join(home, 'settings')));
  const profile = (await identity.request({ op: 'identity-create', name: 'Witness', actorName: 'Witness' })).profiles.at(-1);
  await identity.request({ op: 'identity-select', profileId: profile.id });
  service = createDesktopFileService([{ kind: 'cabinet', location: cabinet }], event => {
    notices.push(event);
    if (event.id === holdNoticeFor) heldNotices.push(event);
    else publishNotice(event);
  }, {
    async beforeNativeCommit(attempt) {
      if (holdPublication && attempt.key === holdPublication.key) {
        holdPublication.entered.resolve(attempt.token);
        await holdPublication.release.promise;
      }
    },
  });
  const connection = new AbortController();
  const transport = {
    signal: connection.signal,
    supportsCheckedDocumentSources: true,
    observeKnowledge(receive) { subscribers.add(receive); return () => subscribers.delete(receive); },
    async call(op, body, signal) {
      signal?.throwIfAborted();
      calls.push({ op, key: body?.key, role: body?.role, ticket: body?.ticket });
      const result = await service({ op, ...body }, undefined, identity);
      if (op === 'knowledge-acquire') ticketLabels.set(result.ticket, body.role + '-' + (ticketLabels.size + 1));
      if (op === 'read-document-source') nativeReplies.push({
        key: body.key, kind: result.kind, token: result.token,
        previousToken: body.previousToken, bodyBytes: Buffer.byteLength(result.bytes ?? ''),
      });
      if (op === 'knowledge-references') {
        physical.push({ ids: body.ids, ticket: ticketLabels.get(body.ticket),
          rows: result.map(({ id, revision }) => ({ id, revision })) });
        const gate = responseGates.find(g => !g.consumed && body.ids.includes(g.id));
        if (gate) {
          gate.consumed = true;
          gate.entered.resolve(result);
          await gate.release.promise;
        }
      }
      return result;
    },
    storage(root, system) {
      return {
        async read(key) { return (await transport.call(system ? 'system-read' : 'read', { root, key })) ?? undefined; },
        replace(key, expected, bytes) {
          return transport.call(system ? 'system-write' : 'replace', { root, key, expected, bytes });
        },
      };
    },
  };
  resources = createResourceService(transport, mediaServices());
  const documents = createDocumentGateway(resources.participants);
  host = createApplicationHost({ authorityManagedServices: [documents.authorityAdapter] });
  resources.bindHost(host.authenticate);
  const selection = (await service({ op: 'choices' }))[0].id;
  prepared = await resources.prepare(selection, 'open');
  resources.use(prepared);
  host.register(documents);
  host.register(createGraphGateway(transport, () => resources.knowledgeActivation, () => identity.read().participation,
    (grant, role) => role === host.authenticate(grant)?.definition));
  await host.startServices();

  async function consumer(key) {
    let context;
    host.register({ key, title: key, start(ctx) { context = ctx; return {}; } });
    await host.launch(key);
    return context;
  }
  const left = await consumer('left'), right = await consumer('right');
  const reconciler = await consumer('reconciler'), author = await consumer('writer');
  const readerA = left.service(graphRead), peer = right.service(graphRead);
  const readerB = reconciler.service(graphReconcile);
  const writer = author.service(graphWrite).entityWriter;
  const commit = (id, name, expected = null, description) =>
    writer.write('entities', description === undefined ? { id, name } : { id, name, description },
      { operationId: randomUUID(), expected, origin: writer.captureOrigin() });
  const read = (label, reader, targets, signal, policy = evidence) => {
    logical.push({ label, targets: targets.map(target => target.id), policy: policy.evidence });
    return reader.resolveReferences(targets, signal, policy);
  };
  const crossed = await commit(randomUUID(), 'Earlier observation');
  const unrelated = await commit(randomUUID(), 'Unaffected observation');
  // Admit both actual reference cohorts before the relevant update, so neither
  // new ticket admission nor an accepted notice explains the late outcome.
  await read('admit A', readerA, [unrelated.target], undefined, { evidence: 'current' });
  await read('admit B', readerB, [unrelated.target], undefined, { evidence: 'current' });
  const preCross = physical.length, activation = resources.knowledgeActivation.signal;
  const delayed = holdResponse(crossed.target.id);
  const pendingA = read('W2 earlier A', readerA, [crossed.target]).then(
    rows => ({ status: rows[0].status, revision: rows[0].record?.revision }),
    error => ({ status: error.code ?? error.name }));
  const authenticA = (await delayed.entered.promise)[0];
  holdNoticeFor = crossed.target.id;
  const committed = await commit(crossed.target.id, 'Newer observation', authenticA.revision);
  assert.equal(committed.revision, authenticA.revision + 1);
  assert.equal(heldNotices.length, 1);
  const [actualB] = await read('W3 newer B', readerB, [crossed.target]);
  assert.equal(actualB.record.revision, committed.revision);
  assert.equal(physical.length - preCross, 2);
  const beforeRelease = physical.length;
  const [eligibleBefore] = await read('W3 verify newer retained', readerB, [crossed.target]);
  assert.equal(eligibleBefore.record.revision, committed.revision);
  assert.equal(physical.length, beforeRelease);
  const relevantNotice = heldNotices[0];
  assert.equal(admittedNotices.includes(relevantNotice), false);
  delayed.release.resolve();
  const outwardA = await pendingA;
  const deliveredBeforeNotice = !admittedNotices.includes(relevantNotice);
  assert.ok(deliveredBeforeNotice);
  assert.equal(resources.knowledgeActivation.signal, activation);
  assert.ok(!readerA.lifetime.aborted && !readerB.lifetime.aborted);
  const [retained] = await read('W4 verify newest after A', readerA, [crossed.target]);
  const [unaffected] = await read('W4 unrelated peer', readerB, [unrelated.target]);
  assert.equal(retained.record.revision, committed.revision);
  assert.equal(unaffected.record.revision, unrelated.revision);
  assert.equal(physical.length, beforeRelease);
  assert.notEqual(physical[preCross].ticket, physical[preCross + 1].ticket);
  report.crossCohort = { entity: crossed.target, earlier: authenticA.revision, committed: committed.revision,
    acceptedB: actualB.record.revision, outwardA, retained: retained.record.revision,
    unrelated: unaffected.status, noticeSequence: relevantNotice.sequence, deliveredBeforeNotice,
    bothReadersEligible: true, sameActivation: true, physicalReads: physical.slice(preCross),
    disposition: outwardA.status === 'resolved' && outwardA.revision === authenticA.revision
      ? 'confirmed defect' : outwardA.status === 'changed' ||
        (outwardA.status === 'resolved' && outwardA.revision === committed.revision) ? 'satisfied' : 'not established' };
  holdNoticeFor = undefined;
  for (const event of heldNotices.splice(0)) publishNotice(event);

  // Sensitivity control: reversing transport completion at the same row
  // revision must leave both independently eligible observations deliverable.
  const same = await commit(randomUUID(), 'Unchanged revision');
  const beforeSame = physical.length;
  const sameGate = holdResponse(same.target.id);
  const sameA = read('same revision A', readerA, [same.target]);
  const earlierSame = (await sameGate.entered.promise)[0];
  const [laterSame] = await read('same revision B', readerB, [same.target]);
  sameGate.release.resolve();
  const [deliveredSame] = await sameA;
  assert.equal(physical.length - beforeSame, 2);
  assert.deepEqual([earlierSame.revision, laterSame.record.revision, deliveredSame.record.revision],
    [same.revision, same.revision, same.revision]);
  assert.deepEqual([laterSame.status, deliveredSame.status], ['resolved', 'resolved']);
  report.sameRevisionControl = { physicalReads: 2, reversedCompletion: true, revisions: [earlierSame.revision,
    laterSame.record.revision, deliveredSame.record.revision], outward: [laterSame.status, deliveredSame.status] };

  const shared = await commit(randomUUID(), 'Shared target');
  const gap = await commit(randomUUID(), 'Gap target');
  const late = await commit(randomUUID(), 'Late page target');
  const absent = randomUUID();
  index = new Database(path.join(cabinet, '.mutable', 'mutable.db'), { readonly: true });
  const first = await seedDocument('first.ink', Array(101).fill(shared.target.id));
  const second = await seedDocument('second.ink', [shared.target.id, late.target.id, '00000000-0000-0000-0000-000000000000']);
  const noEditorGraph = physical.length;
  const acquire = (context, key, admittedRoute) => requireDocumentGateway(context).acquire({
    grant: context.grant, request: admittedRoute ? { route: admittedRoute } : { key }, present() { assert.fail('Headless association mounted a Document'); },
  });
  const leftClient = await acquire(left, first.key);
  const rightClient = await acquire(right, second.key);
  assert.notEqual(leftClient.lease, rightClient.lease);
  assert.equal(physical.length, noEditorGraph);
  await waitForHead(first.owner, first.token);
  await waitForHead(second.owner, second.token);
  const request = (client, source) => ({ route: client.route, document: client.lease.root, source });
  const savedRequest = request(leftClient, { kind: 'saved', token: first.token });
  const readSaved = (context, spec) => readAssociatedEntities(context, spec);

  const beforeShared = physical.length;
  const joined = holdResponse(shared.target.id);
  const logicalLeft = read('shared miss', readerA, [shared.target]);
  await joined.entered.promise;
  const narrow = new AbortController();
  const cancelled = read('compatible join then withdraw', peer, [shared.target], narrow.signal)
    .then(() => 'delivered', error => error.name);
  const surviving = read('compatible join survives', peer, [shared.target]);
  await nextTurn();
  narrow.abort();
  assert.equal(await cancelled, 'AbortError');
  joined.release.resolve();
  assert.equal((await logicalLeft)[0].status, 'resolved');
  assert.equal((await surviving)[0].status, 'resolved');
  const [sharedHit] = await read('settled shared hit', peer, [shared.target]);
  assert.equal(sharedHit.record.revision, shared.revision);
  assert.equal(physical.length - beforeShared, 1);
  const beforeCanonical = physical.length;
  assert.equal((await read('current bypass', peer, [shared.target], undefined, { evidence: 'current' }))[0].status, 'resolved');
  assert.equal(physical.length - beforeCanonical, 1);
  const negative1 = await readerA.resolveReferences([absent]);
  const negative2 = await readerA.resolveReferences([absent], undefined, evidence);
  assert.deepEqual([negative1[0].status, negative2[0].status], ['missing', 'missing']);

  const assembled = holdResponse(gap.target.id);
  const pendingMixed = read('early hit plus awaited gap', peer, [shared.target, gap.target])
    .then(() => 'delivered', error => error.code);
  await assembled.entered.promise;
  const advanced = await commit(shared.target.id, 'Shared target updated', shared.revision);
  assert.equal(await pendingMixed, 'changed');
  assembled.release.resolve();
  assert.equal((await read('ordinary retry', peer, [shared.target]))[0].record.revision, advanced.revision);

  const savedFirst = await readSaved(left, savedRequest);
  const savedNext = await readSaved(left, { ...savedRequest, cursor: savedFirst.next });
  assert.equal(savedFirst.status, 'current');
  assert.equal(savedFirst.references.length, 99);
  assert.equal(savedFirst.targets.length, 1);
  assert.equal(savedNext.references.length, 2);
  assert.equal(savedNext.next, undefined);
  const liveFirst = await readAssociatedEntities(left, request(leftClient, { kind: 'live' }));
  assert.equal(liveFirst.status, 'current');
  assert.equal(liveFirst.references.length, 100);

  const lease = rightClient.lease;
  const editor = lease.editor(lease.first);
  const beforeNeutral = physical.length;
  editor.dispatch({ kind: 'replace', start: 0, end: 0, text: 'Neutral input. ' }, lease.revision);
  await nextTurn();
  assert.equal(physical.length, beforeNeutral);
  const beforePage = physical.length;
  const later = holdResponse(late.target.id);
  const pendingPage = readAssociatedEntities(right, request(rightClient, { kind: 'live' }));
  await Promise.race([later.entered.promise, pendingPage.then(() => assert.fail('Expected live page Graph wait'))]);
  const authoredLate = lease.semantics.headers(markType).find(header => header.value === late.target.id);
  lease.semantics.dispatch({ kind: 'updateProperty', property: authoredLate.id, value: shared.target.id }, lease.revision);
  later.release.resolve();
  assert.deepEqual(await pendingPage, { status: 'stale' });
  const currentPage = await readAssociatedEntities(right, request(rightClient, { kind: 'live' }));
  const pinnedSpec = request(rightClient, { kind: 'saved', token: second.token });
  const savedBefore = await readSaved(right, pinnedSpec);
  assert.deepEqual(currentPage.targets.map(target => target.id), [shared.target.id]);
  assert.deepEqual(savedBefore.targets.map(target => target.id), [shared.target.id, late.target.id]);
  assert.equal(currentPage.coverage, 'partial');
  assert.equal(savedBefore.coverage, 'partial');

  holdPublication = { key: second.key, entered: Promise.withResolvers(), release: Promise.withResolvers() };
  const beforeSave = physical.length;
  await resources.save(rightClient);
  const token = await Promise.race([holdPublication.entered.promise, pause(12000, undefined, { ref: false }).then(() => assert.fail('Index attempt missing'))]);
  assert.equal((await readSaved(right, pinnedSpec)).status, 'stale');
  assert.equal(physical.length, beforeSave);
  holdPublication.release.resolve();
  await waitForHead(second.owner, token);
  const savedAfter = await readSaved(right, request(rightClient, { kind: 'saved', token }));
  assert.deepEqual(savedAfter.targets.map(target => target.id), [shared.target.id]);

  report.overlap = { documents: [first, second], sharedTarget: shared.target.id,
    sharedColdJoinAndSettledPhysicalReads: 1, sharedLogicalDemands: 4, withdrawnInterest: 'AbortError',
    canonicalBypassPhysicalReads: 1, missing: [negative1[0].status, negative2[0].status],
    earlyHitAndAwaitedGap: 'changed', retryRevision: advanced.revision,
    savedPages: [savedFirst, savedNext].map(page => ({ coverage: page.coverage,
      properties: page.references.length, targets: page.targets.length, continuation: !!page.next })),
    livePage: { properties: liveFirst.references.length, targets: liveFirst.targets.length, continuation: !!liveFirst.next },
    pendingLiveResult: 'stale', physicalReadsAfterStartingLivePages: physical.length - beforePage,
    liveAfterRelink: currentPage.targets.map(target => target.id), pinnedBeforeSave: savedBefore.targets.map(target => target.id),
    liveAndPinnedCoverage: [currentPage.coverage, savedBefore.coverage],
    pendingSavedResult: 'stale', newSavedGeneration: savedAfter.observation,
    foregroundAcquirePhysicalReads: 0, neutralTypingPhysicalReads: 0, savePhysicalReads: 0,
    estimatedObservedSharedCharge: 3 * JSON.stringify(sharedHit.record).length + 256 };
  // Public native SDK lease handles supply identity evidence independently of
  // the browser Loading debugger, whose existing locations observe material work.
  const originalEpoch = leftClient.lease.epoch;
  const originalRoute = leftClient.route;
  const peerClient = await acquire(right, first.key);
  const independentLease = peerClient.lease !== leftClient.lease;
  assert.ok(independentLease);
  assert.equal(peerClient.lease.epoch, originalEpoch);
  leftClient.release(true);
  assert.equal(peerClient.lease.closed, false);
  peerClient.release(true);
  const reopened = await acquire(left, first.key, originalRoute);
  assert.notEqual(reopened.lease.epoch, originalEpoch);
  const proof = nativeReplies.at(-1);
  assert.deepEqual(proof, { key: first.key, kind: 'exact-wire', token: first.token,
    previousToken: first.token, bodyBytes: 0 });
  report.publicNativeLeases = { independentLease, sharedEpoch: true, releasingOnePreservedPeer: true,
    originalEpoch, reopenedEpoch: reopened.lease.epoch, proof };
  reopened.release(true);
  rightClient.release(true);

  if (qualifyCorrection) {
    // Prepare ordinary byte pressure before holding any notice. No mutation
    // during pressure can create a notice gap or invalidate the target.
    const padding = [];
    for (let i = 0; i < 24; i++)
      padding.push((await commit(randomUUID(), 'Pressure ' + i, null, 'x'.repeat(30000))).target);
    const subject = await commit(randomUUID(), 'Eviction subject');
    const baseReads = physical.length;
    const baseNotices = admittedNotices.length;
    const missA = holdResponse(subject.target.id);
    const oldPending = read('eviction older A', readerA, [subject.target]).then(
      rows => ({ status: rows[0].status, revision: rows[0].record?.revision }),
      error => ({ status: error.code ?? error.name }));
    const [original] = await missA.entered.promise;
    holdNoticeFor = subject.target.id;
    const next = await commit(subject.target.id, 'Eviction newer observation', original.revision);
    const [newer] = await read('eviction newer B', readerB, [subject.target]);
    assert.equal(newer.record.revision, original.revision + 1);
    assert.equal(newer.record.revision, next.revision);
    const [cached] = await read('eviction verify initially retained', readerB, [subject.target]);
    assert.equal(cached.record.revision, next.revision);
    assert.equal(physical.length - baseReads, 2);

    const admitted = await read('eviction ordinary byte pressure', readerB, padding);
    assert.ok(admitted.every(row => row.status === 'resolved'));
    const estimatedCharge = admitted.reduce((sum, row) => sum + 3 * JSON.stringify(row.record).length + 256, 0);
    assert.ok(estimatedCharge > 2 * 1024 * 1024);
    assert.equal(physical.length - baseReads, 3);
    const evictionProof = holdResponse(subject.target.id);
    const probeInterest = new AbortController();
    const probe = read('eviction observed lookup must miss', readerB, [subject.target], probeInterest.signal)
      .then(rows => ({ status: rows[0].status }), error => ({ status: error.name === 'AbortError' ? error.name : error.code ?? error.name }));
    const [readAfterPressure] = await Promise.race([evictionProof.entered.promise,
      probe.then(outcome => assert.fail('Lookup settled before authentic eviction proof: ' + outcome.status))]);
    assert.equal(readAfterPressure.revision, next.revision);
    assert.equal(physical.length - baseReads, 4);

    missA.release.resolve();
    const outward = await oldPending;
    assert.equal(physical.length - baseReads, 4);
    assert.equal(admittedNotices.length, baseNotices);
    assert.equal(heldNotices.length, 1);
    assert.equal(resources.knowledgeActivation.signal, activation);
    assert.ok(!readerA.lifetime.aborted && !readerB.lifetime.aborted);
    probeInterest.abort();
    assert.equal((await probe).status, 'AbortError');
    evictionProof.release.resolve();
    report.eviction = {
      originalRevision: original.revision, newerRevision: next.revision, outward,
      pressureRows: admitted.length, estimatedCharge, evictionProvedByPhysicalMiss: true,
      physicalReads: physical.slice(baseReads), additionalReadsAtDelivery: 0,
      relevantNoticeHeld: true, sameActivation: true, bothReadersEligible: true,
    };
    holdNoticeFor = undefined;
    for (const event of heldNotices.splice(0)) publishNotice(event);
  }

  report.logicalControls = logical;
  report.physical = physical;
  report.ticketRoles = calls.filter(call => call.op === 'knowledge-acquire').map(call => call.role);
  console.log(JSON.stringify(report, null, 2));
  if (qualifyCorrection) {
    assert.deepEqual(report.crossCohort.outwardA, { status: 'changed' }, 'Retained N+1 must fence A');
    assert.deepEqual(report.eviction.outward, { status: 'changed' }, 'Evicted N+1 must still fence A');
  }
} finally {
  for (const gate of responseGates) gate.release.resolve();
  holdPublication?.release.resolve();
  index?.close();
  await host?.shutdown();
  await resources?.release(prepared);
  service?.releaseSession();
  identity?.close();
  await fs.rm(home, { recursive: true, force: true });
}
