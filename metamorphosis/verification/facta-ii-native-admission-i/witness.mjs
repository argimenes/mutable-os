/** Check observed outcomes against a separately pinned qualification catalogue.
 * Exports no runtime capability. The exact source-to-test mapping is a review
 * judgement, never derived from a test count.
 * Glossary: ../../ontology/glossary.md#term-witness, #term-checkpoint. */
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { execFileSync } from 'node:child_process';
const executable = '5b2d64c5da7421647f45193b6213bf50ba2451ea';
const evidence = 'f2e489f5460174f417b6244dcbcb1b4b3b9bc1d5';
const digest = (bytes) => createHash('sha256').update(bytes).digest('hex');
/** Verify raw file bytes at their Git revision, then require actual causal
 * operations. Missing or conflicting attestation invalidates the proof. */
export function verify(pinned) {
  const admission = JSON.parse(pinned(evidence, 'proofs.json'));
  assert.equal(admission.revision, executable);
  assert.equal(admission.phase, 'qualification');
  assert.equal(admission.candidate, 'PrivateNativeAdmission@3');
  const data = {};
  for (const [file, hash] of Object.entries(admission.files)) {
    const bytes = pinned(evidence, 'evidence/' + file);
    assert.equal(digest(bytes), hash, file);
    data[file] = file.endsWith('.json') ? JSON.parse(bytes) : bytes.toString();
  }
  const tree = (rev) =>
    execFileSync('git', ['rev-parse', rev + ':metamorphosis/chrysalis-i'], { encoding: 'utf8' }).trim();
  assert.equal(tree(executable), tree(evidence));
  const current = data['direct.json'],
    prior = data['checkpoint.json'];
  assert.equal(current.revision, executable);
  assert.equal(current.runs.length, 9);
  let samples = 0;
  for (const [index, run] of current.runs.entries()) {
    const old = prior.runs[index],
      { counters, phases, wire, total, plans, coldCalls, warmCalls } = run.diagnostic;
    assert.deepEqual(run.shape, old.shape);
    assert.equal(run.first.bytes, old.first.bytes);
    assert.equal(run.generation, old.generation);
    assert.equal(run.baseline.digest, old.baseline.digest);
    assert.equal(run.cold.count, old.cold.count);
    assert.equal(run.warm.count, run.cold.count);
    assert.equal(run.revision, executable);
    assert.equal(run.traces.length, run.shape.samples);
    assert.equal(run.exports.count, run.traces.length);
    assert.equal(coldCalls, 5);
    assert.equal(warmCalls, 1);
    assert(plans.some((p) => p.plan.some((r) => r.detail.includes('facta_node_by_owner_scope'))));
    assert.equal(counters.ownerScans, 1);
    assert.equal(counters.canonicalReads, old.diagnostic.counters.canonicalReads - 1);
    assert.equal(total.canonicalReads, counters.canonicalReads);
    assert.equal(total.canonicalWrites + total.dictionaryAdds + total.commits, 0);
    assert.equal(phases.unique, counters.canonicalReads);
    assert.equal(phases.bodies, phases.unique);
    assert.equal(phases.textDigests, run.shape.blocks);
    assert.equal(phases.segments, run.shape.marks + 2 * (run.shape.remoteMarks ?? 0));
    for (const metric of ['ownerSqlMs', 'receiptMs', 'joinMs', 'profileMs', 'residentMs', 'basisMs'])
      assert(phases[metric] >= 0);
    assert.equal(phases.profiles, 1);
    assert.equal(phases.residents, 1);
    assert.deepEqual(wire, []);
    for (const { phase, saveWork, metrics, editWork } of run.traces) {
      assert.equal(
        phase.fullCaptures +
          phase.semanticInventories +
          metrics.ownerScans +
          phase.remaining +
          editWork.blockReads,
        0,
      );
      assert.equal(phase.changedRecords, 2 + run.shape.marks);
      assert.equal(metrics.canonicalWrites, phase.changedRecords);
      assert.equal(saveWork.textReads, 1);
      assert.equal(phase.dirty, false);
      samples++;
    }
  }
  assert.equal(samples, 140);
  const tap = data['qualification.tap'];
  for (const name of [
    'FNA W01 one owner',
    'FNA W01 body proof',
    'FNA W02 reject damaged',
    'FNA W03 revoked',
    'W03 queued immutable A then B under after-commit',
    'W04 required rollback',
    'W06 saved scalar evidence',
    'W02 unproven partial',
    'W01–03, W06: exact records',
    'W04–05: real native owner',
    'W07: actual existing SDK',
  ])
    assert(
      tap.split('\n').some((line) => /^ok [0-9]+ - /.test(line) && line.includes(name)),
      name,
    );
  for (const damage of [
    'packed',
    'canonical',
    'missing',
    'count',
    'token',
    'root',
    'unsupported',
    'duplicate',
    'wrong-source',
    'wrong-order',
    'disconnected',
    'segment',
    'text-generation',
    'rank',
    'signed-zero',
    'unsafe-integer',
  ])
    assert(tap.includes('# refused ' + damage + '\n'), damage);
  assert(tap.includes('# Checkpoint opaque and qualified source bytes equal'));
  assert(tap.includes('# independent body proofs 12'));
  assert(tap.includes('# fail 0'));
  const folder = data['file-provider.tap'];
  assert(
    folder.includes('ok 1 - folder provider qualifies') &&
      folder.includes('ok 2 - a later explicit Save verifies'),
  );
  const browser = data['mounted.json'];
  for (const flag of [
    'actualStockCardex',
    'actualNativeOwner',
    'sourceTab',
    'manualSave',
    'readOnlyQuery',
    'recordedQuery',
  ])
    assert.equal(browser[flag], true);
  assert(browser.operations.filter((x) => x === 'native').length >= 6);
  assert.deepEqual(browser.operations.slice(-2), ['query', 'record-query']);
  const roles = data['roles.json'].runs;
  assert.deepEqual(
    roles.map((r) => r.incidenceCount),
    [25000, 100000],
  );
  for (const run of roles) {
    assert.equal(run.canonicalBefore.digest, run.canonicalAfter.digest);
    assert(run.plans.factaActual.some((x) => x.includes('facta_compact_role')));
    for (const key of [
      'Entity inverse 8',
      'Conjunction 2',
      'Conjunction 3',
      'Conjunction 5',
      'Literal expression',
    ]) {
      const pair = run.comparisons[key];
      assert(pair.facta.ids.length);
      assert.deepEqual(pair.facta.ids, pair.legacy.ids);
    }
  }
  const marks = data['marks.json'];
  assert.equal(marks.marks, 25000);
  const extents = (rows) => rows.map((r) => [r.document, r.property, r.startGap, r.endGap]);
  assert(marks.facta.rows.length && marks.sourcePlan.length);
  assert.deepEqual(extents(marks.facta.rows), extents(marks.legacy.rows));
  return { ...admission, evidence };
}
