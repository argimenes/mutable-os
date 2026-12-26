/** Node desktop capability for Cabinet selection and individually granted external
 * files. The host survives switching. Each Cabinet has its own resolver and immutable
 * storage root. Only trusted host code (e.g. a local picker or CLI) supplies OS paths.
 *
 * Glossary
 * [Cabinet](../../ontology/glossary.md#concept-cabinet) — local folder and .mutable system directory.
 * [Adoption](../../ontology/glossary.md#concept-adoption) — create a verified new writable copy.
 * [Lease](../../ontology/glossary.md#term-lease) — one occurrence's revocable access to a resident.
 */
import path from 'node:path';
import * as fs from 'node:fs/promises';
import { localFolder } from './folder.mjs';
import { createResolver, memoryStorage } from '@metamorphosis/chrysalis-i1/application';
import { openCabinetDirectory, relativeMediaName, selectLocalFile } from './cabinet-files.mjs';
import {
  adoptDocument,
  selectedDependencies,
  recoverAdoption,
  requireVerifiedBinding,
  copyBinarySelection,
} from './cabinet-adoption.mjs';
import {
  interpretDocument,
  parseMediaJson,
  mediaServices,
  requireMediaProviders,
} from '@metamorphosis/chrysalis-i1/media';

/** Select the document reader by its established suffix or an object-shaped UTF-8
 * prefix. Extensionless historic selections stay eligible for protected inspection. */
function isDocumentSelection(source) {
  if (/\.(?:ink|json)$/i.test(source.location)) return true;
  const bytes = source.bytes;
  let i = bytes[0] === 239 && bytes[1] === 187 && bytes[2] === 191 ? 3 : 0;
  while ([9, 10, 13, 32].includes(bytes[i])) i++;
  return bytes[i] === 123;
}
/** Own selection capabilities, active Cabinet and resident resolvers for this local host.
 * Accepted saves retain their originating adapter. A switch during an Adoption is refused.
 * The default-on phase flag can disable this capability without touching the older Desktop. */
