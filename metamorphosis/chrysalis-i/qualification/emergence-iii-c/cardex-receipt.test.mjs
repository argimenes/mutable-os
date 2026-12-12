/** Qualify the shipped CARDex presenter against the real Cabinet service.
 * The presenter runs in a DOM and the service writes to a disposable SQLite
 * Cabinet. The bridge deliberately withholds the first real receipt.
 *
 * Glossary. [Commit](../../../ontology/glossary.md#term-commit) — the canonical
 * transaction that establishes a record and its corresponding receipt.
 */
import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';
import { mkdir, mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { test } from 'node:test';
import Database from 'better-sqlite3';
import { JSDOM } from 'jsdom';
import { localFolder } from '../../host/folder.mjs';
import { createLocalIdentity } from '../../host/local-identity.mjs';
import { createDesktopFileService } from '../../mutable/cabinet-service.mjs';
import { createCabinetKnowledgeAccess } from '../../mutable/persistent-knowledge.mjs';
import { mountCardex } from '../../mutable/cardex.mjs';

/** Wait through the real asynchronous presentation turn or fail on the
 * missing DOM observation. This observes results and controls no admission. */
async function waitForPresentation(observe) {
  for (let turn = 0; turn < 100; turn++) {
    const result = observe();
    if (result) return result;
    await new Promise(resolve => setImmediate(resolve));
  }
  assert.fail('Expected CARDex presentation did not arrive');
}

test('VerticalAttribution.RecoverAcrossParticipation renders current Entity after an older receipt', async t => {
  const temp = await mkdtemp(path.join(tmpdir(), 'mutable-cardex-receipt-'));
  const cabinet = path.join(temp, 'cabinet');
  await mkdir(path.join(cabinet, '.mutable'), { recursive: true });
  const identity = await createLocalIdentity(await localFolder(path.join(temp, 'settings')));
  const makeProfile = async name => (await identity.request({ op: 'identity-create', name, actorName: name })).profiles.at(-1);
  const actorA = await makeProfile('A');
  const actorB = await makeProfile('B');
  const select = profile => identity.request({ op: 'identity-select', profileId: profile.id });
  await select(actorA);

  const dom = new JSDOM('<body><main></main></body>');
  globalThis.document = dom.window.document;
  globalThis.Option = dom.window.Option;
  const lifetime = new AbortController();
  const observers = new Set();
  const notices = [];
  const files = createDesktopFileService([{ kind: 'cabinet', location: cabinet }], notice => {
    notices.push(notice);
    for (const observe of observers) observe(notice);
  });
  t.after(async () => {
    lifetime.abort();
    files.releaseSession();
    identity.close();
    delete globalThis.document;
    delete globalThis.Option;
    dom.window.close();
    await rm(temp, { recursive: true, force: true });
  });
  const request = (op, body) => files({ op, ...body }, undefined, identity);
  const [{ id: choice }] = await request('choices');
  const { id: root } = await request('activate', { choice, mode: 'open' });
  const activation = { root, signal: lifetime.signal };
  let withheld;
  let recovered;
  const access = createCabinetKnowledgeAccess({
    signal: lifetime.signal,
    observeKnowledge(observe) { observers.add(observe); return () => observers.delete(observe); },
    async call(op, body) {
      const result = await request(op, body);
      if (op === 'knowledge-write') {
        if (!withheld) {
          withheld = { body, result };
          throw Object.assign(Error('Acknowledgement lost'), { code: 'uncertain' });
        }
        recovered = result;
      }
      return result;
    },
  }, () => activation, () => identity.read().participation);
  const panel = document.querySelector('main');
  mountCardex(panel, access(lifetime.signal, 'writer'), lifetime.signal);
  const button = label => [...panel.querySelectorAll('button')].find(node => node.textContent === label);
  const nameField = () => panel.querySelector('.record-form input');
  const status = () => panel.querySelector('p[role=status]')?.textContent;
  await waitForPresentation(() => !button('New record').disabled);
  button('New record').click();
  await waitForPresentation(nameField);
  nameField().value = 'Original';
  button('Apply changes').click();
  await waitForPresentation(() => button('Retry submitted operation'));
  assert.equal(status(), 'Acknowledgement lost');
  assert.equal(withheld.result.attribution.createdByActorGuid, actorA.actor.id);

  const selected = await select(actorB);
  const reader = await request('knowledge-acquire', { root, role: 'reader' });
  const retired = await request('knowledge-acquire', { root, role: 'writer' });
  await request('knowledge-release', { root, ticket: retired.ticket });
  const replay = { ...withheld.body, participation: selected.participation };
  await assert.rejects(request('knowledge-write', { ...replay, ticket: reader.ticket }), /writer capability/);
  await assert.rejects(request('knowledge-write', { ...replay, ticket: retired.ticket }), /capability retired/);
  await assert.rejects(request('knowledge-write', {
    ...replay, change: { ...replay.change, fields: { name: 'Substituted' } },
  }), /differs from original/);
  await assert.rejects(request('knowledge-write', {
    ...replay, change: { ...replay.change, expected: 0 },
  }), /differs from original/);
  await assert.rejects(request('knowledge-write', {
    ...replay, change: { ...replay.change, actorGuid: actorB.actor.id },
  }), /Actor attribution belongs/);
  const refused = { id: randomUUID(), operationId: randomUUID(), expected: null, fields: { name: 'Retired intent' } };
  await assert.rejects(request('knowledge-write', { ...replay, change: refused }), /Original participation retired/);
  // A favourable notice hints at a record; it supplies neither a mutation
  // ticket nor a committed receipt. The actual host notice list remains separate.
  for (const observe of observers)
    observe({ root, kind: 'entities', id: refused.id, sequence: 1, target: { ...withheld.result.target, id: refused.id } });
  const independent = await request('knowledge-acquire', { root, role: 'writer' });
  const later = await request('knowledge-write', {
    root, ticket: independent.ticket, participation: selected.participation,
    change: { id: withheld.result.id, operationId: randomUUID(), expected: withheld.result.revision, fields: { name: 'Later revision' } },
  });
  assert.equal(later.attribution.lastUpdatedByActorGuid, actorB.actor.id);
  const peer = await request('knowledge-inspect', { root, ticket: reader.ticket, kind: 'entities', recordId: later.id });
  assert.equal(peer.record.name, 'Later revision');
  assert.equal(notices.length, 2);
  button('Retry submitted operation').click();
  await waitForPresentation(() => recovered && !button('Retry submitted operation') && nameField());
  assert.deepEqual(recovered, withheld.result);

  const current = new Database(path.join(cabinet, '.mutable', 'mutable.db'), { readonly: true });
  const audit = new Database(path.join(cabinet, '.mutable', 'audit.db'), { readonly: true });
  try {
    const row = current.prepare('SELECT name,revision FROM Entity WHERE guid=?').get(later.id);
    const receipt = audit.prepare('SELECT actorGuid,attributes FROM AuditMutation WHERE guid=?').get(withheld.body.change.operationId);
    const events = audit.prepare("SELECT count(*) FROM AuditEvent WHERE mutationGuid=? AND recordType='Entity'").pluck();
    assert.equal(receipt.actorGuid, actorA.actor.id);
    assert.equal(current.prepare('SELECT name FROM Entity WHERE guid=?').get(refused.id), undefined);
    assert.equal(audit.prepare('SELECT guid FROM AuditMutation WHERE guid=?').get(refused.operationId), undefined);
    assert.equal(JSON.parse(receipt.attributes).receipt.result.entity.name, 'Original');
    assert.equal(events.get(withheld.body.change.operationId), 1);
    assert.equal(notices.length, 2);
    assert.equal(row.revision, later.revision);
    assert.equal(nameField().value, row.name, 'The historical receipt must not reopen the earlier record revision');
    const supersededRoot = { id: randomUUID(), operationId: randomUUID(), expected: null, fields: { name: 'Retired root' } };
    await request('release-root', { root });
    await assert.rejects(request('knowledge-write', {
      root, ticket: independent.ticket, participation: selected.participation, change: supersededRoot,
    }), /grant|root|binding|capability/i);
    assert.equal(current.prepare('SELECT name FROM Entity WHERE guid=?').get(supersededRoot.id), undefined);
    assert.equal(audit.prepare('SELECT guid FROM AuditMutation WHERE guid=?').get(supersededRoot.operationId), undefined);
    assert.equal(notices.length, 2);
  } finally {
    current.close();
    audit.close();
  }
});
