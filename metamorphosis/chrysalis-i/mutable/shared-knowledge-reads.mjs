/** Graph Gateway-owned in-flight work. Each request gets a private result and
 * withdrawal; only the last withdrawal ends the worker's interest in the backend.
 * Glossary
 * [Continuous Cabinet activation](../../ontology/glossary.md#concept-continuous-cabinet-activation) — exact interval included in retrieval eligibility.
 */
export function createSharedKnowledgeReads(lifetime) {
  // Entries exist only while a worker can serve another eligible request.
  const pending = new Map();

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
      const started = worker;
      pending.set(key, started);
      started.result = Promise.resolve().then(() => {
        controller.signal.throwIfAborted();
        return retrieve(controller.signal);
      }).finally(() => {
        if (pending.get(key) === started) pending.delete(key);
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
      if (--joined.readers === 0 && pending.get(key) === joined) retire(key, joined);
    });
  }

  /** Abandon affected work on the authoritative, ordered commit notice. A new
   * request may start immediately, even while the old server request winds down. */
  function invalidate(matches, reason) {
    for (const [key, worker] of pending)
      if (matches(worker.descriptor)) retire(key, worker, reason);
  }

  lifetime.addEventListener('abort', () => invalidate(() => true, lifetime.reason), { once: true });
  return { read, invalidate };
}
