/** Trusted local filesystem operations for one Cabinet. The host supplies the chosen
 * root. Application callers pass portable relative names. File-selection authority is
 * separate and is never reachable through the HTTP folder transport.
 *
 * Glossary
 * [Cabinet](../../ontology/glossary.md#concept-cabinet) — a local directory containing .mutable.
 * [Binding](../../ontology/glossary.md#term-binding) — one verified resource location.
 */
import * as fs from 'node:fs/promises';
import { constants, lstatSync, realpathSync } from 'node:fs';
import path from 'node:path';
import { createHash } from 'node:crypto';

export const digest = (bytes) => createHash('sha256').update(bytes).digest('hex');
/** Reject ambiguous filesystem spellings at the application boundary, including
 * Windows device names and the private system directory on case-insensitive volumes. */
export function relativeMediaName(key) {
  if (
    typeof key !== 'string' ||
    !key.length ||
    key
      .split('/')
      .some(
        (part) =>
          !part ||
          part === '.' ||
          part === '..' ||
          /[\\:\x00-\x1f<>?"*|]/.test(part) ||
          /[. ]$/.test(part) ||
          /^\.mutable$/i.test(part) ||
          /^(con|prn|aux|nul|com[1-9]|lpt[1-9])(\.|$)/i.test(part),
      )
  )
    throw Error('Expected an ordinary Cabinet-relative resource name');
  return key;
}
const sameNode = (a, b) => a.dev === b.dev && a.ino === b.ino;
/** Select exactly one regular file in trusted host code. Open without following a final
 * symlink. Keep its bytes and canonical origin together for the lifetime of the grant. */
export async function selectLocalFile(filename) {
  const requested = path.resolve(filename);
  const parent = await fs.realpath(path.dirname(requested));
  const location = path.join(parent, path.basename(requested));
  const handle = await fs.open(
    location,
    constants.O_RDONLY | constants.O_NOFOLLOW | constants.O_NONBLOCK,
  );
  try {
    const before = await handle.stat();
    if (!before.isFile()) throw Error('Select a regular media file');
    const bytes = await handle.readFile(),
      after = await handle.stat();
    if (
      before.size !== after.size ||
      before.mtimeMs !== after.mtimeMs ||
      !sameNode(after, await fs.lstat(location))
    )
      throw Error('Selection changed during read');
    return { location: await fs.realpath(location), bytes, token: digest(bytes) };
  } finally {
    await handle.close();
  }
}
/** Open, explicitly initialise, or exclusively create an ordinary directory. The
 * marker starts empty. Failure to acquire a valid marker never grants media authority. */
export async function openCabinetDirectory(directory, mode = 'open', reserveNewScope) {
  if (!['open', 'create', 'initialise'].includes(mode)) throw Error('Unknown Cabinet operation');
  const requested = path.resolve(directory);
  if (mode === 'create') await fs.mkdir(requested);
  const root = await fs.realpath(requested),
    marker = path.join(root, '.mutable');
  let inspectedNewScope = false;
  if (mode !== 'open') {
    let release;
    try {
      const existing = await fs.lstat(marker).catch(error => {
        if (error.code !== 'ENOENT') throw error;
      });
      if (!existing && reserveNewScope) release = reserveNewScope(root, mode === 'create');
      await fs.mkdir(marker, { mode: 0o700 });
      inspectedNewScope = !!release;
    } catch (error) {
      if (error.code !== 'EEXIST') throw error;
    } finally { release?.(); }
  }
  const identity = await fs.stat(root),
    system = await fs.lstat(marker);
  if (!identity.isDirectory() || !system.isDirectory())
    throw Error('Expected a directly bound .mutable directory');
  /** Reject stale path authority after the chosen directory or marker was replaced. */
  async function verifyRoot() {
    if (
      (await fs.realpath(root)) !== root ||
      !sameNode(identity, await fs.stat(root)) ||
      !sameNode(system, await fs.lstat(marker))
    )
      throw Error('Cabinet moved or replaced; reopen it');
  }
  /** Recheck the same grant on a synchronous commitment boundary. No replacement
   * Cabinet may inherit the original root or system-directory authority. */
  function verifyRootAtCommit() {
    if (realpathSync(root) !== root ||
        !sameNode(identity, lstatSync(root)) || !sameNode(system, lstatSync(marker)))
      throw Error('Cabinet moved or replaced; reopen it');
  }
  /** Resolve below the captured root. Every existing ancestor must be a direct directory.
   * Missing final names are legitimate write candidates. Hard-linked files have ambiguous
   * write stewardship and are refused as mutable bindings. */
  async function resolve(key, writing = false) {
    await verifyRoot();
    const parts = relativeMediaName(key).split('/');
    let current = root;
    for (const [i, part] of parts.entries()) {
      current = path.join(current, part);
      let stat;
      try {
        stat = await fs.lstat(current);
      } catch (error) {
        if (error.code === 'ENOENT' && i === parts.length - 1) return current;
        throw error;
      }
      if (stat.isSymbolicLink() || (i < parts.length - 1 && !stat.isDirectory()))
        throw Error('Indirect Cabinet resource');
      if (stat.isDirectory()) {
        try {
          await fs.lstat(path.join(current, '.mutable'));
          throw Object.assign(Error('Choose the nested Cabinet'), { code: 'NESTED_CABINET' });
        } catch (error) {
          if (error.code !== 'ENOENT') throw error;
        }
      }
      if (writing && i === parts.length - 1 && (!stat.isFile() || stat.nlink !== 1))
        throw Error('Ambiguous write binding');
    }
    return current;
  }
  async function enumerate(key = '') {
    await verifyRoot();
    const target = key ? await resolve(key) : root;
    return (await fs.readdir(target, { withFileTypes: true }))
      .filter((e) => e.name.toLowerCase() !== '.mutable')
      .map((e) => ({
        name: e.name,
        kind: e.isDirectory() ? 'folder' : e.isFile() ? 'file' : 'indirect',
      }))
      .sort((a, b) => a.name.localeCompare(b.name));
  }
  function relativeToRoot(location) {
    const rel = path.relative(root, location);
    if (!rel || rel.startsWith('..' + path.sep) || rel === '..' || path.isAbsolute(rel)) return;
    return relativeMediaName(rel.split(path.sep).join('/'));
  }
  return {
    root,
    marker,
    inspectedNewScope,
    identity: identity.dev + ':' + identity.ino,
    markerIdentity: system.dev + ':' + system.ino,
    // Local binding provenance adds the captured creation times to distinguish
    // a later object that reuses an inode. Paths are not part of this identity.
    bindingIdentity: [identity.dev, identity.ino, identity.birthtimeMs,
      system.dev, system.ino, system.birthtimeMs].join(':'),
    verifyRoot,
    verifyRootAtCommit,
    resolve,
    enumerate,
    relativeToRoot,
  };
}
