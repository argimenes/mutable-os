// File handles stay on this device. Only a logical ID, display name and content
// fingerprint go in the Space. Reading an old handle never requests permission.
import type { MaterialFormat, SpaceResource } from './manifest';
import type { VaultLocation } from '../../application/document-vault';

export interface Grant {
  kind: 'file' | 'directory';
  name: string;
  isSameEntry(other: Grant): Promise<boolean>;
  queryPermission?(options: { mode: 'read' | 'readwrite' }): Promise<PermissionState>;
  getFile(): Promise<File>;
  values(): AsyncIterable<Grant>;
  createWritable(options?: { mode: 'exclusive' }): Promise<FileSystemWritableFileStream>;
}
export interface MaterialEntry {
  key: string;
  name: string;
  path: string;
  directory?: boolean;
  hasMutableMetadata?: boolean;
  handle?: Grant;
  file?: File;
  managed?: VaultLocation;
  workingScope?: string;
  children?: MaterialEntry[];
}
export const filePickers = () =>
  window as unknown as {
    showDirectoryPicker?(options: object): Promise<Grant>;
    showOpenFilePicker?(options: object): Promise<Grant[]>;
    showSaveFilePicker?(options: object): Promise<Grant>;
  };
export const supported: Record<MaterialFormat, string[]> = {
  native: ['ink', 'phosphor'],
  text: ['txt', 'md', 'csv', 'log'],
  pdf: ['pdf'],
  image: ['png', 'jpeg', 'jpg', 'gif', 'webp', 'avif'],
  audio: ['mp3', 'wav', 'ogg', 'm4a'],
  video: ['mp4', 'webm', 'mov'],
};
export function formatOf(name: string): MaterialFormat | undefined {
  if (/\.mutable\.json$/i.test(name)) return 'native';
  const ext = name.split('.').pop()?.toLowerCase();
  return (Object.keys(supported) as MaterialFormat[]).find((type) => supported[type].includes(ext ?? ''));
}
export const nativeNames = (name: string) => formatOf(name) === 'native';
export const hashBytes = async (bytes: ArrayBuffer) =>
  Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256', bytes)), (n) =>
    n.toString(16).padStart(2, '0'),
  ).join('');
export const joined = (parent: string, name: string) => (parent === '.' ? name : parent + '/' + name);
const maxBytes = 128 * 1024 * 1024;

let database: Promise<IDBDatabase> | undefined;
async function db() {
  database ??= new Promise<IDBDatabase>((resolve, reject) => {
    const request = indexedDB.open('mutable-scroll-grants', 1);
    request.onupgradeneeded = () => request.result.createObjectStore('handles');
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  }).catch((error) => {
    database = undefined;
    throw error;
  });
  return database;
}
export async function remembered<T = Grant>(key: string): Promise<T | undefined> {
  try {
    const store = (await db()).transaction('handles').objectStore('handles');
    return await new Promise((resolve, reject) => {
      const get = store.get(key);
      get.onsuccess = () => resolve(get.result);
      get.onerror = () => reject(get.error);
    });
  } catch {
    return undefined;
  }
}
export async function remember<T>(key: string, handle: T) {
  try {
    const tx = (await db()).transaction('handles', 'readwrite');
    tx.objectStore('handles').put(handle, key);
    await new Promise<void>((resolve, reject) => {
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error);
    });
  } catch {
    /* Some browsers only grant access for this session. */
  }
}
export function preference<T>(key: string, fallback: T): T {
  try {
    return JSON.parse(localStorage.getItem('mutable.scroll.' + key) ?? 'null') ?? fallback;
  } catch {
    return fallback;
  }
}
export function prefer(key: string, value: unknown) {
  try {
    localStorage.setItem('mutable.scroll.' + key, JSON.stringify(value));
  } catch {
    /* private browser session */
  }
}
export type WorkingFolder = { root: MaterialEntry; scope: string };
const workingEndpoint = '/api/scroll/working-folder';
export async function configuredWorkingFolder(
  standalone: boolean,
  signal: AbortSignal,
): Promise<WorkingFolder | undefined> {
  const response = await fetch(standalone ? workingEndpoint : '/api/native/vault/default', { signal });
  const result = await response.json();
  if (!response.ok || !result.Success) throw Error(result.Error || 'Working folder unavailable.');
  if (!result.Data) return;
  const { name, scope, vault } = result.Data;
  if (!standalone)
    return { root: managedDirectory(vault ?? '.', name), scope: scope ?? 'managed:' + (vault ?? '.') };
  return { root: managedDirectory('.', name, scope), scope };
}
export function managedDirectory(path: string, name?: string, workingScope?: string): MaterialEntry {
  return {
    key: (workingScope ?? 'managed') + ':' + path,
    name: name ?? path.split('/').pop()!,
    path,
    directory: true,
    ...(workingScope ? { workingScope } : { managed: { folder: path, filename: '' } }),
  };
}
export async function enumerate(dir: MaterialEntry, signal: AbortSignal): Promise<MaterialEntry[]> {
  let entries: MaterialEntry[] = [];
  if (dir.children) entries = dir.children;
  else if (dir.managed || dir.workingScope) {
    const base = dir.workingScope ? workingEndpoint : '/api/native';
    const response = await fetch(base + '/files?folder=' + encodeURIComponent(dir.path), {
      signal,
      headers: dir.workingScope ? { 'X-Scroll-Folder': dir.workingScope } : undefined,
    });
    const data = await response.json();
    if (!response.ok || !data.Success) throw Error(data.Error || 'Folder unavailable.');
    dir.hasMutableMetadata = data.Data.enriched === true;
    entries = data.Data.entries.map((entry: { name: string; directory: boolean }) => {
      const path = joined(dir.path, entry.name);
      return entry.directory
        ? managedDirectory(path, undefined, dir.workingScope)
        : {
            key: (dir.workingScope ?? 'managed') + ':' + path,
            path,
            name: entry.name,
            ...(dir.workingScope
              ? { workingScope: dir.workingScope }
              : { managed: { folder: dir.path, filename: entry.name } }),
          };
    });
  } else if (dir.handle) {
    if ((await dir.handle.queryPermission?.({ mode: 'read' })) === 'denied')
      throw Error('Folder permission was revoked. Choose the folder again.');
    dir.hasMutableMetadata = false;
    for await (const h of dir.handle.values()) {
      signal.throwIfAborted();
      if (h.kind === 'directory' && h.name === '.mutable') dir.hasMutableMetadata = true;
      if (h.name.startsWith('.')) continue;
      entries.push({
        handle: h,
        key: dir.key + '/' + h.name,
        path: joined(dir.path, h.name),
        name: h.name,
        directory: h.kind === 'directory',
      });
    }
  }
  signal.throwIfAborted();
  return entries.sort(
    (a, b) =>
      Number(!!b.directory) - Number(!!a.directory) ||
      a.name.localeCompare(b.name, undefined, { numeric: true }),
  );
}

