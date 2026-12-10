/** Check whether the independent date tests reject three plausible translation
 * mistakes. One isolated Node loader substitutes one module in each child process.
 * No production file or Cabinet outside the test fixture is changed.
 *
 * Glossary
 * [Qualification](../../../ontology/glossary.md#term-qualification) — testing a specified guarantee on a named implementation.
 * [Text gap](../../../ontology/glossary.md#term-text-gap) — scalar boundary with specified inclusion for an insertion.
 */
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { readFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';

const root = new URL('../../', import.meta.url);
const substitutions = [
  {
    name: 'A partial month acquires an invented day of precision',
    module: 'media/tei-date.mjs',
    before: "precision: 'month'", after: "precision: 'day'",
    test: 'historical date readers', distinguishes: 'November of 1496',
  },
  {
    name: 'A reader quietly strips the editorial closing bracket',
    module: 'media/tei-date.mjs',
    before: "attributes[0].slice('when|'.length)", after: "attributes[0].slice('when|'.length).replace(/\\]$/, '')",
    test: 'historical date readers', distinguishes: '8th December',
  },
  {
    name: 'Typing at the date opening boundary enters the annotation',
    module: 'media/legacy-providers.mjs',
    before: 'includeStart: false', after: "includeStart: key === 'mutable/tei-date@1'",
    test: 'overlapping date and Time IDs', distinguishes: 'start: 0',
  },
];
const observed = [];
for (const { name, module, before, after, test, distinguishes } of substitutions) {
  const source = await readFile(new URL(module, root), 'utf8');
  assert.equal(source.split(before).length, 2, 'Substitution must hit exactly once');
  const moduleURL = new URL(module, root).href;
  // Other imports follow the default resolver. Native module identity and the real
  // consumer continue through the same package exports as the unmodified tests.
  const hook = `export async function load(url,ctx,next) {
    if (url !== ${JSON.stringify(moduleURL)}) return next(url,ctx);
    return { format:'module',shortCircuit:true,source:${JSON.stringify(source.replace(before, after))} };
  }`;
  const hookURL = 'data:text/javascript,' + encodeURIComponent(hook);
  const register = "import { register } from 'node:module'; register(" + JSON.stringify(hookURL) + ');';
  const preload = 'data:text/javascript,' + encodeURIComponent(register);
  const child = spawnSync(process.execPath, ['--experimental-strip-types', '--import', preload, '--test',
    '--test-name-pattern=' + test, fileURLToPath(new URL('test/tei-date-fidelity.test.mjs', root))],
    { encoding: 'utf8' });
  assert.equal(child.status, 1, child.stdout + child.stderr);
  assert.match(child.stdout, /not ok 1/);
  assert.ok(child.stdout.includes(distinguishes), child.stdout);
  observed.push({ substitution: name, module, scenario: test, discriminatingOutput: distinguishes, failedTests: 1 });
}
console.log(JSON.stringify(observed, null, 2));
