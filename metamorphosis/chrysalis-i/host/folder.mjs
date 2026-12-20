/**
 * Implement the local-folder storage provider. Relative filenames resolve directly beneath
 * a canonical root, and content hashes serve as compare-and-replace tokens. Per-key writes
 * install a synchronised temporary file before acknowledging the directory entry. A
 * failure after installation is reported as uncertain.
 *
 * Glossary
 * [Canonical root](../../ontology/glossary.md#term-folder) — folder after filesystem link resolution.
 * [Binding](../../ontology/glossary.md#term-binding) — validated relative filename.
 * [Storage token](../../ontology/glossary.md#term-token) — SHA-256 of the file bytes used to check a conditional replacement.
 * [Installation](../../ontology/glossary.md#term-installation) — link or rename exposing the replacement.
 * [Acknowledgement](../../ontology/glossary.md#term-acknowledgement) — confirmed file and directory sync.
 */
import * as fs from 'node:fs/promises';
import path from 'node:path';
import { reserveFileReplacement } from './write-reservation.mjs';
import { createHash, randomUUID } from 'node:crypto';
import {
  fileKey as validateStorageKey,
  storageError,
  bindingQueue as createFileWriteQueue,
} from '../application/storage.mjs';

/** Create the root if needed and return an adapter for direct file bindings. Optional stage
 * hooks exercise failures around flush, replacement and acknowledgement. */
export async function localFolder(directory, atStage = async () => {}) {
  await fs.mkdir(directory, { recursive: true });
  const canonicalRoot = await fs.realpath(directory);
  const queue = createFileWriteQueue();
  /** Require an existing direct parent and reject existing non-regular targets. Absence of
   * the final file is valid for first save. */
  async function resolveRegularFile(key) {
    const target = path.join(canonicalRoot, validateStorageKey(key));
    if ((await fs.realpath(path.dirname(target))) !== path.dirname(target)) {
      throw Error('Indirect folder binding');
    }
    try {
      const stat = await fs.lstat(target);
      if (!stat.isFile()) {
        throw Error('Expected a directly bound regular file');
      }
    } catch (e) {
      if (e.code !== 'ENOENT') {
        throw e;
      }
    }
    return target;
  }
  const hashFileContents = (bytes) => createHash('sha256').update(bytes).digest('hex');
  /** Read bytes once for UTF-8 decoding and the content token. Missing files yield absence,
   * while malformed UTF-8 or I/O failures propagate. */
  async function readBoundFile(key) {
    const target = await resolveRegularFile(key);
    try {
      const fileBytes = await fs.readFile(target);
      return {
        bytes: new TextDecoder('utf-8', { fatal: true }).decode(fileBytes),
        token: hashFileContents(fileBytes),
      };
    } catch (e) {
      if (e.code !== 'ENOENT') {
        throw e;
      }
    }
  }
  return {
    read: readBoundFile,
    /** Serialize same-key replacements. Sync a private temporary file, compare the destination
     * token, then link for exclusive creation or rename for replacement. A caller's
     * optional admission check runs synchronously at installation, after preparation.
     * Once admitted, sync and acknowledge according to the existing storage contract. */
    /* <site id="folder.replace-conditional-file" contributes="assertion:ConditionalReplacementAcknowledgement"/> */
    replace(key, expected, bytes, admitInstallation, prepareInstallation) {
      return queue(key, async () => {
        const target = await resolveRegularFile(key);
        const directory = path.dirname(target);
        const temporaryFile = path.join(directory, '.chrysalis-' + randomUUID() + '.tmp');
        let installed = false;
        let releaseReservation;
        try {
          const handle = await fs.open(temporaryFile, 'wx', 0o600);
          try {
            await handle.writeFile(bytes, 'utf8');
            await atStage('flush', key);
            await handle.sync();
          } finally {
            await handle.close();
          }
          releaseReservation = await reserveFileReplacement(target);
          const existing = await readBoundFile(key);
          if ((existing?.token ?? null) !== expected) {
            throw storageError('conflict', 'Destination changed on disk');
          }
          const token = hashFileContents(bytes);
          // Hold the actual binding reservation across optional projection accounting.
          // Its caller handles secondary failures independently of native admission.
          if (prepareInstallation) await prepareInstallation({ expected, token, previous: existing });
          await atStage('replace', key);
          admitInstallation?.();
          if (expected === null) {
            try {
              await fs.link(temporaryFile, target);
            } catch (e) {
              if (e.code === 'EEXIST') {
                throw storageError('conflict', 'Destination already exists');
              }
              throw e;
            }
            installed = true;
            await fs.unlink(temporaryFile);
          } else {
            await fs.rename(temporaryFile, target);
            installed = true;
          }
          await atStage('ack', key);
          const directoryHandle = await fs.open(directory, 'r');
          try {
            await directoryHandle.sync();
          } finally {
            await directoryHandle.close();
          }
          return { token, durability: 'file-and-directory-sync' };
        } catch (error) {
          if (installed) {
            throw storageError(
              'uncertain',
              'Replacement completed, durability acknowledgment unavailable',
            );
          }
          throw error;
        } finally {
          try {
            await fs.rm(temporaryFile, { force: true });
          } finally {
            await releaseReservation?.();
          }
        }
      });
    },
  };
}
