/** Explain the SQL actually issued by canonical Claim inquiry and compare a
 * fixed matching population while unrelated incidence counts grow.
 *
 * Glossary. [Bounded work](../../../ontology/glossary.md#term-bounded-work) —
 * work charged to the requested source and predicates as unrelated data grows.
 */
import assert from 'node:assert/strict';
import Database from 'better-sqlite3';
import { migrate } from '../../../../src/knowledge-sqlite/schema.mjs';
import { inquireCabinetClaims } from '../../host/cabinet-semantic-read.mjs';
import { canonicalSemantics } from '../../../../src/knowledge-sqlite/semantics.mjs';
import { cabinetKnowledgeTarget } from '../../media/knowledge-reference.mjs';

const db = new Database(':memory:');
try {
  const { vaultGuid } = migrate(db, 'mutable', { fresh: true });
  const person = crypto.randomUUID(), foreign = crypto.randomUUID();
  const insertEntity = db.prepare('INSERT INTO Entity(guid,name,nameKey) VALUES (?, ?, ?)');
  insertEntity.run(person, 'Qualified', 'qualified');
  insertEntity.run(foreign, 'Unrelated', 'unrelated');
  const insertClaim = db.prepare('INSERT INTO Claim(guid,expression) VALUES (?, ?)');
  const insertMember = db.prepare('INSERT INTO ClaimParticipant(guid,claimGuid,entityGuid,role,ordinal) VALUES (?, ?, ?, ?, 0)');
  const insertQualifier = db.prepare('INSERT INTO ClaimQualifier(guid,claimGuid,entityGuid,role,ordinal) VALUES (?, ?, ?, ?, 0)');
  function addClaim(endpoint) {
    const id = crypto.randomUUID();
    insertClaim.run(id, 'Statement');
    insertMember.run(crypto.randomUUID(), id, endpoint, 'Subject');
    insertQualifier.run(crypto.randomUUID(), id, endpoint, 'context');
  }
  for (let i = 0; i < 24; i++) addClaim(person);
  let statement;
  const plans = [];
  const across = new Proxy(db, {
    get(target, property) {
      if (property === 'prepare') return sql => {
        if (sql.includes('r.guid IN') && sql.includes('ClaimParticipant') && sql.includes('ClaimQualifier'))
          statement = sql;
        return db.prepare(sql);
      };
      const value = Reflect.get(target, property, target);
      return typeof value === 'function' ? value.bind(target) : value;
    },
  });
  const authority = { vaultGuid, semantics: request => canonicalSemantics(across, undefined, request) };
  const target = cabinetKnowledgeTarget(vaultGuid, 'entities', person);
  const query = { cabinet: vaultGuid, limit: 8, participants: [{ role: 'Subject', entity: target }],
    qualifiers: [{ role: 'context', entity: target }] };
  const time = [];
  for (const additions of [0, 2000, 18000]) {
    db.transaction(() => { for (let i = 0; i < additions; i++) addClaim(foreign); })();
    const first = inquireCabinetClaims(authority, query);
    assert.equal(first.rows.length, 8);
    assert.equal(first.hasMore, true);
    const second = inquireCabinetClaims(authority, { ...query, after: first.nextAfter, revision: first.revision });
    assert.equal(second.rows.length, 8);
    assert.ok(second.rows.every(row => row.id > first.rows.at(-1).id));
    inquireCabinetClaims(authority, query);
    const plan = db.prepare('EXPLAIN QUERY PLAN ' + statement).all('Subject', person, 'context', person, 9)
      .map(row => row.detail);
    assert.ok(plan.some(detail => /SEARCH.*IX_ClaimParticipant_/.test(detail)), plan.join('\n'));
    assert.ok(plan.some(detail => /SEARCH.*IX_ClaimQualifier_/.test(detail)), plan.join('\n'));
    assert.ok(!plan.some(detail => /^SCAN r\b/.test(detail)), plan.join('\n'));
    plans.push(plan);
    const observations = [];
    for (let i = 0; i < 60; i++) {
      const start = performance.now();
      inquireCabinetClaims(authority, query);
      observations.push(performance.now() - start);
    }
    observations.sort((a, b) => a - b);
    time.push({ unrelatedClaims: db.prepare('SELECT count(*) AS total FROM Claim').get().total - 24,
      matched: 24, returned: first.rows.length, medianMs: observations[30], p95Ms: observations[56] });
  }
  assert.deepEqual(plans[0], plans[1]);
  assert.deepEqual(plans[0], plans[2]);
  console.log(JSON.stringify({ samples: time, plan: plans[0] }, null, 2));
} finally { db.close(); }
