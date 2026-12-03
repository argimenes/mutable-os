// A saved Space names canonical Documents, which may have moved or been copied.
// Prove uniqueness from the live filesystem. Pair and content validation for
// an admitted Document still belongs to the ordinary verified native Open.
import { promises as fs } from 'node:fs';
import path from 'node:path';
import { parseNativeEnvelope } from '../src/persistence/native-resource';
import { hash } from '../src/persistence/managed-pair.mjs';
import { isNativeDocumentName, isDerivedMarkdownName } from '../src/persistence/document-file-names.mjs';
import { RecognizedDocumentStore } from './recognized-document-store.mjs';

const LIMIT = 10000;
const fail = (message) => {
  throw Object.assign(new Error(message), { status: 409 });
};
const stamp = (stat) => [stat.dev, stat.ino, stat.size, stat.mtimeNs, stat.ctimeNs].join(':');
async function batches(items, width, signal, visit) {
  for (let i = 0; i < items.length; i += width) {
    signal?.throwIfAborted();
    await Promise.all(items.slice(i, i + width).map(visit));
  }
}

async function snapshot(store, root, signal) {
  const native = new Map(),
    directories = new Map(),
    other = new Set();
  const pending = [root];
  let count = 0;
  while (pending.length) {
    signal?.throwIfAborted();
    const folder = pending.pop(),
      absolute = await store.resolve(folder);
    const directoryStamp = await store.stamp(folder, 'directory');
    directories.set(folder, directoryStamp);
    const files = [];
    for (const entry of await fs.readdir(absolute, { withFileTypes: true })) {
      if (++count > LIMIT) fail('Vault scan limit reached.');
      if (entry.name === '.mutable' && folder !== root) fail('Overlapping descendant Vault.');
      if (
        entry.name === '.mutable' ||
        entry.name.startsWith('.mutable-') ||
        isDerivedMarkdownName(entry.name)
      )
        continue;
      if (entry.isSymbolicLink()) fail('Source identity cannot be verified across a symlink.');
      const relative = path.posix.join(folder, entry.name);
      if (entry.isDirectory()) pending.push(relative);
      else if (entry.isFile() && isNativeDocumentName(entry.name)) files.push(entry.name);
      else if (entry.isFile() && !entry.name.endsWith('.md')) other.add(relative);
    }
    await batches(files, 16, signal, async (name) => {
      const stat = await fs.lstat(path.join(absolute, name), { bigint: true });
      if (!stat.isFile()) fail('Document changed during source lookup.');
      native.set(path.posix.join(folder, name), stamp(stat));
    });
    if ((await store.stamp(folder, 'directory')) !== directoryStamp)
      fail('Folder changed during source lookup.');
  }
  return { native, directories, other };
}

const same = (a, b) => a.size === b.size && Array.from(a).every(([key, value]) => b.get(key) === value);

export class SpaceSourceInventory {
  constructor(store) {
    this.store = store;
    this.previous = new Map();
  }

  async resolve(root, sources, signal) {
    if (
      !Array.isArray(sources) ||
      sources.length > LIMIT ||
      sources.some(
        (s) =>
          !s || typeof s.id !== 'string' || !s.id || (s.hint !== undefined && typeof s.hint !== 'string'),
      )
    )
      fail('Invalid Space source references.');
    const ids = new Set(sources.map((s) => s.id));
    const before = await snapshot(this.store, root, signal);
    const next = new Map();
    await batches([...before.native], 8, signal, async ([file, observed]) => {
      const previous = this.previous.get(file);
      if (previous?.stamp === observed) {
        next.set(file, previous);
        return;
      }
      const bytes = await this.store.read(file);
      const { resourceId } = parseNativeEnvelope(bytes);
      next.set(file, { stamp: observed, resourceId, byteHash: hash(bytes) });
    });
    if ((await new RecognizedDocumentStore(this.store).operations(root)).length)
      fail('Document Save recovery is pending.');
    const after = await snapshot(this.store, root, signal);
    if (!same(before.native, after.native) || !same(before.directories, after.directories))
      fail('Vault changed during Space source lookup. Retry Open.');
    signal?.throwIfAborted();
    this.previous = next;
    const documents = [];
    for (const [file, row] of next)
      if (ids.has(row.resourceId)) {
        documents.push({
          resourceId: row.resourceId,
          byteHash: row.byteHash,
          location: { folder: path.posix.dirname(file), filename: path.posix.basename(file) },
        });
      }
    return {
      complete: true,
      documents,
      other: sources.map((s) => s.hint).filter((p) => after.other.has(p)),
    };
  }
}
