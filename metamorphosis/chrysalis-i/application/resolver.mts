/**
 * Share one resident Document by storage key and prevent a semantic owner from binding to
 * two filenames. A slot pins the pending load, active leases and saves. Each caller
 * receives its own permission-checked lease and cleanup scope over the shared runtime.
 * Closing the final pin removes both bindings before runtime disposal.
 *
 * Glossary
 * [Slot](../../ontology/glossary.md#term-slot) — residency entry for one storage key.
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
import type { OpenOptions, Resolver, Resource, StorageProvider } from './resource-contracts.mts';
import type { Ref, Registry } from '../sdk.ts';
import { commandAdmission } from './commands.mts';
import type { ResidentDocument } from './document.mts';
import { refusal } from './commands.mts';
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
interface ResidentSlot {
  /** Filename reserved before I/O. */
  key: string;
  /** Count pending acquisitions, active leases and asynchronous saves. */
  pins: number;
  /** Count live leases only, excluding acquisitions and saves. */
  clients: number;
  /** Live readers of this resident. A final writer's confirmed discard also
   * retires these reads so unsaved content cannot outlive its writer. */
  readers: Set<() => void>;
  /** Acquisitions awaiting admission as read-only leases. Excludes writer and Save pins. */
  pendingReaders: number;
  /** A final writer explicitly discarded this resident, including pending reads. */
  discarded?: boolean;
  /** Bind resident and lifecycle together after successful admission. */
  ready?: Promise<{
    /** Admitted Document and wire state shared by waiters on this filename. */
    resident: ResidentDocument;
    /** Pin, close and save operations bound to the same admitted resident. */
    residency: LeaseResidency;
  }>;
  /** Loaded Document, available for final eviction. */
  resident?: ResidentDocument;
  /** Read acknowledgement of this slot's actual storage binding. */
  acknowledgedToken?: () => string | null;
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
}): Resolver & {
  /** Capture a live slot at an explicit host Adoption boundary. Includes current edits;
   * grants neither write authority nor a save acknowledgement to the old binding. */
  captureForAdoption(key: string): string;
  /** Verified storage key of an already resident semantic owner. This is a hint for an exact acquisition. */
  currentResidentLocation(owner: string): string | undefined;
  /** Join the same resident by exact reference without granting any mutation or Save. */
  openReadOnlyResource(key: string, ref: Ref, signal?: AbortSignal): Promise<Resource>;
  /** Read the last acknowledged file token for the given live resident epoch.
   * Absence signals an unacknowledged image or a different/retired resident. */
  readAcknowledgedGeneration(key: string, epoch: string): string | undefined;
} {
  // Both indices point to the same slot. File identity is reserved before I/O, semantic
  // ownership only after admission. They are removed together on the final pin release.
  const slotsByFile = new Map<string, ResidentSlot>();
  const slotByOwner = new Map<string, ResidentSlot>();
  // The lease object is the key, independent of actor text or a reused epoch name.
  const issuedEchoLeases = new WeakMap<Resource, {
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
    if (slotsByFile.get(slot.key) === slot) {
      slotsByFile.delete(slot.key);
    }
    const resident = slot.resident;
    if (resident) {
      if (slotByOwner.get(resident.owner) === slot) slotByOwner.delete(resident.owner);
      queueMicrotask(() => {
        try {
          resident.runtime.dispose();
        } finally {
          resident.wire = undefined;
        }
      });
    }
  }
  /** Read or seed one key and reject absent, conflicting or cancelled acquisitions before
   * publishing the reconstructed owner and compare-and-replace binding. */
  async function loadAndRegisterResident(slot: ResidentSlot, seed?: object) {
    const record = await storage.read(slot.key);
    if (!slot.pins) {
      throw refusal('disposed', 'All acquisitions were cancelled');
    }
    if (seed && record) {
      throw refusal('conflict', 'Document filename already exists');
    }
    if (!seed && !record) {
      throw refusal('missing', 'Document file is missing');
    }
    const file = parseFile(seed ? JSON.stringify(seed) : record!.bytes, 'document');
    if (slotByOwner.has(file.owner)) {
      throw refusal('conflict', 'Document ID already bound to another filename');
    }
    const resident = reconstructResidentDocument(registry, file, !!seed, blockProperties);
    /** Compare-and-replace token and save queue attached to this filename. */
    const binding = bindFileForConditionalSave(storage, slot.key, record?.token ?? null);
    slot.acknowledgedToken = () => binding.acknowledgedToken;
    /** Reconstructed graph, epoch and captured wire state shared by this slot’s leases. */
    slot.resident = resident;
    // Shared by all leases of this load. Keep the filename and owner maps private.
    const residency: LeaseResidency = {
      /** Filename reserved by the enclosing slot for the entire lease lifetime. */
      key: slot.key,
      /** Has an earlier Save or open established an acknowledged binding? */
      stored: () => binding.stored,
      acknowledgedToken: () => binding.acknowledgedToken,
      /** Only live clients participate in the decision to discard dirty content. */
      isFinalClient: () => slot.clients === 1,
      /** Capture the current checkpoint and hold a separate pin during the queued write. */
      save() {
        const { acknowledge, bytes, revision } = resident.wire!.capture();
        slot.pins++;
        return binding
          .write(bytes, acknowledge)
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
            if (!slot.clients && (slot.readers.size || slot.pendingReaders)) {
              let discard = true;
              try { discard = resident.authority.dirty; } catch { /* Sealed content is not readable. */ }
              if (discard) {
                slot.discarded = true;
                if (slotsByFile.get(slot.key) === slot) slotsByFile.delete(slot.key);
                if (slotByOwner.get(resident.owner) === slot) slotByOwner.delete(resident.owner);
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
    slotByOwner.set(file.owner, slot);
    return { resident, residency };
  }
  /** Join an existing load or reserve the filename before starting I/O. Aborting one waiter
   * releases only its pin. On success the new lease inherits that pin. */
  async function acquireLease(key: string, { seed, ref, signal, actor }: OpenOptions = {}, readOnly = false) {
    validateStorageKey(key);
    signal?.throwIfAborted();
    let slot = slotsByFile.get(key);
    if (slot && seed) {
      throw refusal('conflict', 'Filename already bound');
    }
    if (!slot) {
      slot = {
        /** Validated relative filename reserved for this load. */
        key,
        /** Outstanding acquisitions, live leases and in-flight saves. Zero permits eviction. */
        pins: 1,
        /** Number of live caller leases, excluding loads and save pins. */
        clients: 0,
        readers: new Set(),
        pendingReaders: 0,
      };
      slotsByFile.set(key, slot);
      /** Shared load promise joined by concurrent opens of this filename. */
      slot.ready = loadAndRegisterResident(slot, seed);
    } else {
      slot.pins++;
    }
    if (readOnly) slot.pendingReaders++;
    let abort: (() => void) | undefined;
    try {
      const { resident, residency } = await (signal
        ? Promise.race([
            slot.ready!,
            new Promise<never>((_, reject) => {
              abort = () => reject(signal.reason);
              signal.addEventListener('abort', abort, { once: true });
            }),
          ])
        : slot.ready!);
      signal?.throwIfAborted();
      if (slot.discarded) throw refusal('disposed', 'The source writer discarded this generation; open it again');
      const target = Object.freeze(ref ? { ...ref } : { owner: resident.owner, id: resident.root });
      requireValue(target.owner === resident.owner, 'Stored Document identity mismatch');
      resident.runtime.type(target);
      const issuingSlot = slot;
      function registerEchoLease(lease: Resource, borrowText: (ref: Ref) => LeasedTextOriginator) {
        issuedEchoLeases.set(lease, { slot: issuingSlot, borrowText });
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
      if (readOnly) slot.pendingReaders--;
      if (abort) {
        signal?.removeEventListener('abort', abort);
      }
    }
  }
  const resolver = Object.freeze({
    currentResidentLocation: (owner: string) => slotByOwner.get(owner)?.key,
    openReadOnlyResource: (key: string, ref: Ref, signal?: AbortSignal) =>
      acquireLease(key, { ref, signal }, true),
    readAcknowledgedGeneration(key: string, epoch: string) {
      const slot = slotsByFile.get(key);
      if (!slot || slot.resident?.epoch !== epoch) return;
      return slot.acknowledgedToken?.() ?? undefined;
    },
    captureForAdoption(key: string) {
      const wire = slotsByFile.get(key)?.resident?.wire;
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
      slotByOwner.get(lease.owner) === issued.slot && slotsByFile.get(lease.key) === issued.slot;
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
