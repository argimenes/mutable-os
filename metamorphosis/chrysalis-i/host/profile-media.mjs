/** One local identity connection owns an exclusive pending copy and a revocable
 * read of its selected background. No caller supplies a filesystem path.
 * Glossary. [Profile](../../ontology/glossary.md#concept-user-profile) stores
 * the reference. A grant is a random read route valid for this selection.
 * A range counts bytes inclusively from the beginning of that immutable file. */
import { randomUUID } from 'node:crypto';
import { constants } from 'node:fs';
import { open, lstat, mkdir, statfs, unlink, opendir } from 'node:fs/promises';
import { join } from 'node:path';
import { pipeline } from 'node:stream/promises';
import { reserveFileReplacement } from './write-reservation.mjs';
import { checkedBackground, mediaId } from '../mutable/background-sources.mjs';

/** Sniff only passive formats after the browser's silent decode. Never serve
 * client-provided Content-Type or accept active markup as an image. */
function passiveType(prefix) {
  const tag = prefix.toString('latin1');
  if (tag.startsWith('\xff\xd8\xff')) return 'image/jpeg';
  if (tag.startsWith('\x89PNG\r\n\x1a\n')) return 'image/png';
  if (/^GIF8[79]a/.test(tag)) return 'image/gif';
  if (tag.startsWith('RIFF') && tag.slice(8, 12) === 'WEBP') return 'image/webp';
  if (tag.slice(4, 8) === 'ftyp') {
    const brand = tag.slice(8, 12);
    if (['avif', 'avis'].includes(brand)) return 'image/avif';
    return brand === 'qt  ' ? 'video/quicktime' : 'video/mp4';
  }
  if (tag.startsWith('\x1a\x45\xdf\xa3')) return 'video/webm';
  if (tag.startsWith('OggS')) return 'video/ogg';
  throw Error('Unsupported media');
}

/** Stream exactly the advertised number of bytes. One incoming chunk and a
 * 32-byte signature suffice. A short write or flush failure aborts the stage. */
async function writeSelectedFile(file, stream, size, check) {
  let received = 0; // Bytes written for this request alone.
  let prefix = Buffer.alloc(0);
  for await (const chunk of stream) {
    check();
    if (received + chunk.length > size) throw Error('Size changed');
    if (prefix.length < 32) prefix = Buffer.concat([prefix, chunk.subarray(0, 32 - prefix.length)]);
    await file.writeFile(chunk);
    received += chunk.length;
  }
  if (received !== size || (await file.stat()).size !== size) throw Error('Incomplete file');
  const mime = passiveType(prefix);
  await file.sync();
  return mime;
}

/** Return the requested closed interval, including open-ended and suffix
 * requests. Reject malformed, multiple or unsatisfiable ranges. */
function byteInterval(header, size) {
  if (header === undefined) return [0, size - 1];
  const match = /^bytes=(\d*)-(\d*)$/.exec(header);
  if (!match || (!match[1] && !match[2])) return;
  const start = match[1] ? Number(match[1]) : Math.max(0, size - Number(match[2]));
  const end = match[1] && match[2] ? Math.min(size - 1, Number(match[2])) : size - 1;
  if (start <= end) return [start, end];
}

/** Pin one open file per selected owner. Unlink after replacement cannot
 * interrupt an outstanding read or another live selection of the same inode. */
function grantReader(file, choice) {
  let retired = false;
  let readers = 0; // Current admitted responses, including stalled network writes.
  const release = () => {
    if (retired && !readers) void file.close().catch(() => {});
  };
  return {
    route: '/profile-background/' + randomUUID(),
    id: choice.id,
    revoke() {
      retired = true;
      release();
    },
    async deliver(request, response) {
      if (
        retired ||
        request.url !== this.route ||
        request.headers['sec-fetch-site'] !== 'same-origin' ||
        request.headers['sec-fetch-dest'] !== (choice.kind === 'image' ? 'image' : 'video')
      )
        return false;
      const range = request.headers.range;
      const interval = byteInterval(range, choice.size);
      response.setHeader('Accept-Ranges', 'bytes');
      if (!interval) {
        response.writeHead(416, { 'Content-Range': 'bytes */' + choice.size });
        response.end();
        return true;
      }
      const [start, end] = interval;
      readers++;
      try {
        response.setHeader('Content-Type', choice.mime);
        response.setHeader('Content-Length', end - start + 1);
        if (range) response.setHeader('Content-Range', 'bytes ' + start + '-' + end + '/' + choice.size);
        response.writeHead(range ? 206 : 200);
        // Explicit positions let concurrent seeks share the pin without a cursor.
        async function* chunks() {
          for (let pos = start; pos <= end; ) {
            const buffer = Buffer.allocUnsafe(Math.min(65536, end - pos + 1));
            const { bytesRead } = await file.read(buffer, 0, buffer.length, pos);
            if (!bytesRead) throw Error('Incomplete background');
            pos += bytesRead;
            yield buffer.subarray(0, bytesRead);
          }
        }
        await pipeline(chunks(), response);
      } catch {
        response.destroy();
      } finally {
        readers--;
        release();
      }
      return true;
    },
  };
}

