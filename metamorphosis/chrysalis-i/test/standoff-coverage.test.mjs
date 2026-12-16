/** Exercise saved Standoff coverage with real file acknowledgement, inventory
 * and SQLite. Only inventory reads of the newly saved filename can be withheld.
 *
 * Glossary
 * [Binding](../../ontology/glossary.md#term-binding) — Cabinet filename and saved byte token.
 * [Publication](../../ontology/glossary.md#term-publication) — A saved generation becomes discoverable.
 */
import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import test from 'node:test';
import { randomUUID } from 'node:crypto';
import { newDocument, parseFile } from '../application/profile.mts';
import { openCabinetKnowledge } from '../host/cabinet-knowledge.mjs';
import { localFolder } from '../host/folder.mjs';
import { buildSavedStandoff, createSavedStandoffIndex } from '../host/saved-standoff.mjs';
import { createSavedTransclusions } from '../host/saved-transclusions.mts';
import { cabinetKnowledgeTarget } from '../media/knowledge-reference.mjs';

test('empty Entity discovery reports an acknowledged source gap and recovers the exact mark', async t => {
  const directory = await fs.mkdtemp(path.join(os.tmpdir(), 'standoff-coverage-'));
  let store;
  t.after(async () => {
    store?.close();
    await fs.rm(directory, { recursive: true, force: true });
  });
  await fs.mkdir(path.join(directory, '.mutable'));
  const disk = await localFolder(directory);
  store = openCabinetKnowledge(directory);
  const entity = randomUUID();
  const key = 'new-source.ink';
  let verificationUnavailable = false, traversals = 0, bindingReads = 0, builds = 0;
  const inventory = createSavedTransclusions({
    scope: store.cabinet,
    requireActive() {},
    inspect: bytes => ({ file: parseFile(bytes, 'document') }),
    files: {
      enumerate: async key => {
        traversals++;
        return (await fs.readdir(path.join(directory, key))).filter(name => name !== '.mutable')
          .map(name => ({ name, kind: 'file' }));
      },
      read: async key => {
        bindingReads++;
        if (verificationUnavailable) throw Error('Controlled binding read unavailable');
        return disk.read(key);
      },
    },
  });
  const saved = createSavedStandoffIndex({
    inventory, read: disk.read, requireActive() {},
    rebuildInventory: () => inventory.rebuild(10, () => {}),
    build: (bytes, cabinet) => { builds++; return buildSavedStandoff(bytes, cabinet); },
  });
  const initial = await saved.readEntity(store, entity, 0);
  assert.deepEqual(initial, { rows: [], coverage: 'current', next: null });

  const document = newDocument(randomUUID(), 'Florence');
  document.standoff.push({
    id: 'new-mention', type: 'mutable/entity-reference@1', meta: {},
    value: cabinetKnowledgeTarget(store.cabinet, 'entities', entity),
    segments: [{ id: 'range', block: 'text', anchor: { kind: 'range', start: 0, end: 8 } }],
  });
  const bytes = JSON.stringify(document);
  verificationUnavailable = true;
  let attempt;
  const receipt = await inventory.followInstallation(key, async () => {
    const installed = await disk.replace(key, null, bytes);
    attempt = saved.rememberAcknowledgedSource(key, document.owner, installed.token);
    return installed;
  });
  assert.equal(receipt.durability, 'file-and-directory-sync');
  assert.deepEqual(await disk.read(key), { bytes, token: receipt.token });
  assert.equal((await saved.publish(store, attempt)).status, 'unavailable');
  assert.equal(builds, 0);

  const [incomplete, simultaneous] = await Promise.all([
    saved.readEntity(store, entity, 0),
    saved.readEntity(store, entity, 0),
  ]);
  assert.deepEqual(simultaneous, incomplete);
  assert.deepEqual(incomplete.rows, []);
  verificationUnavailable = false;
  const recovered = await saved.readEntity(store, entity, 0);
  console.log(JSON.stringify({
    durability: receipt.durability, initial: initial.coverage, incomplete: incomplete.coverage,
    incompleteRows: incomplete.rows.length, recovered: recovered.coverage,
    recoveredProperties: recovered.rows.map(row => row.property), bindingReads, builds, traversals,
  }));
  assert.equal(incomplete.coverage, 'partial');
  assert.equal(recovered.coverage, 'current');
  assert.deepEqual(recovered.rows.map(row => [row.document, row.property, row.generation]),
    [[document.owner, 'new-mention', receipt.token]]);
  assert.equal(builds, 1);
  assert.equal(bindingReads, 3);
  assert.equal(traversals, 1);
});
