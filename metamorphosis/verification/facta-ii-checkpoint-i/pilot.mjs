/** Offline compatibility pilot. The caller supplies an independently pinned
 * context and evidence catalogue. JSON rows cannot call code or grant rights.
 * Glossary: ../../ontology/glossary.md#term-witness, #term-revision.
 */
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { isDeepStrictEqual as equal } from 'node:util';

const governance = 'eecb95ab6316e22f1e085fbe29526119732d3071';
const design = '374061e2fe449cf93eb909ecc24ccc8c0cd11867';
const inherited = 'bb1b590919fbe9c9c6220573d6aaf75e24948762';
const inventory = {
  Integrity: ['invariant', 'Recoverable', 'W01'],
  Owner: ['invariant', 'Coherent', 'W02'],
  Acknowledgement: ['invariant', 'Exact', 'W03'],
  Admission: ['constraint', 'Conditional', 'W04'],
  Independence: ['constraint', 'Separate', 'W05'],
  Sources: ['invariant', 'Current', 'W06'],
  Locality: ['constraint', 'Local', 'B01'],
};
const effects = [
  'Save',
  'Capture',
  'Serialise',
  'Whole',
  'Journal',
  'Install',
  'Ack',
  ...Object.values(inventory).map((v) => v[1]),
];
const conditions = ['known', 'other'];
const compatible = 'COMPATIBLE-IN-DECLARED-SCOPE';
const hash = (value) => createHash('sha256').update(value).digest('hex');
const pin = (value) => typeof value === 'string' && /^[0-9a-f]{40}$/.test(value);

/** Evaluate one finite declaration. Each dependency joins the same context
 * and exact incoming condition. Paths are proofs over supplied facts only.
 * Keep established violations even when another obligation lacks evidence. */
