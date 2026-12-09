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
import { parseFile, newDocument, requireValue } from './profile.mjs';
import { reconstruct as reconstructResidentDocument } from './document.mjs';
import {
  fileKey as validateStorageKey,
  boundFile as bindFileForConditionalSave,
} from './storage.mjs';
import { refusal } from './commands.mjs';
import { createResidentLease } from './lease.mjs';

// Storage keys, semantic owners, client leases and resident epochs are distinct.
/** Create an isolated residency table for this storage/registry pair. Authorization
 * receives the calling actor and resolved target for each requested action. */
export function createResolver({ storage, registry, commands, authorize = () => true }) {
  // Both indices point to the same slot. File identity is reserved before I/O, semantic
  // ownership only after admission. They are removed together on the final pin release.
  const slotsByFile = new Map();
  const slotByOwner = new Map();
  // Shared by leases in this resolver. The registry supplies Block capabilities, commands
  // mediate writer admission and authorize supplies this host's policy for the calling actor.
  const commandServices = { registry, commands, authorize };
  /** Drop one acquisition or save pin. Unpublish the final slot synchronously so reopening
   * gets a fresh epoch, then release its runtime and large retained wire records in a
   * microtask. */
  function releaseResidentPin(slot) {
    slot.pins--;
    if (slot.pins > 0) {
      return;
    }
    if (slotsByFile.get(slot.key) === slot) {
      slotsByFile.delete(slot.key);
    }
    if (slotByOwner.get(slot.resident?.owner) === slot) {
      slotByOwner.delete(slot.resident.owner);
    }
    if (slot.resident) {
      queueMicrotask(() => {
        slot.resident.runtime.dispose();
        slot.resident.routes.clear();
        // An expired handle may still be retained by its caller.
        // Release the authored wire template and its original Property payloads.
        slot.resident.capture = undefined;
        slot.resident.route = undefined;
      });
    }
  }
  /** Read or seed one key and reject absent, conflicting or cancelled acquisitions before
   * publishing the reconstructed owner and compare-and-replace binding. */
  async function loadAndRegisterResident(slot, seed) {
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
    const file = parseFile(seed ? JSON.stringify(seed) : record.bytes, 'document');
    if (slotByOwner.has(file.owner)) {
      throw refusal('conflict', 'Document ID already bound to another filename');
    }
    const resident = reconstructResidentDocument(registry, file, !!seed);
    /** Compare-and-replace token and save queue attached to this filename. */
    slot.binding = bindFileForConditionalSave(storage, slot.key, record?.token ?? null);
    /** Reconstructed graph, epoch and captured wire state shared by this slot’s leases. */
    slot.resident = resident;
    // Shared by all leases of this load. Keep the filename and owner maps private.
    slot.leaseResidency = {
      /** Filename reserved by the enclosing slot for the entire lease lifetime. */
      key: slot.key,
      /** Has an earlier Save or open established an acknowledged binding? */
      stored: () => slot.binding.stored,
      /** Only live clients participate in the decision to discard dirty content. */
      isFinalClient: () => slot.clients === 1,
      /** Capture the current checkpoint and hold a separate pin during the queued write. */
      save: () => savePinnedResidentDocument(slot),
      /** Release this client's claim around its synchronous external cleanup. A re-entrant
       * sibling already sees the updated client count. Even failed cleanup releases the pin. */
      releaseClient(cleanup) {
        slot.clients--;
        try {
          cleanup();
        } finally {
          releaseResidentPin(slot);
        }
      },
    };
    slotByOwner.set(file.owner, slot);
    return resident;
  }
  /** Save one captured Document version to its bound file and return its revision and durability. A temporary resident pin survives asynchronous I/O. Only the checkpoint captured with the bytes can be acknowledged. */
  function savePinnedResidentDocument(slot) {
    const { acknowledge, bytes } = slot.resident.capture();
    const revision = slot.resident.head.revision;
    slot.pins++;
    return slot.binding
      .write(bytes, acknowledge)
      .then((result) => ({ revision, changed: false, durability: result.durability }))
      .finally(() => releaseResidentPin(slot));
  }
  /** Join an existing load or reserve the filename before starting I/O. Aborting one waiter
   * releases only its pin. On success the new lease inherits that pin. */
  async function acquireLease(key, { seed, ref, signal, actor } = {}) {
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
      };
      slotsByFile.set(key, slot);
      /** Shared load promise joined by concurrent opens of this filename. */
      slot.ready = loadAndRegisterResident(slot, seed);
    } else {
      slot.pins++;
    }
    let abort;
    try {
      const resident = await (signal
        ? Promise.race([
            slot.ready,
            new Promise((_, reject) => {
              abort = () => reject(signal.reason);
              signal.addEventListener('abort', abort, { once: true });
            }),
          ])
        : slot.ready);
      signal?.throwIfAborted();
      const target = Object.freeze(ref ? { ...ref } : { owner: resident.owner, id: resident.root });
      requireValue(target.owner === resident.owner, 'Stored Document identity mismatch');
      resident.runtime.type(target);
      const lease = createResidentLease(resident, target, actor, slot.leaseResidency, commandServices);
      // Only a successfully constructed lease inherits this pending acquisition's pin.
      slot.clients++;
      return lease;
    } catch (e) {
      releaseResidentPin(slot);
      throw e;
    } finally {
      if (abort) {
        signal.removeEventListener('abort', abort);
      }
    }
  }
  return Object.freeze({
    open: acquireLease,
    create: (key, options = {}) =>
      acquireLease(key, { ...options, seed: options.seed ?? newDocument(undefined, options.text) }),
  });
}
