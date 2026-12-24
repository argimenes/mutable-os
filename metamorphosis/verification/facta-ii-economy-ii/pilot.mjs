/** FE2/1 offline extension. The unchanged locality and reuse engines run
 * first. Each fact belongs to one complete subject and phase. Fixtures
 * describe implications, never production truth or execution authority.
 * Glossary: ../../ontology/glossary.md#term-witness, #term-revision. */
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { isDeepStrictEqual as same } from 'node:util';
const directory = 'metamorphosis/verification/';
const base = directory + 'facta-ii-economy-ii/';
const hash = (value) => createHash('sha256').update(value).digest('hex');
const read = (name) => readFileSync(base + name);
const json = (name) => JSON.parse(read(name));
const book = json('catalogue.json'),
  cases = json('cases.json');
const possible = 'COMPATIBLE-IN-DECLARED-SCOPE';
const authority = 'f8c80db75023ed19e78c74ec2886a13b407acc20';
const contract = '4460159c12e6feb6c517f3c19866af3b15862df7';
export function pinned(rev, path) {
  assert(/^[a-f0-9]{40}$/.test(rev) && /^[a-zA-Z0-9_./-]+$/.test(path) && !path.includes('..'));
  const expected = execFileSync('git', ['show', rev + ':' + base + path], { maxBuffer: 16000000 });
  assert.equal(hash(read(path)), hash(expected), path);
  return expected;
}
assert.equal(book.authority, authority);
assert.equal(book.contract, contract);
for (const source of Object.values(book.sources)) pinned(contract, source);
const old = directory + 'facta-ii-native-admission-i/',
  checkpoint = directory + 'facta-ii-checkpoint-i/';
const replay = [];
for (const [script, args, output] of [
  [checkpoint + 'pilot.mjs', [checkpoint + 'qualification.json'], old + 'evidence/locality.json'],
  [old + 'pilot.mjs', ['qualification'], old + 'qualification-results.json'],
]) {
  const raw = execFileSync(process.execPath, [script, ...args], { maxBuffer: 2000000 });
  assert.deepEqual(raw, readFileSync(output));
  replay.push({
    script,
    sha: hash(readFileSync(script)),
    cases: JSON.parse(raw).cases.length,
    result: hash(raw),
  });
}
/** Apply OJ1–9 and IJ1–6 only to admitted complete facts. The closure
 * visits each effect and incoming condition once, preserving its proof path.
 * Structural conflict wins without hiding separate evidence gaps. */
