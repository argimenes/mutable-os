/**
 * Independent search-result consumer. A fresh filesystem reader has only opaque keyed row
 * access. Count actual row reads across source sizes and exercise the ordinary foundation
 * Text view with overlapping CSS Highlight ranges. Browser paint is outside this DOM oracle.
 *
 * Glossary
 * [Bounded work](../../ontology/glossary.md#term-bounded-work) — identical cold row reads as unrelated saved content grows.
 * [Occurrence](../../ontology/glossary.md#term-occurrence) — one independently released result.
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { mkdtemp, readFile, writeFile, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { JSDOM } from 'jsdom';
import { createRegistry } from '@metamorphosis/chrysalis-i1';
import { createViews } from '@metamorphosis/chrysalis-i1/html';
import { installFoundation, types } from '@metamorphosis/chrysalis-i1/foundation';
import { installFoundationViews } from '@metamorphosis/chrysalis-i1/foundation/html';
import {
  indexSavedTextBlocks,
  createResolver,
  commandRegistry,
  memoryStorage,
  newDocument,
  relation,
  retrieveAnnotatedBlock,
} from '@metamorphosis/chrysalis-i1/application';
import { presentSearchResult } from '../qualification/i5/rich-result.mjs';

const ref = { owner: 'owner/opaque', id: 'text' };
const interval = { start: 510, end: 516 };
const textTypes = createRegistry();
installFoundation(textTypes);

/** Build one saved edition. Extra Blocks and their Properties cannot contribute to the
 * result, including one other Block bearing another segment of the same Document Property. */
function savedEdition(extra) {
  const file = newDocument(ref.owner, 'x'.repeat(510) + 'A🌿e\u0301BC' + 'tail'.repeat(300));
  file.schema = 2;
  file.rev = 9;
  file.blocks.push({
    id: 'peer',
    type: types.text,
    data: { text: 'peer' },
    rev: 0,
    properties: [],
  });
  file.standoff = [
    {
      id: 'mention/δ',
      order: 4,
      type: types.red,
      owner: { kind: 'document' },
      value: { id: 'person' },
      meta: { source: ['author'] },
      segments: [
        { id: 'left', block: ref.id, order: 8, anchor: { kind: 'range', start: 0, end: 515 } },
        { id: 'other', block: 'peer', order: 2, anchor: { kind: 'range', start: 0, end: 4 } },
        { id: 'right', block: ref.id, order: 5, anchor: { kind: 'range', start: 513, end: 900 } },
      ],
    },
    {
      id: 'local',
      order: 1,
      type: types.blue,
      owner: { kind: 'block', block: ref.id },
      value: null,
      meta: {},
      segments: [{ id: 'blue', block: ref.id, anchor: { kind: 'range', start: 511, end: 515 } }],
    },
    {
      id: 'note',
      order: 9,
      type: types.red,
      owner: { kind: 'block', block: ref.id },
      value: 'note',
      meta: {},
      segments: [
        { id: 'point', block: ref.id, anchor: { kind: 'point', at: 512, affinity: 'after' } },
      ],
    },
  ];
  for (let i = 0; i < extra; i++) {
    const id = 'unrelated/' + i;
    file.blocks.push({ id, type: types.text, data: { text: 'unrelated' }, rev: 0, properties: [] });
    file.standoff.push({
      id: 'distant/' + i,
      type: types.blue,
      owner: { kind: 'block', block: ref.id },
      value: i,
      meta: {},
      segments: [
        { id: 'far/' + i, block: ref.id, anchor: { kind: 'range', start: 1500, end: 1502 } },
      ],
    });
    file.standoff.push({
      id,
      type: types.red,
      owner: { kind: 'block', block: id },
      value: i,
      meta: {},
      segments: [{ id: 'extent/' + i, block: id, anchor: { kind: 'range', start: 0, end: 1 } }],
    });
  }
  for (const [index, block] of file.blocks.slice(2).entries()) {
    file.relations.push(
      relation('edge/' + block.id, 'owned', 'content', file.root, file.owner, block.id, index + 1),
    );
  }
  return file;
}

/** Store JSON rows under hash filenames to preserve arbitrary wire IDs. Opening a reader
 * does no directory discovery. Its trace records every attempted file read, including misses. */
