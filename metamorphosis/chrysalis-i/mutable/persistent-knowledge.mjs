/** Composition-owned bridge between authenticated Applications and the local
 * Cabinet server. Capabilities pin a continuous activation and expire on grant,
 * source lifetime or connection retirement. No records are cached here.
 *
 * Glossary
 * [Continuous Cabinet activation](../../ontology/glossary.md#concept-continuous-cabinet-activation) — interval owning a remote root and its tickets.
 * [Registration](../../ontology/glossary.md#term-registration) — independently revocable interest in future commits.
 */
import { createKnowledgeObservation } from './knowledge-observation.mjs';

export function createCabinetKnowledgeAccess(transport, current) {
  const notices = createKnowledgeObservation();
  const stop = transport.observeKnowledge(event => {
    if (event.root === current()?.id) notices.publish(event);
  });
  transport.signal.addEventListener('abort', stop, { once: true });

  /** Construct role-specific ports for an already authenticated Application or
   * host-owned headless lifetime. The ticket is acquired lazily and released
   * on retirement even if acquisition has yet to acknowledge. */
  /* <site id="persistence.acquire-knowledge" contributes="assertion:CabinetKnowledgeActivation assertion:PersistentKnowledgeObservation assertion:PersistentKnowledgeExtensionEconomy"/> */
  return function acquireKnowledge(lifetime, role) {
    const cabinet = current();
    let acquisition;
    const eligible = () => !!cabinet && cabinet === current() &&
      !lifetime.aborted && !transport.signal.aborted;
    function check() {
      if (!eligible()) throw Object.assign(Error('Cabinet Knowledge unavailable. Open a Cabinet with an active grant.'), { code: 'unavailable' });
    }
    const release = ({ ticket }) => transport.call('knowledge-release', { root: cabinet.id, ticket }).catch(() => {});
    async function invoke(op, request, signal) {
      check();
      signal?.throwIfAborted();
      acquisition ??= transport.call('knowledge-acquire', { root: cabinet.id, role }).then(value => {
        if (!eligible() && !lifetime.aborted) void release(value);
        return value;
      }, error => {
        acquisition = undefined;
        throw error;
      });
      const { ticket } = await acquisition;
      check();
      signal?.throwIfAborted();
      const result = await transport.call(op, { root: cabinet.id, ticket, ...request });
      // A committed operation can acknowledge after acquisition retirement.
      // Only the outgoing owner receives the receipt, and it cannot republish.
      if (op !== 'knowledge-write') check();
      signal?.throwIfAborted();
      return result;
    }
    lifetime.addEventListener('abort', () => {
      if (acquisition) void acquisition.then(release, () => {});
    }, { once: true });

    const reader = {
      async resolve(ids, signal) {
        const result = new Map([...ids].map(id => [id, undefined]));
        const keys = [...result.keys()];
        for (let i = 0; i < keys.length; i += 100) {
          const rows = await invoke('knowledge-resolve', { ids: keys.slice(i, i + 100) }, signal);
          for (const record of rows) result.set(record.id, record);
        }
        return result;
      },
      async search(kind, query, signal) {
        if (kind !== 'entities') throw Error('This Knowledge capability offers Entity discovery');
        return invoke('knowledge-search', { query }, signal);
      },
      observe(changed, signal) {
        if (!eligible()) return () => {};
        const owner = AbortSignal.any([lifetime, transport.signal, ...(signal ? [signal] : [])]);
        return notices.observe(({ kind, id, root }) => {
          if (eligible() && root === cabinet.id) return changed({ kind, id });
        }, owner);
      },
    };
    if (role === 'reader') return reader;
    return {
      reader, mode: 'persistent',
      write(kind, patch, condition) {
        if (kind !== 'entities') throw Error('This Knowledge capability offers Entity editing');
        const { id, ...fields } = patch;
        return invoke('knowledge-write', {
          change: { id, fields, operationId: condition.operationId, expected: condition.expected },
        });
      },
    };
  };
}
