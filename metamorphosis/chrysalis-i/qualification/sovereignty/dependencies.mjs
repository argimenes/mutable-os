/** Inspect the package's application ownership boundary before accepting a milestone.
 * The qualification process owns this graph. No scanner or source parsing ships with
 * the Desktop. Import aliases, barrels and literal dynamic imports count as edges.
 *
 * Glossary
 * [Edge](../../../ontology/glossary.md#term-module-dependency) — a source-level dependency between two modules.
 * [Specifier](../../../ontology/glossary.md#term-specifier) — path or package identifier requested by a source module.
 */
import fs from 'node:fs';
import path from 'node:path';
import ts from 'typescript';

const executable = /\.(?:[mc]?[jt]s|tsx|jsx)$/;
const excludedDirectories = new Set(['node_modules', 'dist', '.git', 'coverage']);
const compositionRoots = new Set(['mutable/app.mjs', 'experiments/semantex-i/lab-app.mjs']);
const experiment = /^experiments\/semantex-i\//;
const knownApplications =
  /(?:flint|scry|cardex|minimap)|(?:^|[^a-z])ler(?:$|[^a-z])|(?:mount|launch|close|open)LER\b/i;
const privateEditorTerms = new Set([
  'tabs',
  'tabbar',
  'saveTab',
  'selectTab',
  'openTab',
  'closeTab',
  'activeTab',
  'activeFlint',
  'retireSourceTools',
  'openFlint',
  'closeFlint',
]);
const bundledModules =
  /^mutable\/(?:providers\/|applications\/|(?:flint|cardex|instruments|mentions)\.[mc]?[jt]s$)/;
const genericModule =
  /^(?:desktop\/|mutable\/(?:shell|windows|ui|transport|resources)\.[mc]?[jt]s$)/;
const consumerFixture = /^(?:test|qualification)\//;

/** Read executable source once from the candidate checkout. Keys always use
 * package-relative POSIX paths so reports and path-boundary tests are portable. */
export function readPackageModules(directory, relative = '') {
  const result = new Map();
  for (const entry of fs.readdirSync(path.join(directory, relative), { withFileTypes: true })) {
    const name = path.posix.join(relative, entry.name);
    if (entry.isDirectory() && !excludedDirectories.has(entry.name)) {
      for (const module of readPackageModules(directory, name)) result.set(...module);
    } else if (entry.isFile() && executable.test(entry.name)) {
      result.set(name, fs.readFileSync(path.join(directory, name), 'utf8'));
    }
  }
  return result;
}

/** Recover constant source strings, including parenthesised concatenation. Dynamic
 * expressions stay unknown, which the platform rejects at a module loading site. */
function staticString(node) {
  if (ts.isStringLiteralLike(node)) return node.text;
  if (ts.isParenthesizedExpression(node)) return staticString(node.expression);
  if (!ts.isBinaryExpression(node) || node.operatorToken.kind !== ts.SyntaxKind.PlusToken) return;
  const left = staticString(node.left),
    right = staticString(node.right);
  if (left !== undefined && right !== undefined) return left + right;
}

/** Collect module dependencies and code tokens independent of formatting, comments
 * and import spelling. Type-only dependencies also establish owner coupling. */
function inspectModule(file, source) {
  const ast = ts.createSourceFile(file, source, ts.ScriptTarget.Latest, true);
  const edges = [],
    privateTerms = [],
    conditionalDispatch = [];
  function visit(node) {
    let specifier = node.moduleSpecifier;
    if (ts.isExternalModuleReference(node)) specifier = node.expression;
    if (ts.isImportTypeNode(node)) specifier = node.argument.literal;
    if (
      ts.isCallExpression(node) &&
      (node.expression.kind === ts.SyntaxKind.ImportKeyword ||
        (ts.isIdentifier(node.expression) && node.expression.text === 'require'))
    ) {
      specifier = node.arguments[0] ?? node;
    }
    if (specifier) {
      const line = ast.getLineAndCharacterOfPosition(specifier.getStart(ast)).line + 1;
      edges.push({ literal: staticString(specifier), line });
    }
    const text = ts.isIdentifier(node) ? node.text : staticString(node);
    // The public content vocabulary also has an authored tab-row Block. Its
    // declaration maps a literal Block key; it does not read a window's tabs.
    const authoredTabRow =
      text === 'tabs' &&
      ts.isPropertyAssignment(node.parent) &&
      node.parent.name === node &&
      ts.isStringLiteral(node.parent.initializer) &&
      node.parent.initializer.text === 'core/tab-row@1' &&
      file === 'extensions/topology.ts';
    if (!authoredTabRow && text && (knownApplications.test(text) || privateEditorTerms.has(text))) {
      const line = ast.getLineAndCharacterOfPosition(node.getStart(ast)).line + 1;
      privateTerms.push({ text, line });
      if (compositionRoots.has(file)) {
        for (let parent = node.parent; parent; parent = parent.parent) {
          const condition = ts.isConditionalExpression(parent)
            ? parent.condition
            : ts.isIfStatement(parent) || ts.isCaseClause(parent)
              ? parent.expression
              : undefined;
          if (condition && condition.pos <= node.pos && condition.end >= node.end) {
            conditionalDispatch.push({ text, line });
            break;
          }
        }
      }
    }
    ts.forEachChild(node, visit);
  }
  visit(ast);
  return { edges, privateTerms, conditionalDispatch };
}