export function folderUpload(files: File[]): MaterialEntry {
  const root: MaterialEntry = {
    key: crypto.randomUUID(),
    name: files[0]?.webkitRelativePath.split('/')[0] || 'Folder',
    path: '.',
    directory: true,
    children: [],
  };
  for (const file of files) {
    const parts = file.webkitRelativePath.split('/').slice(1);
    if (!parts.length || parts.some((s) => s.startsWith('.'))) continue;
    let dir = root;
    for (const part of parts.slice(0, -1)) {
      let child = dir.children!.find((c) => c.directory && c.name === part);
      if (!child) {
        child = {
          key: dir.key + '/' + part,
          name: part,
          path: joined(dir.path, part),
          directory: true,
          children: [],
        };
        dir.children!.push(child);
      }
      dir = child;
    }
    dir.children!.push({
      key: dir.key + '/' + file.name,
      name: file.name,
      path: joined(dir.path, file.name),
      file,
    });
  }
  return root;
}
export async function bytesOf(entry: MaterialEntry, signal: AbortSignal): Promise<File> {
  let file = entry.file;
  if (entry.handle) {
    if ((await entry.handle.queryPermission?.({ mode: 'read' })) === 'denied')
      throw Error('Permission was revoked. Choose the file again.');
    file = await entry.handle.getFile();
  } else if (entry.managed || entry.workingScope) {
    const parts = entry.path.split('/');
    const filename = parts.pop()!;
    const params = new URLSearchParams(entry.managed ?? { folder: parts.join('/') || '.', filename });
    const base = entry.workingScope ? workingEndpoint : '/api/native';
    const response = await fetch(base + '/material?' + params, {
      signal,
      headers: entry.workingScope ? { 'X-Scroll-Folder': entry.workingScope } : undefined,
    });
    if (!response.ok) throw Error('File is unavailable. Locate it or retry.');
    file = new File([await response.blob()], entry.name);
  }
  signal.throwIfAborted();
  if (!file) throw Error('Choose the original file to restore access.');
  if (file.size > maxBytes) throw Error('This file exceeds the 128 MiB linked-material limit.');
  return file;
}
export class MaterialFiles {
  constructor(private readonly managedAccess = true) {}
  readonly entries = new Map<string, MaterialEntry>();
  private fingerprints = new Map<string, string>();
  readonly locations: MaterialEntry[] = [];
  readonly recent: MaterialEntry[] = [];
  last?: { scope: string; trail: MaterialEntry[] };
  async registerFolder(handle: Grant) {
    for (const dir of this.locations) if (dir.handle && (await handle.isSameEntry(dir.handle))) return dir;
    const dir = { key: crypto.randomUUID(), name: handle.name, path: handle.name, handle, directory: true };
    this.locations.push(dir);
    return dir;
  }
  async identify(
    entry: MaterialEntry,
    signal: AbortSignal,
    existing: SpaceResource[] = [],
  ): Promise<SpaceResource> {
    const format = formatOf(entry.name);
    if (!format) throw Error('Unsupported file type.');
    const file = await bytesOf(entry, signal),
      bytes = await file.arrayBuffer(),
      sha256 = await hashBytes(bytes);
    let canonicalId: string | undefined;
    if (format === 'native') {
      const { parseNativeEnvelope } = await import('../../persistence/native-resource');
      canonicalId = parseNativeEnvelope(new Uint8Array(bytes)).resourceId;
    }
    let resourceId: string | undefined;
    for (const [id, old] of this.entries) {
      if (
        this.fingerprints.get(id) === sha256 &&
        (old.key === entry.key ||
          (old.file && old.file === entry.file) ||
          (old.handle && entry.handle && (await old.handle.isSameEntry(entry.handle))))
      ) {
        resourceId = id;
        break;
      }
    }
    signal.throwIfAborted();
    if (!resourceId && entry.handle) {
      for (const r of existing) {
        if (!r.file || r.file.sha256 !== sha256) continue;
        const prior = await remembered('file:' + r.resourceId);
        if (prior && (await entry.handle.isSameEntry(prior))) {
          resourceId = r.resourceId;
          break;
        }
      }
    }
    if (!resourceId && entry.workingScope) {
      resourceId = existing.find(
        (r) =>
          r.file?.sha256 === sha256 &&
          preference<MaterialEntry | undefined>('working-source:' + r.ref, undefined)?.key === entry.key,
      )?.resourceId;
    }
    if (!resourceId && entry.managed)
      resourceId = existing.find(
        (r) => r.file?.sha256 === sha256 && r.locationHint === entry.path,
      )?.resourceId;
    signal.throwIfAborted();
    if (canonicalId) {
      const prior = existing.find((r) => r.resourceId === canonicalId);
      if ((prior || this.entries.has(canonicalId)) && resourceId !== canonicalId)
        throw Error(
          'This Document identity already has a binding. Locate the original Document to reconcile it.',
        );
      resourceId = canonicalId;
    }
    resourceId ??= crypto.randomUUID();
    this.entries.set(resourceId, entry);
    this.fingerprints.set(resourceId, sha256);
    if (entry.handle) await remember('file:' + resourceId, entry.handle);
    const ref = existing.find((r) => r.resourceId === resourceId)?.ref ?? crypto.randomUUID();
    if (entry.workingScope) prefer('working-source:' + ref, entry);
    return {
      ref,
      resourceId,
      kind: 'linked-file',
      file: { name: entry.name, format, sha256 },
      ...(entry.managed ? { locationHint: entry.path } : {}),
    };
  }
  async read(resource: SpaceResource, signal: AbortSignal, located?: MaterialEntry) {
    let entry =
      located ??
      this.entries.get(resource.resourceId) ??
      preference<MaterialEntry | undefined>('working-source:' + resource.ref, undefined);
    const meta = resource.file!;
    if (!entry) {
      const handle = await remembered('file:' + resource.resourceId);
      if (handle) entry = { key: resource.resourceId, name: handle.name, path: handle.name, handle };
      else if (this.managedAccess && resource.locationHint) {
        const parts = resource.locationHint.split('/'),
          filename = parts.pop()!;
        entry = {
          key: 'managed:' + resource.locationHint,
          path: resource.locationHint,
          name: filename,
          managed: { folder: parts.join('/') || '.', filename },
        };
      }
    }
    if (!entry) throw Error('Locate the original file to restore access.');
    const file = await bytesOf(entry, signal);
    const bytes = await file.arrayBuffer();
    if ((await hashBytes(bytes)) !== meta.sha256)
      throw Error(
        'File contents differ from the selected version. Choose the original or add the changed file separately.',
      );
    if (meta.format === 'native') {
      const { parseNativeEnvelope } = await import('../../persistence/native-resource');
      if (parseNativeEnvelope(new Uint8Array(bytes)).resourceId !== resource.resourceId)
        throw Error('The original Document identity differs.');
    }
    signal.throwIfAborted();
    this.entries.set(resource.resourceId, entry);
    this.fingerprints.set(resource.resourceId, meta.sha256);
    if (located?.handle) {
      await remember('file:' + resource.resourceId, located.handle);
      prefer('working-source:' + resource.ref, null);
    }
    return file;
  }
}
