/** Discriminating exploratory checks for the new local linked-extent and
 * canonical order algorithms. Browser journey separately uses actual leases.
 * Glossary. [Text gap](../../../../../ontology/glossary.md#term-text-gap)
 * denotes Block-local scalar endpoints. [Witness](../../../../../ontology/glossary.md#term-witness)
 * supplies scoped observed evidence. */
import test from 'node:test';
import assert from 'node:assert/strict';
import Database from 'better-sqlite3';
import { randomUUID } from 'node:crypto';
import { canonicalEntityPage } from '../../../../../../src/knowledge-sqlite/cardex-query.mjs';
import { observeOpenedLinkText, matchOpenedLinkText } from '../../../../../chrysalis-i/mutable/providers/scry-link-text.mts';
import { editionProperties } from '../../../../../chrysalis-i/media/vocabulary.mjs';
import { cabinetKnowledgeTarget } from '../../../../../chrysalis-i/media/knowledge-reference.mjs';

test('actual extent reader uses one qualified single-range observation, distinct targets and literal matching', () => {
  const cabinet = randomUUID();
  const napoleon = cabinetKnowledgeTarget(cabinet, 'entities', randomUUID());
  const augustus = cabinetKnowledgeTarget(cabinet, 'entities', randomUUID());
  const foreign = cabinetKnowledgeTarget(randomUUID(), 'entities', randomUUID());
  const text = 'the Emperor the Emperor the Emperor the Emperor Cafe\u0301';
  const offsets = [0, 12, 24, 36, 48];
  const range = (start, end) => ({ block: 'text', anchor: { kind: 'range', start, end } });
  const entries = [
    [napoleon, [range(offsets[0], offsets[0] + 11)]],
    [napoleon, [range(offsets[1], offsets[1] + 11)]],
    [augustus, [range(offsets[2], offsets[2] + 11)]],
    [foreign, [range(offsets[3], offsets[3] + 11)]],
    [augustus, [range(0, 3), range(12, 15)]],
    [augustus, [range(offsets[4], offsets[4] + 5)]],
  ];
  let rangeReads = 0, headerReads = 0;
  const lease = {
    revision: 7, owner: 'document', closed: false,
    semantics: {
      headers(type) {
        headerReads++;
        return type === editionProperties.entityReference ? entries.map(([value], id) => ({ id, value })) : [];
      },
      property(id) { return { segments: entries[id][1] }; },
    },
    editor() {
      return { length: [...text].length, readRange(start, end) { rangeReads++; return [...text].slice(start, end).join(''); } };
    },
  };
  const observation = observeOpenedLinkText(lease, cabinet, false);
  assert.equal(observation.inspected, 6);
  assert.equal(observation.unsupported, 2);
  assert.equal(rangeReads, 4);
  assert.equal(observation.revision, 7);
  const emperor = [...matchOpenedLinkText(observation, 'THE EMPEROR', 'exact').values()];
  assert.deepEqual(emperor.map(result => [result.target.id, result.count]), [[napoleon.id, 2], [augustus.id, 1]]);
  assert.equal(emperor[0].examples.length, 1);
  assert.equal(emperor[1].examples[0].start, 24);
  assert.equal(matchOpenedLinkText(observation, 'café', 'exact').size, 1);
  assert.equal(matchOpenedLinkText(observation, 'Emperor', 'contains').size, 2);
  assert.equal(matchOpenedLinkText(observation, 'Emperor', 'exact').size, 0);
  assert.equal(matchOpenedLinkText(observation, '', 'contains').size, 0);
  assert.equal(rangeReads, 4);
  assert.ok(headerReads >= 1);
});

test('linked-text observation stops at its explicit demand budget with partial coverage', () => {
  const cabinet = randomUUID(), target = cabinetKnowledgeTarget(cabinet, 'entities', randomUUID());
  const headers = Array.from({ length: 2001 }, (_, id) => ({ value: target, id }));
  let rangeReads = 0;
  const lease = {
    owner: 'document', revision: 1, closed: false,
    semantics: {
      headers: type => type === editionProperties.entityReference ? headers : [],
      property: () => ({ segments: [{ block: 'text', anchor: { kind: 'range', start: 0, end: 1 } }] }),
    },
    editor: () => ({ length: 1, readRange() { rangeReads++; return 'x'; } }),
  };
  const observation = observeOpenedLinkText(lease, cabinet, false);
  assert.equal(observation.truncated, true);
  assert.equal(observation.inspected, 2000);
  assert.equal(rangeReads, 2000);
  assert.equal([...matchOpenedLinkText(observation, 'x', 'exact').values()][0].count, 2000);
});

test('canonical date order and direction apply before paging, unknown dates last and stable ties', () => {
  const db = new Database(':memory:');
  try {
    db.exec(`
      CREATE TABLE Entity(guid TEXT PRIMARY KEY, name TEXT, nameKey TEXT, typename TEXT,
        revision INTEGER, description TEXT, deletedUtc TEXT, createdUtc TEXT);
      CREATE TABLE EntityAlias(guid TEXT,entityGuid TEXT,alias TEXT,aliasKey TEXT,origin TEXT);
      INSERT INTO Entity VALUES
        ('a','Leonardo','leonardo','Person',0,'',null,'2026-12-01T12:00:00.000Z'),
        ('b','Leonardo','leonardo','Person',0,'',null,'2026-12-01T12:00:00.000Z'),
        ('c','Augustus','augustus','Person',0,'',null,'2026-12-02T12:00:00.000Z'),
        ('d','Napoleon','napoleon','Person',0,'',null,null),
        ('e','Legacy','legacy','Person',0,'',null,'unverified'),
        ('f','Retired','retired','Person',0,'','2026-12-01','2026-01-01T00:00:00.000Z'),
        ('g','Outside','outside','Person',0,'',null,'2026-01-01T00:00:00.000Z');
    `);
    const request = { term: '', field: 'name', match: 'contains', sort: 'created', direction: 'asc',
      limit: 2, members: ['a','b','c','d','e','f','unknown'], connection: 'test' };
    const first = canonicalEntityPage(db, request);
    assert.deepEqual(first.rows.map(row => row.id), ['a','b']);
    assert.equal(first.total, 5);
    assert.equal(first.unresolved, 2);
    const second = canonicalEntityPage(db, { ...request, after: first.next });
    const third = canonicalEntityPage(db, { ...request, after: second.next });
    assert.deepEqual([...second.rows, ...third.rows].map(row => [row.id,row.addedUtc]), [
      ['c','2026-12-02T12:00:00.000Z'], ['d',null], ['e',null],
    ]);
    assert.throws(() => canonicalEntityPage(db, { ...request, direction: 'desc', after: first.next }), { code: 'changed' });
    assert.throws(() => canonicalEntityPage(db, { ...request, sort: 'name', after: first.next }), { code: 'changed' });
    const descending = canonicalEntityPage(db, { ...request, direction: 'desc', limit: 10 });
    assert.deepEqual(descending.rows.map(row => row.id), ['c','a','b','d','e']);
    const byName = canonicalEntityPage(db, { ...request, sort: 'name', direction: 'desc', limit: 10 });
    assert.deepEqual(byName.rows.map(row => row.id), ['d','a','b','e','c']);
    assert.ok(byName.rows.every(row => !Object.hasOwn(row, 'addedUtc')));
  } finally { db.close(); }
});