/** Resolve relative, package self-reference and imports-map edges as named in
 * the real manifest. Third-party packages and node: modules are external leaves. */
function resolvePackageEdge(file, literal, manifest, modules) {
  let target;
  if (literal.startsWith('.')) target = path.posix.join(path.posix.dirname(file), literal);
  else if (literal === manifest.name || literal.startsWith(manifest.name + '/')) {
    target = manifest.exports['.' + literal.slice(manifest.name.length)];
    if (typeof target !== 'string') throw Error('Unknown package entry ' + literal);
  } else if (literal.startsWith('#')) {
    target = manifest.imports?.[literal];
    if (typeof target !== 'string') throw Error('Unknown package alias ' + literal);
  }
  if (!target) return;
  const relative = path.posix.normalize(target);
  if (modules.has(relative)) return relative;
  const base = relative.replace(/\.[mc]?js$/, '');
  const resolved = [
    '.mts',
    '.ts',
    '.mjs',
    '.js',
    '.tsx',
    '/index.ts',
    '/index.mts',
    '/index.mjs',
    '/index.js',
  ]
    .map((suffix) => base + suffix)
    .find((key) => modules.has(key));
  return resolved ?? relative;
}

/** Report every prohibited path reachable from a hosting root, and every direct
 * production import of an application implementation from outside an allowed owner.
 * The graph includes transitive dependencies of public package entries. Code-token
 * checks catch concrete dispatch even when the module graph has no offending edge. */
export function auditDesktopDependencies(modules, manifest) {
  const analyses = new Map(),
    issues = new Set();
  for (const [file, source] of modules) analyses.set(file, inspectModule(file, source));
  for (const [file, { edges, privateTerms, conditionalDispatch }] of analyses) {
    // The composition may name providers and their factories. Reading tab internals
    // here still makes their operational logic part of the shell.
    for (const { text, line } of conditionalDispatch)
      issues.add(file + ':' + line + ' dispatches by concrete Application: ' + text);
    if (compositionRoots.has(file))
      for (const { text, line } of privateTerms) {
        if (privateEditorTerms.has(text))
          issues.add(file + ':' + line + ' implements Application state in composition: ' + text);
      }
    if (consumerFixture.test(file)) continue;
    for (const { literal, line } of edges) {
      if (!literal) continue;
      const target = resolvePackageEdge(file, literal, manifest, modules);
      if (target && experiment.test(target) && !experiment.test(file))
        issues.add(file + ':' + line + ' imports isolated experiment ' + target);
      if (compositionRoots.has(file)) continue;
      if (bundledModules.test(file)) {
        // A bundled provider may reuse visual helpers and implement its own internals.
        // Architectural services must be imported through the SDK available to outsiders.
        // The old I-B test imports a historical index shim. The Desktop cannot
        // reach that shim; its sole purpose is to re-export the moved index.
        const historicalIndex =
          file === 'mutable/mentions.mjs' && target === 'extensions/edition-mentions.mjs';
        if (
          target &&
          !historicalIndex &&
          /^((desktop|application|core|html|extensions|media)\/|(?:html|index|sdk)\.ts$|mutable\/(?:shell|resources|resource-contracts)\.[mc]?[jt]s$)/.test(
            target,
          ) &&
          !literal.startsWith(manifest.name + '/') &&
          literal !== manifest.name
        )
          issues.add(file + ':' + line + ' bypasses public SDK exports: ' + target);
        continue;
      }
      if (target && bundledModules.test(target))
        issues.add(file + ':' + line + ' imports application ' + target);
    }
  }

  const visited = new Set();
  function followPlatformImports(file, route) {
    if (visited.has(file)) return;
    visited.add(file);
    for (const { text, line } of analyses.get(file).privateTerms) {
      issues.add(file + ':' + line + ' owns application-specific code: ' + text);
    }
    for (const { literal, line } of analyses.get(file).edges) {
      const location = route.concat(file + ':' + line);
      if (!literal) {
        issues.add(location.join(' → ') + ' contains an unresolvable module load');
        continue;
      }
      const target = resolvePackageEdge(file, literal, manifest, modules);
      if (!target) continue;
      if (
        target.startsWith('../') ||
        compositionRoots.has(target) ||
        bundledModules.test(target) ||
        consumerFixture.test(target) ||
        experiment.test(target)
      ) {
        issues.add(location.concat(target).join(' → ') + ' crosses the host boundary');
        continue;
      }
      if (analyses.has(target)) followPlatformImports(target, location);
      else if (executable.test(target))
        issues.add(location.concat(target).join(' → ') + ' is missing');
    }
  }
  for (const file of analyses.keys()) if (genericModule.test(file)) followPlatformImports(file, []);
  return [...issues];
}
