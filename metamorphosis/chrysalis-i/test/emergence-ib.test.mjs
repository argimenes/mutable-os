/** Check the application-facing boundaries without a browser or a graph database.
 * File tests create private Cabinets and compare the destination bytes and inode.
 *
 * Glossary
 * [Cabinet](../../ontology/glossary.md#concept-cabinet) — the directory selected for this publication.
 * [Property](../../ontology/glossary.md#term-property) — identified semantic header with anchored Segments.
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import * as fs from 'node:fs/promises';
import path from 'node:path';
import os from 'node:os';
import { openCabinetDirectory } from '../host/cabinet-files.mjs';
import { publishAdoptedImage } from '../host/cabinet-adoption.mjs';
import { createKnowledgeService } from '../mutable/knowledge.mjs';
import { observeMentions, entityTypes } from '../mutable/mentions.mjs';
import { latestQuery } from '../mutable/ui.mjs';

test('reused identical asset keeps its inode through success, collision and rollback', async () => {
  const root = await fs.mkdtemp(path.join(os.tmpdir(), 'mutable-asset-'));
  try {
    const cabinet = await openCabinetDirectory(root, 'initialise'),
      asset = path.join(root, 'picture.jpg'),
      bytes = Buffer.from([0, 2, 255]);
    await fs.writeFile(asset, bytes);
    const identity = (await fs.stat(asset)).ino;
    const publish = (name, contents, install) =>
      publishAdoptedImage(
        cabinet,
        name,
        'edition',
        [{ key: 'picture.jpg', bytes: contents }],
        install,
      );
    await publish('A.ink', bytes, () =>
      fs.writeFile(path.join(root, 'A.ink'), 'edition', { flag: 'wx' }),
    );
    await assert.rejects(
      publish('B.ink', Buffer.from('other'), () => assert.fail('unexpected installation')),
      /different content/,
    );
    await assert.rejects(
      publish('B.ink', bytes, () => {
        throw Error('interrupted before installation');
      }),
      /interrupted/,
    );
    assert.equal((await fs.stat(asset)).ino, identity);
    assert.deepEqual(await fs.readFile(asset), bytes);
    assert.deepEqual(await fs.readdir(cabinet.marker), []);
  } finally {
    await fs.rm(root, { recursive: true, force: true });
  }
});
test('changed Cabinet session or provider failure cannot install obsolete knowledge results', async () => {
  const pending = [],
    service = createKnowledgeService(
      undefined,
      () => new Promise((resolve, reject) => pending.push({ resolve, reject })),
    );
  const life = new AbortController(),
    request = latestQuery(life.signal),
    shown = [];
  const search = (term) =>
    request(
      (signal) => service.reader.search('entities', { term }, signal),
      (r) => shown.push(r.total),
    );
  const first = search('unknown'),
    second = search('');
  pending[1].resolve();
  await second;
  pending[0].reject(Error('old response'));
  await first;
  assert.deepEqual(shown, [116]);
  const final = search('');
  life.abort();
  pending[2].resolve();
  await final;
  assert.deepEqual(shown, [116]);
  const failed = service.reader.search('claims', {});
  pending[3].reject(Error('interrupted'));
  await assert.rejects(failed, /interrupted/);
  const missing = service.reader.resolve(['missing']);
  pending[4].resolve();
  assert.equal((await missing).get('missing'), undefined);
});
test('local mention index ignores ordinary rebasing as unrelated headers grow', () => {
  for (const population of [8, 4096]) {
    let headerReads = 0,
      propertyReads = 0,
      updates = 0,
      receive;
    const headers = Array.from({ length: population }, (_, id) => ({
      id,
      value: String(id),
      type: entityTypes[0],
      segments: [{ id }],
    }));
    const semantics = {
      headers(type) {
        headerReads++;
        return type === entityTypes[0] ? headers : [];
      },
      property(id) {
        propertyReads++;
        return headers[id];
      },
    };
    const index = observeMentions(
      {
        lease: { semantics },
        surfaces: new Map([
          [
            'a',
            {
              editor: {
                subscribe(fn) {
                  receive = fn;
                  return () => {
                    receive = null;
                  };
                },
              },
            },
          ],
        ]),
      },
      () => updates++,
    );
    propertyReads = headerReads = 0;
    receive({
      headers: [],
      properties: [{ kind: 'reanchored', before: { segment: 2 }, after: { segment: 2 } }],
    });
    assert.deepEqual([headerReads, propertyReads, updates], [0, 0, 0]);
    headers[2] = undefined;
    receive({ headers: [2], properties: [{ kind: 'retired', before: { segment: 2 } }] });
    assert.deepEqual([headerReads, propertyReads, updates], [0, 1, 1]);
    assert.ok(!index.groups.has('2'));
    index.close();
    assert.equal(receive, null);
  }
});

test('primary witnesses preserve all previous native content through the vocabulary change', async () => {
  const read = async (relative) =>
    JSON.parse(await fs.readFile(new URL('../../verification/' + relative, import.meta.url)));
  for (const author of ['michelangelo', 'landucci']) {
    const prior = await read('emergence-ia/specimens/' + author + '/converted.ink');
    const current = await read('emergence-ib/specimens/' + author + '-primary/native.ink');
    for (const header of prior.standoff) header.type = header.type.replace(/^legacy\//, 'mutable/');
    assert.deepEqual(current, prior);
    const original = await read('emergence-ib/specimens/' + author + '-expanded/source.ink'),
      expanded = await read('emergence-ib/specimens/' + author + '-expanded/native.ink');
    for (const block of original.document.blocks) {
      const properties = block.properties?.blockProperties;
      if (!properties?.length) continue;
      const native = expanded.blocks.find((b) => b.id === block.id);
      assert.deepEqual(
        native.properties.map((p) => p.meta.source),
        properties,
      );
    }
  }
});