export function createCabinetHost({
  services = mediaServices(),
  atStage,
  enabled = process.env.CHRYSALIS_EMERGENCE_IA_ENABLED !== '0',
} = {}) {
  if (!enabled) throw Error('Cabinet capability is disabled');
  // Root device/inode locates a resolver in this host. Clean slots leave the resolver
  // on final release. Reopening a moved root also verifies its captured marker.
  const cabinets = new Map();
  // Tokens are capabilities by object identity, scoped to one explicit selection.
  const selections = new WeakMap();
  // Multiple open occurrences of one external pathname share its editable draft.
  const drafts = new Map();
  // Only media returned by this host may initiate an Adoption of its working state.
  const externalSources = new WeakMap();
  let active;
  // Serialises acquisition of an active directory across async filesystem checks.
  let changing = false;
  // Current in-flight Adoption or recovery operations. Ordinary saves remain bound to their origin.
  let operations = 0;
  function requireActive() {
    if (!active || changing) throw Error('Choose an active Cabinet');
    return active;
  }
  /** Acquire a root with explicit lifecycle intent; reuse the same resolver when reopening
   * that root. A copied root has a distinct filesystem identity, including identical files. */
  async function activateCabinet(directory, mode) {
    if (changing || operations) throw Error('Cabinet operation in progress');
    changing = true;
    try {
      const folder = await openCabinetDirectory(directory, mode);
      let cabinet = cabinets.get(folder.identity);
      if (
        cabinet &&
        (cabinet.directory.root !== folder.root ||
          cabinet.directory.markerIdentity !== folder.markerIdentity)
      ) {
        if (cabinet.leases.size)
          throw Error('Release existing leases before rebinding a moved Cabinet');
        cabinet = undefined;
      }
      if (!cabinet) {
        const disk = await localFolder(folder.root, async (stage, key) => {
          await folder.resolve(key, true);
          await atStage?.(stage, key);
          await folder.resolve(key, true);
        });
        const storage = {
          async read(key) {
            await folder.resolve(key, true);
            const record = await disk.read(key);
            if (record) requireMediaProviders(parseMediaJson(record.bytes), services.registry);
            return record;
          },
          async replace(key, token, bytes) {
            await folder.resolve(key, true);
            return disk.replace(key, token, bytes);
          },
        };
        cabinet = {
          directory: folder,
          resolver: createResolver({ ...services, storage }),
          leases: new Set(),
          pendingKeys: new Set(),
        };
        cabinets.set(folder.identity, cabinet);
      }
      active = cabinet;
      return folder.root;
    } finally {
      changing = false;
    }
  }
  /** Retain a pinned root until this independent client releases its lease. */
  function trackCabinetLease(cabinet, lease) {
    cabinet.leases.add(lease);
    lease.onClose(() => cabinet.leases.delete(lease));
    return lease;
  }
  /** Resolve a live, unforgeable host token to exactly the bytes granted by selection. */
  function requireSelectedFile(grant) {
    const source = selections.get(grant);
    if (!source) throw Error('Expected a live selection from this host');
    return source;
  }
  /** Read a native member into an independent editor at its canonical binding.
   * Concurrent aliases target the same key. Legacy files require separate conversion. */
  async function openCabinetDocument(cabinet, key) {
    const reserved = key.normalize('NFC').toLowerCase();
    if (cabinet.pendingKeys.has(reserved)) throw Error('Adoption pending verification');
    await requireVerifiedBinding(cabinet.directory, key);
    const target = await cabinet.directory.resolve(key, true);
    const canonical = cabinet.directory.relativeToRoot(await fs.realpath(target));
    if (cabinet.pendingKeys.has(reserved)) throw Error('Adoption pending verification');
    const lease = await cabinet.resolver.openIndependentResource(canonical);
    try {
      await requireVerifiedBinding(cabinet.directory, key);
      if (cabinet.pendingKeys.has(reserved)) throw Error('Adoption pending verification');
      return trackCabinetLease(cabinet, lease);
    } catch (error) {
      lease.close();
      throw error;
    }
  }
  /** Hold working copies in memory. A normal Save has no authority on an external
   * source. An explicit Adoption exports the current wire image without acknowledging
   * or rebinding that source. Existing occurrences can keep their own working context. */
  async function openSelectedMedia(grant) {
    const source = requireSelectedFile(grant),
      chosen = changing ? undefined : active;
    if (!isDocumentSelection(source))
      return { kind: 'binary', name: grant.name, read: () => Buffer.from(source.bytes) };
    const result = await interpretDocument(source.bytes, services);
    if (!result.file)
      return { kind: 'protected', report: result.report, read: () => Buffer.from(source.bytes) };
    if (
      chosen &&
      /\.(?:ink|json)$/i.test(source.location) &&
      result.report.format === 'mutable.chrysalis'
    ) {
      const cabinet = chosen,
        key = cabinet.directory.relativeToRoot(source.location);
      if (key) {
        try {
          return {
            kind: 'member',
            resource: await openCabinetDocument(cabinet, key),
            report: result.report,
          };
        } catch (error) {
          if (error.code !== 'NESTED_CABINET') throw error;
        }
      }
    }
    let entry = drafts.get(source.location);
    if (!entry) {
      const key = 'working.ink',
        storage = memoryStorage();
      const ready = storage.replace(key, null, JSON.stringify(result.file)).then(() =>
        createResolver({
          ...services,
          storage,
          authorize: ({ action }) => action !== 'save' && !entry.adopting,
        }),
      );
      entry = { key, ready, source, count: 0, adopting: false };
      drafts.set(source.location, entry);
    }
    if (entry.source.token !== source.token) throw Error('External source changed while open');
    entry.count++;
    const release = () => {
      if (!--entry.count) drafts.delete(source.location);
    };
    try {
      const resolver = await entry.ready,
        resource = await resolver.open(entry.key);
      const media = Object.freeze({ kind: 'external', resource, report: result.report });
      externalSources.set(media, entry);
      resource.onClose(() => {
        externalSources.delete(media);
        release();
      });
      return media;
    } catch (error) {
      release();
      throw error;
    }
  }
  return Object.freeze({
    get activeDirectory() {
      return active?.directory.root;
    },
    create: (dir) => activateCabinet(dir, 'create'),
    open: (dir) => activateCabinet(dir, 'open'),
    initialise(dir, { consent } = {}) {
      if (consent !== true) throw Error('Initialisation needs explicit consent');
      return activateCabinet(dir, 'initialise');
    },
    close() {
      if (changing || operations) throw Error('Cabinet operation in progress');
      active = undefined;
    },
    enumerate: (key = '') => requireActive().directory.enumerate(key),
    async resolve(key) {
      return requireActive().directory.resolve(key);
    },
    async belongs(grant) {
      const cabinet = requireActive(),
        key = cabinet.directory.relativeToRoot(requireSelectedFile(grant).location);
      if (!key) return false;
      try {
        await cabinet.directory.resolve(key);
        return true;
      } catch (error) {
        if (error.code === 'NESTED_CABINET') return false;
        throw error;
      }
    },
    openDocument: (key) => openCabinetDocument(requireActive(), key),
    async readAsset(key) {
      return Buffer.from(
        (await selectLocalFile(await requireActive().directory.resolve(key))).bytes,
      );
    },
    async selectFile(filename) {
      const source = await selectLocalFile(filename);
      const grant = Object.freeze({
        name: path.basename(source.location),
        release: () => selections.delete(grant),
      });
      selections.set(grant, source);
      return grant;
    },
    openMedia: openSelectedMedia,
    async adopt(media, key, assetGrants = new Map()) {
      const cabinet = requireActive(),
        entry = externalSources.get(media);
      if (!entry || entry.adopting) throw Error('Expected a live external working Document');
      relativeMediaName(key);
      const reserved = key.normalize('NFC').toLowerCase();
      if (cabinet.pendingKeys.has(reserved)) throw Error('Destination is reserved');
      cabinet.pendingKeys.add(reserved);
      entry.adopting = true;
      operations++;
      try {
        await requireVerifiedBinding(cabinet.directory, key);
        const resolver = await entry.ready,
          file = JSON.parse(resolver.captureForAdoption(entry.key));
        const grants = new Map(
          [...assetGrants].map(([name, grant]) => [name, requireSelectedFile(grant)]),
        );
        const assets = selectedDependencies(file, entry.source.location, key, grants);
        return trackCabinetLease(cabinet, await adoptDocument(cabinet, key, file, assets));
      } finally {
        operations--;
        entry.adopting = false;
        cabinet.pendingKeys.delete(reserved);
      }
    },
    async adoptBinary(grant, key) {
      const cabinet = requireActive(),
        source = requireSelectedFile(grant);
      if (isDocumentSelection(source) || /\.(json|ink)$/i.test(key))
        throw Error('Use Document conversion and Adoption for this binding');
      operations++;
      try {
        return await copyBinarySelection(cabinet.directory, key, source.bytes);
      } finally {
        operations--;
      }
    },
    async pendingAdoptions() {
      const { directory } = requireActive();
      await directory.verifyRoot();
      return (await fs.readdir(directory.marker))
        .filter((name) => name.startsWith('adoption-'))
        .sort();
    },
    async recover(name) {
      if (operations) throw Error('Adoption is active');
      const { directory } = requireActive();
      operations++;
      try {
        return await recoverAdoption(directory, name);
      } finally {
        operations--;
      }
    },
  });
}
