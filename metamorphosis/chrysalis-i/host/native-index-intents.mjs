/** Private managed-source recovery records. This directory stores only outstanding
 * index intentions, never authored bytes. The Cabinet remains the file authority.
 *
 * Glossary
 * [Binding](../../ontology/glossary.md#term-binding) — managed file location with an exact byte token.
 */
import { constants } from 'node:fs';
import * as fs from 'node:fs/promises';
import path from 'node:path';
import { createHash, randomUUID } from 'node:crypto';
import { relativeMediaName } from './cabinet-files.mjs';

const tokenPattern = /^[a-f0-9]{64}$/;
const intentName = key => createHash('sha256').update(key).digest('hex') + '.json';

async function syncDirectory(directory) {
  const handle = await fs.open(directory, constants.O_RDONLY | constants.O_NOFOLLOW);
  try { await handle.sync(); }
  finally { await handle.close(); }
}

/** Prevent indirect access to pending records, and write before file installation
 * when available. Errors are returned to the coordinator to classify as secondary. */
export function createNativeIndexIntents(folder, scope) {
  const directory = path.join(folder.marker, 'native-index-pending');
  async function verifyDirectory(create) {
    await folder.verifyRoot();
    if (create) {
      try { await fs.mkdir(directory, { mode: 0o700 }); await syncDirectory(folder.marker); }
      catch (error) { if (error.code !== 'EEXIST') throw error; }
    }
    const node = await fs.lstat(directory);
    if (!node.isDirectory() || await fs.realpath(directory) !== directory)
      throw Error('Indirect native index intent directory');
  }
  async function readIntent(name) {
    const handle = await fs.open(path.join(directory, name), constants.O_RDONLY | constants.O_NOFOLLOW | constants.O_NONBLOCK);
    try {
      const node = await handle.stat();
      if (!node.isFile() || node.nlink !== 1 || node.size > 16_384) throw Error('Invalid native index intent');
      const value = JSON.parse(await handle.readFile('utf8'));
      if (value.version !== 1 || value.scope !== scope || intentName(relativeMediaName(value.key)) !== name ||
        typeof value.owner !== 'string' || !value.owner || typeof value.id !== 'string' ||
        !tokenPattern.test(value.token) || (value.expected !== null && !tokenPattern.test(value.expected)))
        throw Error('Invalid native index intent');
      return value;
    } finally { await handle.close(); }
  }
  return {
    async write({ key, owner, expected, token, id }) {
      await verifyDirectory(true);
      const temporary = path.join(directory, randomUUID() + '.tmp');
      try {
        const handle = await fs.open(temporary, 'wx', 0o600);
        try {
          await handle.writeFile(JSON.stringify({ version: 1, scope, key, owner, expected, token, id }));
          await handle.sync();
        } finally { await handle.close(); }
        await folder.verifyRoot();
        await fs.rename(temporary, path.join(directory, intentName(key)));
        await syncDirectory(directory);
      } finally { await fs.rm(temporary, { force: true }); }
    },
    async remove(key, id) {
      try {
        await verifyDirectory(false);
        const name = intentName(key);
        if ((await readIntent(name)).id !== id) return;
        await fs.unlink(path.join(directory, name));
        await syncDirectory(directory);
      } catch (error) { if (error.code !== 'ENOENT') throw error; }
    },
    async *records() {
      let entries;
      try { await verifyDirectory(false); entries = await fs.opendir(directory); }
      catch (error) { if (error.code === 'ENOENT') return; throw error; }
      for await (const entry of entries) {
        if (/^[a-f0-9]{64}\.json$/.test(entry.name)) {
          try { yield await readIntent(entry.name); }
          catch (error) { if (error.code !== 'ENOENT') throw error; }
        }
      }
    },
  };
}
