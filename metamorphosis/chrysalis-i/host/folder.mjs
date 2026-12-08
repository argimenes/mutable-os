import * as fs from 'node:fs/promises';
import path from 'node:path';
import { createHash, randomUUID } from 'node:crypto';
import { fileKey, storageError, bindingQueue } from '../application/storage.mjs';

export async function localFolder(directory, atStage = async () => {}) {
  await fs.mkdir(directory, { recursive: true });
  const root = await fs.realpath(directory);
  const queue = bindingQueue();
  async function resolve(key) {
    const target = path.join(root, fileKey(key));
    if ((await fs.realpath(path.dirname(target))) !== path.dirname(target))
      throw Error('Indirect folder binding');
    try {
      const stat = await fs.lstat(target);
      if (!stat.isFile()) throw Error('Expected a directly bound regular file');
    } catch (e) {
      if (e.code !== 'ENOENT') throw e;
    }
    return target;
  }
  const token = (bytes) => createHash('sha256').update(bytes).digest('hex');
  async function read(key) {
    const target = await resolve(key);
    try {
      const data = await fs.readFile(target);
      return { bytes: new TextDecoder('utf-8', { fatal: true }).decode(data), token: token(data) };
    } catch (e) {
      if (e.code !== 'ENOENT') throw e;
    }
  }
  return {
    read,
    replace(key, expected, bytes) {
      return queue(key, async () => {
        const target = await resolve(key);
        const directory = path.dirname(target);
        const temp = path.join(directory, '.chrysalis-' + randomUUID() + '.tmp');
        let installed = false;
        try {
          const handle = await fs.open(temp, 'wx', 0o600);
          try {
            await handle.writeFile(bytes, 'utf8');
            await atStage('flush', key);
            await handle.sync();
          } finally {
            await handle.close();
          }
          const existing = await read(key);
          if ((existing?.token ?? null) !== expected)
            throw storageError('conflict', 'Destination changed on disk');
          await atStage('replace', key);
          if (expected === null) {
            try {
              await fs.link(temp, target);
            } catch (e) {
              if (e.code === 'EEXIST') throw storageError('conflict', 'Destination already exists');
              throw e;
            }
            installed = true;
            await fs.unlink(temp);
          } else {
            await fs.rename(temp, target);
            installed = true;
          }
          await atStage('ack', key);
          const dir = await fs.open(directory, 'r');
          try {
            await dir.sync();
          } finally {
            await dir.close();
          }
          return { token: token(bytes), durability: 'file-and-directory-sync' };
        } catch (error) {
          if (installed)
            throw storageError(
              'uncertain',
              'Replacement completed, durability acknowledgment unavailable',
            );
          throw error;
        } finally {
          await fs.rm(temp, { force: true });
        }
      });
    },
  };
}
