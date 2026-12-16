/** Discover intentional receiving bindings in one verified Cabinet activation.
 * The projection retains identity, placement and file tokens. Exact Text reads
 * reuse the saved-edition service. Neither operation borrows a live writer.
 *
 * Glossary
 * [Cabinet](../../ontology/glossary.md#concept-cabinet) — Verified directory defining address scope.
 * [Originator](../../ontology/glossary.md#term-originator) — Authored source Block.
 * [Binding](../../ontology/glossary.md#term-binding) — Checkable relationship to a source or a file generation.
 * [Order](../../ontology/glossary.md#term-order) — Saved sibling rank within one parent and role.
 * [Storage token](../../ontology/glossary.md#term-token) — Digest of the exact saved file bytes.
 */
import { blockBindingType, isBlockBindingAddress, type BlockBindingAddress } from '../extensions/block-binding.mts';
import type { StoredFile } from '../application/resource-contracts.mts';
import type { DocumentFile } from '../application/wire.mts';
import type { Ref, RetrievedBlock, RetrievedBlockDescriptor } from '../sdk.ts';
import type { createSavedEditions } from './saved-editions.mts';

export type SavedTransclusionQuery =
  | {
      /** Locate bindings with an exact source address. */ kind: 'inbound';
      /** Cabinet scope, owner and local Block ID to match. */ source: BlockBindingAddress;
    }
  | {
      /** Locate bindings authored by one receiving owner. */ kind: 'outgoing';
      /** Receiving Document ID in the selected Cabinet. */ owner: string;
    }
  | { /** Check known relationships whose receiver or source cannot be verified. */ kind: 'unresolved' };

export interface SavedTransclusionCoverage {
  /** Completeness of the observed native inventory. A rebuild is required to discover out-of-band changes. */
  state: 'unavailable' | 'partial' | 'complete';
  /** Rebuild enumerates the verified scope. Stock writes only contribute the files they install. */
  basis: 'observed-saves' | 'explicit-rebuild';
  /** Cabinet whose address namespace the coverage describes. */
  scope: string;
  /** Current count of observed native locations with identifiable owners, including unverified aliases. */
  nativeFiles: number;
  /** File or directory locations whose coverage could not be verified. */
  unverifiedLocations: number;
  /** Traversal stopped at its configured number of visited entries. */
  entryLimitReached: boolean;
  /** An overlapping native installation or rebuild prevented a coherent projection result. */
  changedDuringRequest: boolean;
}

type FileStatus = 'current' | 'stale' | 'unavailable' | 'ambiguous';
type OriginatorStatus = FileStatus | 'foreign-scope' | 'unobserved' | 'missing' | 'unsupported';

interface BindingPlacement {
  /** Receiving owner's authored Block identity. Its Cabinet is supplied in coverage. */
  binding: Ref;
  /** Original qualified address. The optional hint has no effect on resolution. */
  source: BlockBindingAddress;
  /** Receiving-owned placement at the saved root, with the wire sibling rank. */
  placement: {
    /** Durable owned-edge identifier. */ id: string;
    /** Receiving root Block, which may have a different ID from its owner. */ parent: Ref;
    /** Native root content role. */ role: 'content';
    /** Sibling rank in the saved file under this root and role. */ order: number;
  };
}
export interface SavedTransclusionMatch extends BindingPlacement {
  /** Status and exact saved generation of the receiving observation. */
  receiving: { status: FileStatus; token: string; revision: number };
  /** Saved address resolution only. A current address identifies a supported Text Block in checked bytes. */
  originator: { status: OriginatorStatus };
}
export interface SavedTransclusionDiscovery {
  /** How far the derived inventory represents the selected Cabinet. */
  coverage: SavedTransclusionCoverage;
  /** Saved status of an inbound source or outgoing receiver, even when there are no matches. */
  subject?: { status: OriginatorStatus };
  /** Immutable-by-copy observations. Consult both statuses before using a relationship. */
  matches: SavedTransclusionMatch[];
}
export interface SavedOriginatorRead {
  /** Discovery coverage at the end of the addressed read. */
  coverage: SavedTransclusionCoverage;
  /** Current means a detached saved Block was read at the attached token. */
  status: OriginatorStatus;
  /** Verified bytes backing a current read. */
  token?: string;
  /** Descriptor or annotated Text from one saved edition. */
  block?: RetrievedBlock | RetrievedBlockDescriptor;
}

