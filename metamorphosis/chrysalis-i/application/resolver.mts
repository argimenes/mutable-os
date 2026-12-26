/**
 * Keep one conditional file writer per eligible binding. Each independent Open
 * reconstructs its own Document editor. Only deliberate participants share a slot.
 * Each caller receives its own permission-checked lease and cleanup scope.
 * A semantic owner cannot bind to competing filenames while any slot is pinned.
 *
 * Glossary
 * [Slot](../../ontology/glossary.md#term-slot) — one pending or loaded editor at a storage key.
 * [Pin](../../ontology/glossary.md#term-pin) — one pending acquisition, live lease or in-flight save keeping a slot alive.
 * [Lease](../../ontology/glossary.md#term-lease) — actor-scoped access to the resident runtime.
 * [Epoch](../../ontology/glossary.md#term-epoch) — identity renewed on reconstruction.
 * [Owner](../../ontology/glossary.md#term-owner) — semantic Document identity retained across openings.
 */
import { parseFile, newDocument, requireValue } from './profile.mts';
import { reconstruct as reconstructResidentDocument } from './document.mts';
import {
  fileKey as validateStorageKey,
  boundFile as bindFileForConditionalSave,
} from './storage.mjs';
import type { CommandRegistry, Grant, SavedReceipt } from './command-contracts.mts';
import type { OpenOptions, Resolver, Resource, StorageProvider, StoredFile } from './resource-contracts.mts';
import type { DocumentFile } from './wire.mts';
import type { Ref, Registry } from '../sdk.ts';
import { commandAdmission } from './commands.mts';
import type { ResidentDocument } from './document.mts';
import { refusal } from './commands.mts';
import { createClosedDocumentWire, type ClosedWireBorrow } from './closed-document-wire.mts';
import { createResidentLease, type LeasedTextOriginator } from './lease.mts';

/** The Workspace uses this private association to recognise the native resolver
 * and leases it actually issued. Addresses alone carry no admission authority. */
const echoAuthorityByResolver = new WeakMap<Resolver, {
  /** Test the issued lease against its resolver's exact current resident slot. */
  isResident(lease: Resource): boolean;
  /** Borrow the native scoped source adaptor of an eligible lease. */
  borrowText(lease: Resource, ref: Ref): LeasedTextOriginator;
}>();

export function requireResidentEchoAuthority(resolver: Resolver) {
  const authority = echoAuthorityByResolver.get(resolver);
  requireValue(authority, 'Expected a native Workspace Resolver');
  return authority;
}

/** Policy and command services owned by the host, shared across client leases. */
export interface LeaseCommandServices {
  /** Resolves admitted Block capabilities. */
  registry: Registry;
  /** Executable catalogue supplying admission and discovery to a lease. */
  commands: ReturnType<typeof commandAdmission>;
  /** Host checks this client and target on each grant request. */
  authorize(request: {
    /** Identity bound to the requesting lease at acquisition. */
    actor: unknown;
    /** Requested command grant, such as edit, history or save. */
    action: Grant;
    /** Owner-qualified resource reference to which the grant would apply. */
    target: Ref;
  }): boolean;
}
/** Narrow control over one client's pin. Client detachment precedes external cleanup,
 * the pin survives until cleanup completes, and saved bytes own their own pin during I/O. */
export interface LeaseResidency {
  /** Relative filename bound for this load. */
  key: string;
  /** Whether storage acknowledged this binding. */
  stored(): boolean;
  /** Last acknowledged token for this load's file. */
  acknowledgedToken(): string | null;
  /** Whether closing this client would discard the last live view. */
  isFinalClient(): boolean;
  /** Capture at the current revision and conditionally install the bytes. */
  save(): Promise<SavedReceipt>;
  /** Detach one client before its external callbacks run, releasing its pin even on failure. */
  releaseClient(cleanup: () => void): void;
}

/** Proof from a checked Cabinet source. Only the native arm can feed a writer. */
export type CheckedDocumentSource =
  | (StoredFile & {
      kind: 'native';
      /** Owner and local root admitted by the host for these exact bytes. */
      owner: string;
      root: string;
      /** Opaque current file metadata. It permits reuse of an already admitted binding. */
      observation: string;
    })
  /** Exact content and host admission matched the offered closed candidate. */
  | { kind: 'exact-wire'; owner: string; root: string; token: string; observation: string }
  /** Metadata matched the live recipient's supplied observation. */
  | { kind: 'unchanged' }
  /** The binding is absent under the admitted root. */
  | { kind: 'missing' }
  /** An independently authorized media-selection path is required. */
  | { kind: 'selection' };

