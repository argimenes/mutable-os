/** Qualify the host's cold filesystem boundaries and the independent legacy converter.
 * Every mutating test owns a disposable local Cabinet and an immutable external witness.
 *
 * Glossary
 * [Adoption](../../ontology/glossary.md#concept-adoption) — verified publication in the chosen directory.
 * [Text gap](../../ontology/glossary.md#term-text-gap) — zero-based scalar boundary inside one Block.
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import * as fs from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import { newDocument, makeBlock, relation } from '@metamorphosis/chrysalis-i1/application';
import { createCabinetHost } from '@metamorphosis/chrysalis-i1/cabinet';
import {
  interpretDocument,
  mediaServices,
  convertLegacyAnchor,
  documentAssetReferences,
} from '@metamorphosis/chrysalis-i1/media';
import { types } from '@metamorphosis/chrysalis-i1/foundation';
const edit = (lease, text) => {
  const ed = lease.editor(lease.first);
  ed.dispatch({ kind: 'replace', start: 0, end: 0, text }, ed.revision);
};
const read = (lease) => lease.editor(lease.first).read();
/** Supply a fresh host with an explicitly chosen external file. Cleanup belongs to the test. */
async function fixture(t, file = newDocument('same-identity', 'source'), options = {}) {
  const parent = await fs.mkdtemp(path.join(os.tmpdir(), 'cabinet-test-'));
  t.after(() => fs.rm(parent, { recursive: true, force: true }));
  const host = createCabinetHost(options),
    name = path.join(parent, 'original.ink'),
    bytes = JSON.stringify(file);
  await fs.writeFile(name, bytes);
  const grant = await host.selectFile(name),
    external = await host.openMedia(grant);
  return {
    host,
    parent,
    name,
    bytes,
    grant,
    external,
    A: path.join(parent, 'A'),
    B: path.join(parent, 'B'),
  };
}
test('explicit Cabinet lifecycle, selection capabilities, portable direct names and nested stewardship', async (t) => {
  const { host, parent, name, grant, external, A } = await fixture(t);
  assert.equal(external.kind, 'external');
  await assert.rejects(host.adopt(external, 'doc.ink'), /active Cabinet/);
  assert.throws(() => external.resource.save());
  await assert.rejects(host.open(parent));
  assert.throws(() => host.initialise(parent), /consent/);
  await host.create(A);
  assert.deepEqual(await host.enumerate(), []);
  host.close();
  await fs.rename(path.join(A, '.mutable'), path.join(parent, 'previous-marker'));
  await fs.mkdir(path.join(A, '.mutable'));
  await host.open(A);
  assert.deepEqual(await host.enumerate(), []);
  assert.equal(await host.belongs(grant), false);
  const dir = path.join(A, 'Child');
  await fs.mkdir(dir);
  await host.initialise(dir, { consent: true });
  const child = await host.adopt(external, 'inside.ink'),
    childGrant = await host.selectFile(path.join(dir, 'inside.ink'));
  await host.open(A);
  assert.equal(await host.belongs(childGrant), false);
  await assert.rejects(host.openDocument('Child/inside.ink'), /nested Cabinet/);
  assert.deepEqual(await host.enumerate(), [{ name: 'Child', kind: 'folder' }]);
  await assert.rejects(host.enumerate('Child'));
  await fs.symlink(name, path.join(A, 'link.ink'));
  for (const key of ['../original.ink', 'link.ink', '.mutable/secret', 'C:/else', 'NUL', 'bad.'])
    await assert.rejects(host.resolve(key));
  await assert.rejects(host.selectFile(path.join(A, 'link.ink')));
  await assert.rejects(host.openMedia({ name: 'original.ink' }));
  const signed = newDocument('signed', 'a');
  signed.blocks[0].data.measurement = 'negative-zero-here';
  await fs.writeFile(
    path.join(A, 'signed.ink'),
    JSON.stringify(signed).replace('"negative-zero-here"', '-0'),
  );
  await assert.rejects(host.openDocument('signed.ink'), /Signed zero/);
  const unsuffixed = path.join(parent, 'manuscript');
  await fs.copyFile(name, unsuffixed);
  const bareGrant = await host.selectFile(unsuffixed),
    bare = await host.openMedia(bareGrant);
  assert.equal(bare.kind, 'external');
  await assert.rejects(host.adoptBinary(bareGrant, 'bytes.bin'));
  bare.resource.close();
  bareGrant.release();
  grant.release();
  await assert.rejects(host.openMedia(grant));
  child.close();
  external.resource.close();
  host.close();
  assert.throws(() => createCabinetHost({ enabled: false }));
  assert.throws(() => host.enumerate());
});
test('independent native Opens share one conditional binding; copied and moved Cabinets keep independent resource locations', async (t) => {
  let writes = 0;
  const { host, external, bytes, name, parent, A, B } = await fixture(t, undefined, {
    atStage() {
      writes++;
    },
  });
  await host.create(A);
  const first = await host.adopt(external, 'notes.ink'),
    second = await host.openDocument('notes.ink');
  await fs.cp(A, B, { recursive: true });
  await host.open(B);
  const copy = await host.openDocument('notes.ink');
  const before = writes;
  edit(first, '𝄞');
  assert.equal(writes, before);
  assert.notEqual(first.epoch, second.epoch);
  assert.equal(read(second), 'source');
  assert.equal(read(copy), 'source');
  await first.save();
  first.close();
  second.close();
  copy.close();
  await fs.copyFile(path.join(B, 'notes.ink'), path.join(B, 'alias.ink'));
  const live = await host.openDocument('notes.ink');
  await assert.rejects(host.openDocument('alias.ink'));
  live.close();
  await host.open(A);
  const pinned = await host.openDocument('notes.ink'),
    moved = path.join(parent, 'moved');
  await fs.rename(A, moved);
  await assert.rejects(host.open(moved), /leases/);
  edit(pinned, 'x');
  await assert.rejects(pinned.save());
  pinned.close({ discard: true });
  await host.open(moved);
  const reopened = await host.openDocument('notes.ink');
  assert.equal(read(reopened), '𝄞source');
  reopened.close();
  assert.equal(await fs.readFile(name, 'utf8'), bytes);
  external.resource.close();
  host.close();
});
test('in-flight Adoption fences destination and draft; accepted manual Save remains pinned across switch', async (t) => {
  let stageHook;
  const { host, external, A, B } = await fixture(t, undefined, {
    atStage: (stage) => stageHook?.(stage),
  });
  await host.create(B);
  await host.create(A);
  const ack = Promise.withResolvers(),
    release = Promise.withResolvers();
  stageHook = async (stage) => {
    if (stage === 'ack') {
      ack.resolve();
      await release.promise;
    }
  };
  edit(external.resource, 'draft ');
  const publishing = host.adopt(external, 'd.ink');
  await ack.promise;
  await assert.rejects(host.open(B));
  await assert.rejects(host.openDocument('d.ink'));
  assert.throws(() => edit(external.resource, 'late'));
  const other = createCabinetHost();
  await other.open(A);
  await assert.rejects(other.openDocument('d.ink'));
  await assert.rejects(other.recover((await other.pendingAdoptions())[0]), /active/);
  release.resolve();
  const dest = await publishing;
  const flush = Promise.withResolvers(),
    finish = Promise.withResolvers();
  stageHook = async (stage) => {
    if (stage === 'flush') {
      flush.resolve();
      await finish.promise;
    }
  };
  edit(dest, 'new ');
  const saving = dest.save();
  await flush.promise;
  await host.open(B);
  finish.resolve();
  await saving;
  assert.equal(
    JSON.parse(await fs.readFile(path.join(A, 'd.ink'))).blocks[1].data.text,
    'new draft source',
  );
  await assert.rejects(fs.stat(path.join(B, 'd.ink')));
  assert.equal(read(external.resource), 'draft source');
  dest.close();
  external.resource.close({ discard: true });
  host.close();
  other.close();
});
test('asset publication, collisions, rejected Save, uncertain acknowledgement, retry and incomplete receipt recovery', async (t) => {
  const file = newDocument('assets', 'source');
  file.blocks.push(
    makeBlock('image', 'legacy/image@1', { url: 'illustration.png', alt: 'ink drawing' }),
  );
  file.relations.push(relation('plate', 'owned', 'content', file.root, 'assets', 'image', 1));
  let failure = 'flush';
  const { host, external, A, parent, name, bytes } = await fixture(t, file, {
    atStage: (stage) => {
      if (stage === failure) throw Error('injected');
    },
  });
  await host.create(A);
  edit(external.resource, 'draft');
  const dest = path.join(A, 'doc.ink'),
    asset = Buffer.from([0, 255, 1, 6]);
  await assert.rejects(host.adopt(external, 'doc.ink'), /Select the referenced asset/);
  const source = path.join(parent, 'illustration.png');
  await fs.writeFile(source, asset);
  const grant = await host.selectFile(source),
    grants = new Map([['illustration.png', grant]]);
  const binary = await host.openMedia(grant);
  assert.deepEqual(binary.read(), asset);
  await host.adoptBinary(grant, 'copy.png');
  await assert.rejects(host.adoptBinary(grant, 'copy.png'));
  assert.deepEqual(await host.readAsset('copy.png'), asset);
  await assert.rejects(host.adopt(external, 'doc.ink', grants));
  await assert.rejects(fs.stat(dest));
  await assert.rejects(fs.stat(path.join(A, 'illustration.png')));
  assert.deepEqual(await host.pendingAdoptions(), []);
  assert.equal(read(external.resource), 'draftsource');
  await fs.writeFile(path.join(A, 'illustration.png'), 'existing');
  await assert.rejects(host.adopt(external, 'doc.ink', grants));
  assert.equal(await fs.readFile(path.join(A, 'illustration.png'), 'utf8'), 'existing');
  await fs.unlink(path.join(A, 'illustration.png'));
  failure = 'ack';
  const verified = await host.adopt(external, 'doc.ink', grants);
  verified.close();
  assert.deepEqual(await host.readAsset('illustration.png'), asset);
  assert.deepEqual(await host.pendingAdoptions(), []);
  await assert.rejects(host.adopt(external, 'doc.ink', grants));
  assert.equal(await fs.readFile(name, 'utf8'), bytes);
  assert.deepEqual(await fs.readFile(source), asset);
  const interrupted = await fs.mkdtemp(path.join(A, '.mutable', 'adoption-'));
  await fs.writeFile(path.join(interrupted, 'manifest.preparing'), '{');
  assert.equal(await host.recover(path.basename(interrupted)), 'rolled back');
  external.resource.close({ discard: true });
  host.close();
});
test('refuse ambiguous destination after interrupted installation, including fresh host before recovery', async (t) => {
  const { host, A, external } = await fixture(t);
  await host.create(A);
  const dest = await host.adopt(external, 'existing.ink');
  dest.close();
  const journal = await fs.mkdtemp(path.join(A, '.mutable', 'adoption-'));
  await fs.writeFile(
    path.join(journal, 'manifest.json'),
    JSON.stringify({ key: 'existing.ink', digest: 'mismatch', assets: [] }),
  );
  const fresh = createCabinetHost();
  await fresh.open(A);
  await assert.rejects(fresh.openDocument('existing.ink'), /pending/);
  await assert.rejects(fresh.recover(path.basename(journal)), /differs/);
  assert.equal((await fresh.pendingAdoptions()).length, 1);
  fresh.close();
  external.resource.close();
  host.close();
});
test('scalar inclusive ends and explicit empty points distinguish supplementary and combining characters', () => {
  const text = 'A𝄞e\u0301';
  assert.equal(text.length, 5);
  assert.equal([...text].length, 4);
  assert.deepEqual(convertLegacyAnchor({ start: 1, end: 1 }, 4), {
    kind: 'range',
    start: 1,
    end: 2,
  });
  assert.deepEqual(convertLegacyAnchor({ start: 4, end: 3, isZeroWidth: true }, 4), {
    kind: 'point',
    at: 4,
    affinity: 'before',
  });
  for (const mark of [
    { start: 1, end: 0 },
    { start: 0, end: 4 },
    { start: 1, end: 3, isZeroWidth: true },
    { start: 1, end: 1, zeroPoint: true },
  ])
    assert.throws(() => convertLegacyAnchor(mark, 4));
});
test('protected original reopens with a restored provider; unknown asset fields have no relocation authority', async (t) => {
  const file = newDocument('unknown', 'source');
  file.blocks[1].type = 'example/line@1';
  file.blocks[1].data.language = 'grc';
  const { host, external, bytes, grant } = await fixture(t, file);
  assert.equal(external.kind, 'protected');
  assert.equal(external.read().toString(), bytes);
  assert.equal(external.resource, undefined);
  const services = mediaServices();
  services.registry.install({
    blocks: [{ ...services.registry.block(types.text), key: 'example/line@1' }],
  });
  const restored = await interpretDocument(external.read(), services);
  assert.equal(restored.report.status, 'editable');
  assert.deepEqual(restored.file, file);
  assert.throws(() => documentAssetReferences(file));
  const known = newDocument('known', 'sample');
  known.blocks[1].properties = [
    { id: 'p', type: types.heading, meta: {}, value: 2, extensionFile: 'plate.png' },
  ];
  assert.throws(() => documentAssetReferences(known));
  const locatorFile = newDocument('locator', 'a');
  locatorFile.standoff = [
    {
      id: 'ref',
      type: types.red,
      value: 'plates/source.pdf',
      meta: { sourceUrl: 'https://example.invalid/plate.png' },
      segments: [],
    },
  ];
  assert.deepEqual(documentAssetReferences(locatorFile), {
    local: ['plates/source.pdf'],
    remote: ['https://example.invalid/plate.png'],
  });
  for (const data of [
    '{"format":"wrong","format":"another"}',
    '{"number":9007199254740993}',
    new Uint8Array([0xff]),
  ])
    assert.equal((await interpretDocument(data)).report.status, 'protected');
  grant.release();
  host.close();
});
