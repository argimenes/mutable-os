/** Graph Gateway-owned in-flight work. Each request gets a private result and
 * withdrawal; only the last withdrawal ends the worker's interest in the backend.
 * Glossary
 * [Continuous Cabinet activation](../../ontology/glossary.md#concept-continuous-cabinet-activation) — exact interval included in retrieval eligibility.
 */
export function createSharedKnowledgeReads(lifetime) {
  // Keep each worker visible to invalidation until the last waiting reader has
  // taken delivery or withdrawn. A settled physical result can still be pending delivery.
  const pending = new Map();
  // A compound result can retain one settled identity while its peers are
  // still pending. These registrations cover that assembly interval.
  const assemblies = new Set();

  /** Remove one worker from eligibility and cancel delivery to its active readers. */
  function retire(key, worker, reason) {
    if (pending.get(key) === worker) pending.delete(key);
    worker.controller.abort(reason);
  }

  /** Join equivalent in-flight work. A worker owns its acquisition independently
   * of the callers and delivers a detached snapshot to each remaining caller. */
  function read(key, scope, descriptor, retrieve) {
    scope.throwIfAborted();
    lifetime.throwIfAborted();
    let worker = pending.get(key);
    if (!worker) {
      const controller = new AbortController();
      worker = { controller, descriptor, readers: 0, result: undefined };
      pending.set(key, worker);
      worker.result = Promise.resolve().then(() => {
        controller.signal.throwIfAborted();
        return retrieve(controller.signal);
      });
    }

    const joined = worker;
    const interest = AbortSignal.any([scope, joined.controller.signal]);
    joined.readers++;
    let cancel;
    return new Promise((resolve, reject) => {
      cancel = () => reject(interest.reason);
      interest.addEventListener('abort', cancel, { once: true });
      void joined.result.then(value => {
        if (interest.aborted) reject(interest.reason);
        else resolve(structuredClone(value));
      }, reject).catch(reject);
    }).finally(() => {
      interest.removeEventListener('abort', cancel);
      /* <site id="service.finish-shared-read-delivery" contributes="assertion:GraphGenerationScopedReadCoherence"/> */
      if (--joined.readers === 0 && pending.get(key) === joined) retire(key, joined);
    });
  }

  /** Keep a compound reader eligible until its entire result can be delivered. */
  function guardAssembly(descriptor, retire) {
    const assembly = { descriptor, retire };
    assemblies.add(assembly);
    return () => assemblies.delete(assembly);
  }

  /** Abandon affected work on the authoritative, ordered commit notice. A new
   * request may start immediately, even while the old server request winds down. */
  function invalidate(matches, reason) {
    for (const [key, worker] of pending)
      if (matches(worker.descriptor)) retire(key, worker, reason);
    for (const assembly of assemblies)
      if (matches(assembly.descriptor)) assembly.retire(reason);
  }

  lifetime.addEventListener('abort', () => invalidate(() => true, lifetime.reason), { once: true });
  return { read, invalidate, guardAssembly };
}

/** Share local Entity reference records by identity inside one eligible role
 * cohort. This queue gathers new identities in the current microtask turn.
 * Further requests can join any in-flight identity after its batch has started. */
export function createSharedEntityReferences(shared, cohort, batchLimit) {
  // Queue entries represent individual Entity retrievals, never whole requests.
  let readyToRead = [];

  /** Read one physical batch while any of its eligible identity workers remain.
   * Its controller is independent of each worker's cancellation. */
  async function readReferenceBatch(entries) {
    const controller = new AbortController();
    const active = entries.filter(entry => !entry.signal.aborted);
    for (const entry of entries)
      if (entry.signal.aborted) entry.reject(entry.signal.reason);
    if (!active.length) return;

    let remaining = active.length;
    const withdraw = () => { if (--remaining === 0) controller.abort(); };
    for (const { signal } of active) signal.addEventListener('abort', withdraw, { once: true });
    try {
      // Every entry in this queue has the same owning transport reader.
      const records = await active[0].retrieve(active.map(entry => entry.id), controller.signal);
      for (const entry of active) {
        if (entry.signal.aborted) entry.reject(entry.signal.reason);
        else entry.resolve(records.get(entry.id));
      }
    } catch (error) {
      for (const entry of active) entry.reject(error);
    } finally {
      for (const { signal } of active) signal.removeEventListener('abort', withdraw);
    }
  }

  function dispatchReferenceBatches() {
    const queue = readyToRead;
    readyToRead = [];
    for (let first = 0; first < queue.length; first += batchLimit)
      void readReferenceBatch(queue.slice(first, first + batchLimit));
  }

  /* <site id="service.share-overlapping-entity-identities" contributes="assertion:GatewayKnowledgeReadCoalescence"/> */
  return async function joinReferenceRead(ids, scope, retrieve) {
    const request = new AbortController();
    const interest = AbortSignal.any([scope, request.signal]);
    interest.throwIfAborted();
    const descriptor = { root: cohort.root, family: 'entities', ids: new Set(ids.map(id => id.toLowerCase())) };
    /* <site id="service.guard-compound-reference-result" contributes="assertion:GatewayKnowledgeCacheCoherence"/> */
    const releaseAssembly = shared.guardAssembly(descriptor, reason => request.abort(reason));
    try {
      const records = await Promise.all(ids.map(id => {
        const descriptor = { root: cohort.root, family: 'entities', ids: new Set([id.toLowerCase()]) };
        const key = JSON.stringify([cohort.root, cohort.interval, cohort.role, 'entity-reference', id]);
        return shared.read(key, interest, descriptor, signal => new Promise((resolve, reject) => {
          if (!readyToRead.length) queueMicrotask(dispatchReferenceBatches);
          readyToRead.push({ id, signal, retrieve, resolve, reject });
        }));
      }));
      interest.throwIfAborted();
      return new Map(ids.map((id, index) => [id, records[index]]));
    } finally {
      releaseAssembly();
      request.abort();
    }
  };
}
