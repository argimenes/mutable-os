/** Offline FCI-01A experimental copy. Keep the conditioned closure and
 * conflict precedence. A separate pinned catalogue owns facts, the case
 * file selects them. No access to the application or authority to waive.
 * Glossary: ../../ontology/glossary.md#term-witness, #term-revision. */
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { isDeepStrictEqual as equal } from 'node:util';
import { execFileSync } from 'node:child_process';
const hash = (value) => createHash('sha256').update(value).digest('hex');
const raw = (name) => readFileSync(new URL(name, import.meta.url));
const read = (name) => {
  const data = raw(name);
  assert(data.length <= 1048576);
  return JSON.parse(data);
};
const rules = read('rules.json'),
  catalogue = read('catalogue.json'),
  fixtures = read('fixtures.json');
const stages = Object.keys(rules.obligations);
const compatible = 'COMPATIBLE-IN-DECLARED-SCOPE';
const design = catalogue.candidate.revision;
const pin = (value) => typeof value === 'string' && /^[a-f0-9]{40}$/.test(value);
const folder = 'metamorphosis/verification/facta-ii-native-admission-i/';
/** Match the evidence actually on disk against immutable Git content. */
export function pinned(revision, name) {
  assert(pin(revision) && /^[A-Za-z0-9./-]+$/.test(name) && !name.includes('..'));
  const data = raw(name);
  assert.equal(
    hash(data),
    hash(execFileSync('git', ['show', revision + ':' + folder + name], { maxBuffer: 32 * 1024 * 1024 })),
  );
  return data;
}
for (const name of [
  'rules.json',
  'fixtures.json',
  'design.md',
  'cases.json',
  'evidence/checkpoint.json',
])
  pinned(design, name);
assert(
  read('evidence/checkpoint.json').runs.every(
    (r) => r.diagnostic.wire.map((x) => x.method).join() === 'stringify,parse,parse',
  ),
);
/** Expand finite references to immutable catalogue entries. Fixture
 * variations are hypotheses with a different candidate from actual runs. */
function declaration(id, qualification) {
  const base = qualification ?? catalogue[id] ?? catalogue.candidate;
  const spec = fixtures[id] ?? base;
  const context = {
    version: rules.version,
    scenario: rules.scenario,
    authority: rules.authority,
    candidate: fixtures[id] ? 'fixture/' + id : base.candidate,
    revision: base.revision,
    evidence: base.evidence,
    phase: spec.phase ?? 'design',
    owner: 'binding.owner',
    generation: 'snapshot.head',
    reviewer: rules.reviewer,
  };
  const rows = [];
  function add(fact) {
    rows.push({
      id: id + '/' + rows.length,
      key: context,
      fact,
      source: base.path,
      witness: base.locator,
    });
  }
  add(['applicable', spec.applicable !== null]);
  for (const [i, name] of stages.entries()) {
    // The tests require separate post-load journeys, never an automatic
    // Save or export on acquisition. Only causal dependencies enter closure.
    if (!['Save', 'Consumers'].includes(name))
      add(['must', stages[i - 1] ?? 'Load', name, 'cold', 'cold']);
    if (spec.gap !== name && id !== 'checkpoint')
      add(['proof', name, rules.obligations[name], base.proofs?.[name] ?? base.path]);
  }
  for (const edge of [...(spec.edges ?? []), spec.edge, spec.next].filter(Boolean))
    add(['must', ...edge]);
  if (spec.optional) add(['optional', ...spec.optional]);
  if (spec.observation) add(['observe', spec.observation]);
  if (spec.distinct) add(['domains', ...spec.distinct]);
  if (spec.repeat) {
    const need = Object.fromEntries(rules.reuseKeys.map((k) => [k, 'same/' + k]));
    const have = { ...need };
    if (spec.changed) have[spec.changed] = 'other';
    add([
      'repeat',
      {
        need,
        have,
        before: spec.before ?? true,
        required: [spec.repeat],
        verified: spec.verified ?? [spec.repeat],
        review: spec.reason ? null : rules.review,
      },
    ]);
  }
  return { context, rows };
}
/** Join only mandatory edges with exact input condition. Report both
 * gaps and proved conflicts, including when another obligation is missing. */
