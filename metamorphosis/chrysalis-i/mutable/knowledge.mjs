/** Session-local knowledge provider shared by independent applications. Queries
 * return detached records asynchronously. Durable source IDs survive rename and
 * soft deletion. Newly created IDs are marked session-only at the mutation boundary.
 *
 * Glossary
 * [Registration](../../ontology/glossary.md#term-registration) — one independently withdrawn reader interest.
 * [Commit](../../ontology/glossary.md#term-commit) — installation of a record in the session table.
 * [Provider](../../ontology/glossary.md#term-provider) — replaceable source for queries.
 */
import fixture from './knowledge-fixture.json' with { type: 'json' };
const kinds = ['entities', 'relationships', 'claims'];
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

/** Construct a provider for one Desktop lifetime. Query callers receive detached rows.
 * Tests can supply a delayed transport; rejected requests publish no partial records.
 * @param {Record<import('./knowledge-contracts.mts').RecordFamily, readonly import('./knowledge-contracts.mts').KnowledgeRecord[]>} seed
 * @param {(signal?:AbortSignal)=>Promise<void>} wait
 * @returns {import('./knowledge-contracts.mts').KnowledgeService} */
export function createKnowledgeService(seed = fixture, wait = () => Promise.resolve()) {
  const tables = new Map(
    kinds.map((kind) => [
      kind,
      new Map(seed[kind].map((record) => [record.id, structuredClone(record)])),
    ]),
  );
  // Each enrolled closure is unique, even when the same callback and owner recur.
  // Only successful writes visit this provider's registrations. Queries and editing never do.
  const registrations = new Set();
  async function check(signal) {
    signal?.throwIfAborted();
    await wait(signal);
    signal?.throwIfAborted();
  }
  const reader = {
    async resolve(ids, signal) {
      await check(signal);
      return new Map([...ids].map((id) => [id, structuredClone(tables.get('entities').get(id))]));
    },
    async search(
      kind,
      { term = '', deleted = false, sort = 'name', offset = 0, limit = 30 } = {},
      signal,
    ) {
      await check(signal);
      const q = term.trim().toLocaleLowerCase();
      const rows = [...tables.get(kind).values()].filter(
        (r) =>
          !!r.deleted === deleted &&
          [r.name, r.type, r.id, ...(r.aliases ?? [])].some((s) =>
            String(s ?? '')
              .toLocaleLowerCase()
              .includes(q),
          ),
      );
      rows.sort(
        (a, b) =>
          String(a[sort] ?? '').localeCompare(String(b[sort] ?? '')) || a.id.localeCompare(b.id),
      );
      return { total: rows.length, rows: structuredClone(rows.slice(offset, offset + limit)) };
    },
    /* <site id="knowledge.observe-commit" implements="concept:ObserveKnowledgeCommit" contributes="assertion:KnowledgeObserverEligibility"/> */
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
      function deliverRecordCommit(kind, id) {
        if (lifetime?.aborted) return;
        try {
          const result = changed({ kind, id });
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
  };
  return {
    reader,
    write(kind, patch) {
      const table = tables.get(kind);
      if (!table) throw Error('Unknown record family');
      const old = patch.id ? table.get(patch.id) : undefined;
      if (patch.id && !old) throw Error('Record unavailable');
      const r = {
        ...old,
        ...structuredClone(patch),
        id: old?.id ?? 'session:' + crypto.randomUUID(),
        temporary: old?.temporary ?? !old,
      };
      if (!r.name?.trim()) throw Error('A name is required');
      if (
        kind === 'relationships' &&
        ![r.subject, r.object].every((id) => tables.get('entities').has(id))
      )
        throw Error('Choose known entity endpoints');
      if (kind === 'claims' && !Array.isArray(r.qualifiers ?? []))
        throw Error('Expected a list of qualifiers');
      // Prepare this write's detached acknowledgement before installation. A reader
      // can legally make a nested write to the same ID before the outer call returns.
      const receipt = structuredClone(r);
      /* <site id="knowledge.install-record" implements="concept:KnowledgeRecordWrite" contributes="assertion:KnowledgeWriteOutcome"/> */
      table.set(r.id, r);
      /* <site id="knowledge.publish-commit" contributes="assertion:KnowledgeWriteOutcome assertion:KnowledgeObserverEligibility"/> */
      for (const deliver of [...registrations]) {
        if (registrations.has(deliver)) deliver(kind, r.id);
      }
      return receipt;
    },
  };
}
