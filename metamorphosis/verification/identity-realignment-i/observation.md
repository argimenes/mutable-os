# Two Documents with equal local IDs · Disposable observation

Run the specimen below at accepted Loom baseline `644d891e6c837b6b555b30c8bbe671c1715e1f9c`. It uses synthetic inputs, native memory storage and a private in-memory SQLite database. For the SQL comparison, a supported legacy-format equivalent carries the same owner and local IDs as each native specimen. This isolates the retained SQL key from its separate native-format refusal.

The procedure uses the repository's Vite Node runner to resolve the retained TypeScript codec. Run the following from the repository root. The temporary modules resolve the checked-out source and are removed on completion.

```sh
python3 - <<'PY'
from pathlib import Path
import subprocess
import tempfile

root = Path.cwd()
record = root / 'metamorphosis/verification/identity-realignment-i/observation.md'
source = record.read_text().split('\x60\x60\x60ts\n')[1].split('\n\x60\x60\x60', 1)[0]
with tempfile.TemporaryDirectory(prefix='.identity-discovery.', dir=root) as scratch:
    work = Path(scratch)
    config = work / 'vite.config.mts'
    config.write_text('export default {};\n')
    probe = work / 'probe.mts'
    probe.write_text(source)
    subprocess.run([str(root / 'node_modules/.bin/vite-node'), '--config', str(config), str(probe)], check=True)
PY
```