export function evaluate(input, trust) {
  const unknown = [],
    conflicts = [],
    proofs = [],
    edges = [],
    needs = new Map(),
    bans = new Map(),
    reported = new Set();
  const verdict = () => ({
    verdict: conflicts.length ? 'CONFLICT' : unknown.length ? 'UNKNOWN' : compatible,
    conflicts,
    unknown,
    proofs,
    grantsAuthority: false,
  });
  const gap = (reason, id) => unknown.push({ reason, id });
  try {
    const { context, rows } = input;
    if (
      !equal(context, trust.context) ||
      !Array.isArray(rows) ||
      rows.length > 256 ||
      Buffer.byteLength(JSON.stringify(input)) > 1048576 ||
      !pin(context.candidate) ||
      !pin(context.governing) ||
      context.governing !== governance ||
      context.version !== 1 ||
      context.scenario !== 'ordinary' ||
      !['design', 'qualification'].includes(context.phase) ||
      (context.phase==='design'&&context.candidate!==(context.materialisation==='FullWire@2'?inherited:design)) ||
      (context.phase==='qualification'&&context.materialisation!=='OwnerGroups@3') ||
      !context.owner ||
      !context.basis ||
      context.authority !== 'Facta-II-Checkpoint-I' ||
      !['FullWire@2', 'OwnerGroups@3'].includes(context.materialisation) ||
      !pin(context.proof) ||
      context.owner !== 'resident/native' ||
      context.basis !== 'acknowledged-predecessor' ||
      !equal(Object.keys(input).sort(), ['context', 'rows'])
    ) {
      gap('invalid-scope');
      return verdict();
    }
    const ids = new Set(),
      seen = new Set();
    const ordered = [...rows].sort((a, b) => (a.id < b.id ? -1 : a.id > b.id ? 1 : 0));
    const usable = [];
    for (const row of ordered) {
      const { id, key, proof, fact } = row;
      if (
        typeof id !== 'string' ||
        !id ||
        ids.has(id) ||
        !Array.isArray(fact) ||
        !fact.every((v) => typeof v === 'string') ||
        !equal(Object.keys(row).sort(), ['fact', 'id', 'key', 'proof'])
      ) {
        gap('invalid-row', id);
        continue;
      }
      ids.add(id);
      if (
        key !== hash(JSON.stringify(context)) ||
        !Object.hasOwn(trust.evidence, id) ||
        !equal(proof, trust.evidence[id]) ||
        !proof?.locator ||
        typeof proof.locator !== 'string' ||
        !equal(fact, trust.facts[id]) ||
        proof.phase !== context.phase ||
        proof.pin !== context.proof ||
        proof.status !== 'admitted' ||
        proof.result !== (context.phase === 'design' ? 'derived' : 'passed')
      ) {
        gap('unproven-or-stale', id);
        continue;
      }
      usable.push(row);
    }
    for (const id of Object.keys(trust.facts)) if (!ids.has(id)) gap('incomplete-catalogue', id);
    for (const { id, fact } of usable) {
      const [kind, name, value, mode, pre, post] = fact;
      if (
        kind === 'obligation' &&
        Object.hasOwn(inventory, name) &&
        fact.length === 4 &&
        value === inventory[name][0]
      ) {
        if (seen.has(name)) gap('contradictory-inventory', id);
        seen.add(name);
        if (mode !== 'applicable') {
          gap('unknown-applicability', id);
          continue;
        }
        needs.set(inventory[name][1], id);
        if (name === 'Locality') bans.set('Whole', id);
      } else if (
        kind === 'exclude' &&
        name === 'FileBytes' &&
        value === 'graph-only' &&
        fact.length === 3
      ) {
        seen.add(name);
      } else if (
        kind === 'edge' &&
        fact.length === 6 &&
        effects.includes(name) &&
        effects.includes(value) &&
        conditions.includes(pre) &&
        conditions.includes(post)
      ) {
        if (mode === 'must') edges.push({ id, name, value, pre, post });
        else if (!['export', 'recovery', 'initial'].includes(mode)) gap('conditional', id);
      } else if (
        kind === 'discharge' &&
        Object.hasOwn(inventory, name) &&
        fact.length === 4 &&
        value === inventory[name][1] &&
        mode === inventory[name][2]
      ) {
        if (reported.has(name)) gap('competing-proof', id);
        reported.add(name);
        proofs.push({ id, name, value, witness: mode });
      } else if (
        kind === 'observe' &&
        effects.includes(name) &&
        fact.length === 2 &&
        context.phase === 'qualification'
      ) {
        // One witnessed path refutes a candidate even when no mandatory path exists.
      } else if (kind === 'require' && effects.includes(name) && fact.length === 2) needs.set(name, id);
      else gap('unsupported-or-exception', id);
    }
    for (const name of [...Object.keys(inventory), 'FileBytes']) {
      if (!seen.has(name)) gap('missing-inventory', name);
      if (name !== 'FileBytes' && !reported.has(name)) gap('missing-proof', name);
    }
    for (const [effect, ban] of bans) {
      if (needs.has(effect))
        conflicts.push({ reason: 'governing-conflict', ban, requires: needs.get(effect) });
      for (const row of usable)
        if (equal(row.fact, ['observe', effect]) && context.phase === 'qualification')
          conflicts.push({ reason: 'candidate-violation', ban, id: row.id });
    }
    const queue = [['Save', 'known', []]],
      visited = new Set();
    for (const [effect, condition, path] of queue) {
      const pair = effect + '/' + condition;
      if (visited.has(pair)) continue;
      visited.add(pair);
      if (bans.has(effect))
        conflicts.push({ reason: 'structural-conflict', ban: bans.get(effect), path });
      for (const edge of edges)
        if (edge.name === effect && edge.pre === condition)
          queue.push([edge.value, edge.post, [...path, edge.id]]);
    }
    const required =
      context.materialisation === 'FullWire@2'
        ? ['Capture', 'Serialise', 'Whole', 'Ack']
        : ['Journal', 'Install', 'Ack'];
    for (const step of required)
      if (!visited.has(step + '/known')) gap('incomplete-entry-coverage', step);
    for (const [effect, id] of needs)
      if (!bans.has(effect) && !Object.values(inventory).some((v) => v[1] === effect))
        gap('additional-undischarged-obligation', id);
    proofs.push({ closure: [...visited] });
  } catch {
    gap('malformed');
  }
  return verdict();
}

/** Instantiate the audited inventory. Evidence status is supplied by the
 * author of the design or the separately committed witness manifest. */
