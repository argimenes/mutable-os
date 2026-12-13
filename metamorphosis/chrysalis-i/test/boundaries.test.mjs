/** Check the permitted dependency graph directly from source and compile the headless SDK
 * with a deliberately restricted library set. Re-exports, dynamic imports and literal
 * require calls can cross the same ownership boundaries as ordinary imports. Host, test
 * and semantic layers have different allowances. */

/**
 * Glossary
 * [Edge](../../ontology/glossary.md#term-module-dependency) — An import, re-export or supported dynamic module load from one source module to
 * another.
 * [Specifier](../../ontology/glossary.md#term-specifier) — The path or package name on that edge.
 * [Ambient type](../../ontology/glossary.md#term-ambient-type) — A declaration supplied by the compiler environment, such as DOM or Node
 * globals.
 * [Headless](../../ontology/glossary.md#term-headless) — Usable without a browser document or Node-specific global API.
 */

import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import ts from 'typescript';
import { fileURLToPath } from 'node:url';

const root = fileURLToPath(new URL('../', import.meta.url));
const semantex = 'experiments/semantex-i';

/** Read the actual source so re-exports and dynamically loaded modules are visible to the
 * same boundary tests as static imports. All paths are relative to the package root. */
function parseModuleSource(relativePath) {
  const sourceText = fs.readFileSync(path.join(root, relativePath), 'utf8');
  return ts.createSourceFile(relativePath, sourceText, ts.ScriptTarget.Latest, true);
}

/** Visit static import/export specifiers, import() expressions and optionally require().
 * The SDK boundary checks inspect even calls with a missing argument so their assertions
 * can reject unresolvable edges. The host-layer check retains its narrower AST policy. */
function inspectModuleDependencies(source, includeRequire, inspectSpecifier) {
  function visitSyntaxNode(node) {
    const dynamicLoad =
      ts.isCallExpression(node) &&
      (node.expression.kind === ts.SyntaxKind.ImportKeyword ||
        (includeRequire && node.expression.getText(source) === 'require'));
    const specifier = dynamicLoad ? node.arguments[0] : node.moduleSpecifier;
    if (specifier || (includeRequire && dynamicLoad)) inspectSpecifier(specifier);
    ts.forEachChild(node, visitSyntaxNode);
  }
  visitSyntaxNode(source);
}

test('resolved module edges respect the SDK, including re-exports and dynamic imports', () => {
  /** Collect repository-relative TypeScript source paths, excluding built and installed
   * copies. Relative paths are the identities checked by the edge policy. */
  function collectTypeScriptPaths(sourceDirectory) {
    return fs
      .readdirSync(path.join(root, sourceDirectory), { withFileTypes: true })
      .flatMap((entry) => {
        const name = path.join(sourceDirectory, entry.name);
        if (entry.isDirectory())
          return ['dist', 'node_modules'].includes(entry.name) || name === semantex ? [] : collectTypeScriptPaths(name);
        return name.endsWith('.ts') ? [name] : [];
      });
  }
  const files = collectTypeScriptPaths('');
  assert(files.includes('core/document.ts') && files.includes('html/gateway.ts'));
  for (const file of files) {
    inspectModuleDependencies(parseModuleSource(file), true, (specifier) => {
      assert(specifier && ts.isStringLiteral(specifier), file + ' has an unauditable dependency');
      if (file === 'extensions/topology-html.ts' && specifier.text === 'solid-js') return;
      const dependencyPath = path.normalize(path.join(path.dirname(file), specifier.text));
      assert(
        specifier.text.startsWith('.') && files.includes(dependencyPath),
        file + ' → ' + specifier.text,
      );
      const sourceDirectory = path.dirname(file);
      const allowed =
        dependencyPath === 'sdk.ts' ||
        (dependencyPath === 'shared/publication.ts' && ['html','core'].includes(sourceDirectory)) ||
        (file === 'sdk.ts' && dependencyPath.startsWith('sdk/')) ||
        (sourceDirectory !== '.' && path.dirname(dependencyPath) === sourceDirectory) ||
        (file === 'index.ts' && dependencyPath.startsWith('core/')) ||
        (file === 'html/block-presentation.ts' && dependencyPath === 'index.ts') ||
        (file === 'html.ts' && ['html/views.ts', 'html/text-view.ts', 'html/block-presentation.ts', 'html/standoff-rendering.ts', 'html/frame-coordinator.ts', 'html/geometry-observation.ts', 'html/presentation-styles.ts'].includes(dependencyPath)) ||
        (['extensions/foundation-html.ts', 'extensions/topology-html.ts',
          'extensions/container-html.ts'].includes(file) &&
          dependencyPath === 'html.ts') ||
        (['html/views.ts', 'html/navigation.ts'].includes(file) &&
          dependencyPath === 'navigation.ts') ||
        (file === 'html/demo.ts' &&
          [
            'index.ts',
            'html.ts',
            'extensions/foundation.ts',
            'extensions/foundation-html.ts',
          ].includes(dependencyPath));
      assert(allowed, file + ' → ' + dependencyPath);
    });
  }
});