interface ObservedDocument {
  /** Cabinet-relative file binding, never used as an authored identity. */
  key: string;
  /** Exact bytes observed at this binding. */
  token: string;
  /** Observed owner, including a plausible competing identity in unsupported native data. */
  owner: string;
  /** Present only when the checked profile and relevant installed types can supply observations. */
  document?: {
    /** Saved Document revision. */
    revision: number;
    /** Installed wire type by owner-local Block identifier. */
    types: ReadonlyMap<string, string>;
    /** Supported receiving placements authored in this file. */
    bindings: readonly BindingPlacement[];
  };
}

type InspectDocument = (bytes: string) =>
  | { file: DocumentFile }
  | { unsupportedOwner?: string }
  | undefined;

interface CabinetInventory {
  /** All observed native candidates keyed by location. */
  files: Map<string, ObservedDocument>;
  /** Candidate paths for one owner, including incompatible possible aliases. */
  owners: Map<string, Set<string>>;
  /** Receiving paths by qualified source address. A file can claim several placements. */
  inbound: Map<string, Set<string>>;
  /** Unverified paths from traversal, installation or later generation checks. */
  unverified: Set<string>;
  /** Whether this inventory was installed by explicit traversal. */
  rebuilt: boolean;
  /** Whether its traversal stopped early. */
  limited: boolean;
}

const nativeFilename = /\.(ink|json)$/i;
// Bound classification and file reads per explicit traversal. A directory listing
// and each selected file are whole reads using the stock filesystem adapter.
export const defaultSavedTransclusionEntryBudget = 4096;
const addressKey = (source: BlockBindingAddress) => JSON.stringify([source.scope, source.owner, source.block]);

function newInventory(): CabinetInventory {
  return { files: new Map(), owners: new Map(), inbound: new Map(), unverified: new Set(), rebuilt: false, limited: false };
}

/** Change one path's owner or inverse membership. Remove the bucket once it has no files. */
function updatePathMembership(index: Map<string, Set<string>>, id: string, key: string, add: boolean) {
  const bucket = index.get(id);
  if (add) {
    if (bucket) bucket.add(key);
    else index.set(id, new Set([key]));
  } else if (bucket?.delete(key) && bucket.size === 0) {
    index.delete(id);
  }
}

/** Replace one file's contributions in all directions in the same synchronous turn. */
function replaceDocumentObservation(inventory: CabinetInventory, next: ObservedDocument) {
  const { key } = next;
  const previous = inventory.files.get(key);
  if (previous) {
    updatePathMembership(inventory.owners, previous.owner, key, false);
    for (const placement of previous.document?.bindings ?? [])
      updatePathMembership(inventory.inbound, addressKey(placement.source), key, false);
  }
  inventory.files.set(key, next);
  updatePathMembership(inventory.owners, next.owner, key, true);
  for (const placement of next.document?.bindings ?? [])
    updatePathMembership(inventory.inbound, addressKey(placement.source), key, true);
  if (next.document) inventory.unverified.delete(key);
  else inventory.unverified.add(key);
}

/** Record only installed Block binding types in the supported native root role.
 * The file profile has already verified unique Blocks and owned placements. */
/* <site id="transclusion-ii.project-saved-bindings" contributes="assertion:CabinetSavedTransclusionDiscovery"/> */
function projectSavedDocument(file: DocumentFile): NonNullable<ObservedDocument['document']> {
  const blocks = new Map(file.blocks.map(block => [block.id, block]));
  const bindings: BindingPlacement[] = [];
  for (const edge of file.relations) {
    const block = blocks.get(edge.object.id);
    if (block?.type !== blockBindingType || edge.kind !== 'owned' || edge.subject !== file.root ||
        (edge.role !== 'content' && edge.role !== 'core/content@1')) continue;
    if (!isBlockBindingAddress(block.data)) throw Error('Invalid saved Block binding');
    bindings.push({
      binding: { ...edge.object }, source: { ...block.data },
      placement: { id: edge.id, parent: { owner: file.owner, id: file.root }, role: 'content', order: edge.order },
    });
  }
  return { revision: file.rev, types: new Map(file.blocks.map(block => [block.id, block.type])), bindings };
}

/** Create the disposable Cabinet projection and its host operations. The caller
 * supplies admission, exact file access and the existing saved Block publisher. */