function declarations(old, qualification) {
  const phase = qualification ? 'qualification' : 'design';
  const context = {
    version: 1,
    scenario: 'ordinary',
    owner: 'resident/native',
    basis: 'acknowledged-predecessor',
    authority: 'Facta-II-Checkpoint-I',
    materialisation: old ? 'FullWire@2' : 'OwnerGroups@3',
    candidate: qualification?.executable ?? (old ? inherited : design),
    governing: governance,
    phase,
    proof: qualification?.revision ?? (old ? inherited : design),
  };
  const rows = [];
  function add(id, fact, locator, result = qualification ? 'passed' : 'derived') {
    rows.push({
      id,
      key: hash(JSON.stringify(context)),
      fact,
      proof: {
        pin: context.proof,
        phase,
        locator,
        status: 'admitted',
        result,
        sourceRevision: locator.startsWith('commission.smp') ? governance : context.proof,
        role:
          fact[0] === 'edge'
            ? 'dependency'
            : fact[0] === 'discharge'
              ? 'obligation-proof'
              : 'governing-declaration',
      },
    });
  }
  for (const [name, [type, effect, witness]] of Object.entries(inventory)) {
    add(name, ['obligation', name, type, 'applicable'], 'commission.smp#FCI-' + witness);
    if (!old)
      add(
        'proof-' + name,
        ['discharge', name, effect, witness],
        qualification?.cases[witness]?.locator ??
          'design.md#proposed-semanticon-and-algorithmica/' + witness,
        qualification ? (qualification.cases[witness]?.result ?? 'missing') : 'derived',
      );
  }
  add(
    'file',
    ['exclude', 'FileBytes', 'graph-only'],
    'commission.smp#FCI-01-Architectural-audit-and-disambiguation',
  );
  const chain = old
    ? ['Save', 'Capture', 'Serialise', 'Whole', 'Ack']
    : ['Save', 'Journal', 'Install', 'Ack'];
  for (let i = 1; i < chain.length; i++)
    add(
      'step' + i,
      ['edge', chain[i - 1], chain[i], 'must', 'known', 'known'],
      old
        ? [
            '',
            'application/resolver.mts:340',
            'application/document.mts:203',
            'application/document.mts:249',
            'application/storage.mjs:112',
          ][i]
        : (qualification?.route ?? 'design.md#proposed-semanticon-and-algorithmica/' + i),
    );
  add(
    'export',
    ['edge', 'Save', 'Whole', 'export', 'known', 'known'],
    'commission.smp#FCI-04-Graph-installation-and-persistence-economy',
  );
  return { context, rows };
}
const catalogue = ({ context, rows }) =>
  structuredClone({
    context,
    facts: Object.fromEntries(rows.map((r) => [r.id, r.fact])),
    evidence: Object.fromEntries(rows.map((r) => [r.id, r.proof])),
  });
const qualification = process.argv[2] ? JSON.parse(readFileSync(process.argv[2])) : undefined;
const output = { ruleDigest: hash(readFileSync(new URL(import.meta.url))), cases: [] };
/** Exercise disjoint conditions and phase mismatches without granting the
 * artificial fixtures any status as production evidence. */