export type ReadCheckedDocumentSource = (key: string, request: {
  /** Offer a resident metadata comparison before reading the whole image. */
  observation?: string;
  /** Exact digest offered for a closed native image. Independent of metadata. */
  previousToken?: string;
  /** Lifetime of this slot's load or the independent offered-binding check. */
  signal: AbortSignal;
}) => Promise<CheckedDocumentSource>;

interface FileResidency {
  /** Pending acquisitions and loaded editors, including outstanding Save pins. */
  slots: Set<ResidentSlot>;
  /** Established once from the first admitted image, retained through the last pin. */
  admitted?: {
    /** Logical Document and root that all Opens at this filename must preserve. */
    owner: string;
    root: string;
    /** Existing serial conditional writer, including recovery of uncertain installations. */
    binding: ReturnType<typeof bindFileForConditionalSave>;
  };
}

interface ResidentSlot {
  /** Filename reserved before I/O. */
  key: string;
  /** Cabinet selection captured when this slot was reserved. */
  activation?: AbortSignal;
  /** Most recently queued Save attempt, used to fence optional wire offers. */
  saveOffer?: object;
  /** Count pending acquisitions, active leases and asynchronous saves. */
  pins: number;
  /** Count live leases only, excluding acquisitions and saves. */
  clients: number;
  /** Live readers of this resident. A final writer's confirmed discard also
   * retires these reads so unsaved content cannot outlive its writer. */
  readers: Set<() => void>;
  /** True when the pending result will originate in a stored file, rather than a seed. */
  openingStoredSource: boolean;
  /** Withdraw checked source retrieval when the final pending pin leaves. */
  loading: AbortController;
  /** A final writer explicitly discarded this resident, including pending reads. */
  discarded?: boolean;
  /** Bind resident and lifecycle together after successful admission. */
  ready?: Promise<{
    /** Admitted Document and wire state shared by waiters on this instance. */
    resident: ResidentDocument;
    /** Pin, close and save operations bound to the same admitted resident. */
    residency: LeaseResidency;
  }>;
  /** Loaded Document, available for final eviction. */
  resident?: ResidentDocument;
  /** Read acknowledgement of this slot's actual storage binding. */
  acknowledgedToken?: () => string | null;
  /** Optional identity/version observation for the slot's acknowledged binding. */
  observation?: string;
  /** Small provider diagnostic derived from the admitted browser image. */
  fidelity?: string;
}
// Storage keys, semantic owners, client leases and resident epochs are distinct.
/** Create an isolated residency table for this storage/registry pair. Authorization
 * receives the calling actor and resolved target for each requested action. */
