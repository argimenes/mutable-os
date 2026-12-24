/** Current state, explicit Knowledge and ordinary Cabinet resources.
 * Exercise a new store and reopen it. Do not access a live specimen.
 * Glossary: ../../ontology/glossary.md#concept-cabinet, #term-checkpoint. */
import test from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, rmSync, writeFileSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { tmpdir } from 'node:os';
import { randomUUID } from 'node:crypto';
import { openFactaCabinet, factaAddress } from '../../chrysalis-i/experiments/facta-ii/store.mjs';
import {
  addressKey,
  makeRecord,
  string,
  integer,
  incidence,
  fromJSON,
  field,
  list,
} from '../../chrysalis-i/experiments/facta-ii/codec.mjs';
import { createFactaTransport, sourcePage } from '../../chrysalis-i/experiments/facta-ii/gateway.mjs';
import { recordInquiry } from '../../chrysalis-i/experiments/facta-ii/inquiry.mjs';
import { queryText, executeQuery } from '../../chrysalis-i/experiments/facta-ii/query.mjs';
import { createFactaNativeResolver } from '../../chrysalis-i/experiments/facta-ii/native.mjs';

test('Only current records, independent equal files, registered vocabulary and one lost native response', async () => {
  const root = mkdtempSync(join(tmpdir(), 'ri-state-'));
  let s = openFactaCabinet(root, { create: true });
  try {
    const schema = () => s.prepare('SELECT name,sql FROM sqlite_schema ORDER BY name').all();
    const before = schema();
    assert.doesNotMatch(JSON.stringify(before), /facta_(receipt|blob|audit)/);
    assert.equal(s.db.pragma('index_list(facta_meta)').length, 0);
    assert.throws(
      () => s.db.exec('INSERT INTO facta_meta SELECT 2,cabinet_id,5,0 FROM facta_meta'),
      /CHECK/,
    );
    const address = (kind) => factaAddress(s.cabinetId, kind, randomUUID());
    const actor = address('actor'),
      entity = address('entity');
    s.write(s.roleGrant('identification', null), [
      makeRecord(actor, 'actor', { name: string('Author') }),
    ]);
    const knowledge = s.roleGrant('knowledge', actor),
      media = s.roleGrant('media', actor);
    s.write(knowledge, [makeRecord(entity, 'entity', { name: string('Instrument') })]);
    // Use real numeric SDK calls. All equal labels must still have distinct
    // GUID positions. An unseen jump cannot turn into an OFFSET scan.
    const peers = Array.from({ length: 5 }, () => address('entity'));
    s.write(
      knowledge,
      peers.map((a) => makeRecord(a, 'entity', { name: string('Instrument') })),
    );
    const expected = [entity, ...peers].map((a) => a.id).sort();
    const gateway = createFactaTransport(s, actor);
    const rootId = gateway.activate.root;
    const { ticket } = await gateway.transport.call('knowledge-acquire', {
      root: rootId,
      role: 'reader',
    });
    const page = async (offset) =>
      (
        await gateway.transport.call('knowledge-search', {
          ticket,
          root: rootId,
          kind: 'entities',
          query: { offset, limit: 2, term: 'instr' },
        })
      ).rows.map((row) => row.id);
    await assert.rejects(() => page(4), /adjacent/);
    for (const offset of [0, 2, 4, 2, 0])
      assert.deepEqual(await page(offset), expected.slice(offset, offset + 2));
    assert.throws(
      () => sourcePage(s, entity, { target: 'elsewhere', activation: s.activation, key: 'value' }),
      /continuation/,
    );
    gateway.close();
    const assets = ['one.png', 'two.png'].map((path) => {
      writeFileSync(join(root, path), Buffer.from([1, 2, 3]));
      return makeRecord(address('asset'), 'asset', { path: string(path) });
    });
    s.write(media, assets);
    assert.throws(() =>
      s.write(media, [makeRecord(address('asset'), 'asset', { path: string('../escape') })]),
    );
    const definition = makeRecord(address('registered-definition'), 'registered-definition', {
      name: string('reading@1'),
      definition: fromJSON({
        kind: 'statement',
        roles: [{ family: 'context', role: 'instrument', min: 1, max: 1 }],
        valueKind: 'integer',
      }),
    });
    s.write(s.roleGrant('vocabulary', actor), [definition]);
    const claim = makeRecord(
      address('statement'),
      'statement',
      { statementKind: string('reading@1'), value: integer(42) },
      [incidence('instrument', 'context', 'instrument', entity)],
    );
    s.write(knowledge, [claim]);
    assert.deepEqual(schema(), before);
    const reader = s.roleGrant('reader', actor),
      query = queryText([list('statement-kind', 'reading@1')]);
    const answer = recordInquiry(s, s.roleGrant('inquiry', actor), reader, { definition: query });
    assert.equal(answer.count, 1);
    const doc = await createFactaNativeResolver(s, actor).create('test.ink', { text: 'old' });
    await doc.save();
    doc.close();
    s.close();
    let losses = 0;
    s = openFactaCabinet(root, {
      fault: (stage) => {
        if (stage === 'after-commit') {
          losses++;
          throw Error('simulated uncertain response');
        }
      },
    });
    const r = await createFactaNativeResolver(s, actor).open('test.ink');
    r.editor(r.first).dispatch({ kind: 'replace', start: 0, end: 3, text: 'new' }, r.revision);
    const prior = s.revision();
    await r.save();
    assert.equal(losses, 1);
    assert.equal(s.revision(), prior + 1);
    assert.equal(r.dirty, false);
    r.close();
    s.close();
    s = openFactaCabinet(root);
    assert.equal(s.get(answer.execution).kind, 'query-execution');
    assert.equal(
      executeQuery(s, s.roleGrant('reader', actor), query).rows[0].local_id,
      claim.address.id,
    );
    assert.equal(field(s.get(claim.address), 'value'), '42');
    assert.notEqual(assets[0].address.id, assets[1].address.id);
    const files = assets.map((a) => field(s.get(a.address), 'path'));
    assert.deepEqual(files, ['one.png', 'two.png']);
    assert.deepEqual(...files.map((k) => readFileSync(join(root, k))));
    const exportBefore = s.exportCanonical(addressKey(claim.address));
    s.rebuild();
    assert.equal(s.exportCanonical(addressKey(claim.address)), exportBefore);
    assert.deepEqual(s.db.pragma('foreign_key_check'), []);
  } finally {
    s.close();
    rmSync(root, { recursive: true, force: true });
  }
});
