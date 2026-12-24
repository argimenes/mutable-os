/** Offline FE2 qualification. Bind the tested tree and frozen evidence
 * before admitting any source findings. Errors escape to the pilot as
 * UNKNOWN. No process here can mutate a Cabinet or authorise adoption.
 * Glossary: ../../ontology/glossary.md#term-revision, #term-witness. */
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';
const design = '75ab082032fc6f549ef99bd26e581d4b031bcb49';
const tested = '2cb9b4854937b4c857a743bdf5d141d71e090047';
const evidence = '6f8fc29dc51cdae1c1fe4c5dd4b6be517c980a7d';
const prior = '8ab3cb361ab51d4248b55565ac625c1131d2d430';
const hash = (bytes) => createHash('sha256').update(bytes).digest('hex');

/** Reconcile a captured run to its independently generated control. A
 * random operation, receipt or checkpoint ID never identifies an authored
 * page. Compare every actually captured ordered row and exact export hash. */
function compareMarks(control, trial) {
  assert.equal(control.exportDigest, trial.exportDigest);
  assert.deepEqual(control.extent.segments, trial.extent.segments);
  assert.deepEqual(control.extent.header, trial.extent.header);
  const semanticPages = (run) => run.pages.map(({ ms, ...page }) => page);
  assert.deepEqual(semanticPages(control), semanticPages(trial));
  assert.equal(trial.layout.counts.facta_value_index, trial.documents + 1);
  assert.equal(trial.extent.segments.length, trial.fanout);
  for (const run of [control, trial]) {
    assert.equal(run.integrity, true);
    assert.equal(run.stable['facta.db-wal'], 0);
    assert.equal(run.layout.pages * run.layout.pageSize, run.stable['facta.db']);
    assert.equal(run.canonical.records, 2 + 4 * run.documents + run.marks * (1 + run.fanout));
    assert.equal(run.physical.rows, run.canonical.records);
    assert.equal(run.metrics.ownerScans, 0);
    assert.equal(run.writes.samples.length, run.documents);
    for (const [probe, index] of Object.entries({
      source: 'compact_source_order',
      segments: 'standoff_header',
      start: 'standoff_start',
      end: 'standoff_end',
      binding: 'native_binding',
      owner: 'node_by_owner_scope',
    }))
      assert.ok(
        run.plans[probe].some((line) => line.includes('facta_' + index)),
        probe,
      );
  }
}

/** Recheck every actual Save, independently of timing and aggregate
 * counts. Preserve the distinction between shifted and remote annotations. */
function checkResidents(candidate, reference) {
  assert.equal(candidate.revision, tested);
  assert.equal(candidate.runs.length, 9);
  for (const [i, run] of candidate.runs.entries()) {
    const base = reference.runs[i];
    assert.deepEqual(run.shape, base.shape);
    assert.equal(run.seed, base.seed);
    const { phases, wire, counters } = run.diagnostic;
    assert.equal(phases.profiles, 1);
    assert.equal(phases.residents, 1);
    assert.equal(phases.unique, phases.bodies);
    assert.equal(phases.unique, counters.canonicalReads);
    assert.deepEqual(wire, []);
    assert.equal(run.traces.length, run.shape.samples);
    for (const { phase, metrics, saveWork } of run.traces) {
      assert.deepEqual(phase.blocks, ['text']);
      assert.equal(phase.changedRecords, 2 + run.shape.marks);
      assert.equal(metrics.canonicalWrites, phase.changedRecords);
      assert.equal(
        phase.fullCaptures + phase.semanticInventories + metrics.ownerScans + phase.remaining,
        0,
      );
      assert.equal(saveWork.textReads, 1);
    }
  }
}

export function verify(pinned) {
  for (const name of ['pilot.mjs', 'cases.json', 'catalogue.json', 'design-results.json'])
    pinned(design, name);
  const book = JSON.parse(pinned(design, 'catalogue.json'));
  const manifest = JSON.parse(pinned(evidence, 'proofs.json'));
  assert.equal(manifest.tested, tested);
  execFileSync('git', ['diff', '--exit-code', tested, '--', 'metamorphosis/chrysalis-i'], {
    stdio: 'ignore',
  });
  const buffers = new Map();
  for (const [file, digest] of Object.entries(manifest.files)) {
    const bytes = pinned(evidence, file);
    assert.equal(hash(bytes), digest, file);
    buffers.set(file, bytes);
  }
  const raw = (name) => buffers.get('evidence/' + name).toString();
  const json = (name) => JSON.parse(raw(name + '.json'));
  for (const [file, count] of [
    ['qualification', 23],
    ['file-provider', 2],
    ['probes', 3],
  ]) {
    const tap = raw(file + '.tap');
    assert.match(tap, new RegExp('# pass ' + count + '\\n# fail 0'));
  }
  assert.match(raw('before.tap'), /not ok 1 - FE2 identified/);
  assert.match(raw('typecheck.log'), /exit=0/);
  for (const key of [
    'actualStockCardex',
    'actualNativeOwner',
    'sourceTab',
    'manualSave',
    'readOnlyQuery',
    'recordedQuery',
  ])
    assert.equal(json('mounted')[key], true);
  const control = JSON.parse(
    execFileSync('git', [
      'show',
      prior + ':metamorphosis/verification/facta-ii-native-admission-i/evidence/direct.json',
    ]),
  );
  checkResidents(json('native'), control);
  assert.equal(json('cross').fallbacks.length, 8);
  for (const count of [2, 50, 200]) {
    const a = json('prior-' + count),
      b = json('combined-' + count);
    assert.equal(a.revision, prior);
    assert.equal(b.revision, tested);
    assert.equal(b.documents, count);
    assert.equal(b.fanout, count === 2 ? 4 : 1);
    compareMarks(a, b);
  }
  compareMarks(json('prior-50'), json('orders-50'));
  for (const mode of ['orders', 'values', 'policy', 'compact', 'combined'])
    compareMarks(json('orders-5'), json(mode + '-5'));
  const roleRuns = json('roles').runs;
  assert.deepEqual(
    roleRuns.map((r) => r.incidenceCount),
    [25000, 100000],
  );
  for (const run of roleRuns) {
    assert.equal(run.canonicalBefore.digest, run.canonicalAfter.digest);
    assert.equal(Object.keys(run.comparisons).length, 5);
    for (const { legacy, facta } of Object.values(run.comparisons))
      assert.deepEqual(legacy.ids, facta.ids);
  }
  assert.deepEqual(
    json('range').map((r) => [r.size, r.op, r.samples.length]),
    [
      [5000, 'eq', 25],
      [5000, 'ge', 25],
      [20000, 'eq', 25],
      [20000, 'ge', 25],
    ],
  );
  const context = {
    ...manifest.context,
    authority: book.authority,
    contract: book.contract,
    revision: tested,
    evidence,
    phase: 'qualification',
    reviewer: book.reviewer,
  };
  const rows = manifest.decisions.map(([id, action, kind, locator]) => ({
    id,
    key: context,
    action,
    locator,
    facts: kind === 'unresolved' ? [] : book.predicates[kind],
    edges: [['entry', 'local', 'effect', 'local']],
  }));
  for (const index of Object.keys(json('combined-50').indexes))
    assert(
      rows.some((row) => row.id === index && row.action === 'maintain'),
      index,
    );
  assert.equal(rows.length, new Set(rows.map((row) => row.id)).size);
  return { context, rows };
}
