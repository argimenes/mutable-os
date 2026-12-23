/** Exercise actual Cabinet grants, canonical receipts and recorded Entity membership.
 *
 * Glossary
 * [Cabinet](../../ontology/glossary.md#concept-cabinet) — independently activated native store.
 * [Revision](../../ontology/glossary.md#term-revision) — Query definition version or durable Knowledge basis as named.
 */
import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';
import { mkdtemp, mkdir, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import test from 'node:test';
import Database from 'better-sqlite3';
import { migrate, migrations } from '../../../src/knowledge-sqlite/schema.mjs';
import { createLocalIdentity } from '../host/local-identity.mjs';
import { localFolder } from '../host/folder.mjs';
import { createDesktopFileService } from '../mutable/cabinet-service.mjs';

/** Borrow real host tickets after selecting an actual temporary Cabinet. */
async function fixture(t) {
  const workspace = await mkdtemp(join(tmpdir(), 'persistent-inquiry-'));
  const root = join(workspace, 'Research');
  const filename = join(root, '.mutable', 'mutable.db');
  await mkdir(join(root, '.mutable'), { recursive: true });
  const identity = await createLocalIdentity(await localFolder(join(workspace, 'settings')));
  const files = createDesktopFileService([{ kind: 'cabinet', location: root }]);
  t.after(async () => { files.releaseSession(); identity.close(); await rm(workspace, { recursive: true, force: true }); });
  let participation = identity.read().participation;
  let activation, cabinet, reader, writer, entityWriter, knowledgeReader;
  const call = (op, fields = {}, check) => files({ op, ...fields }, check, identity);
  const [choice] = await call('choices');
  async function open() {
    activation = (await call('activate', { choice: choice.id, mode: 'open' })).id;
    const acquire = role => call('knowledge-acquire', { root: activation, role });
    reader = await acquire('inquiry-reader');
    writer = await acquire('inquiry-writer');
    entityWriter = await acquire('writer');
    knowledgeReader = await acquire('reader');
    cabinet = reader.cabinet;
  }
  const args = ticket => ({ root: activation, cabinet, ticket, participation });
  return { root, filename, open,
    async reopen() { await call('release-root', { root: activation }); await open(); },
    async declare() {
      const created = await identity.request({ op: 'identity-create', name: 'Scholar', actorName: 'Researcher' });
      const profile = created.profiles.at(-1);
      const selected = await identity.request({ op: 'identity-select', profileId: profile.id });
      participation = selected.participation;
      return profile.actor.id;
    },
    read: query => call('knowledge-inquiry-read', { ...args(reader.ticket), query }),
    write: (change, { readonly = false, check } = {}) => call('knowledge-inquiry-write',
      { ...args(readonly ? reader.ticket : writer.ticket), origin: participation, change }, check),
    search: query => call('knowledge-search', { ...args(knowledgeReader.ticket), kind: 'entities', query }),
    entity: (name, existing) => call('knowledge-write', { ...args(entityWriter.ticket), change: {
      operationId: randomUUID(), id: existing?.id ?? randomUUID(), expected: existing?.revision ?? null,
      fields: { name, type: 'Concept' },
    } }),
  };
}

const operation = (kind, fields) => ({ kind, operationId: randomUUID(), ...fields });
const searchDefinition = (term, deleted = false) => ({ profile: 'native-entity-search@1', term, deleted });

test('native Inquiry captures exact complete answers, scoped identities and durable history', async t => {
  const f = await fixture(t);
  // Establish the released 0015 image with prior canonical data and an audit
  // store of the same identity, then let the native host open and upgrade it.
  const seed = randomUUID(), vaultGuid = randomUUID();
  const old = new Database(f.filename);
  const audit = new Database(join(f.root, '.mutable', 'audit.db'));
  try {
    migrate(old, 'mutable', { fresh: true, vaultGuid, steps: migrations.mutable.slice(0, 15) });
    migrate(audit, 'audit', { fresh: true, vaultGuid });
    old.prepare('INSERT INTO Entity(guid,name,nameKey) VALUES (?,?,?)').run(seed, 'Existing native record', 'existing native record');
    assert.equal(old.pragma('user_version', { simple: true }), 15);
  } finally { old.close(); audit.close(); }
  await f.open();
  assert.deepEqual((await f.search({ term: seed })).rows.map(row => row.id), [seed]);
  const anonymous = await f.write(operation('issue', { definition: searchDefinition('nothing matches') }));
  const unexecutedControl = await f.read({ kind: 'inspect', id: anonymous.queryId });
  assert.equal(unexecutedControl.query.actorGuid, null);
  assert.equal(unexecutedControl.execution.memberCount, 0);
  assert.equal(unexecutedControl.execution.freshness, 'current');
  const actorId = await f.declare();
  const matches = [];
  for (let i = 0; i < 27; i++) matches.push(await f.entity('Evidence ' + (i < 2 ? 'same label' : i)));
  const other = await f.entity('Other');
  const overlapping = new Database(f.filename);
  try {
    overlapping.prepare('INSERT INTO EntityAlias(guid,entityGuid,alias,aliasKey,origin) VALUES (?,?,?,?,?)')
      .run(randomUUID(), matches[0].id, 'Evidence alias', 'evidence alias', 'curated');
  } finally { overlapping.close(); }
  const query = searchDefinition('ＥＶＩＤＥＮＣＥ');
  const normal = await f.search({ term: query.term, limit: 12 });
  assert.equal(normal.total, matches.length);
  assert.equal(normal.rows.length, 12);
  assert.deepEqual((await f.read({ kind: 'list' })).rows, []);
  await assert.rejects(f.write(operation('issue', { definition: query }), { readonly: true }), /writer/i);
  await assert.rejects(f.write(operation('issue', { definition: query }), { check() { throw Error('retired'); } }), /retired/);

  const sent = operation('issue', { definition: query });
  const first = await f.write(sent);
  assert.deepEqual(await f.write(sent), first);
  const original = await f.read({ kind: 'inspect', id: first.queryId });
  assert.equal(original.query.actorGuid, actorId);
  assert.match(original.query.name, /\d{4}-\d{2}-\d{2}/);
  assert.equal(original.execution.memberCount, matches.length);
  const readAll = async executionId => {
    const found = [];
    let after;
    do {
      const page = await f.read({ kind: 'members', executionId, after, limit: 8 });
      found.push(...page.rows.map(row => row.id));
      after = page.next;
    } while (after);
    return found;
  };
  assert.deepEqual(await readAll(first.executionId), matches.map(row => row.id).sort());
  const working = new Database(f.filename);
  try {
    const basis = () => working.prepare("SELECT value FROM SchemaInfo WHERE key='persistentInquiryKnowledgeRevisionV1'").pluck().get();
    const prior = basis();
    working.prepare('UPDATE Entity SET name=name WHERE guid=?').run(seed);
    assert.equal(basis(), prior);
    assert.throws(() => working.transaction(() => {
      working.prepare('UPDATE Entity SET description=? WHERE guid=?').run('rolled back', seed);
      assert.notEqual(basis(), prior);
      throw Error('resource test rollback');
    })(), /resource test rollback/);
    assert.equal(basis(), prior);
    const insertAlias = working.prepare('INSERT INTO EntityAlias(guid,entityGuid,alias,aliasKey,origin) VALUES (?,?,?,?,?)');
    insertAlias.run(randomUUID(), seed, 'Derived evidence', 'derived evidence', 'observed');
    assert.equal(basis(), prior);
  } finally { working.close(); }
  const inverse = row => f.read({ kind: 'inverse', target: row.target, mode: 'latest' });
  await assert.rejects(inverse({ target: { ...matches[0].target, cabinet: randomUUID() } }), /exact Entity/);
  assert.deepEqual((await inverse(matches[0])).rows.map(row => row.executionId), [first.executionId]);
  assert.deepEqual((await inverse(other)).rows, []);
  assert.equal((await f.read({ kind: 'inspect', id: anonymous.queryId })), null);

  const id = first.queryId;
  await f.write(operation('rename', { id, name: 'Evidence in the archive', expectedName: original.query.name }));
  const renamed = await f.read({ kind: 'inspect', id });
  assert.equal(renamed.query.lastIssuedAt, original.query.lastIssuedAt);
  assert.equal(renamed.execution.freshness, 'current');
  const repeat = await f.write(operation('issue', { definition: searchDefinition('evidence') }));
  assert.equal(repeat.queryId, id);
  assert.notEqual(repeat.executionId, first.executionId);
  const repeated = await f.read({ kind: 'inspect', id });
  assert.equal(repeated.query.name, 'Evidence in the archive');
  assert.equal(repeated.query.firstIssuedAt, original.query.firstIssuedAt);
  assert.ok(repeated.query.lastIssuedAt >= original.query.lastIssuedAt);
  assert.equal(repeated.execution.knowledgeBasis, original.execution.knowledgeBasis);
  await f.entity('Changed current metadata', matches[0]);
  await f.reopen();
  const stale = await f.read({ kind: 'inspect', id });
  assert.equal(stale.execution.id, repeat.executionId);
  assert.equal(stale.execution.freshness, 'possibly stale');
  assert.equal((await inverse(matches[0])).rows[0].queryId, id);
  assert.deepEqual(await readAll(first.executionId), matches.map(row => row.id).sort());

  const second = await f.write(operation('issue', { definition: searchDefinition('other') }));
  await assert.rejects(f.write(operation('revise', { id, revision: 0, definition: searchDefinition('other') })), /already exists/i);
  assert.equal((await f.read({ kind: 'inspect', id: second.queryId })).execution.id, second.executionId);
  await f.write(operation('revise', { id, revision: 0, definition: searchDefinition('archival') }));
  assert.equal((await f.read({ kind: 'inspect', id })).execution.historical, true);
  const refreshed = await f.write(operation('run', { id, revision: 1 }));
  const final = await f.read({ kind: 'inspect', id });
  assert.equal(final.execution.id, refreshed.executionId);
  assert.equal(final.execution.memberCount, 0);
  assert.equal(final.execution.freshness, 'current');
  assert.deepEqual((await inverse(matches[0])).rows, []);
  const past = await f.read({ kind: 'inverse', target: matches[0].target, mode: 'historical' });
  assert.deepEqual(past.rows.map(row => row.executionId).sort(), [first.executionId, repeat.executionId].sort());
  const db = new Database(f.filename, { readonly: true });
  try {
    const plan = sql => db.prepare('EXPLAIN QUERY PLAN ' + sql).all().map(row => row.detail).join(' ');
    assert.match(plan("SELECT guid FROM Query WHERE coalesce(actorGuid,'')='' AND definitionKey='known' AND definition='definition'"), /IX_Query_Definition/);
    assert.match(plan("SELECT executionGuid FROM QueryResultMember WHERE entityGuid='member' AND executionGuid>'' ORDER BY executionGuid LIMIT 12"), /IX_QueryResultMember_Entity/);
    assert.match(plan("SELECT entityGuid FROM QueryResultMember WHERE executionGuid='execution' AND entityGuid>'' ORDER BY entityGuid LIMIT 12"), /PRIMARY KEY/);
    assert.equal(db.pragma('foreign_key_check').length, 0);
    assert.equal(db.pragma('user_version', { simple: true }), migrations.mutable.at(-1).version);
    const checksum = db.prepare('SELECT value FROM SchemaInfo WHERE key=?').pluck();
    for (const step of migrations.mutable.slice(0, 15)) assert.equal(checksum.get('migration:' + step.version), step.checksum);
    t.diagnostic(JSON.stringify({ exactMembers: matches.length, ordinaryPage: normal.rows.length,
      historyCount: (await f.read({ kind: 'history', id })).rows.length,
      indexPlans: ['IX_Query_Definition', 'IX_QueryResultMember_Entity', 'QueryResultMember primary key'] }));
  } finally { db.close(); }
});

test('an over-budget Inquiry preserves the previous complete result and ordinary Search', async t => {
  const f = await fixture(t);
  await f.open();
  const first = await f.write(operation('issue', { definition: searchDefinition('evidence') }));
  const db = new Database(f.filename);
  try {
    const insert = db.prepare('INSERT INTO Entity(guid,name,nameKey) VALUES (?,?,?)');
    db.transaction(() => {
      for (let i = 0; i < 1001; ++i) insert.run(randomUUID(), 'Evidence ' + i, 'evidence ' + i);
    })();
  } finally { db.close(); }
  const result = await f.write(operation('issue', { definition: searchDefinition('evidence') }));
  assert.equal(result.queryId, first.queryId);
  assert.equal(result.status, 'unrecorded');
  const state = await f.read({ kind: 'inspect', id: first.queryId });
  assert.equal(state.execution.id, first.executionId);
  assert.equal(state.execution.freshness, 'possibly stale');
  assert.equal(state.execution.memberCount, 0);
  assert.equal((await f.search({ term: 'evidence', limit: 12 })).total, 1001);
  const neverExecuted = await f.write(operation('issue', { definition: searchDefinition('evidence ') }));
  assert.equal(neverExecuted.status, 'unrecorded');
  assert.notEqual(neverExecuted.queryId, first.queryId);
  assert.equal((await f.read({ kind: 'inspect', id: neverExecuted.queryId })).execution, null);
});

test('explicit v2 All inquiry records the same active and retired identities as native search', async t => {
  const f = await fixture(t);
  await f.open();
  const a = await f.entity('Shared wording'), b = await f.entity('Shared wording');
  const db = new Database(f.filename);
  try {
    db.prepare('UPDATE Entity SET deletedUtc=? WHERE guid=?').run('2026-12-24T00:00:00.000Z', b.id);
  } finally { db.close(); }
  const definition = { profile: 'native-entity-search@2', term: 'shared', status: 'all' };
  const live = await f.search({ term: definition.term, status: definition.status });
  const recorded = await f.write(operation('issue', { definition }));
  assert.deepEqual((await f.read({kind:'members',executionId:recorded.executionId})).rows.map(row=>row.id).sort(),
    live.rows.map(row=>row.id).sort());
  assert.equal(recorded.memberCount,2);
  assert.equal((await f.write(operation('issue',{definition:searchDefinition('shared')}))).memberCount,1);
  await f.reopen();
  const reopened=await f.read({kind:'inspect',id:recorded.queryId});
  assert.deepEqual(reopened.query.definition,definition);
});
