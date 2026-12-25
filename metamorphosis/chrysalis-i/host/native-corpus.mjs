/** Cabinet authority for derived native publication. Save registers work while it
 * owns the existing conditional installer. Worker preparation and SQLite writes
 * happen after the durable file acknowledgement.
 *
 * Glossary
 * [Token](../../ontology/glossary.md#term-token) — exact identity of one saved file image.
 * [Publication](../../ontology/glossary.md#term-publication) — committed derived rows plus complete head.
 */
import { isCabinetKnowledgeTarget } from '@metamorphosis/chrysalis-i1/knowledge/identity';
import { historicalGuid } from '../../../src/knowledge-sqlite/canonical-ledger.mjs';
import { readSavedDocuments } from '../../../src/knowledge-sqlite/saved-entity-documents.mjs';
import { randomUUID } from 'node:crypto';
import * as fs from 'node:fs/promises';
import path from 'node:path';
import { bindingQueue } from '../application/storage.mjs';
import { retrievePinnedNativeBlock } from '../application/block-index.mts';
import { cabinetKnowledgeScopeEntryBudget } from '../../../src/knowledge-sqlite/vault-scope.mjs';
import { nativeProjectionProfile, readNativeEditionRow } from '../../../src/knowledge-sqlite/native-block-index.mjs';
import { projectNativePropertyHeader } from './native-index-projection.mjs';
import { createNativeLinkedQuery } from './native-linked-query.mjs';
import { linkedTextProfile } from '../../../src/knowledge-sqlite/native-linked-extent.mjs';
import { createNativeIndexIntents } from './native-index-intents.mjs';

const pendingLimit = 32;
/** Milliseconds after a failed attempt or refused offer before a background retry. */
const retryDelayMs = 1000;
const candidate = /\.(ink|json)$/i;

/** Assemble one exact edition from pinned rows. Migration-17 mark-only heads
 * cannot supply a native Block. No original Document is fetched here. */
function readIndexedBlock(db, ref, annotated, interval, token) {
  const head = db.prepare('SELECT * FROM NativeStandoffSource WHERE document=?').get(ref.owner);
  if (head?.profile !== nativeProjectionProfile)
    return { edition: { status: 'unavailable', token } };
  if (token && token !== head.generation)
    return { edition: { status: 'stale', token, indexedToken: head.generation } };
  const block = retrievePinnedNativeBlock(key => {
    const [, kind, id, address] = JSON.parse(key);
    const row = readNativeEditionRow(db, ref.owner, kind, id, address);
    if (!row) return;
    const data = kind === 'block' ? { ...JSON.parse(row.descriptor), revision: head.revision }
      : kind === 'page' ? { text: row.text, ...(row.payload ? JSON.parse(row.payload) : { postings: [] }) }
      : kind === 'bucket' ? JSON.parse(row.payload)
      : projectNativePropertyHeader(head.wireSchema, head.document, JSON.parse(row.original));
    return JSON.stringify({ key, edition: head.generation, data });
  }, ref, annotated, interval);
  return { edition: { status: 'current', token: head.generation, indexedToken: head.generation }, block };
}

