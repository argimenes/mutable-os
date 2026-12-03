import { File as NodeFile } from 'node:buffer';
import { webcrypto } from 'node:crypto';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { bytesOf, enumerate, MaterialFiles, type Grant, type MaterialEntry } from './material-files';

const signal = new AbortController().signal;
const file = (body: string, name = 'Reading.txt') => new NodeFile([body], name) as unknown as File;
beforeEach(() => vi.stubGlobal('crypto', webcrypto));
afterEach(() => vi.unstubAllGlobals());
it('requires explicit relinking and distinguishes a replacement from the original generation', async () => {
  const files = new MaterialFiles(false);
  const entry = { key: 'chosen', file: file('one'), path: 'Reading.txt', name: 'Reading.txt' };
  const old = await files.identify(entry, signal);
  const changed = { ...entry, file: file('two') };
  const replacement = await files.identify(changed, signal, [old]);
  expect(replacement.resourceId).not.toBe(old.resourceId);
  const fresh = new MaterialFiles(false),
    fetch = vi.fn();
  vi.stubGlobal('fetch', fetch);
  await expect(fresh.read({ ...old, locationHint: 'other/Reading.txt' }, signal)).rejects.toThrow(/Locate/);
  await expect(fresh.read(old, signal, changed)).rejects.toThrow(/differ/);
  await expect(fresh.read(old, signal)).rejects.toThrow(/Locate/);
  expect(
    await (await fresh.read(old, signal, { ...entry, name: 'renamed.txt', path: 'renamed.txt' })).text(),
  ).toBe('one');
  expect(fetch).not.toHaveBeenCalled();
});
it('honours revocation and disconnection, then reads the original again on reconnect', async () => {
  let permission = 'granted',
    connected = true;
  const getFile = vi.fn(async () => {
    if (!connected) throw Error('Volume disconnected');
    return file('original');
  });
  const h = {
    queryPermission: async () => permission,
    getFile,
    isSameEntry: async (other: Grant) => other === h,
  } as unknown as Grant;
  const entry: MaterialEntry = { key: 'volume', name: 'Reading.txt', path: 'Drive/Reading.txt', handle: h };
  const files = new MaterialFiles();
  const original = await files.identify(entry, signal);
  permission = 'denied';
  await expect(files.read(original, signal)).rejects.toThrow(/revoked/);
  expect(getFile).toHaveBeenCalledTimes(1);
  permission = 'granted';
  connected = false;
  await expect(bytesOf(entry, signal)).rejects.toThrow(/disconnected/);
  connected = true;
  expect(await (await files.read(original, signal)).text()).toBe('original');
});
it('inspects metadata read-only and never descends during a shallow listing', async () => {
  const nested = vi.fn(),
    dir = {
      name: 'Selected',
      kind: 'directory',
      queryPermission: async () => 'granted',
      async *values() {
        yield { name: '.mutable', kind: 'directory', values: nested };
        yield { name: 'Unreadable', kind: 'directory', values: nested };
        yield { name: 'Résumé.txt', kind: 'file' };
        yield { name: 'Résumé.txt', kind: 'file' };
      },
    } as unknown as Grant;
  const entry: MaterialEntry = {
    key: 'root',
    name: dir.name,
    path: 'Selected',
    handle: dir,
    directory: true,
  };
  const items = await enumerate(entry, signal);
  expect(entry.hasMutableMetadata).toBe(true);
  expect(items).toHaveLength(3);
  expect(new Set(items.map((v) => v.key)).size).toBe(3);
  expect(nested).not.toHaveBeenCalled();
});
