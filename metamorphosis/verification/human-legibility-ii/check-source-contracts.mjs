/**
 * Check the mechanical parts of the audit against the checked-out source.
 * Run with Node from any working directory. Optional repository-relative paths
 * extend the pinned inventory for later increments. Human review supplies the semantic
 * judgement that a link or declaration comment alone cannot establish.
 *
 * Glossary
 * [Qualification](../../ontology/glossary.md#term-qualification) — evidence that a particular revision meets a stated requirement.
 * [Repository revision](../../ontology/glossary.md#term-source-revision) — the version associated with the audit inventory.
 */
import { readFile } from 'node:fs/promises';
import { dirname, relative, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import ts from 'typescript';

const auditDirectory = dirname(fileURLToPath(import.meta.url));
const repository = resolve(auditDirectory, '../../..');
const glossary = resolve(repository, 'metamorphosis/ontology/glossary.md');
const evidence = JSON.parse(
  await readFile(resolve(auditDirectory, 'per-file-evidence.json'), 'utf8'),
);
const sourceFiles = Object.keys(evidence).map((path) =>
  path.replace('/cell-runs.ts', '/cell-directory.ts')
      .replace(/(chrysalis-i\/application\/(?:applications|commands|document|invocation|lease|profile|resolver|vocabulary|workspace))\.mjs$/, '$1.mts'),
);
for (const name of [
  'report.md',
  'deferred.md',
  'ledger.md',
  'regression.md',
  'review.md',
  'supplement.md',
  'check-source-contracts.mjs',
]) {
  sourceFiles.push(relative(repository, resolve(auditDirectory, name)));
}
// Keep the historical default population reproducible. A new qualification
// can supply its additional maintained files without rewriting earlier evidence.
for (const path of process.argv.slice(2)) {
  if (!sourceFiles.includes(path)) sourceFiles.push(path);
}
const findings = [];
const identifiers = new Set();
for (const match of (await readFile(glossary, 'utf8')).matchAll(/<a id="([^"]+)"><\/a>/g)) {
  if (identifiers.has(match[1])) findings.push('Duplicate glossary identifier ' + match[1]);
  identifiers.add(match[1]);
}

let linksChecked = 0;
let declarationsChecked = 0;
let persistenceFieldsChecked = 0;
let constructorFieldsChecked = 0;
for (const path of sourceFiles) {
  const file = resolve(repository, path);
  if (file === glossary) continue;
  const text = await readFile(file, 'utf8');
  // Manifest dictionaries store the definition first and the central link last.
  // Other formats use a dedicated heading or an inline schema/manifest comment.
  // Decode JSON string escapes before inspecting their documentation. The TS
  // configuration uses comments and is read as ordinary source instead.
  const glossaryText =
    path.endsWith('.json') && !path.endsWith('tsconfig.json')
      ? JSON.stringify(JSON.parse(text), null, 2)
      : text;
  const glossaryStart = path.endsWith('.md')
    ? glossaryText.search(/^## Glossary$/m)
    : glossaryText.search(/(?:^\s*(?:[#*/<-]+\s*)?Glossary(?:\s|$)|"glossary"\s*:|Glossary\. )/im);
  const rest = glossaryText.slice(glossaryStart);
  const end = rest.slice(1).search(/\n(?:\s*\*\/|\s*-->|\s*"""|\s*'''|## )/);
  const local = end >= 0 ? rest.slice(0, end + 1) : rest;
  const references = [...local.matchAll(/\[([^\]\n]+)\]\(([^)\s]*glossary\.md)#([\w-]+)\)/g)];
  if (glossaryStart < 0 || references.length === 0)
    findings.push(path + ' has no linked local glossary');
  for (const line of local.split('\n')) {
    if (/^\s*(?:[/*#-]+\s*)?[\w][\w /.-]+ — /.test(line)) {
      findings.push(path + ' has an unlinked local term ' + line.trim());
    }
  }
  for (const reference of references) {
    const [link, label, target, id] = reference;
    linksChecked++;
    if (resolve(dirname(file), target) !== glossary || !identifiers.has(id)) {
      findings.push(path + ' has unresolved glossary link ' + link);
    }
    if (label === 'Central definition') {
      const precedingText = local.slice(0, reference.index).split('\n').pop();
      if (!/":\s*"[^"]{8,}\s$/.test(precedingText))
        findings.push(path + ' needs a manifest definition for ' + id);
    } else {
      const following = local.slice(reference.index + link.length);
      if (!/^\s*—\s*(?:\*\s*)?[\w‘“"'(]/u.test(following))
        findings.push(path + ' needs an immediate definition for ' + label);
    }
  }
  if (path.endsWith('application/profile.json')) {
    const schema = JSON.parse(text);
    // Field descriptions belong to the defining records. Conditional schemas
    // below them only restrict which of those fields can coexist.
    for (const [record, definition] of Object.entries({ file: schema, ...schema.$defs })) {
      for (const [field, rule] of Object.entries(definition.properties ?? {})) {
        persistenceFieldsChecked++;
        if (!rule.description?.trim())
          findings.push(path + ' needs a wire contract for ' + record + '.' + field);
      }
    }
  }
  if (!/\.[mc]?[jt]sx?$/.test(path)) continue;
  const source = ts.createSourceFile(file, text, ts.ScriptTarget.Latest, true);
  function checkDeclaration(node) {
    if (
      ts.isPropertySignature(node) ||
      ts.isMethodSignature(node) ||
      ts.isPropertyDeclaration(node)
    ) {
      declarationsChecked++;
      if (
        !node.jsDoc?.some(
          (comment) => typeof comment.comment === 'string' && comment.comment.trim().length > 0,
        )
      ) {
        const line = source.getLineAndCharacterOfPosition(node.getStart(source)).line + 1;
        findings.push(
          path + '(' + line + ') needs a declaration comment on ' + node.name.getText(source),
        );
      }
    }
    // Plain JavaScript classes can define their fields with this.name = value
    // in a constructor. TypeScript attaches the hover to this first assignment.
    if (ts.isConstructorDeclaration(node) && /\.[mc]?jsx?$/.test(path)) {
      const declaredNames = new Set(
        node.parent.members
          .filter(ts.isPropertyDeclaration)
          .map((field) => field.name.getText(source)),
      );
      for (const statement of node.body?.statements ?? []) {
        if (!ts.isExpressionStatement(statement)) continue;
        const assignment = statement.expression;
        if (
          !ts.isBinaryExpression(assignment) ||
          assignment.operatorToken.kind !== ts.SyntaxKind.EqualsToken ||
          !ts.isPropertyAccessExpression(assignment.left) ||
          assignment.left.expression.kind !== ts.SyntaxKind.ThisKeyword
        )
          continue;
        const fieldName = assignment.left.name.getText(source);
        if (declaredNames.has(fieldName)) continue;
        declaredNames.add(fieldName);
        constructorFieldsChecked++;
        if (!statement.jsDoc?.some((comment) => comment.comment)) {
          findings.push(path + ' needs a constructor field comment on ' + fieldName);
        }
      }
    }
    ts.forEachChild(node, checkDeclaration);
  }
  checkDeclaration(source);
}
if (findings.length) {
  for (const finding of findings) console.error(finding);
  process.exitCode = 1;
} else {
  console.log(
    sourceFiles.length +
      ' files, ' +
      identifiers.size +
      ' glossary identifiers, ' +
      linksChecked +
      ' local links, ' +
      declarationsChecked +
      ' documented type or class members, ' +
      constructorFieldsChecked +
      ' documented constructor fields, ' +
      persistenceFieldsChecked +
      ' documented wire fields.',
  );
}