/** Bind a private store to the settings directory. The Profile queue serialises
 * stage, acknowledge and discard. Reconciliation reads fresh durable references
 * under the same directory reservation used across stage and field installation. */
export function createProfileMedia(settings) {
  const folder = join(settings, 'profile-backgrounds-v1');
  const pathFor = (id) => join(folder, id + '.media');
  let pending; // Completed request, canonical choice and release of exclusive reservation.
  let selected; // Current grant, revoked before a different selection is published.
  let closed = false;
  async function checkFolder() {
    if (!(await lstat(folder)).isDirectory()) throw Error('Private storage unavailable');
  }

  /** On startup enumerate only private names. On a field change consider only
   * the displaced id. Unknown entries, unreadable settings and contention defer
   * reclamation. New references require a held stage or a conditional fit edit. */
  async function reconcile(readProfiles, id) {
    let release;
    try {
      await checkFolder();
      release = await reserveFileReplacement(pathFor('reservation'));
      const retained = new Set((await readProfiles()).map((p) => p.background?.id));
      async function retire(key) {
        if (!mediaId.test(key) || retained.has(key)) return;
        const path = pathFor(key);
        if ((await lstat(path)).isFile()) await unlink(path);
      }
      if (id) return await retire(id);
      for await (const entry of await opendir(folder)) {
        if (entry.isFile() && entry.name.endsWith('.media')) await retire(entry.name.slice(0, -6));
      }
    } catch {
      /* A later opening retries without weakening an acknowledged field. */
    } finally {
      await release?.();
    }
  }

  /** Write a newly chosen File under a host UUID. Keep the reservation until
   * the next settings decision so a second process cannot reclaim staging. */
  async function stage(input, stream, check) {
    const { requestId, size, kind, value, fit } = input;
    if (closed || pending || !mediaId.test(requestId) || !Number.isSafeInteger(size) || size <= 0)
      throw Error('Invalid or busy copy');
    const id = randomUUID(),
      path = pathFor(id);
    let release,
      created = false;
    try {
      check();
      const createdFolder = await mkdir(folder, { mode: 0o700, recursive: true });
      if (createdFolder) {
        // Make the new directory entry durable before any settings receipt.
        const parent = await open(settings, 'r');
        try {
          await parent.sync();
        } finally {
          await parent.close();
        }
      }
      await checkFolder();
      release = await reserveFileReplacement(path);
      const volume = await statfs(folder);
      if (volume.bavail * volume.bsize < size) throw Object.assign(Error(), { code: 'ENOSPC' });
      const file = await open(path, 'wx', 0o600);
      created = true;
      let mime;
      try {
        mime = await writeSelectedFile(file, stream, size, check);
      } finally {
        await file.close();
      }
      const choice = checkedBackground({ version: 1, source: 'managed', id, size, kind, value, fit, mime });
      const directory = await open(folder, 'r');
      try {
        await directory.sync();
      } finally {
        await directory.close();
      }
      check();
      // No author decision remains after Apply. Bound a lost stage reply to
      // one minute of idle reservation. A late claim then fails closed. This
      // recovery allowance is a policy choice, independent of file upload time.
      const expiry = setTimeout(() => void finish(requestId), 60000);
      expiry.unref();
      pending = { requestId, choice, release, expiry };
      return choice;
    } catch (error) {
      if (created) await unlink(path).catch(() => {});
      await release?.();
      throw Error(
        error.code === 'ENOSPC'
          ? 'Not enough space for this copy.'
          : 'Cannot keep this file. Check its format and local storage.',
      );
    }
  }

  /** Release only this connection's stage. Once installation might have
   * happened, leave the file for a fresh durable reference check. */
  async function finish(requestId, possiblyInstalled = false) {
    if (!pending || (requestId !== undefined && requestId !== pending.requestId)) return;
    const stage = pending;
    clearTimeout(stage.expiry);
    pending = undefined;
    if (!possiblyInstalled) await unlink(pathFor(stage.choice.id)).catch(() => {});
    await stage.release();
  }
  /** Project an acknowledged selection into a fresh route. Failure leaves
   * the durable descriptor visible with no readable grant. */
  async function select(choice) {
    if (selected && choice?.id === selected.id) return;
    selected?.revoke();
    selected = undefined;
    if (closed || choice?.source !== 'managed') return;
    let file;
    try {
      await checkFolder();
      const path = pathFor(choice.id);
      if (!(await lstat(path)).isFile()) return;
      file = await open(path, constants.O_RDONLY | constants.O_NOFOLLOW);
      const stat = await file.stat();
      if (closed || !stat.isFile() || stat.size !== choice.size) throw Error('Unavailable');
      selected = grantReader(file, choice);
    } catch {
      await file?.close().catch(() => {});
    }
  }
  return {
    stage,
    finish,
    select,
    reconcile,
    claim(choice) {
      if (!pending || JSON.stringify(choice) !== JSON.stringify(pending.choice)) return false;
      clearTimeout(pending.expiry);
      return true;
    },
    route: () => selected?.route,
    deliver: (req, res) => selected?.deliver(req, res),
    close() {
      closed = true;
      selected?.revoke();
      selected = undefined;
    },
  };
}