function openRows(directory) {
  const path = (key) => join(directory, createHash('sha256').update(key).digest('hex'));
  const reads = [];
  return {
    reads,
    async write(key, value) {
      await writeFile(path(key), value);
    },
    async read(key) {
      reads.push(JSON.parse(key));
      try {
        return await readFile(path(key), 'utf8');
      } catch (error) {
        if (error.code !== 'ENOENT') throw error;
      }
    },
  };
}

test('cold fragment reads scale with its pages and distinct headers across unrelated Blocks', async (t) => {
  const traces = [];
  for (const extra of [0, 128]) {
    const directory = await mkdtemp(join(tmpdir(), 'i5-rows-'));
    t.after(() => rm(directory, { recursive: true, force: true }));
    await indexSavedTextBlocks(JSON.stringify(savedEdition(extra)), textTypes, openRows(directory));
    const source = openRows(directory);
    const result = await retrieveAnnotatedBlock(source, ref, { interval, expectedRevision: 9 });
    assert.deepEqual(result.text, 'A🌿e\u0301BC');
    assert.deepEqual(
      result.segments.map((hit) => hit.segment.id),
      ['blue', 'right', 'left', 'point'],
    );
    const [blue, right, left, point] = result.segments;
    assert.deepEqual(blue.header.owner, { kind: 'block', block: ref.id });
    assert.deepEqual(left.header.owner, { kind: 'document' });
    assert.equal(left.header, right.header);
    assert.equal(left.header.document, ref.owner);
    assert.equal(left.segment.block, ref.id);
    assert.equal(left.segment.anchor.start, 0);
    assert.equal(right.segment.anchor.end, 900);
    assert.equal(point.segment.anchor.affinity, 'after');
    assert.ok(Object.isFrozen(left.header.meta.source));
    assert.deepEqual(
      source.reads.map((row) => row[1]),
      ['block', 'page', 'page', 'property', 'property', 'property'],
    );
    traces.push([...source.reads]);
    await assert.rejects(retrieveAnnotatedBlock(source, ref, { expectedRevision: 2 }), /Stale/);
    assert.equal(source.reads.length, 7);
    assert.equal(await retrieveAnnotatedBlock(source, { ...ref, id: 'absent' }), undefined);
    const gap = await retrieveAnnotatedBlock(source, ref, { interval: { start: 512, end: 512 } });
    assert.equal(gap.text, '');
    assert.deepEqual(
      gap.segments.map((hit) => hit.segment.id),
      ['point'],
    );
    assert.deepEqual(
      (await retrieveAnnotatedBlock(source, { ...ref, id: 'peer' })).segments.map(
        (hit) => hit.segment.id,
      ),
      ['other'],
    );
  }
  assert.deepEqual(traces[0], traces[1]);
});

test('ordinary registered Text presentation paints read-only rich results and releases one occurrence', async (t) => {
  const directory = await mkdtemp(join(tmpdir(), 'i5-results-'));
  t.after(() => rm(directory, { recursive: true, force: true }));
  await indexSavedTextBlocks(JSON.stringify(savedEdition(0)), textTypes, openRows(directory));
  const reader = openRows(directory);
  const dom = new JSDOM('<main><article></article><article></article></main>');
  const env = { CSS: { highlights: new Map() }, Highlight: Set, Range: dom.window.Range };
  for (const [name, value] of Object.entries(env)) {
    const previous = Object.getOwnPropertyDescriptor(globalThis, name);
    Object.defineProperty(globalThis, name, { configurable: true, value });
    t.after(() =>
      previous ? Object.defineProperty(globalThis, name, previous) : delete globalThis[name],
    );
  }
  const registry = createRegistry();
  installFoundation(registry);
  const views = createViews(() => assert.fail('read-only result acquired navigation'));
  installFoundationViews(views, registry);
  const [first, second] = dom.window.document.querySelectorAll('article');
  const hit = { ref, revision: 9, interval };
  const a = new AbortController();
  const b = new AbortController();
  const unmount = await presentSearchResult({ reader, views, host: first, hit, signal: a.signal });
  await presentSearchResult({ reader, views, host: second, hit, signal: b.signal });
  assert.equal(first.textContent, 'A🌿e\u0301BC');
  assert.equal(first.querySelector('[contenteditable]'), null);
  assert.deepEqual(
    [...CSS.highlights.get('trial-red')].map((range) => range.toString()),
    ['\u0301BC', 'A🌿e\u0301B', '\u0301BC', 'A🌿e\u0301B'],
  );
  assert.equal(CSS.highlights.get('trial-blue').size, 2);
  unmount();
  assert.equal(first.textContent, '');
  assert.equal(CSS.highlights.get('trial-red').size, 2);
  b.abort();
  assert.equal(CSS.highlights.size, 0);
  assert.equal(second.textContent, '');
});

