/** Observe private format-4 plans and integrity boundaries with a real resolver.
 * Each counterfactual writes only to a new disposable store.
 * Glossary: ../../ontology/glossary.md#concept-cabinet, #term-revision. */
import test from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, rmSync } from 'node:fs';
import { join } from 'node:path';
import { tmpdir } from 'node:os';
import { randomUUID } from 'node:crypto';
import { openFactaCabinet, factaAddress } from '../../chrysalis-i/experiments/facta-ii/store.mjs';
import {
  makeRecord,
  string,
  integer,
  val,
  list,
  valueAst,
  addressKey,
} from '../../chrysalis-i/experiments/facta-ii/codec.mjs';
import { executeQuery, queryText } from '../../chrysalis-i/experiments/facta-ii/query.mjs';
import { createFactaNativeResolver } from '../../chrysalis-i/experiments/facta-ii/native.mjs';
import { newDocument } from '../../chrysalis-i/application/index.mjs';

test('Unique commit lookup survives receipt relocation, refuses a duplicate commit and old format', async () => {
  const dir = mkdtempSync(join(tmpdir(), 'fe2-commit-'));
  let s = openFactaCabinet(dir, { create: true, profile: 'combined' });
  try {
    const actor = factaAddress(s.cabinetId, 'actor', randomUUID());
    s.write(s.roleGrant('identification', null), [makeRecord(actor, 'actor', { name: string('A') })]);
    const key = 'test.ink';
    const doc = await createFactaNativeResolver(s, actor).create(key, {
      seed: newDocument(randomUUID(), 'content'),
    });
    await doc.save();
    doc.close();
    const commit = s.revision();
    assert.throws(() => s.db.exec('UPDATE facta_receipt SET commit_revision=1'), /UNIQUE/);
    s.db.exec('UPDATE facta_receipt SET rowid=rowid+10000');
    s.close();
    s = openFactaCabinet(dir);
    const acquired = await createFactaNativeResolver(s, actor).open(key);
    assert.equal(acquired.first.id, 'text');
    acquired.close();
    assert.equal(s.revision(), commit);
    s.db.exec('PRAGMA ignore_check_constraints=ON; UPDATE facta_meta SET format_version=3');
    s.close();
    assert.throws(() => openFactaCabinet(dir), /format 4/);
  } finally {
    s.close();
    rmSync(dir, { recursive: true, force: true });
  }
});
test('Free typed probes and the saved header access path have discriminating plans', () => {
  const dir = mkdtempSync(join(tmpdir(), 'fe2-typed-'));
  const s = openFactaCabinet(dir, { create: true, profile: 'combined' });
  try {
    const actor = factaAddress(s.cabinetId, 'actor', randomUUID());
    s.write(s.roleGrant('identification', null), [makeRecord(actor, 'actor', { name: string('A') })]);
    const reader = s.roleGrant('reader', actor);
    for (const [value, tree] of [
      [integer(9), 'integer'],
      [val('binary64', '9.25'), 'float'],
    ]) {
      const record = makeRecord(factaAddress(s.cabinetId, 'statement', randomUUID()), 'statement', {
        statementKind: string('datapoint'),
        value,
      });
      s.write(s.roleGrant('knowledge', actor), [record]);
      for (const op of ['ge', 'eq']) {
        const result = executeQuery(
          s,
          reader,
          queryText([list('value', 'value', { symbol: op }, valueAst(value))]),
          { explain: true },
        );
        console.log(
          tree,
          op,
          result.plan.map((p) => p.detail),
        );
        assert.deepEqual(
          result.rows.map((r) => r.record_key),
          [addressKey(record.address)],
        );
        assert.match(
          JSON.stringify(result.plan),
          new RegExp('facta_value_' + (op === 'ge' ? tree : 'exact')),
        );
      }
    }
    const explain = () =>
      s.db
        .prepare('EXPLAIN QUERY PLAN SELECT segment_key FROM facta_standoff_index WHERE header_key=?')
        .all('missing')
        .map((r) => r.detail);
    const batch = s.db
      .prepare(
        'EXPLAIN QUERY PLAN SELECT s.* FROM json_each(?) p JOIN facta_standoff_index s ON s.header_key=p.value ORDER BY s.header_key,s.segment_key',
      )
      .all('[]')
      .map((r) => r.detail);
    console.log('actual header batch', batch);
    assert.ok(batch.some((p) => p.includes('facta_standoff_header')));
    const present = explain();
    console.log(present);
    assert.match(JSON.stringify(present), /facta_standoff_header/);
    s.db.exec('BEGIN; DROP INDEX facta_standoff_header');
    const removed = explain();
    s.db.exec('ROLLBACK');
    console.log(removed);
    assert.match(JSON.stringify(removed), /SCAN [er]\b/);
  } finally {
    s.close();
    rmSync(dir, { recursive: true, force: true });
  }
});

/** Capture plans for low frequency projections using the same unanalysed
 * schema and predicate forms as the owners. No forced INDEXED BY hint. */
test('Registration, classifier, inverse, subject, stale and receipt access paths', () => {
  const dir = mkdtempSync(join(tmpdir(), 'fe2-plans-'));
  const s = openFactaCabinet(dir, { create: true, profile: 'combined' });
  try {
    for (const [sql, index] of [
      [
        "SELECT 1 FROM facta_node_index WHERE record_kind='registered-definition' AND label=?",
        'facta_node_by_label',
      ],
      [
        "SELECT record_key FROM facta_node_index WHERE type_kind='legacy-string' AND type_key=? AND state='active'",
        'facta_node_by_type',
      ],
      [
        "SELECT record_key FROM facta_node_index WHERE record_kind=? AND state='active' ORDER BY record_key LIMIT 31",
        'facta_node_by_kind',
      ],
      ['SELECT * FROM facta_incidence_index WHERE target_key=?', 'facta_compact_inverse'],
      ['SELECT * FROM facta_incidence_index WHERE record_key=?', 'PRIMARY KEY (record_id=?)'],
      [
        "SELECT 1 FROM facta_coverage_index WHERE projection_key=? AND state<>'current' LIMIT 1",
        'facta_coverage_by_state',
      ],
      [
        'SELECT authority_key,commit_revision,result_sexp,result_digest FROM facta_receipt WHERE commit_revision=?',
        'facta_receipt_commit',
      ],
    ]) {
      const plans = s.db
        .prepare('EXPLAIN QUERY PLAN ' + sql)
        .all('test')
        .map((r) => r.detail);
      console.log(sql, plans);
      assert.ok(
        plans.some((p) => p.includes(index)),
        index,
      );
    }
  } finally {
    s.close();
    rmSync(dir, { recursive: true, force: true });
  }
});