export function createSavedTransclusions({
  scope, files, inspect, editions, requireActive,
}: {
  /** Verified Cabinet address namespace, stable across activations. */
  scope: string;
  /** Existing host authority for direct per-file reads and explicit directory traversal. */
  files: {
    read(key: string): Promise<StoredFile | null | undefined>;
    enumerate(key: string): Promise<{ name: string; kind: string }[]>;
  };
  /** Qualify native JSON and installed providers without creating a writer. */
  inspect: InspectDocument;
  /** The same edition service used by stock Save and exact saved Block reads. */
  editions: ReturnType<typeof createSavedEditions>;
  /** Recheck host Cabinet activation and root before publishing or returning data. */
  requireActive(): void;
}) {
  let inventory = newInventory();
  // Changes only for installation/rebuild transitions, so ordinary lookups do not
  // invalidate each other. Each pending same-path attempt may supersede its predecessor.
  let publication = 0;
  const pending = new Map<string, object>();
  // Count in-flight stock installations, including preparation and directory
  // acknowledgement. A query cannot claim complete coverage during that gap.
  let installing = 0;
  /** Count installations in flight at each filename, including the gap between
   * disk acknowledgement and inventory observation. */
  const installingPaths = new Map<string, number>();

  /** Describe the observed inventory without walking files or relationship rows. */
  function describeCoverage(changedDuringRequest = false): SavedTransclusionCoverage {
    return {
      scope, changedDuringRequest,
      state: changedDuringRequest || inventory.unverified.size || inventory.limited || installing
        ? 'partial' : inventory.rebuilt ? 'complete' : inventory.files.size ? 'partial' : 'unavailable',
      basis: inventory.rebuilt ? 'explicit-rebuild' : 'observed-saves',
      nativeFiles: inventory.files.size,
      unverifiedLocations: inventory.unverified.size,
      entryLimitReached: inventory.limited,
    };
  }

  /** Classify exactly one observed file without running a Document decoder or making Text pages. */
  function inspectObservation(image: StoredFile, key: string): ObservedDocument | undefined {
    const observed = inspect(image.bytes);
    if (!observed) return;
    if (!('file' in observed)) {
      if (observed.unsupportedOwner) return { key, token: image.token, owner: observed.unsupportedOwner };
      throw Error('Unverified native file');
    }
    const { file } = observed;
    return { key, token: image.token, owner: file.owner, document: projectSavedDocument(file) };
  }

  /** Publish the newly acknowledged native file to the relationship inventory.
   * An overlapping installation may replace this attempt. A failed verification
   * preserves older evidence only as unverified and leaves Save acknowledgement intact. */
  /* <site id="transclusion-ii.follow-native-installation" contributes="assertion:CurrentSavedTransclusionEdition"/> */
  async function observeInstallation(key: string, token: string, expectedOwner?: string) {
    const attempt = {};
    pending.set(key, attempt);
    publication++;
    try {
      const image = await files.read(key);
      requireActive();
      if (pending.get(key) !== attempt) return;
      if (!image || image.token !== token) throw Error('Saved file changed');
      const observation = inspectObservation(image, key);
      if (!observation) throw Error('Missing native file');
      if (expectedOwner !== undefined && observation.owner !== expectedOwner)
        throw Error('Saved Document owner changed');
      replaceDocumentObservation(inventory, observation);
    } catch {
      if (pending.get(key) === attempt) inventory.unverified.add(key);
    } finally {
      if (pending.get(key) === attempt) {
        pending.delete(key);
        publication++;
      }
    }
  }

  /** Track a stock native installation through its existing acknowledgement and
   * update the one affected location. Competing writes still use the file
   * adapter's own conditional replacement and failure rules. */
  async function followInstallation<Receipt extends { token: string }>(
    key: string,
    install: () => Promise<Receipt>,
  ): Promise<Receipt> {
    installing++;
    installingPaths.set(key, (installingPaths.get(key) ?? 0) + 1);
    publication++;
    try {
      const receipt = await install();
      await observeInstallation(key, receipt.token);
      return receipt;
    } catch (error) {
      if ((error as { code?: string }).code === 'uncertain' || error instanceof AggregateError)
        inventory.unverified.add(key);
      throw error;
    } finally {
      installing--;
      const remaining = installingPaths.get(key)! - 1;
      if (remaining) installingPaths.set(key, remaining);
      else installingPaths.delete(key);
      publication++;
    }
  }

  /** Explicitly reconstruct the Cabinet's observed native inventory. Separate Cabinets
   * and private system data are outside scope. Traversal prepares a disposable inventory
   * and commits it only in the same activation and publication generation. */
  /* <site id="transclusion-ii.rebuild-saved-bindings" contributes="assertion:CabinetSavedTransclusionDiscovery"/> */
  async function rebuild(maxEntries: number, checkRequest: () => void): Promise<SavedTransclusionCoverage> {
    const started = publication;
    const next = newInventory();
    next.rebuilt = true;
    const directories = [''];
    let entries = 0;
    while (directories.length && !next.limited) {
      checkRequest();
      requireActive();
      if (publication !== started || installing) return describeCoverage(true);
      const parent = directories.pop()!;
      let children;
      try {
        children = await files.enumerate(parent);
      } catch (error) {
        if ((error as { code?: string }).code !== 'NESTED_CABINET') next.unverified.add(parent);
        continue;
      }
      for (const { name, kind } of children) {
        checkRequest();
        if (publication !== started || installing) return describeCoverage(true);
        if (entries === maxEntries) {
          next.limited = true;
          break;
        }
        entries++;
        const key = parent ? parent + '/' + name : name;
        if (kind === 'folder') {
          directories.push(key);
        } else if (nativeFilename.test(name)) {
          try {
            const image = await files.read(key);
            if (!image) throw Error('Native candidate absent');
            const observed = inspectObservation(image, key);
            if (observed) replaceDocumentObservation(next, observed);
          } catch {
            next.unverified.add(key);
          }
        } else if (kind === 'indirect') {
          // It may be an indirect directory containing potential native files.
          next.unverified.add(key);
        }
      }
    }
    checkRequest();
    requireActive();
    if (publication !== started || installing) return describeCoverage(true);
    inventory = next;
    publication++;
    return describeCoverage();
  }

  /** A request rechecks at most one file read for each relevant observed path.
   * Unexpected changes reduce coverage until an explicit rebuild or verified replacement. */
  function verifyObservedDocuments(started: number) {
    const checked = new Map<string, Promise<FileStatus>>();
    async function check(document: ObservedDocument): Promise<FileStatus> {
      const { owner, key, token } = document;
      if ((inventory.owners.get(owner)?.size ?? 0) > 1) return 'ambiguous';
      if (!document.document || pending.has(key)) return 'unavailable';
      try {
        const image = await files.read(key);
        if (image?.token === token) return 'current';
        if (publication === started) inventory.unverified.add(key);
        return image ? 'stale' : 'unavailable';
      } catch {
        if (publication === started) inventory.unverified.add(key);
        return 'unavailable';
      }
    }
    return (document: ObservedDocument) => {
      const previous = checked.get(document.key);
      if (previous) return previous;
      const current = check(document);
      checked.set(document.key, current);
      return current;
    };
  }

  /** Determine what the saved address identifies without acquiring either participant.
   * Unknown owners remain unobserved even after a rebuild, which is a record of visited files. */
  async function locateOriginator(
    source: BlockBindingAddress,
    verify: (document: ObservedDocument) => Promise<FileStatus>,
  ): Promise<{ status: OriginatorStatus; document?: ObservedDocument }> {
    if (source.scope !== scope) return { status: 'foreign-scope' };
    const locations = inventory.owners.get(source.owner);
    if (!locations?.size) return { status: 'unobserved' };
    if (locations.size !== 1) return { status: 'ambiguous' };
    const document = inventory.files.get(locations.values().next().value!)!;
    if (!document.document) return { status: 'unsupported' };
    const status = await verify(document);
    if (status !== 'current') return { status };
    const type = document.document.types.get(source.block);
    return type === 'core/text@1' ? { status, document } : { status: type ? 'unsupported' : 'missing' };
  }

  /** Query indexed receiving paths, verifying the matching files and their source addresses.
   * Listing unresolved references explicitly examines the known receiving inventory. */
  async function discover(query: SavedTransclusionQuery): Promise<SavedTransclusionDiscovery> {
    const started = publication;
    const verify = verifyObservedDocuments(started);
    const inboundKey = query.kind === 'inbound' ? addressKey(query.source) : undefined;
    const paths = query.kind === 'outgoing' ? inventory.owners.get(query.owner)
      : inboundKey ? inventory.inbound.get(inboundKey) : inventory.files.keys();
    let subject: SavedTransclusionDiscovery['subject'];
    if (query.kind === 'inbound') {
      subject = { status: (await locateOriginator(query.source, verify)).status };
    } else if (query.kind === 'outgoing') {
      const locations = inventory.owners.get(query.owner);
      const key = locations?.values().next().value;
      const file = key && inventory.files.get(key);
      subject = { status: file ? await verify(file) : 'unobserved' };
    }
    const matches: SavedTransclusionMatch[] = [];
    for (const key of paths ?? []) {
      const file = inventory.files.get(key);
      if (!file?.document?.bindings.length) continue;
      const receiving = { status: await verify(file), token: file.token, revision: file.document.revision };
      for (const placement of file.document.bindings) {
        if (inboundKey && addressKey(placement.source) !== inboundKey) continue;
        const { status } = await locateOriginator(placement.source, verify);
        if (query.kind === 'unresolved' && receiving.status === 'current' && status === 'current') continue;
        matches.push(structuredClone({ ...placement, receiving, originator: { status } }));
      }
      if (publication !== started) break;
    }
    requireActive();
    const changed = publication !== started;
    return { coverage: describeCoverage(changed), subject: changed ? undefined : subject, matches: changed ? [] : matches };
  }

  /** Read one exact source through the existing saved edition. A previously unseen file
   * builds rows on demand. The result must have the token located by this inventory. */
  /* <site id="transclusion-ii.read-unloaded-originator" contributes="assertion:CurrentSavedTransclusionEdition"/> */
  async function readOriginator(source: BlockBindingAddress, annotated: boolean): Promise<SavedOriginatorRead> {
    const started = publication;
    const { status, document } = await locateOriginator(source, verifyObservedDocuments(started));
    requireActive();
    if (publication !== started) return { coverage: describeCoverage(true), status: 'stale' };
    if (!document) return { coverage: describeCoverage(), status };
    const ref = { owner: source.owner, id: source.block };
    let result = await editions.readSavedBlock(ref, annotated, document);
    if (result.edition.status !== 'current' || result.edition.token !== document.token) {
      const built = await editions.publishSavedEdition(document.key, document.owner, document.token);
      if (built.status === 'current') result = await editions.readSavedBlock(ref, annotated, document);
    }
    requireActive();
    if (publication !== started) return { coverage: describeCoverage(true), status: 'stale' };
    if (result.edition.status === 'current' && result.edition.token === document.token && result.block)
      return { coverage: describeCoverage(), status, token: document.token, block: result.block };
    const checked = await verifyObservedDocuments(started)(document);
    requireActive();
    if (publication !== started) return { coverage: describeCoverage(true), status: 'stale' };
    return { coverage: describeCoverage(), status: checked === 'current' ? 'unavailable' : checked };
  }

  /** Let the Cabinet's saved mark index reuse the verified traversal. A second
   * plausible path for an owner makes even an otherwise supported file ineligible. */
  function nativeSourceBindings() {
    return Array.from(inventory.files.values(), observed => ({
      key: observed.key, owner: observed.owner, token: observed.token,
      eligible: !!observed.document && inventory.owners.get(observed.owner)?.size === 1,
    }));
  }

  /** Check one binding without enumerating the Cabinet on Save or Entity lookup. */
  function hasNativeSourceBinding(owner: string, key: string, token: string) {
    const observed = inventory.files.get(key);
    return observed?.owner === owner && observed.token === token && !!observed.document &&
      !installingPaths.has(key) &&
      !inventory.unverified.has(key) && !pending.has(key) && inventory.owners.get(owner)?.size === 1;
  }

  /** Retry the inventory observation of one acknowledged file.
   *
   * Pseudocode
   * Reuse an eligible observation. If a Save is handling the path, let it
   * finish. An observed alias or a different verified generation may already
   * explain the refusal. Otherwise read that one file through Cabinet authority
   * and verify the acknowledged token and owner before using the observation. */
  async function reverifyNativeSourceBinding(owner: string, key: string, token: string) {
    if (hasNativeSourceBinding(owner, key, token)) return true;
    if (installingPaths.has(key) || pending.has(key)) return false;
    const observed = inventory.files.get(key);
    if (observed && !inventory.unverified.has(key)) return false;
    await observeInstallation(key, token, owner);
    return hasNativeSourceBinding(owner, key, token);
  }

  return {
    rebuild, discover, readOriginator, followInstallation, nativeSourceBindings, hasNativeSourceBinding,
    reverifyNativeSourceBinding, hasCompleteNativeInventory: () => describeCoverage().state === 'complete',
  };
}