export function createResolver({
  storage,
  registry,
  commands,
  authorize = () => true,
  blockProperties = true,
  readDocumentSource,
  describeFidelity,
}: {
  /** Enable whole-Block authoring and presentation for this resolver's resident Documents. */
  blockProperties?: boolean;
  /** Registered semantic types used to admit this resolver’s files. */
  registry: Registry;

  /** Executable definitions used to admit requests from client leases. */
  commands: CommandRegistry;

  /** File provider responsible for version-checked replacement and read-back. */
  storage: StorageProvider;

  /** Live actor policy for one action on one target. Omission permits local access. */
  authorize?: LeaseCommandServices['authorize'];
  /** Optional checked Cabinet reader. Other providers retain their storage API. */
  readDocumentSource?: ReadCheckedDocumentSource;
  /** Validate media-provider admission and report fidelity from admitted native data. */
  describeFidelity?: (file: DocumentFile) => string;
}): Resolver & {
  /** Reconstruct the current saved image, independently of all other pending and live editors. */
  openIndependentResource(key: string, signal?: AbortSignal, fresh?: boolean, source?: ReadCheckedDocumentSource): Promise<Resource>;
  /** Give another presentation its own lease on the exact editor selected by an issued client. */
  joinResource(source: Resource, signal: AbortSignal): Promise<Resource>;
  /** Capture a live slot at an explicit host Adoption boundary. Includes current edits;
   * grants neither write authority nor a save acknowledgement to the old binding. */
  captureForAdoption(key: string): string;
  /** Verified storage key of an already resident semantic owner. This is a hint for an exact acquisition. */
  currentResidentLocation(owner: string): string | undefined;
  /** Join the same resident by exact reference without granting any mutation or Save. */
  openReadOnlyResource(key: string, ref: Ref, signal?: AbortSignal): Promise<Resource>;
  /** Resolve a fresh filename offer, checking the resident binding if it already exists. */
  openOfferedResource(key: string, readSource: ReadCheckedDocumentSource, signal: AbortSignal, fresh?: boolean): Promise<Resource>;
  /** Scope discardable native wire to the live selection without changing lease authority. */
  selectClosedWireActivation(signal: AbortSignal): void;
  /** Check the current exact resident without a lease, reconstruction or traversal. */
  observeResidentRevision(key: string, document: Ref): { epoch: string; revision: number } | undefined;
  /** Read the small fidelity diagnostic belonging to this exact live epoch. */
  readFidelity(key: string, epoch: string): string | undefined;
  /** Read the last acknowledged file token for the given live resident epoch.
   * Absence signals an unacknowledged image or a different/retired resident. */
  readAcknowledgedGeneration(key: string, epoch: string): string | undefined;
} {
  const files = new Map<string, FileResidency>();
  const locationByOwner = new Map<string, string>();

  /** Match only one pending or live instance. Unqualified readers may not pick
   * the first of two editors. Exact generation lookups remain local to this file. */
  function uniqueSlot(key: string, epoch?: string) {
    let match: ResidentSlot | undefined;
    for (const slot of files.get(key)?.slots ?? []) {
      if (slot.discarded || (epoch !== undefined && slot.resident?.epoch !== epoch)) continue;
      if (match) return undefined;
      match = slot;
    }
    return match;
  }
  function isPinned(slot: ResidentSlot) {
    return files.get(slot.key)?.slots.has(slot) === true;
  }
  const closedWire = createClosedDocumentWire();
  /** Current Cabinet activation for optional wire only. Standalone resolvers leave it absent. */
  let wireActivation: AbortSignal | undefined;
  // The lease object is the key, independent of actor text or a reused epoch name.
  const issuedEchoLeases = new WeakMap<Resource, {
    /** Reader leases cannot originate a new editing client. */ readOnly: boolean;
    /** Original resident slot, kept only while the lease is reachable. */ slot: ResidentSlot;
    /** Access to the issued lease's restricted native text adaptor. */ borrowText: (ref: Ref) => LeasedTextOriginator;
  }>();
  // Shared by leases in this resolver. The registry supplies Block capabilities, commands
  // mediate writer admission and authorize supplies this host's policy for the calling actor.
  const commandServices = { registry, commands: commandAdmission(commands), authorize };
  /** Drop one acquisition or save pin. Unpublish the final slot synchronously so reopening
   * gets a fresh epoch, then release its runtime and large retained wire records in a
   * microtask. */
  function releaseResidentPin(slot: ResidentSlot) {
    slot.pins--;
    if (slot.pins > 0) {
      return;
    }
    const file = files.get(slot.key)!;
    file.slots.delete(slot);
    file.admitted?.binding.retireCheckpoint(slot);
    if (!file.slots.size) {
      files.delete(slot.key);
      if (file.admitted) locationByOwner.delete(file.admitted.owner);
    }
    const resident = slot.resident;
    if (resident) {
      closedWire.retireWriter(slot.key, resident.epoch);
      queueMicrotask(() => {
        try {
          resident.runtime.dispose();
        } finally {
          resident.wire = undefined;
        }
      });
    }
    slot.loading.abort();
  }
  /** Supply an ordinary native source, recovering an exact string only after
   * this pending slot and the borrowed capture survive the host proof. */
  async function readSourceForPendingSlot(
    slot: ResidentSlot, readSource: ReadCheckedDocumentSource, borrow: ClosedWireBorrow | undefined,
  ) {
    const signal = slot.loading.signal;
    if (!borrow) return readSource(slot.key, { signal });
    const proof = await readSource(slot.key, { signal, previousToken: borrow.image.token });
    signal.throwIfAborted();
    slot.activation?.throwIfAborted();
    if (proof.kind === 'exact-wire') {
      const { image } = borrow;
      if (borrow.current() && proof.token === image.token && proof.owner === image.owner && proof.root === image.root)
        return { ...proof, kind: 'native' as const, bytes: image.bytes };
    }
    if (borrow.current()) closedWire.removeBinding(slot.key);
    borrow.release();
    return proof.kind === 'exact-wire' ? readSource(slot.key, { signal }) : proof;
  }

  /** Supply the resident and its conditional writer to all eligible waiters.
   * Read one stored generation or verify that the seed's name is vacant.
   * Admit the wire, reject competing ownership, and reconstruct once. Keep
   * fidelity and binding observations with this slot for later reuse. */
  /* <site id="resolver.admit-checked-source" contributes="assertion:NativeAcquisitionRepresentationReuse assertion:EligibleResidencyBeforeReconstruction"/> */
  async function loadAndRegisterResident(
    slot: ResidentSlot,
    seed?: object,
    readSource = readDocumentSource,
    fresh = false,
  ) {
    const borrow = !fresh && !seed && readSource && slot.activation
      ? closedWire.borrowClosedWire(slot.key, slot.activation) : undefined;
    try {
      const source = !seed && readSource ? await readSourceForPendingSlot(slot, readSource, borrow) : undefined;
      return await registerAdmittedResident(slot, seed, source, borrow);
    } finally {
      borrow?.release();
    }
  }

  /** Admit one checked source or seed, reserve its semantic owner, and publish a
   * fresh runtime. Browser admission charges the borrowed wire through settlement. */
  async function registerAdmittedResident(
    slot: ResidentSlot, seed: object | undefined, source: CheckedDocumentSource | undefined,
    borrow: ClosedWireBorrow | undefined,
  ) {
    const record = source === undefined ? await storage.read(slot.key)
      : source.kind === 'native' ? source : null;
    if (!isPinned(slot) || !slot.pins) {
      throw refusal('disposed', 'All acquisitions were cancelled');
    }
    slot.activation?.throwIfAborted();
    if (source?.kind === 'selection') throw refusal('selection-required', 'Expected a native Document');
    if (source?.kind === 'unchanged' || source?.kind === 'exact-wire') throw Error('A cold acquisition requires exact Document bytes');
    if (seed && record) {
      throw refusal('conflict', 'Document filename already exists');
    }
    if (!seed && !record) {
      throw refusal('missing', 'Document file is missing');
    }
    /** Preserve Flint's protected native refusal for failures of browser admission. */
    function refuseInvalidNativeImage(failure: unknown): never {
      if (source?.kind !== 'native' || !(failure instanceof Error)) throw failure;
      throw Object.assign(Error('Protected source · ' + failure.message, { cause: failure }), { code: 'protected' });
    }
    let file: DocumentFile;
    try {
      file = parseFile(seed ? JSON.stringify(seed) : record!.bytes, 'document',
        source?.kind === 'native' ? { rejectSignedZero: true } : undefined);
    } catch (failure) {
      refuseInvalidNativeImage(failure);
    }
    if (source?.kind === 'native' && (source.owner !== file.owner || source.root !== file.root))
      throw refusal('conflict', 'Stored Document identity mismatch');
    // Reserve one logical owner per file, one filename per owner. A new
    // editor may start only from the verified head, never rebase an existing
    // binding on unexplained bytes or a read overtaken by an installation.
    const group = files.get(slot.key)!;
    const existing = group.admitted;
    const location = locationByOwner.get(file.owner);
    if (location && location !== slot.key)
      throw refusal('conflict', 'Document ID already bound to another filename');
    if (existing && (seed || existing.owner !== file.owner || existing.root !== file.root ||
        existing.binding.acknowledgedToken !== record?.token))
      throw refusal('conflict', 'The filename identifies a different Document or saved generation');
    let resident: ResidentDocument;
    try {
      slot.fidelity = seed ? undefined : describeFidelity?.(file);
      resident = reconstructResidentDocument(registry, file, !!seed, blockProperties);
    } catch (failure) {
      refuseInvalidNativeImage(failure);
    }
    slot.observation = source?.kind === 'native' ? source.observation : undefined;
    // The conditional predecessor advances across editors. This editor's
    // checkpoint and saved-source token advance only on its own capture.
    let generation = record?.token ?? null;
    group.admitted ??= { owner: file.owner, root: file.root,
      binding: bindFileForConditionalSave(storage, slot.key, generation) };
    const { binding } = group.admitted;
    locationByOwner.set(file.owner, slot.key);
    slot.acknowledgedToken = () => generation;
    borrow?.release();
    if (source?.kind === 'native' && slot.activation)
      closedWire.stageSavedWire(slot.key, resident.epoch, slot.activation, source);
    /** Reconstructed graph, epoch and captured wire state shared by this slot’s leases. */
    slot.resident = resident;
    // Shared by all leases of this load. Keep the filename and owner maps private.
    const residency: LeaseResidency = {
      /** Filename reserved by the enclosing slot for the entire lease lifetime. */
      key: slot.key,
      /** Has an earlier Save or open established an acknowledged binding? */
      stored: () => generation !== null,
      acknowledgedToken: slot.acknowledgedToken,
      /** Only live clients participate in the decision to discard dirty content. */
      isFinalClient: () => slot.clients === 1,
      /** Capture the current checkpoint and hold a separate pin during the queued write. */
      /* <site id="resolver.acknowledge-queued-save" contributes="assertion:ConditionalReplacementAcknowledgement"/> */
      save() {
        const { acknowledge, bytes, revision } = resident.wire!.capture();
        // The storage receipt proves content, but carries no observation of
        // the installed file's metadata. Renew only on a later exact match.
        slot.observation = undefined;
        const offer = {};
        slot.saveOffer = offer;
        closedWire.removeBinding(slot.key);
        slot.pins++;
        return binding
          .write(bytes, () => {
            // A sibling can complete recovery after this editor retired.
            // The binding already advanced. Never revive a released checkpoint.
            if (!isPinned(slot)) return;
            slot.observation = undefined;
            generation = binding.acknowledgedToken;
            acknowledge();
            const token = generation;
            if (token && slot.saveOffer === offer && slot.activation) {
              try {
                closedWire.stageSavedWire(slot.key, resident.epoch, slot.activation,
                  { token, bytes, owner: resident.owner, root: resident.root });
              } catch { /* The conditional write has already acknowledged the capture. */ }
            }
          }, slot)
          .then(({ durability }) => ({ revision, changed: false, durability }))
          .finally(() => releaseResidentPin(slot));
      },
      /** Release this client's claim around its synchronous external cleanup. A re-entrant
       * sibling already sees the updated client count. Even failed cleanup releases the pin. */
      releaseClient(cleanup) {
        slot.clients--;
        try {
          cleanup();
        } finally {
          try {
            if (!slot.clients && slot.pins > 1) {
              let discard = true;
              try { discard = resident.authority.dirty; } catch { /* Sealed content is not readable. */ }
              if (discard) {
                slot.discarded = true;
                // Withhold discarded work immediately. A Save in progress
                // still owns its binding until its own pin settles.
                const failures = [];
                for (const retire of [...slot.readers]) {
                  try { retire(); } catch (error) { failures.push(error); }
                }
                if (failures.length) throw new AggregateError(failures, 'Discarded source reader cleanup failed');
              }
            }
          } finally {
            releaseResidentPin(slot);
          }
        }
      },
    };
    return { resident, residency };
  }

  /** Compare a fresh filename offer to the still-current acknowledged binding.
   * A metadata hit needs the original observation and token. Exact fallback
   * checks owner, root and actual generation, then can renew the observation.
   * Neither result changes what the writer has acknowledged or installs data. */
  /* <site id="resolver.verify-live-filename-offer" contributes="assertion:EligibleResidencyBeforeReconstruction"/> */
  async function verifyResidentOffer(slot: ResidentSlot, readSource: ReadCheckedDocumentSource, signal: AbortSignal) {
    signal.throwIfAborted();
    const observation = slot.observation;
    const token = slot.acknowledgedToken?.();
    // Pseudocode: request one checked observation. Reject retired slots,
    // then compare the returned metadata proof or exact source identity.
    const checked = await readSource(slot.key, { observation, signal });
    signal.throwIfAborted();
    if (!isPinned(slot) || slot.discarded)
      throw refusal('disposed', 'The resident Document was retired');
    const currentToken = slot.acknowledgedToken?.();
    if (checked.kind === 'unchanged') {
      if (!observation || slot.observation !== observation || currentToken !== token)
        throw refusal('conflict', 'The native binding changed during verification. Open it again.');
      return currentToken;
    }
    if (checked.kind === 'exact-wire') throw Error('Unexpected closed-wire proof for resident offer');
    if (checked.kind === 'missing') throw refusal('missing', 'Document file is missing');
    if (checked.kind === 'selection') throw refusal('selection-required', 'Expected a native Document');
    if (checked.owner !== slot.resident?.owner || checked.root !== slot.resident.root)
      throw refusal('conflict', 'The filename now identifies a different Document');
    if (checked.token !== currentToken)
      throw refusal('conflict', 'The filename contains a different saved generation of this Document');
    slot.observation = checked.observation;
    return checked.token;
  }
  /** Join an existing load or reserve the filename before starting I/O. Aborting one waiter
   * releases only its pin. On success the new lease inherits that pin. */
  async function acquireLease(
    key: string,
    { seed, ref, signal, actor, fresh = false }: OpenOptions = {},
    readOnly = false,
    offeredSource?: ReadCheckedDocumentSource,
    intent: 'shared' | 'independent' | Resource = 'shared',
  ) {
    validateStorageKey(key);
    signal?.throwIfAborted();
    // Independent Opens reserve separate slots even before the first read.
    // An additional view must present an issued editing lease, rechecked at delivery.
    // Legacy shared callers and address-only readers require one candidate.
    const group: FileResidency = files.get(key) ?? { slots: new Set() };
    let slot: ResidentSlot | undefined;
    if (typeof intent !== 'string') {
      const issued = issuedEchoLeases.get(intent);
      if (!issued || issued.readOnly || !isResident(intent)) throw refusal('disposed', 'Editor expired');
      slot = issued.slot;
    } else if (intent === 'shared') {
      slot = uniqueSlot(key);
      if (!slot && [...group.slots].some(candidate => !candidate.discarded))
        throw refusal('conflict', 'Ambiguous live Document source');
    }
    const verifyOffer = !!(offeredSource && slot && (slot.resident || !slot.openingStoredSource));
    if (group.slots.size && seed) {
      throw refusal('conflict', 'Filename already bound');
    }
    if (!slot) {
      slot = {
        /** Validated relative filename reserved for this load. */
        key,
        activation: wireActivation,
        /** Outstanding acquisitions, live leases and in-flight saves. Zero permits eviction. */
        pins: 1,
        /** Number of live caller leases, excluding loads and save pins. */
        clients: 0,
        readers: new Set(),
        openingStoredSource: !seed,
        loading: new AbortController(),
      };
      group.slots.add(slot);
      files.set(key, group);
      /** A shared load promise only for participants in this reservation. */
      slot.ready = loadAndRegisterResident(slot, seed, offeredSource ?? readDocumentSource, fresh);
    } else {
      slot.pins++;
    }
    let abort: (() => void) | undefined;
    try {
      const ready = slot.ready!;
      const checkedSlot = slot;
      let verifiedToken: string | null | undefined;
      const admitted = verifyOffer ? ready.then(async result => {
        verifiedToken = await verifyResidentOffer(checkedSlot, offeredSource!, signal!);
        return result;
      }) : ready;
      const { resident, residency } = await (signal
        ? Promise.race([
            admitted,
            new Promise<never>((_, reject) => {
              abort = () => reject(signal.reason);
              signal.addEventListener('abort', abort, { once: true });
            }),
          ])
        : admitted);
      signal?.throwIfAborted();
      if (slot.discarded || !isPinned(slot) || (typeof intent !== 'string' && !isResident(intent)))
        throw refusal('disposed', 'The source writer retired this generation; open it again');
      if (intent === 'shared' && uniqueSlot(key) !== slot)
        throw refusal('conflict', 'Ambiguous live Document source');
      if (verifyOffer && verifiedToken !== slot.acknowledgedToken?.())
        throw refusal('conflict', 'The native binding changed during verification. Open it again.');
      const target = Object.freeze(ref ? { ...ref } : { owner: resident.owner, id: resident.root });
      requireValue(target.owner === resident.owner, 'Stored Document identity mismatch');
      resident.runtime.type(target);
      const issuingSlot = slot;
      function registerEchoLease(lease: Resource, borrowText: (ref: Ref) => LeasedTextOriginator) {
        issuedEchoLeases.set(lease, { slot: issuingSlot, readOnly, borrowText });
      }
      if (readOnly) {
        const capturedSlot = slot;
        const reader = createResidentLease(resident, target, actor, {
          ...residency,
          isFinalClient: () => false,
          releaseClient(cleanup) {
            capturedSlot.readers.delete(retire);
            try { cleanup(); } finally { releaseResidentPin(capturedSlot); }
          },
        }, { ...commandServices, authorize: () => false }, registerEchoLease);
        const retire = () => reader.close();
        capturedSlot.readers.add(retire);
        return reader;
      }
      const lease = createResidentLease(resident, target, actor, residency, commandServices, registerEchoLease);
      // Only a successfully constructed lease inherits this pending acquisition's pin.
      slot.clients++;
      return lease;
    } catch (e) {
      releaseResidentPin(slot);
      throw e;
    } finally {
      if (abort) {
        signal?.removeEventListener('abort', abort);
      }
    }
  }
  const resolver = Object.freeze({
    currentResidentLocation: (owner: string) => locationByOwner.get(owner),
    openIndependentResource: (key: string, signal?: AbortSignal, fresh = false, source?: ReadCheckedDocumentSource) =>
      acquireLease(key, { signal, fresh }, false, source, 'independent'),
    joinResource: (source: Resource, signal: AbortSignal) =>
      acquireLease(source.key, { signal }, false, undefined, source),
    openReadOnlyResource: (key: string, ref: Ref, signal?: AbortSignal) =>
      acquireLease(key, { ref, signal }, true),
    openOfferedResource: (key: string, readSource: ReadCheckedDocumentSource, signal: AbortSignal, fresh = false) =>
      acquireLease(key, { signal, fresh }, false, readSource),
    selectClosedWireActivation(signal: AbortSignal) {
      if (wireActivation === signal) return;
      wireActivation = signal;
      signal.addEventListener('abort', closedWire.withdraw, { once: true });
    },
    observeResidentRevision(key: string, document: Ref) {
      const slot = uniqueSlot(key);
      const resident = slot?.resident;
      if (!resident || resident.owner !== document.owner || resident.root !== document.id) return;
      return { epoch: resident.epoch, revision: resident.authority.revision };
    },
    readFidelity(key: string, epoch: string) {
      const slot = uniqueSlot(key, epoch);
      return slot?.resident?.epoch === epoch ? slot.fidelity : undefined;
    },
    readAcknowledgedGeneration(key: string, epoch: string) {
      const slot = uniqueSlot(key, epoch);
      if (!slot || slot.resident?.epoch !== epoch) return;
      return slot.acknowledgedToken?.() ?? undefined;
    },
    captureForAdoption(key: string) {
      const wire = uniqueSlot(key)?.resident?.wire;
      requireValue(wire, 'Adoption requires a resident source');
      return wire.capture().bytes;
    },
    open: (key: string, options?: OpenOptions) => acquireLease(key, options),
    create: (key: string, options: NonNullable<Parameters<Resolver['create']>[1]> = {}) =>
      acquireLease(key, { ...options, seed: options.seed ?? newDocument(undefined, options.text) }),
  });
  /** Check an actual lease against both native resident indices without storage I/O. */
  function isResident(lease: Resource) {
    const issued = issuedEchoLeases.get(lease);
    return !!issued && !lease.closed && !issued.slot.discarded &&
      locationByOwner.get(lease.owner) === lease.key && isPinned(issued.slot);
  }
  echoAuthorityByResolver.set(resolver, {
    isResident,
    borrowText(lease, ref) {
      requireValue(isResident(lease), 'Originator lease is no longer resident in this Resolver');
      return issuedEchoLeases.get(lease)!.borrowText(ref);
    },
  });
  return resolver;
}