export function createNativeCorpus({ folder, scope, read, inspect, acquireStore, scheduler, beforeCommit, beforeCleanup, observe, linkedChanged, linkedInterested }) {
  const intents = createNativeIndexIntents(folder, scope);
  const enqueueBinding = bindingQueue();
  const workerKey = path.join(folder.marker, 'mutable.db');
  /** Exact outstanding/installing attempts for at most 32 known bindings. */
  const pending = new Map();
  /** Active installers are separate from deferred accounting and invalidate old jobs. */
  const installing = new Map();
  /** A lost volatile path requires deliberate reconciliation before claiming coverage. */
  let untracked = 0;
  /** Durable work exists beyond the bounded live window. */
  let moreRecords = false;
  /** Private directory could not be fully read or verified. */
  let intentUnavailable = false;
  let closed = false;
  let entryLimitReached = false;
  let scan, backfill;
  let checkingIntents=false;
  /** The Cabinet's one outstanding wake for pending publication or private intent recovery. */
  let retry;
  const cancelled = new AbortController();
  /** Admission epoch is independent of SQL writes. Each actual pending or
   * coverage transition fences prior saved-linked-wording observations. */
  let linkedEpoch = 0;
  let linkedNoticeQueued = false;
  let linkedBackfillRunning = false;
  let linkedBackfillTimer;
  let linkedBackfillAbort;
  let linkedBackfillAfter = '';
  let linkedBackfillComplete=false;
  function invalidateLinkedObservation() {
    linkedEpoch++;
    if (!linkedChanged || linkedNoticeQueued || !linkedInterested?.()) return;
    linkedNoticeQueued=true;
    queueMicrotask(()=>{linkedNoticeQueued=false;if(!closed){try{linkedChanged(linkedEpoch);}catch{/* Notice failure cannot revoke publication. */}}});
  }
  const globalUncertainty = () => !!(untracked || moreRecords || intentUnavailable || checkingIntents);
  const linkedQuery = createNativeLinkedQuery({scope,activation:randomUUID(),epoch:()=>linkedEpoch,
    gap:isKnownGap,globalUncertainty,coverageState:describeCoverage});

  /** Derivative-only recovery borrows the existing worker only when idle.
   * One bounded head page and one owner plan are held, with no saved-file read.
   * Save/recovery offers retain precedence. A later demand retries failure. */
  function offerLinkedBackfill(store) {
    if(closed||linkedBackfillComplete||linkedBackfillRunning||linkedBackfillTimer||!linkedInterested?.()||globalUncertainty())return;
    if(pending.size||installing.size){scheduleLinkedBackfill(store);return;}
    const rows=store.readNativeCorpus(db=>db.prepare(`SELECT document,path,generation,profile,linkedTextProfile
      FROM NativeStandoffSource WHERE document>? ORDER BY document LIMIT 128`).all(linkedBackfillAfter));
    const head=rows.find(row=>row.profile===nativeProjectionProfile&&row.linkedTextProfile!==linkedTextProfile&&!isKnownGap(row.document,row.path));
    if(!head){
      if(rows.length===128){linkedBackfillAfter=rows.at(-1).document;scheduleLinkedBackfill(store,0);}
      else {linkedBackfillAfter='';linkedBackfillComplete=true;}
      return;
    }
    const eligibleHead=()=>!closed&&linkedInterested?.()&&!globalUncertainty()&&!isKnownGap(head.document,head.path);
    let committed=false;
    const retirement=new AbortController();
    linkedBackfillRunning=scheduler.offer(workerKey,async prepare=>{
      if(!eligibleHead())return;
      const plan=await prepare(store.nativePreparationBinding(),{linkedBackfill:true,head,cabinet:store.cabinet},AbortSignal.any([cancelled.signal,retirement.signal]));
      if(!eligibleHead())return;
      const changes=store.commitLinkedExtentBackfill(plan,()=>{verifyActive();if(!eligibleHead())throw Error('Linked backfill retired');});
      committed=true;
      observe?.({stage:'linked-backfill',owner:head.document,...changes});
      invalidateLinkedObservation();
    },error=>{
      linkedBackfillRunning=false;linkedBackfillAbort=undefined;
      if(!error){linkedBackfillAfter=committed?head.document:'';scheduleLinkedBackfill(store,0);}
      else linkedBackfillAfter='';
    },true);
    if(linkedBackfillRunning)linkedBackfillAbort=retirement;else scheduleLinkedBackfill(store);
  }
  function scheduleLinkedBackfill(store, delay=retryDelayMs) {
    if(closed||linkedBackfillTimer||!linkedInterested?.())return;
    linkedBackfillTimer=setTimeout(()=>{linkedBackfillTimer=undefined;try{offerLinkedBackfill(store);}catch{/* Explicit next demand can retry. */}},delay);
    linkedBackfillTimer.unref();
  }

  function verifyActive() {
    if (closed) throw Error('Native Cabinet publication retired');
    folder.verifyRootAtCommit();
  }
  const eligible = attempt => !closed && pending.get(attempt.key) === attempt && !installing.has(attempt.key);
  function remember(attempt) {
    invalidateLinkedObservation();
    if (pending.has(attempt.key) || pending.size < pendingLimit) {
      pending.set(attempt.key, attempt);
      return true;
    }
    if (attempt.durable) moreRecords = true;
    else untracked++;
    return false;
  }
  /** Keep one wake for this Cabinet. New work joins an already scheduled wake. */
  function scheduleNativeRetryWake() {
    if (closed || retry) return;
    retry = setTimeout(() => {
      retry = undefined;
      if (moreRecords || intentUnavailable) void discoverOutstanding();
      offerPendingNativePublication();
    }, retryDelayMs);
    retry.unref();
  }
  /** Read only private intents on restart or as a bounded slot becomes free. */
  function discoverOutstanding() {
    return scan ??= (async () => {
      checkingIntents=true;
      invalidateLinkedObservation();
      moreRecords = false;
      try {
        for await (const record of intents.records()) {
          if (closed) return;
          if (installing.has(record.key) || pending.has(record.key)) continue;
          if (!remember({ ...record, durable: true, recover: true })) break;
        }
        intentUnavailable = false;
      } catch { intentUnavailable = true; }
    })().finally(() => {
      checkingIntents=false;
      invalidateLinkedObservation();
      scan = undefined;
      offerPendingNativePublication();
      if (intentUnavailable) scheduleNativeRetryWake();
    });
  }

  /* <site id="native-index.install-and-account" contributes="assertion:VerifiedNativeStandoffSource"/> */
  /** Install native content through the supplied ordinary folder/Adoption operation.
   * Its preparation callback runs after conditional comparison, before final admission.
   * Neither recording the optional intent nor dispatching publication owns the receipt. */
  function install(key, image, encodedBytes, installFile) {
    return enqueueBinding(key, async () => {
      verifyActive();
      const prior = pending.get(key);
      const attempt = { key, owner: image.owner, id: randomUUID(), durable: false };
      installing.set(key, attempt);
      invalidateLinkedObservation();
      let prepared = false;
      let acknowledged = false;
      try {
        const receipt = await installFile(async ({ expected, token }) => {
          Object.assign(attempt, { expected, token });
          prepared = true;
          try {
            const started = performance.now();
            await intents.write(attempt);
            attempt.durable = true;
            observe?.({ stage: 'intent', milliseconds: performance.now() - started });
          } catch { /* Preserve the eligible native write; live accounting still fences publication. */ }
          verifyActive();
          await folder.resolve(key, true);
        });
        // The file provider's exact acknowledged token, not an inferred revision,
        // owns the checkpoint. Adoption has its own read-back before this point.
        attempt.token = receipt.token;
        remember(attempt);
        acknowledged = true;
        return { ...receipt, edition: { status: 'unavailable', token: receipt.token },
          standoffIndex: { status: 'pending', token: receipt.token } };
      } catch (error) {
        if (prepared) {
          if (error?.code === 'uncertain' || error instanceof AggregateError) {
            attempt.recover = true;
            remember(attempt);
          } else if (prior && (!attempt.durable || pending.get(key) === prior)) {
            // The new record also names its predecessor. Keep the prior image
            // eligible in memory and recover that predecessor after interruption.
            remember(attempt.durable ? { ...attempt, recover: true } : prior);
          } else if (attempt.durable) {
            attempt.recover = true;
            remember(attempt);
          }
          scheduleNativeRetryWake();
        }
        throw error;
      } finally {
        if (installing.get(key) === attempt) {installing.delete(key);invalidateLinkedObservation();}
        if (acknowledged) offerPendingNativePublication(attempt, { image, encodedBytes });
      }
    });
  }

  /** Validate only the named file after lost in-memory preparation or interruption.
   * A disagreeing marker never acquires a different owner or unknown generation. */
  async function recoverImage(attempt, store) {
    verifyActive();
    const stored = await read(attempt.key);
    observe?.({ stage: 'file-recovery', key: attempt.key, bytes: stored ? Buffer.byteLength(stored.bytes) : 0 });
    if (!eligible(attempt)) return;
    if (!stored && attempt.recover && attempt.expected === null) return { absent: true };
    if (!stored) throw Error('Pending native source is missing');
    if (stored.token !== attempt.token && (!attempt.recover || stored.token !== attempt.expected)) {
      const indexed = store.nativeStandoffSource(attempt.owner);
      if (indexed?.path !== attempt.key || indexed.generation !== stored.token || indexed.profile !== nativeProjectionProfile)
        throw Error('Pending native binding differs; open or reconcile the affected source');
    }
    const found = inspect(stored.bytes);
    if (found?.file?.owner !== attempt.owner) throw Error('Pending native binding owner changed');
    if (attempt.recover) {
      const target = await folder.resolve(attempt.key, true);
      for (const location of [target, path.dirname(target)]) {
        const handle = await fs.open(location, 'r');
        try { await handle.sync(); } finally { await handle.close(); }
      }
    }
    return { image: found.file, token: stored.token, encodedBytes: Buffer.byteLength(stored.bytes) };
  }

  async function publish(attempt, captured, prepare) {
    if (!eligible(attempt)) return;
    const store = await acquireStore();
    if (!eligible(attempt)) return;
    const ready = captured ? { ...captured, token: attempt.token } : await recoverImage(attempt, store);
    if (!ready || !eligible(attempt)) return;
    if (!ready.absent) {
      const indexed = store.nativeStandoffSource(attempt.owner);
      const alreadyIndexed = indexed?.path === attempt.key && indexed.generation === ready.token && indexed.profile === nativeProjectionProfile;
      if (!alreadyIndexed && !attempt.durable) {
        await enqueueBinding(attempt.key, async () => {
          if (!eligible(attempt)) return;
          try { await intents.write(attempt); attempt.durable = true; } catch { /* SQL may still be available. */ }
        });
      }
      if (!eligible(attempt)) return;
      if (!alreadyIndexed) {
        const started = performance.now();
        const plan = await prepare(store.nativePreparationBinding(), {
          image: ready.image, key: attempt.key, token: ready.token, cabinet: store.cabinet, encodedBytes: ready.encodedBytes,
        }, cancelled.signal);
        observe?.({ stage: 'preparation', milliseconds: performance.now() - started,
          workerMs: plan.preparationMs, comparisonRows: plan.comparisonRows, resolvedContexts: plan.resolvedContexts,
          snapshotBytes: ready.encodedBytes, workerHeapBytes: plan.workerHeapBytes,
          linkedComparisonRows:plan.linked.comparisonRows,linkedExtractedRanges:plan.linked.extractedRanges,linkedExtractedScalars:plan.linked.extractedScalars });
        if (!eligible(attempt)) return;
        await beforeCommit?.(attempt, plan);
        const mutations = store.commitNativeDocumentDelta(plan, () => {
          verifyActive();
          if (!eligible(attempt)) throw Error('Saved publication was superseded');
        });
        observe?.({ stage: 'publication', ...mutations });
        invalidateLinkedObservation();
      }
    }
    await beforeCleanup?.(attempt);
    await enqueueBinding(attempt.key, async () => {
      if (!eligible(attempt)) return;
      if (attempt.durable) await intents.remove(attempt.key, attempt.id);
      else {
        // Even a reported sync failure may have left this exact attempt's record.
        // An unavailable optional directory cannot unpublish committed SQL.
        try { await intents.remove(attempt.key, attempt.id); } catch {}
      }
      pending.delete(attempt.key);
      invalidateLinkedObservation();
    });
    if (moreRecords) void discoverOutstanding();
  }

  /** Offer one native publication to the shared scheduler.
   * Prefer a supplied eligible image, otherwise scan only the bounded metadata
   * for the first eligible unqueued attempt whose deadline has passed.
   * When all such attempts are deferred, keep the shared wake on its ordinary
   * cadence. For example, settling A before B's deadline leaves B for the next
   * wake. A full scheduler also leaves the metadata for the next wake. */
  /* <site id="native-index.wake-deferred-publication" contributes="assertion:KnownNativePendingRetry"/> */
  function offerPendingNativePublication(preferred, snapshot) {
    if (closed) return;
    let attempt = preferred && eligible(preferred) && !preferred.queued ? preferred : undefined;
    if (!attempt) {
      const now = Date.now();
      let hasDeferredWork = false;
      for (const work of pending.values()) {
        if (!eligible(work) || work.queued) continue;
        if (work.retryAt > now) {
          hasDeferredWork = true;
          continue;
        }
        attempt = work;
        break;
      }
      if (!attempt) {
        if (hasDeferredWork) scheduleNativeRetryWake();
        return;
      }
    }
    attempt.queued = scheduler.offer(workerKey, prepare =>
      publish(attempt, attempt === preferred ? snapshot : undefined, prepare), error => {
      attempt.queued = false;
      if (error && eligible(attempt)) {
        attempt.retryAt = Date.now() + retryDelayMs;
        observe?.({ stage: 'deferred', key: attempt.key, message: error.message });
        scheduleNativeRetryWake();
      }
      offerPendingNativePublication();
    });
    if (!attempt.queued) scheduleNativeRetryWake();
  }

  /** Consult the derived head for an admitted native operation. Only a successful
   * read can establish a matching or competing indexed path. This catches just
   * secondary store access. Native file admission and canonical Knowledge readers
   * keep their own errors. */
  function consultIndexedNativeBinding(store, owner) {
    if (store) {
      try { return { status: 'consulted', head: store.nativeStandoffSource(owner) }; }
      catch { return { status: 'unavailable' }; }
    }
    return { status: 'unavailable' };
  }

  /** Refuse a known competing source before the derivative is installed. Live
   * pending/installing bindings remain evidence even if the derived head is
   * unavailable. The caller separately verifies the actual source and target. */
  function refuseKnownDerivationBindingConflict(store, { owner, key }) {
    const competing = [...pending.values(), ...installing.values()].some(
      attempt => attempt.owner === owner && attempt.key !== key,
    );
    if (competing) throw Error('Source Document has an ambiguous Cabinet binding');
    const observation = consultIndexedNativeBinding(store, owner);
    if (observation.status === 'consulted' && observation.head && observation.head.path !== key)
      throw Error('Source Document has an ambiguous Cabinet binding');
  }

  /** Account for an admitted file load without changing its receipt. When the
   * indexed head cannot be checked, keep this exact image pending for ordinary
   * targeted publication using the existing bounded queue. */
  /* <site id="native-index.observe-native-load" contributes="assertion:NativeFileOperationsIndependentOfIndex"/> */
  function observeLoaded(store, key, image, token, bytes) {
    if (installing.has(key)) return;
    const existing = pending.get(key);
    if (existing?.owner === image.owner && existing.token === token) {
      offerPendingNativePublication(existing, { image, encodedBytes: bytes });
      return;
    }
    const observation = consultIndexedNativeBinding(store, image.owner);
    const indexed = observation.head;
    if (observation.status === 'consulted' && indexed?.path === key && indexed.generation === token &&
        indexed.profile === nativeProjectionProfile && !existing) return;
    const attempt = { key, owner: image.owner, id: randomUUID(), token, expected: token, durable: false };
    if (remember(attempt)) offerPendingNativePublication(attempt, { image, encodedBytes: bytes });
  }

  function isKnownGap(document, path) {
    return installing.has(path) || pending.has(path) ||
      [...installing.values(), ...pending.values()].some(attempt => attempt.owner === document);
  }
  function isIncomplete(store) {
    return untracked || moreRecords || intentUnavailable || installing.size > 0 || pending.size > 0 ||
      !store.readNativeCorpus(db => db.prepare('SELECT established FROM NativeCorpusCoverage WHERE singleton=1').get().established);
  }

  /** Explicit or first-time establishment may traverse candidates. Normal readers
   * never enter this operation. Limit traversal entries and keep partial on gaps. */
  function rebuild(store, maxEntries = cabinetKnowledgeScopeEntryBudget, check = verifyActive, reconcile = false) {
    return backfill ??= (async () => {
      store.setNativeCorpusEstablished(false);
      invalidateLinkedObservation();
      entryLimitReached = false;
      const lostAtStart = untracked;
      const seen = reconcile ? new Set() : undefined;
      const directories = [''];
      let entries = 0, incomplete = false;
      while (directories.length) {
        check();
        const parent = directories.pop();
        let children;
        try {
          children = await folder.enumerate(parent);
          observe?.({ stage: 'enumeration', path: parent, entries: children.length });
        }
        catch (error) { if (error.code !== 'NESTED_CABINET') incomplete = true; continue; }
        for (const child of children) {
          check();
          if (++entries > maxEntries) {
            entryLimitReached = true;
            return { state: 'partial' };
          }
          const key = parent ? parent + '/' + child.name : child.name;
          if (child.kind === 'folder') { directories.push(key); continue; }
          if (!candidate.test(child.name)) continue;
          seen?.add(key);
          if (child.kind !== 'file') { incomplete = true; continue; }
          if (installing.has(key) || (!reconcile && pending.has(key))) continue;
          try {
            const stored = await read(key);
            const found = stored && inspect(stored.bytes);
            if (found?.file) {
              // Backpressure: establishment must not accumulate parsed native images.
              while (pending.size >= pendingLimit) {
                if (![...pending.values()].some(work => work.queued)) return { state: 'partial' };
                await new Promise(resolve => setTimeout(resolve, 10));
                check();
              }
              observeLoaded(store, key, found.file, stored.token, Buffer.byteLength(stored.bytes));
            } else if (found?.unsupportedOwner) incomplete = true;
          } catch { incomplete = true; }
        }
      }
      if (!incomplete && reconcile) {
        // Explicit repair may inspect persisted paths absent from the traversal.
        // The one-page keyset keeps this step independent of corpus residency.
        let after = '';
        let heads;
        do {
          heads = store.readNativeCorpus(db => db.prepare(`SELECT document,path,generation
            FROM NativeStandoffSource WHERE document>? ORDER BY document LIMIT 128`).all(after));
          for (const head of heads) {
            after = head.document;
            if (seen.has(head.path)) continue;
            await enqueueBinding(head.path, async () => {
              check();
              if (installing.has(head.path)) return;
              const target = await folder.resolve(head.path, true);
              try { await fs.lstat(target); return; }
              catch (error) { if (error.code !== 'ENOENT') throw error; }
              store.removeMissingNativeSource(head, check);
              const attempt = pending.get(head.path);
              if (attempt?.owner === head.document) {
                if (attempt.durable) await intents.remove(head.path, attempt.id);
                pending.delete(head.path);
                invalidateLinkedObservation();
              }
            });
          }
        } while (heads.length === 128);
        if (untracked === lostAtStart) untracked = 0;
      }
      if (!incomplete) store.setNativeCorpusEstablished(true);
      invalidateLinkedObservation();
      return { state: isIncomplete(store) ? 'partial' : 'complete' };
    })().finally(() => { backfill = undefined; });
  }
  /** Report the current Transclusion scope from its maintained count of complete
   * native heads. An addressed read never walks the Cabinet head table. */
  function describeCoverage(store) {
    const partial = isIncomplete(store);
    const count = store.readNativeCorpus(db =>
      db.prepare('SELECT nativeFiles FROM NativeCorpusCoverage WHERE singleton=1').get().nativeFiles);
    return { scope, state: partial ? 'partial' : 'complete', basis: partial ? 'observed-saves' : 'explicit-rebuild',
      nativeFiles: count, unverifiedLocations: pending.size + Number(intentUnavailable || untracked > 0),
      entryLimitReached, changedDuringRequest: !!installing.size };
  }
  function originatorStatus(db, source) {
    if (source.scope !== scope) return 'foreign-scope';
    const row = db.prepare(`SELECT h.path,b.type FROM NativeStandoffSource h LEFT JOIN NativeBlock b
      ON b.document=h.document AND b.block=? WHERE h.document=? AND h.profile=?`)
      .get(source.block, source.owner, nativeProjectionProfile);
    if (row && [...pending.values()].some(work => work.owner === source.owner && work.key !== row.path))
      return 'ambiguous';
    if (untracked || moreRecords || intentUnavailable || isKnownGap(source.owner, row?.path)) return 'stale';
    return row ? row.type === 'core/text@1' ? 'current' : row.type ? 'unsupported' : 'missing' : 'unobserved';
  }
  let establishmentStarted = false;

  return {
    start: discoverOutstanding, install, observeLoaded,
    async rebuild(store, maxEntries, check) {
      if (backfill) await backfill;
      return rebuild(store, maxEntries, check, true);
    },
    /** One-time work for migration or first use of an unmanaged index. */
    establish(store) {
      if (establishmentStarted) return;
      establishmentStarted = true;
      if (!store.readNativeCorpus(db => db.prepare('SELECT established FROM NativeCorpusCoverage WHERE singleton=1').get().established))
        setImmediate(() => { if (!closed) void rebuild(store).catch(() => {}); });
    },
    /** Apply the same managed exclusions to a Document seek as to saved
     * Mention observations. The fresh ticket is local to this store opening.
     * A cursor can advance a read but cannot qualify a foreign Entity. */
    /* <site id="pivot.observe-saved-documents" contributes="assertion:ManagedNativeIndexEconomy assertion:BoundedRetrievalByDefault"/> */
    readDocuments(store, reader, { entity, after }) {
      const { cabinet } = store;
      if (closed || !isCabinetKnowledgeTarget(entity, 'entities') || entity.cabinet !== cabinet)
        throw Error('Choose a current Entity in this Cabinet.');
      const id = historicalGuid(entity.id);
      const uncertain = globalUncertainty();
      return store.readNativeCorpus(db => {
        if (!db.prepare('SELECT 1 FROM Entity WHERE guid=? AND deletedUtc IS NULL').get(id))
          throw Error('Entity missing or retired.');
        return readSavedDocuments(db, { cabinet, reader, entity: id, after }, {
          incomplete: uncertain || isIncomplete(store),
          gap: (document, path) => uncertain || isKnownGap(document, path),
        });
      });
    },
    /* <site id="native-index.read-entity-coverage" contributes="assertion:SavedEntityCorpusDiscovery assertion:ManagedNativeIndexEconomy"/> */
    readEntity(store, entity, page) {
      const found = store.readEntityStandoffSources(entity, page);
      const native = untracked || moreRecords || intentUnavailable ? []
        : found.native.filter(row => !isKnownGap(row.document, row.path) &&
          store.nativeStandoffSource(row.document)?.profile === nativeProjectionProfile);
      return { rows: [...found.historical, ...native], next: found.more ? page + 1 : null,
        coverage: isIncomplete(store) || native.length !== found.native.length ? 'partial' : 'current' };
    },
    readRange(store, query) {
      const found = store.readNativeStandoffRange(query);
      if (!found.source || untracked || moreRecords || intentUnavailable || isKnownGap(query.document, found.source.path))
        return { status: 'unavailable', rows: [], next: null };
      return { status: found.source.rangeOmissions ? 'partial' : 'current', rows: found.rows, rangeOmissions: found.source.rangeOmissions,
        token: found.source.generation, next: found.more ? query.page + 1 : null };
    },
    /** Read one indexed owner/property page, with no writer or native file read.
     * Match the already admitted binding, root and exact generation inside the
     * same SQLite observation. A continuation reads at most 100 property records
     * including one lookahead; filter Entity types after that bounded scan. */
    /* <site id="native-index.read-addressed-entity-membership" contributes="assertion:VerifiedNativeSavedEdition assertion:ManagedNativeIndexEconomy"/> */
    readEntityMembership(store, { owner, documentRoot, key, token, after, check }) {
      if (closed) return { status: 'unavailable' };
      return store.readNativeCorpus(db => {
        const head = db.prepare('SELECT path,root,generation,profile FROM NativeStandoffSource WHERE document=?').get(owner);
        if (head?.profile !== nativeProjectionProfile || head.path !== key || head.root !== documentRoot)
          return { status: 'unavailable' };
        if ((token !== undefined && head.generation !== token) || untracked || moreRecords || intentUnavailable || isKnownGap(owner, key))
          return { status: 'stale' };
        const observation = { kind: 'saved', token: head.generation };
        if (check) return { status: 'current', observation, coverage: 'complete', references: [] };
        const rows = db.prepare(`SELECT property,isEntityReference, CASE WHEN isEntityReference=1
            THEN original -> '$.value' END AS value
          FROM NativeStandoffProperty WHERE document=? AND property>?
          ORDER BY property LIMIT 100`).all(owner, after ?? '');
        const more = rows.length === 100;
        if (more) rows.pop();
        const references = rows.filter(row => row.isEntityReference).map(row => ({
          property: row.property, value: row.value === null ? undefined : JSON.parse(row.value),
        }));
        const next = more ? { ...observation, after: rows.at(-1).property } : undefined;
        return { status: 'current', observation,
          coverage: references.some(reference => reference.value === undefined) ? 'partial' : 'complete',
          references, next };
      });
    },
    /* <site id="native-index.read-pinned-block" contributes="assertion:VerifiedNativeSavedEdition assertion:ManagedNativeIndexEconomy"/> */
    readBlock(store, ref, annotated, { expectedToken, interval } = {}) {
      const live = [...pending.values()].find(attempt => attempt.owner === ref.owner);
      if (live || untracked || moreRecords || intentUnavailable || [...installing.values()].some(a => a.owner === ref.owner)) {
        const indexed = store.nativeStandoffSource(ref.owner)?.generation;
        return { edition: { status: indexed ? 'stale' : 'unavailable', token: live?.token ?? expectedToken, indexedToken: indexed } };
      }
      return store.readNativeCorpus(db => readIndexedBlock(db, ref, annotated, interval, expectedToken));
    },
    describeCoverage,
    /* <site id="native-index.read-originator" contributes="assertion:CurrentSavedTransclusionEdition"/> */
    readOriginator(store, source, annotated) {
      const coverage = describeCoverage(store);
      return store.readNativeCorpus(db => {
        const status = originatorStatus(db, source);
        if (status !== 'current') return { coverage, status };
        const result = readIndexedBlock(db, { owner: source.owner, id: source.block }, annotated);
        return result.block ? { coverage, status, token: result.edition.token, block: result.block }
          : { coverage, status: 'unavailable' };
      });
    },
    discover(store, query) {
      const coverage = describeCoverage(store);
      return store.readNativeCorpus(db => {
        const select = `SELECT r.placement,h.path,h.document,h.generation,h.revision
          FROM NativeRelation r JOIN NativeStandoffSource h USING(document) WHERE r.sourceScope IS NOT NULL`;
        const rows = query.kind === 'inbound' ? db.prepare(select + ' AND r.sourceScope=? AND r.sourceOwner=? AND r.sourceBlock=?')
          .all(query.source.scope, query.source.owner, query.source.block)
          : query.kind === 'outgoing' ? db.prepare(select + ' AND r.document=?').all(query.owner) : db.prepare(select).all();
        const subject = query.kind === 'inbound' ? { status: originatorStatus(db, query.source) }
          : query.kind === 'outgoing' ? (() => {
            const head = db.prepare('SELECT path FROM NativeStandoffSource WHERE document=? AND profile=?').get(query.owner, nativeProjectionProfile);
            return { status: isKnownGap(query.owner, head?.path) ? 'stale' : head ? 'current' : 'unobserved' };
          })() : undefined;
        const matches = [];
        for (const row of rows) {
          const placement = JSON.parse(row.placement);
          const receiving = { status: isKnownGap(row.document, row.path) ? 'stale' : 'current',
            token: row.generation, revision: row.revision };
          const originator = { status: originatorStatus(db, placement.source) };
          if (query.kind !== 'unresolved' || receiving.status !== 'current' || originator.status !== 'current')
            matches.push({ ...placement, receiving, originator });
        }
        return { coverage, subject, matches };
      });
    },
    /** Current scoped saved-linked demand, admitted by the Cabinet reader. */
    async readLinkedText(store, query, admit) {
      if(query.kind==='search'&&!query.after)offerLinkedBackfill(store);
      return linkedQuery(store,query,admit);
    },
    /** Last saved-search interest can retire derivative-only preparation. */
    releaseLinkedInterest() {
      if(linkedInterested?.())return;
      clearTimeout(linkedBackfillTimer);linkedBackfillTimer=undefined;
      linkedBackfillAbort?.abort();
    },
    isKnownGap,
    refuseKnownDerivationBindingConflict,
    close() {
      closed = true;
      cancelled.abort();
      clearTimeout(retry);
      clearTimeout(linkedBackfillTimer);
      pending.clear();
      scheduler.release(workerKey);
    },
  };
}
