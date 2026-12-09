/**
 * Use a temporary miniature Atlas to exercise Markdown parsing, source citations, cache refresh and removal.
 * The lexical path checks use the same relative IDs that the renderer passes to the inspection policy.
 *
 * Glossary
 * [File stamp](../../metamorphosis/ontology/glossary.md#term-file-stamp) — Modification time plus byte count, used to decide whether a parsed catalogue entry can be reused.
 * [Cited source](../../metamorphosis/ontology/glossary.md#term-cited-source) — A repository path linked by a catalogue document, inspected through the local source API.
 * [Anchor](../../metamorphosis/ontology/glossary.md#term-document-link-anchor) — A named destination inside a document, such as a heading ID or an explicit reference marker.
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import {
  catalogueReader as createCatalogueReader,
  resolveLink as resolveCatalogueCitation,
  allowed as isAllowedCataloguePath,
} from '../catalogue.mjs';
test('file-backed catalogue retains explicit reference anchors, metadata, edges and safe rendering', async (t) => {
  const repositoryRoot = await fs.mkdtemp(path.join(os.tmpdir(), 'atlas-test-'));
  t.after(() =>
    fs.rm(repositoryRoot, {
      recursive: true,
      force: true,
    }),
  );
  const atlas = path.join(repositoryRoot, 'metamorphosis');
  await fs.mkdir(atlas);
  await fs.writeFile(
    path.join(atlas, 'One.md'),
    '---\ntitle: Recorded title\nstatus: Draft\n---\n# One\n\n<a id="tag"></a>\n\n[Two](Two.md#two) · [source](../src/sample.ts) · lines 8–10\n\n<script>bad()</script>',
  );
  await fs.writeFile(path.join(atlas, 'Two.md'), '# Two\n');
  await fs.mkdir(path.join(atlas, 'node_modules'));
  await fs.writeFile(path.join(atlas, 'node_modules', 'README.md'), '# Dependency guide');
  const readCatalogue = createCatalogueReader(repositoryRoot, atlas);
  const initialCatalogue = await readCatalogue();
  const firstDocument = initialCatalogue.docs[0];
  assert.equal(firstDocument.title, 'Recorded title');
  assert.equal(firstDocument.metadata.status, 'Draft');
  assert.equal(firstDocument.headings[0].anchor, 'one');
  assert.match(firstDocument.html, /data-anchor="tag"/);
  assert.ok(!firstDocument.html.includes('<script>'));
  assert.match(firstDocument.html, /data-file="src\/sample.ts"[^>]+data-line="8"/);
  assert.deepEqual([...initialCatalogue.sources], ['src/sample.ts']);
  await fs.writeFile(path.join(atlas, 'Two.md'), '# Revised document title\n');
  assert.equal((await readCatalogue()).docs[1].title, 'Revised document title');
  await fs.unlink(path.join(atlas, 'Two.md'));
  assert.equal((await readCatalogue()).docs.length, 1);
});
test('source resolution is relative to the citing document and confined to the workspace', () => {
  assert.deepEqual(
    resolveCatalogueCitation(
      'metamorphosis/atlas/INDEX.md',
      '../../codex.netcore-master/A%20B.cs#L8',
    ),
    {
      id: 'codex.netcore-master/A B.cs',
      anchor: 'L8',
    },
  );
  for (const href of [
    '../../../escape',
    '../../.env.local',
    '/etc/passwd',
    'https://example.org',
    '%2e%2e/%2e%2e/.git/config',
  ]) {
    assert.equal(resolveCatalogueCitation('metamorphosis/atlas/INDEX.md', href), null);
  }
  assert.equal(isAllowedCataloguePath('src/../.git'), false);
});
