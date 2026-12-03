// @vitest-environment node
import { afterEach, expect, it, vi } from 'vitest';
import { promises as fs } from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { NativeVaultStore } from './native-vault-store.mjs';
import { SpaceSourceInventory } from './space-source-inventory.mjs';
import { hash } from '../src/persistence/managed-pair.mjs';

let root;
afterEach(async () => {
  if (root) await fs.rm(root, { recursive: true, force: true });
});

async function fixture() {
  root = await fs.mkdtemp(path.join(os.tmpdir(), 'space-sources-'));
  const bytes = await fs.readFile('artifacts/flint-b1.2/rich.mutable.json');
  const id = JSON.parse(bytes).resourceId;
  const store = new NativeVaultStore({ root });
  const read = vi.spyOn(store, 'read');
  const baseline = vi.spyOn(store, 'baseline');
  const discover = vi.spyOn(store, 'discover');
  const inventory = new SpaceSourceInventory(store);
  const lookup = () => inventory.resolve('.', [{ id, hint: 'original.ink' }], new AbortController().signal);
  await fs.writeFile(path.join(root, 'original.ink'), bytes);
  return { bytes, id, read, baseline, discover, lookup };
}

it('reuses unchanged identity evidence and rereads only changed native candidates', async () => {
  const f = await fixture();
  const unrelated = await fs.readFile('artifacts/flint-b1.2/a.mutable.json');
  for (let i = 0; i < 20; i++) await fs.writeFile(path.join(root, 'other-' + i + '.ink'), unrelated);
  await fs.writeFile(path.join(root, 'unrelated.md'), 'notes');
  const expected = [
    { resourceId: f.id, byteHash: hash(f.bytes), location: { folder: '.', filename: 'original.ink' } },
  ];
  expect((await f.lookup()).documents).toEqual(expected);
  expect(f.read).toHaveBeenCalledTimes(21);
  f.read.mockClear();
  expect((await f.lookup()).documents).toEqual(expected);
  expect(f.read).not.toHaveBeenCalled();
  // An in-place, same-length edit that restores mtime still changes ctime.
  const changed = path.join(root, 'other-0.ink'),
    prior = await fs.stat(changed);
  const replacement = Buffer.from(
    unrelated.toString().replaceAll('resource-b', 'resource-c').replaceAll('resource-a', 'resource-c'),
  );
  expect(replacement.length).toBe(unrelated.length);
  expect(replacement.equals(unrelated)).toBe(false);
  await fs.writeFile(changed, replacement);
  await fs.utimes(changed, prior.atime, prior.mtime);
  expect((await f.lookup()).documents).toEqual(expected);
  expect(f.read.mock.calls.map(([p]) => p)).toEqual(['other-0.ink']);
  expect(f.discover).not.toHaveBeenCalled();
  expect(f.baseline).not.toHaveBeenCalled();
});

it('finds moves and exposes both candidates for an ambiguous Space reference', async () => {
  const f = await fixture();
  await f.lookup();
  await fs.mkdir(path.join(root, 'moved'));
  await fs.rename(path.join(root, 'original.ink'), path.join(root, 'moved', 'letter.ink'));
  const [moved] = (await f.lookup()).documents;
  expect(moved.location).toEqual({ folder: 'moved', filename: 'letter.ink' });
  await fs.writeFile(path.join(root, 'original.ink'), f.bytes);
  expect((await f.lookup()).documents).toHaveLength(2);
  await fs.symlink(root, path.join(root, 'outside'));
  await expect(f.lookup()).rejects.toThrow(/symlink/);
});

it('discards a namespace changed mid-read and honours cancellation', async () => {
  const f = await fixture();
  f.read.mockImplementationOnce(async () => {
    await fs.writeFile(path.join(root, 'duplicate.ink'), f.bytes);
    return f.bytes;
  });
  await expect(f.lookup()).rejects.toThrow(/changed/);
  expect((await f.lookup()).documents).toHaveLength(2);
  await expect(
    new SpaceSourceInventory(new NativeVaultStore({ root })).resolve(
      '.',
      [{ id: f.id }],
      AbortSignal.abort(),
    ),
  ).rejects.toThrow();
});