test('Semantex composition and consumers use explicit isolated experiment dependencies', () => {
  const manifest = JSON.parse(fs.readFileSync(path.join(root, 'package.json'), 'utf8'));
  const files = fs.readdirSync(path.join(root, semantex))
    .filter(name => /\.(?:mjs|mts|ts|tsx)$/.test(name) && !/^(?:browser|build)\.mjs$|\.test\.(?:mjs|mts)$/.test(name))
    .map(name => path.join(semantex, name));
  const sharedMutable = new Set([
    'mutable/knowledge-contracts.mts', 'mutable/resource-contracts.mts', 'mutable/ui.mjs',
    'mutable/ler.mjs', 'mutable/reference-interpretation-ui.mjs', 'mutable/semantic-authoring.mjs',
  ]);
  const setup = new Set([
    'mutable/transport.mjs', 'extensions/typography/slate.mts',
    'mutable/providers/instruments.mts', 'mutable/providers/flint.mjs',
    'mutable/providers/cabinet.mjs', 'mutable/providers/ib-migration.mjs',
  ]);
  for (const file of files) inspectModuleDependencies(parseModuleSource(file), true, specifier => {
    const edge = specifier && ts.isStringLiteral(specifier) ? specifier.text : '';
    const target = path.normalize(path.join(path.dirname(file), edge));
    const packageExport = edge === manifest.name || (edge.startsWith(manifest.name + '/') &&
      Object.hasOwn(manifest.exports, '.' + edge.slice(manifest.name.length)));
    const local = edge.startsWith('.') &&
      [target, target + '.ts', target + '.tsx', target + '.mts'].some(candidate => files.includes(candidate));
    const detachedReviewType = target === 'mutable/research-presentation-contract.mts' &&
      ts.isImportDeclaration(specifier.parent) && specifier.parent.importClause?.isTypeOnly;
    assert(
      edge === 'solid-js' || edge === 'solid-js/web' || packageExport || local ||
      sharedMutable.has(target) || detachedReviewType || (file.endsWith('/lab-app.mjs') && setup.has(target)),
      file + ' → ' + edge,
    );
  });
});

test('semantic SDK and all registered foundation types compile without DOM or Node globals', () => {
  const files = [
    'index.ts',
    'test/semantic-sdk.compile.mts',
    'navigation.ts',
    'extensions/foundation.ts',
    'extensions/topology.ts',
  ].map((f) => path.join(root, f));
  /** A successful compile without ambient browser or Node types establishes that a consumer
   * can use the semantic SDK headlessly. */
  const program = ts.createProgram(files, {
    target: ts.ScriptTarget.ES2023,
    module: ts.ModuleKind.NodeNext,
    lib: ['lib.es2023.d.ts', 'lib.es2024.string.d.ts'],
    types: [],
    strict: true,
    noEmit: true,
    allowImportingTsExtensions: true,
  });
  const errors = ts.getPreEmitDiagnostics(program);
  assert.equal(
    errors.length,
    0,
    errors.map((d) => ts.flattenDiagnosticMessageText(d.messageText, '\n')).join('\n'),
  );
});

test('Solid fixture and independent browser workload import only public host and semantic entries', () => {
  for (const file of [
    'qualification/i5c/proof-bracket.mjs',
    'qualification/i5c/minimap.mjs',
    'qualification/i5c/source-readout.mjs',
    'qualification/i1c/hybrid.mjs',
    'qualification/i1c/browser-fixture.mjs',
    'qualification/i1d/projection.mjs',
    'test/delta.test.mjs',
  ]) {
    inspectModuleDependencies(parseModuleSource(file), true, (specifier) => {
      assert(
        specifier &&
          ts.isStringLiteral(specifier) &&
          [
            ...(file === 'test/delta.test.mjs' ? ['node:test', 'node:assert/strict'] : []),
            ...(file === 'qualification/i5c/minimap.mjs' ? ['@metamorphosis/chrysalis-i1/instruments/minimap'] : []),
            'solid-js',
            'solid-js/web',
            '@metamorphosis/chrysalis-i1',
            '@metamorphosis/chrysalis-i1/html',
            '@metamorphosis/chrysalis-i1/foundation',
            '@metamorphosis/chrysalis-i1/foundation/html',
          ].includes(specifier.text),
        file,
      );
    });
  }
});

