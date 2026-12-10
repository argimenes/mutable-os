/** Check that the independent Trait witnesses reject two superficially successful reads.
 * Each child loads a corrupted copy of one module in memory. Tracked source, archived
 * specimens and other processes keep the accepted implementation.
 *
 * Glossary
 * [Trait](../../../ontology/glossary.md#concept-trait) — An attributed Claim with its own identifier.
 * [Correctness oracle](../../../ontology/glossary.md#term-oracle) — An expected result independent of the implementation.
 */
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { readFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';

const pkg = new URL('../../', import.meta.url);
const substitutions = [
  {
    defect: 'Replace the historical cardinal Claim GUID with the same-name characteristic Concept GUID',
    module: 'media/convert.mjs',
    original: 'value: value ?? null,',
    replacement: "value: value === '79120191-ed02-4504-8dae-034d3a13ee39' ? '44f2cd43-a99f-4fc3-8cfb-78e6939d7f10' : value ?? null,",
    test: 'Landucci footnote preserves',
    evidence: ['79120191-ed02-4504-8dae-034d3a13ee39', '44f2cd43-a99f-4fc3-8cfb-78e6939d7f10'],
  },
  {
    defect: 'Treat an Entity of the same ID as the requested attributed Claim',
    module: 'media/trait-reference.mjs',
    original: "record?.id !== target || record.type !== 'Trait'",
    replacement: 'record?.id !== target',
    test: 'an independent Trait inspector',
    evidence: ["'resolved'", "'unresolved'"],
  },
];

/** Run one scenario in an isolated Node loader. Require a single specific source
 * substitution and the expected assertion evidence so setup failures cannot count. */
async function challengeTraitWitness(control) {
  const url = new URL(control.module, pkg).href;
  const source = await readFile(new URL(url), 'utf8');
  assert.equal(source.split(control.original).length, 2);
  const alternate = source.replace(control.original, control.replacement);
  const loader = `export async function load(url, context, next) {
    if (url !== ${JSON.stringify(url)}) return next(url, context);
    return { format: 'module', shortCircuit: true, source: ${JSON.stringify(alternate)} };
  }`;
  const loaderURL = 'data:text/javascript,' + encodeURIComponent(loader);
  const bootstrap = "import { register } from 'node:module';register(" + JSON.stringify(loaderURL) + ');';
  const child = spawnSync(process.execPath, [
    '--experimental-strip-types', '--import', 'data:text/javascript,' + encodeURIComponent(bootstrap),
    '--test', '--test-name-pattern=' + control.test, fileURLToPath(new URL('test/emergence-trait.test.mjs', pkg)),
  ], { encoding: 'utf8' });
  assert.equal(child.status, 1, child.stderr + child.stdout);
  assert.match(child.stdout, /# fail 1/);
  for (const marker of control.evidence) assert.ok(child.stdout.includes(marker), child.stdout);
  return { defect: control.defect, module: control.module, scenario: control.test, failureEvidence: control.evidence };
}
const results = [];
for (const control of substitutions) results.push(await challengeTraitWitness(control));
console.log(JSON.stringify(results, null, 2));
