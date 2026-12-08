import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import ts from 'typescript';
import { fileURLToPath } from 'node:url';

const root = fileURLToPath(new URL('../', import.meta.url));
test('resolved module edges respect the SDK, including re-exports and dynamic imports', () => {
  const files = fs.readdirSync(root, { recursive: true }).filter((p) => p.endsWith('.ts'));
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
        const dest = path.normalize(path.join(path.dirname(file), spec.text));
        assert(spec.text.startsWith('.') && files.includes(dest), file + ' → ' + spec.text);
        const own = path.dirname(file);
        const allowed =
          dest === 'sdk.ts' ||
          (own !== '.' && path.dirname(dest) === own) ||
          (file === 'index.ts' && dest.startsWith('core/')) ||
          (file === 'html.ts' && ['html/views.ts', 'html/text-view.ts'].includes(dest)) ||
          (file === 'extensions/foundation-html.ts' && dest === 'html.ts') ||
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
  const files = ['index.ts', 'extensions/foundation.ts'].map((f) => path.join(root, f));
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