export function evaluate(input, trust) {
  const unknown = [],
    conflicts = [],
    proofs = [],
    edges = [],
    reported = new Set();
  try {
    const { context, rows } = input;
    if (
      !equal(context, trust.context) ||
      !pin(context.revision) ||
      !pin(context.evidence) ||
      !Array.isArray(rows) ||
      rows.length > 256 ||
      Buffer.byteLength(JSON.stringify(input)) > 1048576
    )
      throw Error();
    let applicable = false;
    const ids = new Set(),
      effects = ['Load', 'Bridge', ...rules.forbidden, ...stages];
    for (const row of [...rows].sort((a, b) => (a.id < b.id ? -1 : a.id > b.id ? 1 : 0))) {
      const { id, key, fact } = row;
      if (
        ids.has(id) ||
        !equal(context, key) ||
        !equal(
          row,
          trust.rows.find((t) => t.id === id),
        )
      ) {
        unknown.push('untrusted ' + id);
        continue;
      }
      ids.add(id);
      const [kind, name, value, pre, post] = fact;
      if (kind === 'applicable') applicable = name === true;
      else if (
        kind === 'must' &&
        effects.includes(name) &&
        effects.includes(value) &&
        [pre, post].every((c) => rules.conditions.includes(c))
      )
        edges.push({ id, name, value, pre, post });
      else if (
        kind === 'proof' &&
        stages.includes(name) &&
        value === rules.obligations[name] &&
        post === undefined &&
        pre
      ) {
        reported.add(name);
        proofs.push(row);
      } else if (
        kind === 'observe' &&
        context.phase === 'qualification' &&
        rules.forbidden.includes(name)
      ) {
        if (applicable) conflicts.push({ reason: 'candidate-violation', id, name });
      } else if (kind === 'repeat') {
        const failed = rules.reuseKeys.filter((k) => !name.need[k] || name.need[k] !== name.have[k]);
        const absent = name.required.filter((k) => !name.verified.includes(k));
        if (
          failed.length ||
          absent.length ||
          !name.before ||
          !equal(name.review, rules.review) ||
          !applicable
        )
          unknown.push({ id, failed, absent, before: name.before, review: name.review });
        else
          conflicts.push({
            reason: 'structural-conflict',
            rule:
              value ??
              (name.required[0] === 'representation' ? 'RepresentationReuse' : 'ValidationReuse'),
            row,
          });
      } else if (kind === 'optional' || kind === 'domains') proofs.push(row);
      else unknown.push('unsupported ' + id);
    }
    if (!applicable) unknown.push('applicability');
    for (const row of trust.rows) if (!ids.has(row.id)) unknown.push('missing ' + row.id);
    const queue = [['Load', 'cold', []]],
      visited = new Set();
    for (const [effect, condition, path] of queue) {
      const pair = effect + '/' + condition;
      if (visited.has(pair)) continue;
      visited.add(pair);
      if (applicable && rules.forbidden.includes(effect))
        conflicts.push({ reason: 'structural-conflict', effect, path });
      for (const edge of edges)
        if (edge.name === effect && edge.pre === condition)
          queue.push([edge.value, edge.post, [...path, edge.id]]);
    }
    for (const stage of stages)
      if (
        !reported.has(stage) ||
        (!['Consumers', 'Save'].includes(stage) && !visited.has(stage + '/cold'))
      )
        unknown.push('missing proof or coverage ' + stage);
    proofs.push({ closure: [...visited], edges });
  } catch {
    unknown.push('malformed');
  }
  return {
    verdict: conflicts.length ? 'CONFLICT' : unknown.length ? 'UNKNOWN' : compatible,
    conflicts,
    unknown,
    proofs,
    grantsAuthority: false,
  };
}
const output = {
  rules: hash(raw('rules.json')),
  pilot: hash(raw('pilot.mjs')),
  catalogue: hash(raw('catalogue.json')),
  cases: [],
};
for (const [name, id, expected, change] of read('cases.json')) {
  const trust = declaration(id),
    input = structuredClone(trust);
  if (change === 'candidate' || change === 'revision')
    input.rows[1].key = { ...input.context, [change]: 'f'.repeat(40) };
  if (change === 'missing') input.rows.pop();
  if (change === 'property') input.rows[2].fact[2] = 'fabricated';
  if (change === 'waiver') input.rows.push({ ...input.rows[0], id: 'extra', fact: ['exception'] });
  if (change === 'malformed') input.rows = null;
  if (change === 'qualification') input.context.phase = 'qualification';
  const actual = evaluate(input, trust);
  assert.equal(actual.verdict, expected, name);
  output.cases.push({ name, context: input.context, ...actual });
}
if (process.argv[2] === 'qualification') {
  pinned('d26bcdd9ff8fefa998e72fe3d48f3d71ce586218', 'catalogue.json');
  const { verify } = await import('./witness.mjs');
  try {
    const tested = verify(pinned);
    const trust = declaration('tested', tested);
    const input = read('input.json');
    output.tested = { context: trust.context, ...evaluate(input, trust) };
    // Challenge the exact tested evidence binding independently of fixtures.
    for (const change of ['revision', 'evidence', 'proof', 'grant']) {
      const invalid = structuredClone(input);
      if (change === 'proof') invalid.rows.pop();
      else if (change === 'grant') invalid.rows[0].fact = ['exception', 'invented'];
      else invalid.context[change] = '0'.repeat(40);
      assert.equal(evaluate(invalid, trust).verdict, 'UNKNOWN');
    }
  } catch (error) {
    output.tested = { verdict: 'UNKNOWN', unknown: [error.message], grantsAuthority: false };
  }
  if (output.tested.verdict !== compatible) process.exitCode = 1;
}
console.log(JSON.stringify(output));
