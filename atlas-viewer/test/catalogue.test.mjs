import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import { catalogueReader, resolveLink, allowed } from '../catalogue.mjs';

test('file-backed catalogue retains explicit reference anchors, metadata, edges and safe rendering', async (t) => {
  const dir = await fs.mkdtemp(path.join(os.tmpdir(), 'atlas-test-'));
  t.after(() => fs.rm(dir, { recursive: true, force: true }));
  const atlas = path.join(dir, 'metamorphosis');
  await fs.mkdir(atlas);
  await fs.writeFile(
    path.join(atlas, 'One.md'),
    '---\ntitle: Recorded title\nstatus: Draft\n---\n# One\n\n<a id="tag"></a>\n\n[Two](Two.md#two) · [source](../src/sample.ts) · lines 8–10\n\n<script>bad()</script>'
  );
  await fs.writeFile(path.join(atlas, 'Two.md'), '# Two\n');
  await fs.mkdir(path.join(atlas, 'node_modules'));
  await fs.writeFile(path.join(atlas, 'node_modules', 'README.md'), '# Dependency guide');
  const read = catalogueReader(dir, atlas);
  const first = await read(),
    one = first.docs[0];
  assert.equal(one.title, 'Recorded title');
  assert.equal(one.metadata.status, 'Draft');
  assert.equal(one.headings[0].anchor, 'one');
  assert.match(one.html, /data-anchor="tag"/);
  assert.ok(!one.html.includes('<script>'));
  assert.match(one.html, /data-file="src\/sample.ts"[^>]+data-line="8"/);
  assert.deepEqual([...first.sources], ['src/sample.ts']);
  await fs.writeFile(path.join(atlas, 'Two.md'), '# Revised document title\n');
  assert.equal((await read()).docs[1].title, 'Revised document title');
  await fs.unlink(path.join(atlas, 'Two.md'));
  assert.equal((await read()).docs.length, 1);
});
test('source resolution is relative to the citing document and confined to the workspace', () => {
  assert.deepEqual(
    resolveLink(
      'metamorphosis/atlas/INDEX.md',
      '../../codex.netcore-master/A%20B.cs#L8'
    ),
    { id: 'codex.netcore-master/A B.cs', anchor: 'L8' }
  );
  for (const href of [
    '../../../escape',
    '../../.env.local',
    '/etc/passwd',
    'https://example.org',
    '%2e%2e/%2e%2e/.git/config',
  ])
    assert.equal(resolveLink('metamorphosis/atlas/INDEX.md', href), null);
  assert.equal(allowed('src/../.git'), false);
});
