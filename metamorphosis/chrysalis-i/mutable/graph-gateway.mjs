/** Resident broker for one Desktop's canonical Knowledge transport. Every port
 * pins its Cabinet activation. Shared workers own their own read acquisitions.
 * SQLite continues to admit mutations and publish established commit notices.
 * Glossary
 * [Knowledge](../../ontology/glossary.md#concept-entity) — canonical records addressed by a Cabinet and family.
 * [Continuous Cabinet activation](../../ontology/glossary.md#concept-continuous-cabinet-activation) — one selectable root interval.
 */
import { defineServiceCapability } from '@metamorphosis/chrysalis-i1/desktop';
import { createCabinetKnowledgeAccess, knowledgeReferenceBatchLimit } from './persistent-knowledge.mjs';
import { createEntityObservations } from './entity-observations.mjs';
import { isCabinetKnowledgeTarget, isLocalEntityGuid } from '@metamorphosis/chrysalis-i1/knowledge/identity';
import { createSharedEntityReferences, createSharedKnowledgeReads } from './shared-knowledge-reads.mjs';

export const graphGatewayKey = 'mutable/graph-gateway@1';
export const graphRead = 'mutable/knowledge-reader@1';
export const graphReconcile = 'mutable/reference-reconciler@1';
export const graphWrite = 'mutable/entity-writer@1';
export const graphCreateEntity = 'mutable/entity-creator@1';
export const graphRelationshipWrite = 'mutable/relationship-writer@1';
const relationshipWriter = defineServiceCapability(graphRelationshipWrite, value => typeof value?.write === 'function');
export const graphClaimWrite = 'mutable/claim-writer@1';
export const graphInquiryRead = 'mutable/inquiry-reader@1';
export const graphInquiryWrite = 'mutable/inquiry-writer@1';
const inquiryReader = defineServiceCapability(graphInquiryRead, value => typeof value?.read === 'function');
const inquiryWriter = defineServiceCapability(graphInquiryWrite, value => typeof value?.write === 'function');
export const graphStandoffWrite = 'mutable/standoff-writer@1';
const acceptsReader = value => typeof value?.resolve === 'function' && typeof value?.observe === 'function';
const graphReader = defineServiceCapability(graphRead, acceptsReader);
const graphReconciler = defineServiceCapability(graphReconcile, value =>
  acceptsReader(value) && typeof value?.confirmReference === 'function');
const graphWriter = defineServiceCapability(graphWrite, value =>
  acceptsReader(value?.reader) && typeof value.entityWriter?.write === 'function');
const entityCreator = defineServiceCapability(graphCreateEntity, value => typeof value?.create === 'function');
const claimWriter = defineServiceCapability(graphClaimWrite, value => typeof value?.commitClaim === 'function');
const standoffWriter = defineServiceCapability(graphStandoffWrite, value =>
  typeof value?.write === 'function' && typeof value?.refresh === 'function');

/** Register independently callable roles around the existing Cabinet bridge.
 * Participation is optional for reads and consulted synchronously for writes. */