test('I2 desktop, local adapter and independent fixtures use public semantic, admission and lifecycle entries', () => {
  // Each key names the layer owning an importing file; its Set contains explicitly permitted
  // module specifiers. The scanner compares literal import text, including package subpaths.
  // It does not query a runtime registry.
  const layers = {
    application: new Set(['./input.ts', '../index.ts', '../sdk.ts', 'ajv', 'ajv/dist/2020.js', 'jsonc-parser']),
    host: new Set([
      '@metamorphosis/chrysalis-i1',
      '@metamorphosis/chrysalis-i1/html',
      '@metamorphosis/chrysalis-i1/application',
      '@metamorphosis/chrysalis-i1/foundation',
      '@metamorphosis/chrysalis-i1/foundation/html',
      '@metamorphosis/chrysalis-i1/navigation',
      '@metamorphosis/chrysalis-i1/topology',
      '@metamorphosis/chrysalis-i1/topology/html',
      '@metamorphosis/chrysalis-i1/media',
      '@metamorphosis/chrysalis-i1/knowledge/identity',
      '../application/storage.mjs',
      'solid-js',
      'solid-js/web',
      'solid-js/html',
      'esbuild',
    ]),
    test: new Set([
      '@metamorphosis/chrysalis-i1',
      '@metamorphosis/chrysalis-i1/html',
      '@metamorphosis/chrysalis-i1/foundation',
      '@metamorphosis/chrysalis-i1/application',
      '@metamorphosis/chrysalis-i1/folder',
    ]),
  };
  for (const [layer, allowed] of Object.entries(layers)) {
    const files =
      layer === 'test'
        ? ['i2.test.mjs']
        : fs.readdirSync(path.join(root, layer)).filter((f) => f.endsWith('.mjs') || f.endsWith('.mts'));
    for (const file of files) {
      const source = parseModuleSource(path.join(layer, file));
      inspectModuleDependencies(source, false, (specifier) => {
        assert(ts.isStringLiteral(specifier), file);
        const id = specifier.text;
        // Only the built-in Workspace owns this internal writer capability. Block
        // extensions and host tools still reach the actor-bound public API.
        const shellAuthority = layer === 'application' && file === 'workspace.mts' &&
          (id === '#workspace-authority' || id === '@metamorphosis/chrysalis-i1/foundation');
        // Persistence I admits the historical SQLite backend through one
        // server adapter. Other host modules and Application SDKs stay outside it.
        const cabinetKnowledge = layer === 'host' && file === 'cabinet-knowledge.mjs' &&
          ['foundation', 'paths', 'vault-scope', 'cardex-query', 'canonical-ledger']
            .some(module => id === '../../../src/knowledge-sqlite/' + module + '.mjs');
        const sibling = /^\.\/[\w-]+\.(mjs|json)$/.test(id) || /^\.\/[\w-]+\.mts$/.test(id);
        assert(
          (file === 'geometry-lab.mjs' && ['../qualification/i5c/proof-bracket.mjs','../qualification/i5c/passage.mjs','../qualification/i5c/minimap.mjs','../qualification/i5c/source-readout.mjs'].includes(id)) ||
          shellAuthority || cabinetKnowledge || allowed.has(id) || sibling || (layer !== 'application' && id.startsWith('node:')),
          file + ' → ' + id,
        );
        if (file === 'desktop.mjs') assert(!id.startsWith('node:') && !id.startsWith('..'), id);
      });
    }
  }
});

test('physical input and semantic authority have no concrete composite dispatch', () => {
  for (const file of [
    'html/gateway.ts',
    'html/navigation.ts',
    'navigation.ts',
    'core/graph.ts',
    'core/document.ts',
  ]) {
    const source = fs.readFileSync(path.join(root, file), 'utf8');
    assert.doesNotMatch(
      source,
      /core\/(container|margin|grid|tab-row)@|example\/excerpt@|from ['"].*extensions\//,
      file,
    );
  }
  const independent = fs.readFileSync(path.join(root, 'host/topology-lab.mjs'), 'utf8');
  assert.doesNotMatch(independent, /from ['"]\.|\.dispatch\(|\.runtime\b/);
});

test('the headless arbiter is independent of gesture vocabulary, native events and providers', () => {
  const source = fs.readFileSync(path.join(root, 'application/input.ts'), 'utf8');
  assert.doesNotMatch(
    source,
    /ArrowDown|Escape|KeyboardEvent|document\.|list\/indent|contextmenu|keydown|slash|innerHTML/i,
  );
});
