import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import ts from 'typescript';
import { fileURLToPath } from 'node:url';

const root = fileURLToPath(new URL('../', import.meta.url));
test('resolved module edges respect the SDK, including re-exports and dynamic imports', () => {
  function sources(dir) {
    return fs.readdirSync(path.join(root, dir), { withFileTypes: true }).flatMap((entry) => {
      const name = path.join(dir, entry.name);
      if (entry.isDirectory())
        return ['dist', 'node_modules'].includes(entry.name) ? [] : sources(name);
      return name.endsWith('.ts') ? [name] : [];
    });
  }
  const files = sources('');
  assert(files.includes('core/document.ts') && files.includes('html/gateway.ts'));
  for (const file of files) {
    const source = ts.createSourceFile(
      file,
      fs.readFileSync(path.join(root, file), 'utf8'),
      ts.ScriptTarget.Latest,
      true,
    );
    function visit(node) {
      const dynamic =
        ts.isCallExpression(node) &&
        (node.expression.kind === ts.SyntaxKind.ImportKeyword ||
          node.expression.getText(source) === 'require');
      const spec = dynamic ? node.arguments[0] : node.moduleSpecifier;
      if (spec || dynamic) {
        assert(spec && ts.isStringLiteral(spec), file + ' has an unauditable dependency');
        if (file === 'extensions/topology-html.ts' && spec.text === 'solid-js') return;
        const dest = path.normalize(path.join(path.dirname(file), spec.text));
        assert(spec.text.startsWith('.') && files.includes(dest), file + ' → ' + spec.text);
        const own = path.dirname(file);
        const allowed =
          dest === 'sdk.ts' ||
          (own !== '.' && path.dirname(dest) === own) ||
          (file === 'index.ts' && dest.startsWith('core/')) ||
          (file === 'html.ts' && ['html/views.ts', 'html/text-view.ts'].includes(dest)) ||
          (['extensions/foundation-html.ts', 'extensions/topology-html.ts'].includes(file) &&
            dest === 'html.ts') ||
          (['html/views.ts', 'html/navigation.ts'].includes(file) && dest === 'navigation.ts') ||
          (file === 'html/demo.ts' &&
            [
              'index.ts',
              'html.ts',
              'extensions/foundation.ts',
              'extensions/foundation-html.ts',
            ].includes(dest));
        assert(allowed, file + ' → ' + dest);
      }
      ts.forEachChild(node, visit);
    }
    visit(source);
  }
});

test('semantic SDK and all registered foundation types compile without DOM or Node globals', () => {
  const files = [
    'index.ts',
    'navigation.ts',
    'extensions/foundation.ts',
    'extensions/topology.ts',
  ].map((f) => path.join(root, f));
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
    'qualification/i1c/hybrid.mjs',
    'qualification/i1c/browser-fixture.mjs',
    'qualification/i1d/projection.mjs',
    'test/delta.test.mjs',
  ]) {
    const source = ts.createSourceFile(
      file,
      fs.readFileSync(path.join(root, file), 'utf8'),
      ts.ScriptTarget.Latest,
      true,
    );
    function visit(node) {
      const dynamic =
        ts.isCallExpression(node) &&
        (node.expression.kind === ts.SyntaxKind.ImportKeyword ||
          node.expression.getText(source) === 'require');
      const spec = dynamic ? node.arguments[0] : node.moduleSpecifier;
      if (spec || dynamic)
        assert(
          spec &&
            ts.isStringLiteral(spec) &&
            [
              ...(file === 'test/delta.test.mjs' ? ['node:test', 'node:assert/strict'] : []),
              'solid-js',
              'solid-js/web',
              '@metamorphosis/chrysalis-i1',
              '@metamorphosis/chrysalis-i1/html',
              '@metamorphosis/chrysalis-i1/foundation',
              '@metamorphosis/chrysalis-i1/foundation/html',
            ].includes(spec.text),
          file,
        );
      ts.forEachChild(node, visit);
    }
    visit(source);
  }
});

test('I2 desktop, local adapter and independent fixtures use public semantic, admission and lifecycle entries', () => {
  const layers = {
    application: new Set(['./input.ts', '../index.ts', 'ajv/dist/2020.js', 'jsonc-parser']),
    host: new Set([
      '@metamorphosis/chrysalis-i1',
      '@metamorphosis/chrysalis-i1/html',
      '@metamorphosis/chrysalis-i1/application',
      '@metamorphosis/chrysalis-i1/foundation',
      '@metamorphosis/chrysalis-i1/foundation/html',
      '@metamorphosis/chrysalis-i1/navigation',
      '@metamorphosis/chrysalis-i1/topology',
      '@metamorphosis/chrysalis-i1/topology/html',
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
        : fs.readdirSync(path.join(root, layer)).filter((f) => f.endsWith('.mjs'));
    for (const file of files) {
      const ast = ts.createSourceFile(
        file,
        fs.readFileSync(path.join(root, layer, file), 'utf8'),
        ts.ScriptTarget.Latest,
        true,
      );
      function visit(node) {
        const dynamic =
          ts.isCallExpression(node) && node.expression.kind === ts.SyntaxKind.ImportKeyword;
        const spec = dynamic ? node.arguments[0] : node.moduleSpecifier;
        if (spec) {
          assert(ts.isStringLiteral(spec), file);
          const id = spec.text;
          const sibling = /^\.\/[\w-]+\.(mjs|json)$/.test(id);
          assert(
            allowed.has(id) || sibling || (layer !== 'application' && id.startsWith('node:')),
            file + ' → ' + id,
          );
          if (file === 'desktop.mjs') assert(!id.startsWith('node:') && !id.startsWith('..'), id);
        }
        ts.forEachChild(node, visit);
      }
      visit(ast);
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