export function createGraphGateway(transport, current, participationFrom, allowMutation = () => false) {
  return {
    key: graphGatewayKey,
    title: 'Graph Gateway',
    resident: { provides: [graphRead, graphReconcile, graphWrite, graphCreateEntity, graphClaimWrite, graphRelationshipWrite, graphStandoffWrite, graphInquiryRead, graphInquiryWrite] },
    start(context) {
      const lifetime = AbortSignal.any([context.signal, transport.signal]);
      const shared = createSharedKnowledgeReads(lifetime);
      // Monotone consent observation identity within this gateway lifetime.
      // Each explicit zero/one-key fence must start its own owner request even
      // when an equivalent earlier request is still being delivered.
      let consentObservation = 0;
      const acquire = createCabinetKnowledgeAccess(transport, current, () => participationFrom(context), {
        lifetime, beforeNotice: invalidateAffectedReads, readEntityObservations: readEligibleEntityFields,
        onReadUnavailable: activation => withdrawEntityObservations(activation.signal),
      });
      // Each exact interval gets a key independent of its reusable server root.
      const activations = new WeakMap();
      let nextActivation = 0;
      // Tickets are lazy and shared only by live borrowers of one role within
      // one Cabinet activation. No isolated request can revoke a peer's ticket.
      const cohorts = new WeakMap();
      /** Activation-keyed retained observations and the last known commit sequence.
       * Sequence is a notice boundary, independent of row revisions or age. */
      const observations = new WeakMap();
      const observedActivations = new WeakSet();

      /** Retire this generation. An outstanding read can detect that it
       * started against different continuity even if it held no settled hits. */
      function withdrawEntityObservations(signal) {
        observations.get(signal)?.fields.clear();
        observations.delete(signal);
      }

      /** Use actual ticket admission before consulting observations. The
       * canonical reference endpoint offers equivalent field coverage to the
       * admitted standard reader, reconciler and writer cohorts. Hold the
       * demanded revisions through the caller's outer delivery, even if the
       * reusable field entry is evicted while an authority response waits. */
      /* <site id="graph.read-eligible-entity-observations" contributes="assertion:GatewayKnowledgeCacheCoherence assertion:GraphGenerationScopedReadCoherence assertion:KnownSupersessionAtAdmissionAndDelivery"/> */
      async function readEligibleEntityFields({ activation, grant, ids, interest, evidence, readGaps, keepDeliveryFence }) {
        interest.throwIfAborted();
        let state = observations.get(activation.signal);
        if (!state || state.fields.cabinet !== grant.cabinet) {
          state?.fields.clear();
          const fields = createEntityObservations(grant.cabinet);
          if (!observedActivations.has(activation.signal)) {
            const scope = AbortSignal.any([activation.signal, lifetime]);
            scope.addEventListener('abort', () => withdrawEntityObservations(activation.signal), { once: true });
            observedActivations.add(activation.signal);
          }
          state = { fields, sequence: grant.noticeSequence };
          observations.set(activation.signal, state);
        } else if (grant.noticeSequence > state.sequence) {
          // This newly admitted ticket saw commits beyond our observation boundary.
          state.fields.clear();
          state.sequence = grant.noticeSequence;
          shared.invalidate(read => read.root === activation.root, changedDuringRead());
        }

        interest.throwIfAborted();
        const demanded = state.fields.holdDemandedRevisions(ids);
        const releaseDemand = () => {
          interest.removeEventListener('abort', releaseDemand);
          demanded.release();
        };
        interest.addEventListener('abort', releaseDemand, { once: true });
        keepDeliveryFence?.({
          /** The qualified outcomes have crossed the persistent reader's await
           * and mapping. Check again immediately before outward delivery. */
          check(outcomes) {
            interest.throwIfAborted();
            if (observations.get(activation.signal) !== state ||
                outcomes.some(({ record }) => record && demanded.supersedes(record.id, record)))
              throw changedDuringRead();
          },
          release: releaseDemand,
        });
        const request = new AbortController();
        const scope = AbortSignal.any([interest, request.signal]);
        const release = shared.guardAssembly({ root: activation.root, family: 'entities', ids: new Set(ids.map(id => id.toLowerCase())) },
          reason => request.abort(reason));
        try {
          const hits = new Map();
          const gaps = [];
          for (const id of ids) {
            const hit = evidence === 'observed' ? state.fields.use(id) : undefined;
            if (hit) hits.set(id, hit);
            else gaps.push(id);
          }
          const rows = gaps.length ? await readGaps(gaps, scope) : new Map();
          scope.throwIfAborted();
          if (observations.get(activation.signal) !== state || [...hits].some(([id, hit]) => !state.fields.stillObserved(id, hit)))
            throw changedDuringRead();
          for (const [id, record] of hits)
            if (demanded.supersedes(id, record.record)) throw changedDuringRead();
          for (const [id, record] of rows)
            if (demanded.supersedes(id, record)) throw changedDuringRead();
          for (const [id, record] of rows) state.fields.admit(id, record);
          return new Map(ids.map(id => [id, hits.has(id) ? structuredClone(hits.get(id).record) : rows.get(id)]));
        } finally {
          release();
          request.abort();
          if (!keepDeliveryFence) releaseDemand();
        }
      }

      function changedDuringRead() {
        return Object.assign(Error('Knowledge changed during retrieval. Retry the request.'), { code: 'changed' });
      }

      function joinReadCohort(activation, interval, role, scope) {
        let roles = cohorts.get(activation.signal);
        if (!roles) cohorts.set(activation.signal, roles = new Map());
        let cohort = roles.get(role);
        if (!cohort) {
          const controller = new AbortController();
          const owner = AbortSignal.any([lifetime, activation.signal, controller.signal]);
          const referenceBatches = createSharedEntityReferences(shared,
            { root: activation.root, interval, role }, knowledgeReferenceBatchLimit);
          const port = acquire(owner, role, referenceBatches);
          cohort = { controller, reader: port.reader ?? port, borrowers: 0 };
          roles.set(role, cohort);
        }
        const joined = cohort;
        joined.borrowers++;
        scope.addEventListener('abort', () => {
          if (--joined.borrowers !== 0) return;
          roles.delete(role);
          joined.controller.abort();
        }, { once: true });
        return joined.reader;
      }

      /** Refuse stale results before readers react to the accepted notice. */
      /* <site id="service.invalidate-knowledge-reads" contributes="assertion:GraphGenerationScopedReadCoherence assertion:GatewayKnowledgeCacheCoherence assertion:SemanticEventOutcomeCoherence"/> */
      function invalidateAffectedReads(event, activation) {
        const id = String(event.id).toLowerCase();
        const state = observations.get(activation.signal);
        if (state) {
          if (event.sequence > state.sequence + 1) {
            state.fields.clear();
            shared.invalidate(read => read.root === event.root, changedDuringRead());
          }
          state.sequence = Math.max(state.sequence, event.sequence);
          if (event.kind === 'entities') state.fields.invalidate(id);
        }
        shared.invalidate(read => read.root === event.root &&
          (
            (read.family === event.kind && (!read.ids || read.ids.has(id))) ||
            (event.kind === 'entities' && read.includesEntityEndpoints)
          ),
        changedDuringRead());
      }

      /** Build a guarded role. The calling Application's acquisition stays
       * independent of any coalesced request, including its observer and writer. */
      /* <site id="graph.admit-mutation-role" contributes="assertion:GatewayParticipationAuthority assertion:VerticalArchitecturalRealisationTrace"/> */
      function borrowGraph({ grant, signal }, role) {
        if (role !== 'reader' && role !== 'inquiry-reader' && !allowMutation(grant, role)) throw Error('Knowledge mutation role refused');
        const activation = current();
        const scope = activation ? AbortSignal.any([signal, activation.signal]) : signal;
        // The producing bridge keeps its existing writer ticket and ledger. The
        // authenticated creator never receives that writer or any of its aliases.
        if (role === 'entity-creator') {
          const { entityWriter } = acquire(scope, 'writer');
          return Object.freeze({
            identify: entityWriter.identify,
            captureOrigin: entityWriter.captureOrigin,
            /** Require absence and the same durable Cabinet before dispatching one
             * immutable operation through the existing participation checks. */
            async create({ cabinet, id, expected, operationId, origin, name, description, zeroObservation }, admission) {
              if (expected !== null) throw Error('Entity creation requires expected absence');
              if (!origin) throw Error('Originating writer participation unavailable');
              if (cabinet !== await entityWriter.identify()) throw Error('Creation belongs to a different Cabinet');
              // The source's admission still applies before handing the operation
              // to EntityWriter. Result delivery belongs to the acquiring Application.
              admission?.throwIfAborted();
              scope.throwIfAborted();
              return entityWriter.write('entities', { id, name, ...(description !== undefined && { description }) },
                { expected: null, operationId, origin, ...(zeroObservation !== undefined && { zeroObservation }) });
            },
          });
        }
        const direct = acquire(scope, role);
        if (['claim-writer', 'relationship-writer', 'standoff-writer', 'inquiry-reader', 'inquiry-writer'].includes(role)) return Object.freeze(direct);
        if (!activation) return direct.reader
          ? Object.freeze({ ...direct, reader: Object.freeze({ ...direct.reader, lifetime: scope }) })
          : Object.freeze({ ...direct, lifetime: scope });
        let interval = activations.get(activation.signal);
        if (interval === undefined) {
          interval = ++nextActivation;
          activations.set(activation.signal, interval);
        }
        const reader = direct.reader ?? direct;
        let sharedReader;
        const cohortReader = () => sharedReader ??= joinReadCohort(activation, interval, role, scope);
        const exactTarget = (target, family) => typeof target === 'string' ? target :
          isCabinetKnowledgeTarget(target, family) ? [target.cabinet, target.family, target.id] : null;
        const affectedIds = targets => new Set(targets.map(target =>
          String(typeof target === 'string' ? target : target?.id).toLowerCase()));
        /* <site id="service.share-eligible-knowledge-read" contributes="assertion:GraphGenerationScopedReadCoherence assertion:GatewayKnowledgeReadCoalescence"/> */
        function readShared(descriptor, request) {
          const { method, family, ids, args, keyArgs } = descriptor;
          const interest = request ? AbortSignal.any([scope, request]) : scope;
          const key = JSON.stringify([activation.root, interval, role, method, family, keyArgs]);
          interest.throwIfAborted();
          const sharedReader = cohortReader();
          // Claim and Relationship inspection embeds Entity endpoint names and
          // revisions. Until those endpoint IDs are known, an Entity commit
          // invalidates outstanding composite inspections in this Cabinet.
          const includesEntityEndpoints = method === 'inspect' && family !== 'entities';
          return shared.read(key, interest, { root: activation.root, family, ids, includesEntityEndpoints }, worker => {
            activation.signal.throwIfAborted();
            return sharedReader[method](...args(worker));
          });
        }
        const reads = Object.freeze({
          ...reader,
          lifetime: scope,
          async resolve(ids, request) {
            const keys = [...ids];
            return readShared({
              method: 'resolve', family: 'entities', ids: affectedIds(keys),
              args: worker => [keys, worker], keyArgs: keys,
            }, request);
          },
          /** Fence the caller's whole result, including ticket and result assembly. */
          async resolveReferences(targets, request, options) {
            const controller = new AbortController();
            const interest = AbortSignal.any(request ? [scope, request, controller.signal] : [scope, controller.signal]);
            interest.throwIfAborted();
            const requested = Array.from(targets, target =>
              isCabinetKnowledgeTarget(target, 'entities') ? { ...target } :
                typeof target === 'string' ? target : undefined);
            const ids = affectedIds(requested.filter(target =>
              isLocalEntityGuid(target) || isCabinetKnowledgeTarget(target, 'entities')));
            const release = shared.guardAssembly({ root: activation.root, family: 'entities', ids },
              reason => controller.abort(reason));
            /** Comparison interest installed after ticket admission and exact qualification. */
            let deliveryFence;
            try {
              const records = await cohortReader().resolveReferences(requested, interest, options,
                fence => { deliveryFence = fence; });
              interest.throwIfAborted();
              deliveryFence?.check(records);
              return records;
            } finally {
              deliveryFence?.release();
              release();
              controller.abort();
            }
          },
          /** Deliver a current page for the requested family. A mutation can
           * change search membership or order even when its ID was absent from
           * the captured page. Invalidate these pending pages by family. */
          async search(family, query, request) {
            const canonical = query?.canonical;
            if ((canonical?.rankOnly || canonical?.consistency !== undefined) &&
                (!Array.isArray(canonical.members) || canonical.members.length > 100))
              throw Error('Expected one bounded canonical member partition');
            if (canonical?.consent !== undefined && (canonical.consent !== true || family !== 'entities' ||
                !canonical.rankOnly || !Array.isArray(canonical.members) || canonical.members.length > 1))
              throw Error('Consent observation requires at most one exact member');
            if (canonical?.reassess !== undefined && (canonical.reassess !== true || canonical.consent !== true || canonical.members?.length !== 1))
              throw Error('Reassessment requires explicit singleton consent');
            const page = structuredClone(query);
            return readShared({
              method: 'search', family, args: worker => [family, page, worker],
              keyArgs: page?.canonical?.consent ? [page, ++consentObservation] : page,
              // A bounded exact-member partition cannot gain unrelated Entity keys.
              ids: family === 'entities' && (page?.canonical?.rankOnly || page?.canonical?.consistency !== undefined) &&
                Array.isArray(page.canonical.members) ? affectedIds(page.canonical.members) : undefined,
            }, request);
          },
          inquireClaims(query, request) {
            const page = structuredClone(query);
            return readShared({
              method: 'inquireClaims', family: 'claims', args: worker => [page, worker], keyArgs: page,
            }, request);
          },
          /** Share matching exact inspections within one activation. A CARDex
           * saved-source page is a distinct read from the same record alone. */
          async inspect(family, target, request, source, savedSourcePage) {
            const key = typeof target === 'string' ? target : structuredClone(target);
            return readShared({
              method: 'inspect', family, ids: source ? undefined : affectedIds([key]),
              args: worker => [family, key, worker, source, savedSourcePage],
              keyArgs: [exactTarget(key, family), source, savedSourcePage],
            }, request);
          },
        });
        if (role === 'writer') return Object.freeze({ ...direct, reader: reads });
        return reads;
      }

      // A Cabinet and its connection narrow each checked acquisition. A
      // capability captured without a Cabinet keeps its unavailable read role.
      const scopes = new WeakMap();
      const scope = { authorize: () => {
        const selected = current();
        if (!selected) return transport.signal;
        let lifetime = scopes.get(selected.signal);
        if (!lifetime) {
          lifetime = AbortSignal.any([transport.signal, selected.signal]);
          scopes.set(selected.signal, lifetime);
        }
        return lifetime;
      } };
      return { services: new Map([
        graphReader.provide(borrow => borrowGraph(borrow, 'reader'), scope),
        graphReconciler.provide(borrow => borrowGraph(borrow, 'reconciler'), scope),
        graphWriter.provide(borrow => borrowGraph(borrow, 'writer'), scope),
        entityCreator.provide(borrow => borrowGraph(borrow, 'entity-creator'), scope),
        claimWriter.provide(borrow => borrowGraph(borrow, 'claim-writer'), scope),
        relationshipWriter.provide(borrow => borrowGraph(borrow, 'relationship-writer'), scope),
        standoffWriter.provide(borrow => borrowGraph(borrow, 'standoff-writer'), scope),
        inquiryReader.provide(borrow => borrowGraph(borrow, 'inquiry-reader'), scope),
        inquiryWriter.provide(borrow => borrowGraph(borrow, 'inquiry-writer'), scope),
      ]) };
    },
  };
}