export function judge(input, trust) {
  const conflicts = [],
    unknown = [],
    proofs = [];
  try {
    if (
      !same(input.context, trust.context) ||
      !Array.isArray(input.rows) ||
      input.rows.length > 256 ||
      Buffer.byteLength(JSON.stringify(input)) > 1048576
    )
      throw Error();
    const used = new Set();
    for (const row of input.rows) {
      const { id, action, facts, edges, locator } = row;
      if (
        used.has(id) ||
        !same(
          row,
          trust.rows.find((x) => x.id === id),
        ) ||
        !same(row.key, input.context)
      ) {
        unknown.push('unbound ' + id);
        continue;
      }
      used.add(id);
      const queue = [['entry', 'local', []]],
        seen = new Set();
      for (const [node, condition, path] of queue) {
        const pair = node + '/' + condition;
        if (seen.has(pair)) continue;
        seen.add(pair);
        if (node === 'effect') {
          const has = (...names) => names.every((x) => facts.includes(x));
          const all = (kind) => has(...book.predicates[kind]);
          let rule;
          if (action === 'persist') {
            if (has('invariant', 'no-representation')) conflicts.push([id, 'OJ3', path]);
            else if (has('derivable', 'no-representation')) conflicts.push([id, 'OJ4', path]);
            else if (all('sequence')) rule = 'OJ5';
            else if (all('external')) rule = 'OJ8';
            else unknown.push([id, 'OJ9']);
          } else if (action === 'derive' && has('derivable', 'faithful')) rule = 'OJ6';
          else if (action === 'enumerate' && all('set')) rule = 'OJ7';
          else if (action === 'observe' && has('invariant'))
            conflicts.push([id, 'observed violation OJ1/2', path]);
          else if (action === 'maintain') {
            if (has('no-obligation')) conflicts.push([id, 'IJ2', path]);
            else if (has('equivalent', 'no-independent')) conflicts.push([id, 'IJ3', path]);
            else if (all('index')) rule = 'IJ1';
            else unknown.push([id, 'IJ4']);
          } else if (action === 'remove') {
            if (has('lost') || has('scan')) conflicts.push([id, 'IJ6', path]);
            else if (all('remove')) rule = 'IJ5';
            else unknown.push([id, 'IJ5']);
          } else if (action === 'probe' && has('scope') && input.context.phase === 'design')
            rule = 'bounded diagnostics FE2-04';
          else unknown.push([id, 'unsupported']);
          if (rule) proofs.push({ id, rule, path, locator, facts });
        }
        for (const [source, pre, target, post] of edges)
          if (source === node && condition === pre)
            queue.push([target, post, [...path, source + '/' + pre + '->' + target + '/' + post]]);
      }
      if (![...seen].some((p) => p.startsWith('effect/'))) unknown.push([id, 'unreachable']);
    }
    for (const row of trust.rows) if (!used.has(row.id)) unknown.push('missing ' + row.id);
    if (!used.size) unknown.push('empty');
  } catch {
    unknown.push('malformed');
  }
  return {
    verdict: conflicts.length ? 'CONFLICT' : unknown.length ? 'UNKNOWN' : possible,
    conflicts,
    unknown,
    proofs,
    grantsAuthority: false,
  };
}
const output = { version: 'FE2/1', replay, catalogue: hash(read('catalogue.json')), cases: [] };
function example(id, change) {
  const [classification, action, locator] = book.cases[id];
  const context = {
    authority,
    contract,
    candidate: 'FE2/1-' + id,
    revision: contract,
    evidence: contract,
    phase: 'design',
    scenario: 'fresh',
    cabinet: 'fixture',
    owner: 'owner1',
    collection: id,
    consumer: 'review',
    scope: 'isolated',
    generation: 1,
    reviewer: book.reviewer,
  };
  const facts = book.predicates[classification] ?? classification.split(' ');
  const edges = [
    ['entry', 'local', 'middle', 'local'],
    ['middle', 'local', 'effect', 'local'],
  ];
  if (id === 'conditional') edges.push(['entry', 'file', 'effect', 'file']);
  if (id === 'cycle') edges.push(['middle', 'local', 'entry', 'local']);
  const row = { id, key: context, facts, action, edges, locator };
  const trust = { context, rows: [row] },
    input = structuredClone(trust);
  if (id === 'conflict-gap') trust.rows.push({ ...row, id: 'another' });
  if (change === 'tamper') input.rows[0].locator = 'invented';
  else if (change === 'exception') input.rows[0].action = 'waive';
  else if (change === 'malformed') input.rows = null;
  else if (change) input.context[change] = 'different';
  return { id: change ?? id, ...judge(input, trust) };
}
for (const [group, ids] of Object.entries(cases))
  for (const id of ids) {
    const result = group === 'challenges' ? example('blocks', id) : example(id);
    assert.equal(
      result.verdict,
      group === 'compatible' ? possible : group === 'conflict' ? 'CONFLICT' : 'UNKNOWN',
      id,
    );
    output.cases.push(result);
  }
if (process.argv[2] === 'qualification') {
  try {
    const { verify } = await import('./verify.mjs');
    const trust = verify(pinned);
    output.tested = judge(json('input.json'), trust);
  } catch (error) {
    output.tested = { verdict: 'UNKNOWN', unknown: [error.message], grantsAuthority: false };
  }
  if (output.tested.verdict !== possible) process.exitCode = 1;
}
console.log(JSON.stringify(output));
