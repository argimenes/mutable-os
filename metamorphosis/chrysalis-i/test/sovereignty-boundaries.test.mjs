/** Block milestone acceptance when a host learns a concrete Application's identity,
 * internals or dependencies. Controls present invalid code to the same auditor that
 * inspects the production package. Runtime substitution is qualified independently.
 *
 * Glossary
 * [Edge](../../ontology/glossary.md#term-module-dependency) — an import or re-export relationship in the candidate.
 * [Qualification](../../ontology/glossary.md#term-qualification) — evidence that a candidate satisfies a specified boundary.
 */
import assert from 'node:assert/strict';
import fs from 'node:fs';
import test from 'node:test';
import { fileURLToPath } from 'node:url';
import {
  auditDesktopDependencies,
  readPackageModules,
} from '../qualification/sovereignty/dependencies.mjs';

const directory = fileURLToPath(new URL('../', import.meta.url));

test('the shipping Desktop and its dependencies are Application-independent', () => {
  const manifest = JSON.parse(fs.readFileSync(new URL('../package.json', import.meta.url)));
  const modules = readPackageModules(directory);
  assert.ok(
    modules.has('mutable/shell.mjs'),
    'The generic browser shell must participate in the gate',
  );
  const desktopEntry = manifest.exports['./desktop'];
  assert.equal(
    typeof desktopEntry,
    'string',
    'Third-party consumers require a public hosting entry',
  );
  assert.ok(desktopEntry.startsWith('./desktop/') && modules.has(desktopEntry.slice(2)));
  assert.deepEqual(auditDesktopDependencies(modules, manifest), []);
});

test('static controls reject barrels, self-exports, lazy imports and privileged state reads', () => {
  const fixture = new Map([
    ['desktop/runtime.mts', "import './neutral.mts';"],
    ['desktop/neutral.mts', "export * from 'sample/adapter';"],
    ['shared/adapter.mjs', "export {definition} from '../mutable/providers/odd-name.mjs';"],
    ['mutable/providers/odd-name.mjs', 'export const definition = {};'],
  ]);
  const manifest = { name: 'sample', exports: { './adapter': './shared/adapter.mjs' } };
  assert.match(
    auditDesktopDependencies(fixture, manifest).join('\n'),
    /desktop\/runtime.*neutral.*adapter.*providers/,
  );
  for (const violation of [
    "void import('../mutable/providers/odd-name.mjs');",
    "require('../mutable/providers/odd-name.mjs');",
    'void import(registration.path);',
    "if (identity === 'mutable/flint@1') run();",
    'const commands = { Scry() {} };',
    "const data = session['tabs'];",
    "const data = session['ta'+'bs'];",
    "if(id===('mutable/fl'+'int@1')) handle();",
    'function closeTab() {}',
  ]) {
    const modules = new Map([['desktop/runtime.mts', violation]]);
    assert.ok(auditDesktopDependencies(modules, manifest).length, violation);
  }
  const disguised = new Map([
    ['desktop/runtime.mts', "import '../support/routing';"],
    ['support/routing.ts', "if(owner['activeTab']) handle();"],
  ]);
  assert.match(
    auditDesktopDependencies(disguised, manifest).join('\n'),
    /support\/routing.ts.*activeTab/,
  );
  assert.match(
    auditDesktopDependencies(
      new Map([['mutable/app.mjs', 'function saveTab(){ return resource.save(); }']]),
      manifest,
    ).join('\n'),
    /implements Application state/,
  );
  assert.match(
    auditDesktopDependencies(
      new Map([
        [
          'mutable/providers/bundled.mjs',
          "export {internal} from '../../application/private.mts';",
        ],
      ]),
      manifest,
    ).join('\n'),
    /bypasses public SDK/,
  );
  assert.match(
    auditDesktopDependencies(
      new Map([['mutable/app.mjs', "if (identity === 'mutable/flint@1') handle(registry);"]]),
      manifest,
    ).join('\n'),
    /dispatches by concrete/,
  );
  const allowed = new Map([
    [
      'desktop/runtime.mts',
      'export function launch(definition, saved){ return definition.start(saved); }',
    ],
    ['mutable/app.mjs', "import {definition} from './providers/odd-name.mjs';"],
    [
      'mutable/providers/odd-name.mjs',
      'export const definition = {start(state){return state.tabs;}};',
    ],
  ]);
  assert.deepEqual(auditDesktopDependencies(allowed, manifest), []);
  const isolated = new Map([
    ['mutable/app.mjs', "import '../experiments/semantex-i/lab-app.mjs';"],
    ['experiments/semantex-i/lab-app.mjs', 'export const isolated = true;'],
  ]);
  assert.match(auditDesktopDependencies(isolated, manifest).join('\n'), /imports isolated experiment/);

});
