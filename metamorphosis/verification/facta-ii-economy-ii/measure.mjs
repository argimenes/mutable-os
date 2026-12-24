/** Actual resident native Save comparison. One fixture per fresh binding,
 * alternating successive scalar values; the real storage provider is timed
 * independently of synchronous Save entry. No hidden capture preflight.
 * Glossary: ../../ontology/glossary.md#concept-document, #term-checkpoint.
 */
import assert from 'node:assert/strict';
import { mkdtempSync, rmSync, mkdirSync, readdirSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { tmpdir } from 'node:os';
import { execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { cpSync } from 'node:fs';
import { resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
const [profile, fixture, sampleLimit] = process.argv.slice(2);
const isFile = profile === 'file';
const reference =
  profile === 'economy'
    ? '../mutable-facta-ii-economy-i'
    : ['direct', 'creation'].includes(profile)
      ? '.'
      : '../mutable-facta-ii-checkpoint-i';
const revision = execFileSync('git', ['-C', reference, 'rev-parse', 'HEAD'], {
  encoding: 'utf8',
}).trim();
if (reference !== '.')
  assert.equal(
    revision,
    profile === 'economy'
      ? '64908c564fa4bf55828315c49f6c89f20f831f90'
      : '99ac950b30eae0b324245669950f0dd8321a50f5',
  );
const base = resolve(reference, 'metamorphosis/chrysalis-i');
const { createResolver, newDocument, makeBlock, relation } = await import(
  base + '/application/index.mjs'
);
const { mediaServices } = await import(base + '/media/convert.mjs');
const { cabinetKnowledgeTarget } = await import(base + '/media/knowledge-reference.mjs');
const { localFolder } = await import(base + '/host/folder.mjs');
const experiment = base + '/experiments/facta-ii/';
const { openFactaCabinet, factaAddress } = await import(experiment + 'store.mjs');
const { factaNativeStorage } = await import(experiment + 'native.mjs');
const { makeRecord, string } = await import(experiment + 'codec.mjs');
const { allocation, receiptAccounting, canonicalExportFingerprint } = await import(
  experiment + 'comparison-accounting.mjs'
);
const hash = (value) => createHash('sha256').update(value).digest('hex');
const now = () => performance.now();
const diff = (after, before) =>
  Object.fromEntries(
    Object.keys(before)
      .filter((k) => typeof before[k] === 'number')
      .map((k) => [k, after[k] - before[k]]),
  );
const guid = (prefix, id) => prefix + '000000-0000-4000-8000-' + String(id).padStart(12, '0');
const actorId = guid('80', 1),
  entityId = guid('81', 1);
const bytes = (directory) =>
  readdirSync(directory, { withFileTypes: true }).reduce(
    (sum, file) =>
      sum +
      (file.isDirectory()
        ? bytes(join(directory, file.name))
        : statSync(join(directory, file.name)).size),
    0,
  );
const fileSizes = (directory) =>
  Object.fromEntries(
    readdirSync(directory)
      .filter((name) => statSync(join(directory, name)).isFile())
      .map((name) => [name, statSync(join(directory, name)).size]),
  );
/** Deterministic varied scalars with moderate compressibility. UTF-16 and
 * UTF-8 byte lengths are reported separately; no grapheme normalization. */
function content(count, seed) {
  let state = seed >>> 0;
  const alphabet = Array.from(
    'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789é漢Ω文ß😀é',
  );
  const values = new Array(count);
  for (let i = 0; i < count; i++) {
    state = (Math.imul(state, 1664525) + 1013904223) >>> 0;
    values[i] = alphabet[(state >>> 8) % alphabet.length];
  }
  return values.join('');
}
function stats(samples) {
  const values = [...samples].sort((a, b) => a - b);
  return {
    samples,
    count: samples.length,
    min: values[0],
    median: values[Math.floor(values.length / 2)],
    p95: values[Math.ceil(values.length * 0.95) - 1],
    max: values.at(-1),
  };
}
// 480 TextBlocks with 479 extra edges stay within the 1024 change cap.
const shapes = [
  { scalars: 4096, blocks: 1, marks: 0, samples: 25 },
  { scalars: 1048576, blocks: 1, marks: 0, samples: 25 },
  { scalars: 1048576, blocks: 128, marks: 0, samples: 25 },
  { scalars: 4096, blocks: 1, marks: 100, samples: 25 },
  ...[16, 128, 480].map((blocks) => ({
    scalars: 4096 * blocks,
    blocks,
    marks: 0,
    samples: 8,
    fixed: true,
  })),
  { scalars: 65536, blocks: 16, marks: 0, remoteMarks: 250, samples: 8, fixed: true },
  { scalars: 65536, blocks: 16, marks: 0, knowledge: 1000, samples: 8, fixed: true },
];

const title = 'native.ink';
/** Fresh process measures established-store open and first acquired lease.
 * Only the parent-generated disposable directory is handed to this child. */
if (process.env.FNA_CHILD) {
  const started = now(),
    store = isFile ? undefined : openFactaCabinet(fixture);
  const storage = isFile
    ? await localFolder(fixture)
    : factaNativeStorage(store, factaAddress(store.cabinetId, 'actor', actorId));
  const resolver = createResolver({ ...mediaServices(), storage });
  const opened = now(),
    doc = await resolver.open(title);
  console.log(
    JSON.stringify({
      establish: opened - started,
      acquire: now() - opened,
      bytes: hash(doc.captureForDerivation().bytes),
      memory: process.memoryUsage(),
    }),
  );
  doc.close();
  store?.close();
  process.exit(0);
}
/** Diagnostic only. Identify complete Documents by their native top-level
 * profile. Each hook delegates exactly once and is removed before export. */
async function observeAdmission(resolver, store) {
  // Count actual SQL executions and capture their plans outside the sample.
  const calls = [],
    restore = [];
  if (store) {
    const prototype = Object.getPrototypeOf(store.db.prepare('SELECT 1'));
    for (const method of ['get', 'all', 'iterate', 'run']) {
      const execute = prototype[method];
      prototype[method] = function (...params) {
        if (this.source.includes('facta_')) calls.push({ sql: this.source, params });
        return execute.apply(this, params);
      };
      restore.push(() => {
        prototype[method] = execute;
      });
    }
  }
  const { parse, stringify } = JSON,
    wire = [],
    before = { ...store?.metrics };
  for (const method of ['parse', 'stringify']) {
    const original = JSON[method];
    JSON[method] = function (...args) {
      const start = now(),
        result = original.apply(this, args);
      const value = method === 'parse' ? result : args[0];
      if (value?.blocks && value?.relations && value?.standoff && value.owner)
        wire.push({
          method,
          ms: now() - start,
          bytes: Buffer.byteLength(method === 'parse' ? args[0] : result),
        });
      return result;
    };
  }
  try {
    const start = now(),
      doc = await resolver.open(title),
      cold = now() - start;
    const counters = diff(store?.metrics, before),
      phases = store?.metrics.admission;
    const coldCalls = calls.length;
    const startWarm = now(),
      other = await resolver.open(title),
      warm = now() - startWarm;
    const total = diff(store?.metrics, before);
    assert.equal(total.canonicalReads, counters.canonicalReads);
    assert.equal(total.canonicalWrites ?? 0, 0);
    if (profile === 'creation') assert.deepEqual(wire, []);
    other.close();
    doc.close();
    for (const undo of restore) undo();
    const plans = calls.map(({ sql, params }) => ({
      sql,
      plan: store.db.prepare('EXPLAIN QUERY PLAN ' + sql).all(...params),
    }));
    return {
      cold,
      warm,
      counters,
      total,
      phases,
      wire,
      coldCalls,
      warmCalls: calls.length - coldCalls,
      plans,
    };
  } finally {
    for (const undo of restore) undo();
    Object.assign(JSON, { parse, stringify });
  }
}
const runs = [],
  root = mkdtempSync(join(tmpdir(), 'fna-'));
let store;
try {
  for (const [shapeIndex, shape] of shapes.entries()) {
    if (shapeIndex >= Number(sampleLimit)) break;
    const directory = join(root, 'case-' + shapeIndex);
    const source = resolve(fixture, 'case-' + shapeIndex);
    let initialMs, initialTrace, storage, author, targetCabinet;
    const seed = 12345;
    if (profile === 'direct') {
      cpSync(source, directory, { recursive: true });
    } else {
      mkdirSync(directory);
      if (isFile) {
        storage = await localFolder(directory);
        targetCabinet = guid('82', 1);
      } else {
        store = openFactaCabinet(directory, { create: true, profile: 'combined' });
        targetCabinet = store.cabinetId;
        author = factaAddress(targetCabinet, 'actor', actorId);
        store.write(store.roleGrant('identification', null), [
          makeRecord(author, 'actor', { name: string('Native benchmark') }),
        ]);
        store.write(store.roleGrant('knowledge', author), [
          makeRecord(factaAddress(targetCabinet, 'entity', entityId), 'entity', {
            name: string('Target'),
            typename: string('Person'),
          }),
        ]);
        storage = factaNativeStorage(store, author);
      }
      if (shape.knowledge && store) {
        const grant = store.roleGrant('knowledge', author);
        store.write(
          grant,
          Array.from({ length: shape.knowledge }, (_, i) =>
            makeRecord(factaAddress(targetCabinet, 'entity', guid('88', i)), 'entity', {
              name: string('Other ' + i),
            }),
          ),
        );
        store.revoke(grant);
      }

      const makeResolver = () => createResolver({ ...mediaServices(), storage });
      const resolver = makeResolver();
      const full = content(shape.scalars, seed),
        scalars = Array.from(full),
        chunk = Math.ceil(scalars.length / shape.blocks);
      const file = newDocument(guid('83', shapeIndex + 1), scalars.slice(0, chunk).join(''));
      for (let index = 1; index < shape.blocks; index++) {
        const key = 'block-' + index;
        file.blocks.push(
          makeBlock(key, 'core/text@1', {
            text: scalars.slice(index * chunk, (index + 1) * chunk).join(''),
          }),
        );
        file.relations.push(
          relation('membership-' + index, 'owned', 'content', file.root, file.owner, key, index),
        );
      }
      if (shape.remoteMarks) file.schema = 2;
      for (let i = 0; i < (shape.remoteMarks ?? shape.marks); i++) {
        const gap = i * 3 + 2;
        file.standoff.push({
          ...(shape.remoteMarks ? { owner: { kind: 'document' }, order: i } : {}),
          id: guid('84', i),
          type: 'mutable/entity-reference@1',
          value: cabinetKnowledgeTarget(targetCabinet, 'entities', entityId),
          meta: {},
          segments: [
            ...(shape.remoteMarks
              ? [
                  {
                    id: guid('86', i),
                    block: 'block-2',
                    anchor: { kind: 'range', start: gap, end: gap + 1 },
                  },
                ]
              : []),
            {
              id: guid('85', i),
              block: shape.remoteMarks ? 'block-1' : 'text',
              anchor: { kind: 'range', start: gap, end: gap + 1 },
            },
          ],
        });
      }

      const start = now(),
        doc = await resolver.create(title, { seed: file });
      await doc.save();
      initialMs = now() - start;
      initialTrace = store?.metrics.nativeLast;
      doc.close();
      store?.close();
      store = undefined;
      if (profile === 'checkpoint')
        cpSync(directory, source, { recursive: true, errorOnExist: true, force: false });
    }
    const childStart = now();
    const first = JSON.parse(
      execFileSync(
        process.execPath,
        ['--experimental-strip-types', fileURLToPath(import.meta.url), profile, directory],
        { env: { ...process.env, FNA_CHILD: '1' } },
      ),
    );
    first.processIncludingExportExit = now() - childStart;
    if (isFile) storage = await localFolder(directory);
    else {
      store = openFactaCabinet(directory);
      storage = factaNativeStorage(store, factaAddress(store.cabinetId, 'actor', actorId));
    }
    const makeResolver = () => createResolver({ ...mediaServices(), storage });
    const cold = [],
      warm = [],
      edits = [],
      undo = [],
      redo = [],
      saves = [],
      exports = [],
      traces = [],
      memory = [];
    const count = ['checkpoint', 'direct', 'creation'].includes(profile)
      ? shape.samples
      : Math.min(5, shape.samples);
    const diagnostic = await observeAdmission(makeResolver(), store);
    if (profile === 'creation') {
      const { counters, phases } = diagnostic;
      assert.equal(counters.canonicalReads, phases.unique);
      assert.equal(phases.unique, phases.bodies);
      assert.equal(phases.profiles, 1);
      assert.equal(phases.residents, 1);
      assert.equal(phases.textDigests, shape.blocks);
      assert.equal(phases.segments, shape.marks + 2 * (shape.remoteMarks ?? 0));
      assert.equal(counters.dictionaryAdds + counters.commits, 0);
    }
    const baseline = store && canonicalExportFingerprint(store.db);
    const acknowledged = await storage.read(title);
    assert.equal(hash(acknowledged.bytes), first.bytes);
    let doc;
    for (let i = 0; i < count; i++) {
      const resolver = makeResolver(),
        start = now();
      doc = await resolver.open(title);
      cold.push(now() - start);
      const acquired = now(),
        second = await resolver.open(title);
      warm.push(now() - acquired);
      second.close();
      memory.push(process.memoryUsage());
      if (i < count - 1) doc.close();
    }
    assert.equal(doc.captureForDerivation().bytes, acknowledged.bytes);
    const editor = doc.editor(doc.first);
    // Measure inverse replay separately before collecting the Save series.
    editor.dispatch({ kind: 'replace', start: 0, end: 0, text: 'x' }, doc.revision);
    for (let n = 0; n < 1; n++) {
      const t = performance.now();
      editor.dispatch({ kind: 'undo' }, doc.revision);
      undo.push(performance.now() - t);
      const r = performance.now();
      editor.dispatch({ kind: 'redo' }, doc.revision);
      redo.push(performance.now() - r);
    }
    editor.dispatch({ kind: 'undo' }, doc.revision);
    assert.equal(doc.dirty, false);

    for (
      let sample = 0;
      sample < (['checkpoint', 'direct', 'creation'].includes(profile) ? shape.samples : 0);
      sample++
    ) {
      const before = store?.revision(),
        counts = store ? { ...store.metrics } : undefined;
      const previous = doc.work(),
        startEdit = performance.now();
      // Insert/delete one scalar in the marked case, changing authentic extents.
      if (shape.marks)
        editor.dispatch(
          sample % 2
            ? { kind: 'replace', start: 0, end: 1, text: '' }
            : { kind: 'replace', start: 0, end: 0, text: 'Z' },
          doc.revision,
        );
      else
        editor.dispatch(
          { kind: 'replace', start: 10, end: 11, text: sample % 2 ? 'Y' : 'X' },
          doc.revision,
        );
      edits.push(performance.now() - startEdit);
      if (store) assert.equal(store.revision(), before);
      const postEdit = doc.work(),
        started = performance.now();
      const pending = doc.save();

      await pending;
      saves.push(performance.now() - started);
      const metrics = diff(store.metrics, counts),
        phase = store.metrics.nativeLast;
      const editWork = diff(postEdit, previous),
        saveWork = diff(doc.work(), postEdit);
      assert.deepEqual(phase.blocks, ['text']);
      assert.equal(phase.fullCaptures + phase.semanticInventories + metrics.ownerScans, 0);
      assert.equal(phase.changedRecords, 2 + shape.marks);
      assert.equal(phase.remaining, 0);
      assert.equal(phase.capturedRecords, 2 + 2 * shape.marks);
      if (!shape.marks) assert.equal(metrics.canonicalReads, 5);
      assert.equal(saveWork.textReads, 1);
      assert.equal(saveWork.blockReads, 8);
      assert.equal(editWork.blockReads, 0);
      if (shape.fixed) assert.equal(phase.snapshotBytes, runs[0].traces[sample].phase.snapshotBytes);
      traces.push({ phase, metrics, files: fileSizes(directory), editWork, saveWork });
      const exportStart = performance.now(),
        exported = await storage.read(title);
      exports.push(performance.now() - exportStart);
      assert.equal(exported.bytes, doc.captureForDerivation().bytes);
    }
    // Optional GC samples outside timed work. Shared process and fixture
    // roots remain. Differences cannot be attributed solely to one owner.
    const residency = {};
    if (global.gc) {
      global.gc();
      residency.live = process.memoryUsage();
    }
    doc.close();
    doc = undefined;
    await new Promise((resolve) => setImmediate(resolve));
    if (global.gc) {
      global.gc();
      residency.closed = process.memoryUsage();
    }
    const liveInventory = fileSizes(directory),
      liveBytes = bytes(directory);
    let stable, layout, receipt, canonical;
    if (store) {
      store.db.pragma('wal_checkpoint(TRUNCATE)');
      stable = bytes(directory);
      layout = allocation(store.db);
      receipt = receiptAccounting(store.db);
      canonical = canonicalExportFingerprint(store.db);
    }

    runs.push({
      shape,
      revision,
      seed,
      first,
      diagnostic,
      residency,
      baseline,
      generation: acknowledged.token,
      initialMs,
      initialTrace,
      cold: stats(cold),
      warm: stats(warm),
      memory,
      maxRSS: process.resourceUsage().maxRSS,
      edit: stats(edits),
      undo,
      redo,
      saves: stats(saves),
      exports: stats(exports),
      traces,
      liveInventory,
      liveBytes,
      stable,
      layout,
      receipt,
      canonical,
    });
    console.error(profile, shapeIndex, runs.at(-1).cold.median);
    store?.close();
    store = undefined;
  }
  console.log(JSON.stringify({ profile, node: process.version, revision, runs }));
} finally {
  store?.close();
  rmSync(root, { recursive: true, force: true });
}