```ts
import assert from 'node:assert/strict';
import Database from 'better-sqlite3';
import {
  newDocument, makeBlock, relation, memoryStorage, createResolver,
  indexSavedBlocks, retrieveSavedBlockDescriptor, retrieveAnnotatedBlock,
} from '../metamorphosis/chrysalis-i/application/public.mts';
import {
  mediaServices, editionProperties,
} from '../metamorphosis/chrysalis-i/media/convert.mjs';
import {
  cabinetKnowledgeTarget, isCabinetKnowledgeTarget,
} from '../metamorphosis/chrysalis-i/media/knowledge-reference.mjs';
import { blockBindingType } from '../metamorphosis/chrysalis-i/extensions/block-binding.mts';
import { migrate } from '../src/knowledge-sqlite/schema.mjs';
import { projectSaved } from '../src/knowledge-sqlite/saved-projection.ts';
import { reconcile, readProjection } from '../src/knowledge-sqlite/reconcile.mjs';

const { registry, commands } = mediaServices();
const storage = memoryStorage();
const resolver = createResolver({ storage, registry, commands });
const a = newDocument('owner-A', 'Alpha synthetic');
const b = newDocument('owner-B', 'Beta synthetic');
b.schema = 2;
const external = { scope: 'synthetic-cabinet-scope', owner: b.owner, block: 'text', hint: 'b.ink' };
a.blocks.push(makeBlock('binding', blockBindingType, external));
a.relations.push(relation('binding-edge', 'owned', 'content', a.root, a.owner, 'binding', 1));
const vault = '18e2b9ce-d3e7-4a14-b67d-b265437bcad8';
const entity = cabinetKnowledgeTarget(vault, 'entities', 'bf705413-68e4-4374-8d40-1afd46eb243b');
assert.ok(isCabinetKnowledgeTarget(entity, 'entities'));
a.standoff.push({
  id: 'entity-mark', type: editionProperties.entityReference, value: entity, meta: {},
  segments: [{ id: 'entity-segment', block: 'text', anchor: { kind: 'range', start: 0, end: 5 } }],
});
const aBytes = JSON.stringify(a);
const bBytes = JSON.stringify(b);
await storage.replace('a.ink', null, aBytes);
await storage.replace('b.ink', null, bBytes);
await storage.replace('alias.ink', null, aBytes);

const first = await resolver.open('a.ink');
const second = await resolver.open('b.ink');
const aRootRef = { owner: a.owner, id: 'doc' };
const bRootRef = { owner: b.owner, id: 'doc' };
const aTextRef = { owner: a.owner, id: 'text' };
const bTextRef = { owner: b.owner, id: 'text' };
assert.deepEqual(first.root, aRootRef);
assert.deepEqual(second.root, bRootRef);
assert.deepEqual(first.first, aTextRef);
assert.deepEqual(second.first, bTextRef);
assert.deepEqual(first.settings({ owner: a.owner, id: 'binding' }), external);
assert.deepEqual(first.route('content').object, aTextRef);
await assert.rejects(resolver.open('alias.ink'), /already bound to another filename/);
await assert.rejects(resolver.open('b.ink', { ref: aTextRef }), /identity mismatch/);
const oldEpoch = first.epoch;
await first.save();
const saved = JSON.parse((await storage.read('a.ink')).bytes);
assert.equal(saved.root, 'doc');
assert.equal(saved.owner, a.owner);
assert.deepEqual(saved.standoff[0].value, entity);
first.close();
const reopened = await resolver.open('a.ink');
assert.deepEqual(reopened.root, aRootRef);
assert.notEqual(reopened.epoch, oldEpoch);
reopened.close();
second.close();
assert.equal(resolver.currentResidentLocation(a.owner), undefined);
assert.equal(resolver.currentResidentLocation(b.owner), undefined);
console.log('Native: schema 1 and 2 opened together. Save retained owner, local root and typed Entity. Resident alias and wrong owner refused. Reopen renewed the epoch.');

const rows = new Map<string, string>();
const index = {
  async write(key: string, row: string) {
    assert.ok(!rows.has(key));
    rows.set(key, row);
  },
  async read(key: string) { return rows.get(key); },
};
await indexSavedBlocks(aBytes, registry, index);
await indexSavedBlocks(bBytes, registry, index);
const bindingRef = { owner: a.owner, id: 'binding' };
for (const ref of [aRootRef, bRootRef, aTextRef, bTextRef, bindingRef]) {
  assert.deepEqual((await retrieveSavedBlockDescriptor(index, ref))?.ref, ref);
}
const binding = await retrieveSavedBlockDescriptor(index, bindingRef);
assert.deepEqual(binding?.settings, external);
const origin = await retrieveSavedBlockDescriptor(index, {
  owner: external.owner, id: external.block,
});
assert.deepEqual(origin?.ref, bTextRef);
assert.equal((await retrieveAnnotatedBlock(index, aTextRef))?.text, 'Alpha synthetic');
assert.equal((await retrieveAnnotatedBlock(index, bTextRef))?.text, 'Beta synthetic');
assert.equal(await retrieveSavedBlockDescriptor(index, { owner: 'absent-owner', id: 'text' }), undefined);
assert.equal(resolver.currentResidentLocation(b.owner), undefined);
console.log('Saved Block SDK: root and Text addresses stayed distinct. A known binding resolved the exact unloaded origin without acquiring a resolver slot.');

const encoded = value => new TextEncoder().encode(JSON.stringify(value));
await assert.rejects(projectSaved(encoded(a), vault), /unsupported saved format\/version/);
/** Supply the retained codec with the same identities expressed in its supported tree format. */
const legacyTwin = owner => ({
  id: 'doc', type: 'document-block', metadata: { documentId: owner },
  children: [{ id: 'text', type: 'standoff-editor-block', text: 'Synthetic' }],
});
const pA = await projectSaved(encoded(legacyTwin(a.owner)), vault);
const pB = await projectSaved(encoded(legacyTwin(b.owner)), vault);
assert.deepEqual(pA.blocks.map(row => row.block.guid).sort(), ['doc', 'text']);
assert.deepEqual(pB.blocks.map(row => row.block.guid).sort(), ['doc', 'text']);
const db = new Database(':memory:');
try {
  const schema = migrate(db, 'mutable', { fresh: true, vaultGuid: vault });
  reconcile(db, pA, { path: 'a.mutable.json', contentHash: pA.contentHash }, null);
  assert.throws(
    () => reconcile(db, pB, { path: 'b.mutable.json', contentHash: pB.contentHash }, null),
    /Block identity already claimed by owner-A/,
  );
  assert.equal(readProjection(db, b.owner), null);
  assert.deepEqual(readProjection(db, a.owner).blocks.map(row => row.block.guid), ['doc', 'text']);
  console.log('Retained SQL: rejected the Chrysalis envelope. Supported legacy twins yielded equal bare IDs. Schema ' + schema.version + ' preserved A and refused B before publication.');
} finally {
  db.close();
}
```

## Result

Node 22.12.0, installed Vite Node runner, Mutable SQL schema 16. The specimen completed all assertions.

```text
Native: schema 1 and 2 opened together. Save retained owner, local root and typed Entity. Resident alias and wrong owner refused. Reopen renewed the epoch.
Saved Block SDK: root and Text addresses stayed distinct. A known binding resolved the exact unloaded origin without acquiring a resolver slot.
Retained SQL: rejected the Chrysalis envelope. Supported legacy twins yielded equal bare IDs. Schema 16 preserved A and refused B before publication.
```

This specimen uses the native resolver rather than a mounted stock Desktop. The same checkout supplies the stock publication trace in the report. The retained SQL refusal exercises its actual codec, shipped schema and reconciliation boundary in isolation. The proposed derivation remains a source-grounded walkthrough.

## Glossary

- [Owner-qualified identity](../../ontology/glossary.md#concept-owner-qualified-identity) — A local ID interpreted within its logical owner scope.
- [Epoch](../../ontology/glossary.md#term-epoch) — Identity of one resolver load.
- [Standoff](../../ontology/glossary.md#term-standoff) — An authored property whose extent is anchored in a target Block.
