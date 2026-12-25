/** Composition-owned bridge between authenticated Applications and the local
 * Cabinet server. Capabilities pin a continuous activation and expire on grant,
 * source lifetime or connection retirement. No records are cached here.
 *
 * Glossary
 * [Continuous Cabinet activation](../../ontology/glossary.md#concept-continuous-cabinet-activation) — interval owning a remote root and its tickets.
 * [Registration](../../ontology/glossary.md#term-registration) — independently revocable interest in future commits.
 */
import { isCabinetKnowledgeTarget, isLocalEntityGuid, qualifyEntityReference } from '@metamorphosis/chrysalis-i1/knowledge/identity';
import { createKnowledgeObservation } from './knowledge-observation.mjs';

/** Maximum distinct Entity identities admitted by one physical reference query. */
export const knowledgeReferenceBatchLimit = 100;

/** Compose authenticated Application acquisitions with the Cabinet and current
 * participation sources. Entity writes and historical confirmation capture participation. */
export function createCabinetKnowledgeAccess(
  transport, current, readParticipation = () => undefined,
  { lifetime = transport.signal, beforeNotice, readEntityObservations, onReadUnavailable } = {},
) {
  const notices = createKnowledgeObservation();
  const linkedNotices = createKnowledgeObservation();
  // The high-water sequence describes the accepted notice stream in this
  // activation. Each subscriber still checks the sequence of its own admission.
  const observedSequence = new WeakMap();
  /* <site id="knowledge.admit-ordered-commit-notice" contributes="assertion:SemanticEventOutcomeCoherence"/> */
  const stop = transport.observeKnowledge(event => {
    const activation = current();
    if(event.kind==='saved-linked-text'){if(activation?.root===event.root&&!activation.signal.aborted)linkedNotices.publish(event);return;}
    if (!activation || activation.root !== event.root || activation.signal.aborted ||
        !Number.isSafeInteger(event.sequence) || event.sequence <= (observedSequence.get(activation.signal) ?? 0)) return;
    observedSequence.set(activation.signal, event.sequence);
    beforeNotice?.(event, activation);
    notices.publish(event);
  });
  if (lifetime.aborted) stop();
  else lifetime.addEventListener('abort', stop, { once: true });

  /** Construct role-specific ports for an already authenticated Application or
   * host-owned headless lifetime. The ticket is acquired lazily and released
   * on retirement even if acquisition has yet to acknowledge. */
  /* <site id="persistence.acquire-knowledge" contributes="assertion:CabinetKnowledgeActivation assertion:PersistentKnowledgeObservation assertion:PersistentKnowledgeExtensionEconomy"/> */
  return function acquireKnowledge(lifetime, role, shareEntityReferences) {
    /* <site id="persistence.pin-knowledge-interval" contributes="assertion:ContinuousKnowledgeCapabilityEligibility"/> */
    const activation = current();
    const owner = AbortSignal.any([lifetime, transport.signal, ...(activation ? [activation.signal] : [])]);
    let acquisition;
    const eligible = () => !!activation && !owner.aborted;
    function check() {
      if (!eligible()) throw Object.assign(Error('Cabinet Knowledge unavailable. Open a Cabinet with an active grant.'), { code: 'unavailable' });
    }
    const release = ({ ticket }) => transport.call('knowledge-release', { root: activation.root, ticket }).catch(() => {});
    async function acquireTicket(signal) {
      check();
      signal?.throwIfAborted();
      acquisition ??= transport.call('knowledge-acquire', { root: activation.root, role }).catch(error => {
        if (eligible()) onReadUnavailable?.(activation);
        acquisition = undefined;
        throw error;
      });
      const grant = await acquisition;
      check();
      signal?.throwIfAborted();
      return grant;
    }
    async function invoke(op, request, signal) {
      const { ticket } = await acquireTicket(signal);
      check();
      signal?.throwIfAborted();
      /* <site id="knowledge.dispatch-pinned-mutation" contributes="assertion:VerticalArchitecturalRealisationTrace"/> */
      const writes = ['knowledge-write', 'knowledge-confirm-reference', 'knowledge-commit-claim', 'knowledge-write-relationship',
        'knowledge-standoff-write', 'knowledge-standoff-refresh', 'knowledge-inquiry-write'].includes(op);
      const readScope = signal ? AbortSignal.any([owner, signal]) : owner;
      let result;
      try {
        result = await transport.call(op, { root: activation.root, ticket, ...request }, writes ? undefined : readScope);
      } catch (error) {
        if (!readScope.aborted && (!writes || error?.code === 'unavailable'))
          onReadUnavailable?.(activation);
        throw error;
      }
      // A committed operation can acknowledge after acquisition retirement.
      // Only the outgoing owner receives the receipt, and it cannot republish.
      if (!writes) check();
      signal?.throwIfAborted();
      return result;
    }
    owner.addEventListener('abort', () => {
      if (acquisition) void acquisition.then(release, () => {});
    }, { once: true });

    /** Retrieve local Entity records through the one admitted ticket. Callers
     * preserve their own request order and distinguish foreign or unknown targets. */
    async function retrieveEntityReferences(cabinet, ids, signal) {
      const records = new Map();
      for (let offset = 0; offset < ids.length; offset += knowledgeReferenceBatchLimit) {
        const rows = await invoke('knowledge-references', {
          cabinet, ids: ids.slice(offset, offset + knowledgeReferenceBatchLimit),
        }, signal);
        for (const row of rows) records.set(row.id, row);
      }
      return records;
    }

    const families = Object.freeze(['entities', 'claims', 'relationships']);
    /* <site id="knowledge.discover-capabilities" contributes="assertion:DiscoverableKnowledgeCapabilities"/> */
    const reader = {
      families,
      ...(role==='reader'&&{savedLinkedText:{
        async search(query, signal) {const {cabinet}=await acquireTicket(signal);return invoke('knowledge-saved-linked-text',{cabinet,query:{kind:'search',...query}},signal);},
        async example(query, signal) {const {cabinet}=await acquireTicket(signal);return invoke('knowledge-saved-linked-text',{cabinet,query:{kind:'example',...query}},signal);},
        async check(observation, signal) {const {cabinet}=await acquireTicket(signal);return invoke('knowledge-saved-linked-text',{cabinet,query:{kind:'check',observation}},signal);},
        observe(changed, signal) {
          const registration=new AbortController();
          const interest=AbortSignal.any([owner,signal,registration.signal]);
          linkedNotices.observe(event=>{if(eligible()&&!interest.aborted&&event.root===activation.root)changed();},interest);
          return ()=>registration.abort();
        },
        async release(interest) {
          if(!acquisition||!eligible())return;
          const {ticket,cabinet}=await acquisition;
          return transport.call('knowledge-saved-linked-text',{root:activation.root,ticket,cabinet,query:{kind:'release',interest}});
        },
      }}),
      async referenceCabinet(signal) { return (await acquireTicket(signal)).cabinet; },
      standoff(query, signal) {
        return acquireTicket(signal).then(({ cabinet }) =>
          invoke('knowledge-standoff-read', { cabinet, query }, signal));
      },
      historicalReferences(binding, lexical, signal) {
        return invoke('knowledge-historical-references', { binding, lexical }, signal);
      },
      /** Report store state without replacing this pinned acquisition. Reopen
       * the owning instrument after a Cabinet change to request a new one. */
      async availability(signal) {
        if (owner.aborted) return { status: 'unavailable', message: 'Reopen the instrument to acquire Knowledge.' };
        if (!activation) return { status: 'no-cabinet' };
        signal?.throwIfAborted();
        try {
          const diagnostic = await transport.call('knowledge-status', { root: activation.root });
          check();
          signal?.throwIfAborted();
          if (diagnostic.status === 'unavailable') onReadUnavailable?.(activation);
          return diagnostic;
        } catch (error) {
          signal?.throwIfAborted();
          if (eligible()) onReadUnavailable?.(activation);
          return { status: 'unavailable', message: error.message };
        }
      },
      /** Resolve authored Entity references in the pinned graph. A Codex UUID
       * names a local Entity. A qualified target keeps its own Cabinet. Physical
       * requests contain at most 100 distinct local identities. The private
       * Gateway callback hands admitted comparison interest to the outward
       * recipient before the mapped typed outcomes cross another await. */
      /* <site id="knowledge.resolve-authored-entity-reference" contributes="assertion:SemanticReferentIdentity assertion:DerivedReferenceDiagnostics"/> */
      async resolveReferences(targets, signal, { evidence = 'current' } = {}, keepDeliveryFence) {
        // Keep each qualified identity stable while admission or a shared
        // worker awaits transport. The caller still owns its input objects.
        const requested = Array.from(targets, target =>
          isCabinetKnowledgeTarget(target, 'entities') ? { ...target } :
            typeof target === 'string' ? target : undefined);
        const needsCabinet = requested.some(target => isLocalEntityGuid(target) || isCabinetKnowledgeTarget(target, 'entities'));
        const grant = needsCabinet ? await acquireTicket(signal) : undefined;
        const cabinet = grant?.cabinet;
        const qualified = requested.map(target => qualifyEntityReference(target, cabinet));
        const ids = [...new Set(qualified.filter(target => target && target.cabinet === cabinet).map(target => target.id))];
        const retrieve = (keys, scope) => retrieveEntityReferences(cabinet, keys, scope);
        const interest = signal ? AbortSignal.any([signal, owner]) : owner;
        const readGaps = (keys, scope) => shareEntityReferences
          ? shareEntityReferences(keys, scope, retrieve) : retrieve(keys, scope);
        const records = !ids.length ? new Map() : readEntityObservations && shareEntityReferences
          ? await readEntityObservations({ activation, grant, ids, interest, evidence, readGaps, keepDeliveryFence })
          : await readGaps(ids, interest);
        interest.throwIfAborted();
        return qualified.map(target => {
          if (!target) return { status: 'unqualified' };
          if (target.cabinet !== cabinet) return { status: 'unavailable' };
          const record = records.get(target.id);
          return record ? { status: record.deleted ? 'retired' : 'resolved', record } : { status: 'missing' };
        });
      },
      /** Read one canonical target or resolve one historical convention. */
      async inspect(kind, target, signal, source, savedSourcePage) {
        if (!families.includes(kind)) throw Error('Unsupported Knowledge family');
        const saved = savedSourcePage === undefined ? {} : { savedSources: true, savedSourcePage };
        if (typeof target === 'string')
          return invoke('knowledge-inspect', { kind, recordId: target, source, ...saved }, signal);
        if (!isCabinetKnowledgeTarget(target, kind)) return { status: 'unqualified' };
        return invoke('knowledge-inspect', { kind, recordId: target.id, cabinet: target.cabinet, source, ...saved }, signal);
      },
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
        if (!families.includes(kind)) throw Error('Unsupported Knowledge family');
        return invoke('knowledge-search', { query, kind }, signal);
      },
      /** Keep the Document response separate from CARDex record summaries. */
      savedDocuments(entity, after, signal) {
        return invoke('knowledge-cardex-read', { query: { kind: 'saved-documents', entity, after } }, signal);
      },
      cardexRead(query, signal) {
        return invoke('knowledge-cardex-read', { query }, signal);
      },
      inquireClaims(query, signal) {
        return invoke('knowledge-inquire-claims', { query }, signal);
      },
      observe(changed, signal) {
        if (!eligible()) return () => {};
        const registration = new AbortController();
        const observation = AbortSignal.any([owner, registration.signal, ...(signal ? [signal] : [])]);
        // The grant returns the last commit sequence at admission. Attach
        // before acknowledgement so an eligible notice can race the response.
        // Delivery checks the registration again when that response arrives.
        const granted = acquireTicket(observation).catch(() => undefined);
        notices.observe(async ({ kind, id, root, target, sequence }) => {
          if (root !== activation.root) return;
          const grant = await granted;
          if (grant && !observation.aborted && eligible() && sequence > grant.noticeSequence)
            return changed(target ? { kind, id, target } : { kind, id });
        }, observation);
        return () => registration.abort();
      },
    };
    if (role === 'reader') return reader;
    if (role === 'relationship-writer') return {
      async identify() { return (await acquireTicket()).cabinet; },
      captureOrigin: readParticipation,
      write(change, origin) {
        return invoke('knowledge-write-relationship', { change, origin: origin ?? readParticipation(), participation: readParticipation() });
      },
    };
    if (role === 'claim-writer') return {
      async identify() { return (await acquireTicket()).cabinet; },
      captureOrigin: readParticipation,
      commitClaim(change, origin) {
        return invoke('knowledge-commit-claim', {
          change, origin: origin ?? readParticipation(), participation: readParticipation(),
        });
      },
    };
    if (role === 'inquiry-reader') return {
      lifetime: owner,
      async read(query, signal) {
        const participation = readParticipation();
        const { cabinet } = await acquireTicket(signal);
        const result = await invoke('knowledge-inquiry-read', { cabinet, query, participation }, signal);
        if (participation !== readParticipation()) throw Error('Inquiry participation retired.');
        return result && { cabinet, ...result };
      },
    };
    if (role === 'inquiry-writer') return {
      lifetime: owner,
      captureOrigin: readParticipation,
      async write(change, origin) {
        const participation = readParticipation();
        const { cabinet } = await acquireTicket();
        const result = await invoke('knowledge-inquiry-write', { cabinet, change, participation, origin: origin ?? participation });
        if (participation !== readParticipation()) throw Error('Inquiry participation retired.');
        return result;
      },
    };
    if (role === 'standoff-writer') return {
      lifetime: owner,
      captureOrigin: readParticipation,
      /** Forward a Standoff request under a fresh ticket when needed. Receipt
       * lookup for a retired receiver cannot admit a new canonical effect. */
      async write(change, origin, receiptOnly = false) {
        const participation = readParticipation();
        const { cabinet } = await acquireTicket();
        return invoke('knowledge-standoff-write', { cabinet, change, participation, origin: origin ?? participation,
          ...(receiptOnly && { receiptOnly: true }) });
      },
      async refresh(markId, binding) {
        const { cabinet } = await acquireTicket();
        return invoke('knowledge-standoff-refresh', { cabinet, markId, binding });
      },
    };
    if (role === 'reconciler') return {
      ...reader,
      captureOrigin: readParticipation,
      confirmReference(binding, change, origin) {
        return invoke('knowledge-confirm-reference', { binding, change, origin, participation: readParticipation() });
      },
    };
    const entityWriter = {
      async identify() { return (await acquireTicket()).cabinet; },
      captureOrigin: readParticipation,
      write(kind, patch, condition) {
        if (kind !== 'entities') throw Error('This Knowledge capability offers Entity editing');
        const { id, ...fields } = patch;
        // Capture before acquiring or awaiting transport. A changed selection
        // cannot provide a substitute Actor for this outgoing request.
        const participation = readParticipation();
        return invoke('knowledge-write', {
          participation, origin: condition.origin ?? participation,
          change: { id, fields, operationId: condition.operationId, expected: condition.expected,
            ...(condition.zeroObservation !== undefined && { zeroObservation: condition.zeroObservation }) },
        });
      },
    };
    return { reader, mode: 'persistent', entityWriter, ...entityWriter };
  };
}