test('cancellation during descriptor I/O starts no page reads or presentation', async () => {
  const controller = new AbortController();
  let reads = 0;
  const reader = {
    async read(_key, signal) {
      assert.equal(signal, controller.signal);
      reads++;
      controller.abort();
      return '{}';
    },
  };
  await assert.rejects(
    presentSearchResult({
      reader,
      views: {
        mountRetrieved() {
          assert.fail('obsolete hit mounted');
        },
      },
      hit: { ref, revision: 9, interval },
      signal: controller.signal,
    }),
    { name: 'AbortError' },
  );
  assert.equal(reads, 1);
});

test('cold reader refuses missing, misaddressed, corrupt and mixed-edition pages', async () => {
  const bytes = JSON.stringify(savedEdition(0));
  async function buildEdition() {
    const rows = new Map();
    await indexSavedTextBlocks(bytes, textTypes, {
      async write(key, row) {
        rows.set(key, row);
      },
    });
    return rows;
  }
  const a = await buildEdition();
  const b = await buildEdition();
  // The former index stored session handles in the two tie columns. It lacks the
  // original array positions and must be rebuilt from the authored edition.
  await assert.rejects(
    retrieveAnnotatedBlock(
      {
        async read(key) {
          const row = JSON.parse(a.get(key));
          assert.equal(JSON.parse(key)[1], 'block');
          delete row.data.orderFormat;
          return JSON.stringify(row);
        },
      },
      ref,
    ),
    /Rebuild the saved Block index for authored order/,
  );
  // Both builds use the same Document revision; comparing just that number would admit mixing.
  function readWithPage(replace) {
    return retrieveAnnotatedBlock(
      {
        async read(key) {
          return JSON.parse(key)[1] === 'page' ? replace(key) : a.get(key);
        },
      },
      ref,
      { interval },
    );
  }
  await assert.rejects(
    readWithPage(() => undefined),
    /Missing indexed text page/,
  );
  await assert.rejects(
    readWithPage((key) => b.get(key)),
    /Mixed Block index editions/,
  );
  await assert.rejects(
    readWithPage(() => a.values().next().value),
    /Incorrect Block index row/,
  );
  await assert.rejects(
    readWithPage((key) => {
      const row = JSON.parse(a.get(key));
      row.data.text = 'short';
      return JSON.stringify(row);
    }),
    /Incorrect indexed text length/,
  );
  await assert.rejects(
    readWithPage((key) => {
      const row = JSON.parse(a.get(key));
      row.data.postings[0].anchor = { kind: 'point', at: 0, affinity: 'nowhere' };
      return JSON.stringify(row);
    }),
    /Invalid indexed anchor/,
  );
});

test('whole and clipped reads distinguish EOF points and version-one ownership', async () => {
  const rows = new Map();
  const store = {
    async write(key, data) {
      rows.set(key, data);
    },
    async read(key) {
      return rows.get(key);
    },
  };
  const file = newDocument(ref.owner, 'x'.repeat(512));
  file.schema = 2;
  file.standoff.push({
    id: 'end',
    owner: { kind: 'document' },
    type: types.red,
    value: null,
    meta: {},
    segments: [
      { id: 'tip', block: ref.id, anchor: { kind: 'point', at: 512, affinity: 'before' } },
    ],
  });
  await indexSavedTextBlocks(JSON.stringify(file), textTypes, store);
  const whole = await retrieveAnnotatedBlock(store, ref);
  assert.equal(whole.segments[0].segment.anchor.at, 512);
  const clipped = await retrieveAnnotatedBlock(store, ref, { interval: { start: 511, end: 512 } });
  assert.deepEqual(clipped.segments, []);
  file.schema = 1;
  // An old extension could use both names for opaque header data before schema 2 reserved them.
  file.standoff[0].owner = 'opaque';
  file.standoff[0].order = 14;
  file.standoff[0].segments[0].anchor = { kind: 'range', start: 0, end: 1 };
  rows.clear();
  await indexSavedTextBlocks(JSON.stringify(file), textTypes, store);
  const legacy = await retrieveAnnotatedBlock(store, ref);
  assert.deepEqual(legacy.segments[0].header.owner, { kind: 'block', block: ref.id });
  assert.equal(legacy.segments[0].header.order, 0);
});