function check(name, input, expected, mutate = () => {}) {
  const trust = catalogue(input);
  mutate(input);
  const actual = evaluate(input, trust);
  output.cases.push({ name, input, expected, actual });
  assert.equal(actual.verdict, expected, name);
  return actual;
}
check('malformed', {context:declarations(false).context,rows:[]},'UNKNOWN',d=>d.rows=null);
const old = check('inherited', declarations(true), 'CONFLICT');
assert.deepEqual(old.conflicts[0].path, ['step1', 'step2', 'step3']);
const fresh = () => declarations(false);
check('alternative', fresh(), compatible);
function variant(name, fact, expected, change) {
  const input = fresh();
  input.rows.push({ ...input.rows.at(-1), fact, id: 'extra' });
  return check(name, input, expected, change);
}
variant('direct', ['edge', 'Save', 'Whole', 'must', 'known', 'known'], 'CONFLICT');
variant('cycle', ['edge', 'Install', 'Save', 'must', 'known', 'known'], compatible);
variant('independent-recovery', ['edge', 'Save', 'Whole', 'recovery', 'known', 'known'], compatible);
variant('noncomposing', ['edge', 'Install', 'Whole', 'must', 'other', 'known'], compatible);
variant('conditional', ['edge', 'Save', 'Whole', 'maybe', 'known', 'known'], 'UNKNOWN');
variant('collision', ['require', 'Whole'], 'CONFLICT');
variant('exception', ['except', 'Locality'], 'UNKNOWN');
variant('unknown applicability', ['obligation', 'Owner', 'invariant', 'unknown'], 'UNKNOWN');
variant('contradiction', ['obligation', 'Owner', 'invariant', 'applicable'], 'UNKNOWN');
for (const field of ['candidate', 'owner', 'basis', 'phase', 'scenario']) {
  variant(
    'foreign ' + field,
    ['edge', 'Save', 'Whole', 'must', 'known', 'known'],
    'UNKNOWN',
    (input) => {
      input.rows.at(-1).key = hash(JSON.stringify({ ...input.context, [field]: 'foreign' }));
    },
  );
}
check('tampered row', fresh(), 'UNKNOWN', (d) => (d.rows.find((r) => r.id === 'step1').fact[2] = 'Ack'));
check('missing dependency', fresh(), 'UNKNOWN', (d) =>
  d.rows.splice(
    d.rows.findIndex((r) => r.id === 'step2'),
    1,
  ),
);
check('missing', fresh(), 'UNKNOWN', (d) => d.rows.shift());
check('expired', fresh(), 'UNKNOWN', (d) => (d.rows[0].proof.status = 'expired'));
check('wrong phase', fresh(), 'UNKNOWN', (d) => (d.rows[0].proof.phase = 'qualification'));
check('retained conflict', declarations(true), 'CONFLICT', (d) => d.rows.shift());
check(
  'future witnesses unavailable',
  declarations(false, { revision: design, executable: inherited, cases: {} }),
  'UNKNOWN',
);
const observed = declarations(false, { revision: design, executable: inherited, cases: {} });
observed.rows.push({ ...observed.rows.at(-1), id: 'trace', fact: ['observe', 'Whole'] });
assert.equal(check('observed fixture', observed, 'CONFLICT').conflicts[0].reason, 'candidate-violation');
if (qualification) {
  assert.ok(pin(qualification.executable) && pin(qualification.revision));
  const actual = declarations(false, qualification);
  const trust = catalogue(actual);
  // Witness files must belong to the same reviewed implementation.
  for(const row of actual.rows.filter(r=>r.fact[0]==='discharge')){
    if(qualification.cases[row.fact[3]]?.executable!==actual.context.candidate)row.proof.status='mismatched';
  }
  // Bind the reviewed declarations to the exact raw bytes supplied by the
  // witness packet. No subprocess or source evaluation at rule time.
  for (const row of actual.rows.filter((r) => r.fact[0] === 'discharge')) {
    const evidence = qualification.cases[row.fact[3]];
    const path = evidence?.file;
    if (!/^[a-z-]+\.(json|tap|log)$/.test(path)) row.proof.status = 'unsupported';
    else {
      try {
        const raw = readFileSync(new URL('evidence/' + path, import.meta.url));
        if (hash(raw) !== evidence.sha256) {
          row.proof.status = 'stale';
          continue;
        }
        const witness=row.fact[3];
        const expectedFile={W01:'qualification.tap',W02:'qualification.tap',W03:'qualification.tap',
          W04:'qualification.tap',W05:'file-provider.tap',W06:'mounted.log',B01:'native-final.json'}[witness];
        if(path!==expectedFile)row.proof.status='wrong-witness';
        if(path.endsWith('.tap')){
          const cases=raw.toString().split('\n');
          if(!cases.includes('# fail 0')||!cases.includes(path==='qualification.tap'?'# pass 17':'# pass 2'))
            row.proof.status='incomplete';
        }
        if(path==='mounted.log'){
          const mounted=JSON.parse(raw);
          if(!mounted.actualStockCardex||!mounted.actualNativeOwner||!mounted.manualSave||!mounted.sourceTab)
            row.proof.status='incomplete';
        }
        if (path === 'native-final.json') {
          const runs = JSON.parse(raw).runs;
          const traces = runs.flatMap((r) => r.traces);
          if (runs.length !== 9 || traces.length !== 140) row.proof.status = 'missing';
          if (
            traces.some(
              (t) => t.phase.fullCaptures || t.metrics.ownerScans || t.phase.semanticInventories,
            )
          ) {
            const observation = { ...row, id: 'whole-trace', fact: ['observe', 'Whole'] };
            trust.facts[observation.id] = observation.fact;
            trust.evidence[observation.id] = observation.proof;
            actual.rows.push(observation);
          }
          for (const run of runs)
            for (const t of run.traces) {
              if (
                t.phase.fullCaptures!==0||t.phase.semanticInventories!==0||t.metrics.ownerScans!==0||
                !equal(t.phase.blocks, ['text']) ||
                t.metrics.canonicalWrites !== 2 + run.shape.marks ||
                t.metrics.canonicalReads !== 5 + run.shape.marks ||
                t.saveWork.textReads !== 1 ||
                t.saveWork.blockReads !== 8 ||
                t.phase.capturedRecords !== 2 + 2 * run.shape.marks ||
                t.phase.remaining !== 0
              )
                row.proof.status = 'unresolved';
            }
        }
      } catch {
        row.proof.status = 'missing';
      }
    }
  }
  const result = evaluate(actual, trust);
  output.cases.push({
    name: 'actual qualification',
    input: actual,
    expected: compatible,
    actual: result,
  });
  if (result.verdict !== compatible) process.exitCode = 1;
}
console.log(JSON.stringify(output));
