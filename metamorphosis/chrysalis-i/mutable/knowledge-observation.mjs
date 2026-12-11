/** Shared lifetime-scoped delivery for Knowledge providers. The provider owns
 * publication, while each registration owns its callback and optional signal.
 * Glossary. [Lifetime-scoped observation](../../ontology/glossary.md#concept-lifetime-scoped-observation) — recheck eligibility at each callback.
 */
/** Give one Knowledge reader a stop handle it can safely keep after withdrawal.
 * Once used, the handle releases its only link to the registration, including the
 * reader, owner signal and provider. Clear it before cleanup to permit reentry. */
function makeKnowledgeWithdrawal(releaseRegistration) {
  return function withdrawKnowledgeReader() {
    const release = releaseRegistration;
    releaseRegistration = undefined;
    release?.();
  };
}

export function createKnowledgeObservation() {
  const registrations = new Set();
  return {
    observe(changed, lifetime) {
      if (lifetime?.aborted) return () => {};
      /** Release this call's entry and abort listener. A stale stop cannot affect a
       * replacement. An async failure can arrive after voluntary withdrawal. */
      const withdraw = makeKnowledgeWithdrawal(() => {
        registrations.delete(deliverRecordCommit);
        lifetime?.removeEventListener('abort', withdraw);
        // A pending receiver promise may still hold its rejection handler.
        // It needs its own stop handle, but no longer needs the expired reader.
        changed = undefined;
        lifetime = undefined;
      });
      /** Release before reporting. A diagnostic can write reentrantly or itself
       * throw or reject. Its completion has no authority over the installed receipt. */
      async function reportReaderFailure(reason) {
        withdraw();
        try {
          await console.error('Knowledge observer failed', reason);
        } catch {
          // There is no further diagnostic authority at this boundary.
        }
      }
      /** Give the reader its own notice for this historical commit. A synchronous
       * receiver runs on the writer's stack. Observe a returned task's rejection
       * independently, so even an unfinished task cannot delay the write receipt. */
      function deliverRecordCommit(event) {
        if (lifetime?.aborted) return;
        try {
          const result = changed({ ...event });
          if (result && (typeof result === 'object' || typeof result === 'function')) {
            Promise.resolve(result).catch(reportReaderFailure);
          }
        } catch (reason) {
          void reportReaderFailure(reason);
        }
      }
      registrations.add(deliverRecordCommit);
      lifetime?.addEventListener('abort', withdraw, { once: true });
      return withdraw;
    },
    /** Deliver to the current cohort. Retired registrations and failing peers
     * cannot change this publication or any later registration. */
    publish(event) {
      for (const deliver of [...registrations]) {
        if (registrations.has(deliver)) deliver(event);
      }
    },
  };
}