test('equal authored ranks have the same header and segment order after live or detached cold admission', async () => {
  const seed = newDocument(ref.owner, 'abcdef');
  seed.schema = 2;
  const property = (id, ids) => ({
    id,
    type: types.red,
    owner: { kind: 'block', block: ref.id },
    value: id,
    meta: {},
    order: 1,
    segments: ids.map((id) => ({
      id,
      order: 1,
      block: ref.id,
      anchor: { kind: 'range', start: 0, end: 4 },
    })),
  });
  seed.standoff = [property('p99', ['s8', 's3']), property('p2', ['s6', 's4'])];
  const storage = memoryStorage();
  const resolver = createResolver({ storage, registry: textTypes, commands: commandRegistry() });
  await storage.replace('order.ink', null, JSON.stringify(seed));
  const lease = await resolver.open('order.ink');
  const live = lease.semantics
    .query(ref.id, { kind: 'block' })
    .map(({ header, segment }) => ['p' + header.id, 's' + segment.id]);
  lease.close();
  const rows = new Map();
  await indexSavedTextBlocks(JSON.stringify(seed), textTypes, {
    async write(k, v) {
      rows.set(k, v);
    },
  });
  const result = await retrieveAnnotatedBlock(
    {
      async read(k) {
        return rows.get(k);
      },
    },
    ref,
  );
  assert.deepEqual(live, [
    ['p99', 's8'],
    ['p99', 's3'],
    ['p2', 's6'],
    ['p2', 's4'],
  ]);
  assert.deepEqual(
    result.segments.map(({ header, segment }) => [header.id, segment.id]),
    live,
  );
});

test('dense-page fragment I/O depends on intersecting extents even at one-scalar separation', async () => {
  const observed = [];
  for (const count of [64, 2048]) {
    const file = newDocument(ref.owner, 'x'.repeat(512));
    file.schema = 2;
    const segments = [
      { id: 'whole', block: ref.id, anchor: { kind: 'range', start: 0, end: 512 } },
      { id: 'point', block: ref.id, anchor: { kind: 'point', at: 100, affinity: 'before' } },
      { id: 'eof', block: ref.id, anchor: { kind: 'point', at: 512, affinity: 'after' } },
    ];
    // Grow local density immediately after the requested scalar, inside the very same text page.
    for (let i = 0; i < count; i++) {
      segments.push({
        id: 'off/' + i,
        block: ref.id,
        anchor: { kind: 'range', start: 101, end: 111 },
      });
    }
    file.standoff = [
      {
        id: 'source',
        type: types.blue,
        owner: { kind: 'document' },
        value: 'v',
        meta: {},
        segments,
      },
    ];
    const rows = new Map();
    await indexSavedTextBlocks(JSON.stringify(file), textTypes, {
      async write(k, v) {
        rows.set(k, v);
      },
    });
    const reads = [];
    const reader = {
      async read(k) {
        const bytes = rows.get(k);
        reads.push([k, Buffer.byteLength(bytes, 'utf8')]);
        return bytes;
      },
    };
    const result = await retrieveAnnotatedBlock(reader, ref, {
      interval: { start: 100, end: 101 },
    });
    assert.deepEqual(
      result.segments.map((hit) => hit.segment.id),
      ['whole', 'point'],
    );
    observed.push([...reads]);
    assert.deepEqual(
      reads.map(([key]) => JSON.parse(key)[1]),
      ['block', 'page', 'bucket', 'bucket', 'property'],
    );
    for (const [start, end] of [
      [0, 100],
      [100, 100],
      [101, 102],
      [101, 110],
      [103, 111],
      [111, 512],
      [512, 512],
    ]) {
      const expected = segments
        .filter(({ anchor: a }) =>
          a.kind === 'point'
            ? start === end
              ? a.at === start
              : start <= a.at && a.at < end
            : start < end && a.start < end && start < a.end,
        )
        .map((s) => s.id);
      const clipped = await retrieveAnnotatedBlock(reader, ref, { interval: { start, end } });
      assert.deepEqual(
        clipped.segments.map((hit) => hit.segment.id),
        expected,
      );
    }
  }
  assert.deepEqual(
    observed[0],
    observed[1],
    'identical row keys and byte lengths as adjacent density grows',
  );
});
