/** Resident broker for one Desktop's canonical Knowledge transport. Every port
 * pins its Cabinet activation. Shared workers own their own read acquisitions.
 * SQLite continues to admit mutations and publish established commit notices.
 * Glossary
 * [Knowledge](../../ontology/glossary.md#concept-entity) — canonical records addressed by a Cabinet and family.
 * [Continuous Cabinet activation](../../ontology/glossary.md#concept-continuous-cabinet-activation) — one selectable root interval.
 */
import { defineServiceCapability } from '@metamorphosis/chrysalis-i1/desktop';
import { createCabinetKnowledgeAccess, knowledgeReferenceBatchLimit } from './persistent-knowledge.mjs';
import { isCabinetKnowledgeTarget } from '@metamorphosis/chrysalis-i1/knowledge/identity';
import { createSharedEntityReferences, createSharedKnowledgeReads } from './shared-knowledge-reads.mjs';

export const graphGatewayKey = 'mutable/graph-gateway@1';
export const graphRead = 'mutable/knowledge-reader@1';
export const graphReconcile = 'mutable/reference-reconciler@1';
export const graphWrite = 'mutable/entity-writer@1';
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
const claimWriter = defineServiceCapability(graphClaimWrite, value => typeof value?.commitClaim === 'function');
const standoffWriter = defineServiceCapability(graphStandoffWrite, value =>
  typeof value?.write === 'function' && typeof value?.refresh === 'function');

/** Register independently callable roles around the existing Cabinet bridge.
 * Participation is optional for reads and consulted synchronously for writes. */
export function createGraphGateway(transport, current, participationFrom, allowMutation = () => false) {
  return {
    key: graphGatewayKey,
    title: 'Graph Gateway',
    resident: { provides: [graphRead, graphReconcile, graphWrite, graphClaimWrite, graphStandoffWrite, graphInquiryRead, graphInquiryWrite] },
    start(context) {
      const lifetime = AbortSignal.any([context.signal, transport.signal]);
      const shared = createSharedKnowledgeReads(lifetime);
      const acquire = createCabinetKnowledgeAccess(transport, current, () => participationFrom(context), {
        lifetime, beforeNotice: invalidateAffectedReads,
      });
      // Each exact interval gets a key independent of its reusable server root.
      const activations = new WeakMap();
      let nextActivation = 0;
      // Tickets are lazy and shared only by live borrowers of one role within
      // one Cabinet activation. No isolated request can revoke a peer's ticket.
      const cohorts = new WeakMap();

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
      function invalidateAffectedReads(event) {
        const id = String(event.id).toLowerCase();
        shared.invalidate(read => read.root === event.root &&
          (
            (read.family === event.kind && (!read.ids || read.ids.has(id))) ||
            (event.kind === 'entities' && read.includesEntityEndpoints)
          ),
        Object.assign(Error('Knowledge changed during retrieval. Retry the request.'), { code: 'changed' }));
      }

      /** Build a guarded role. The calling Application's acquisition stays
       * independent of any coalesced request, including its observer and writer. */
      /* <site id="graph.admit-mutation-role" contributes="assertion:GatewayParticipationAuthority assertion:VerticalArchitecturalRealisationTrace"/> */
      function borrowGraph({ grant, signal }, role) {
        if (role !== 'reader' && role !== 'inquiry-reader' && !allowMutation(grant, role)) throw Error('Knowledge mutation role refused');
        const activation = current();
        const scope = activation ? AbortSignal.any([signal, activation.signal]) : signal;
        const direct = acquire(scope, role);
        if (['claim-writer', 'standoff-writer', 'inquiry-reader', 'inquiry-writer'].includes(role)) return Object.freeze(direct);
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
          async resolveReferences(targets, request) {
            const interest = request ? AbortSignal.any([scope, request]) : scope;
            interest.throwIfAborted();
            const records = await cohortReader().resolveReferences(targets, interest);
            interest.throwIfAborted();
            return records;
          },
          /** Deliver a current page for the requested family. A mutation can
           * change search membership or order even when its ID was absent from
           * the captured page. Invalidate these pending pages by family. */
          async search(family, query, request) {
            const page = structuredClone(query);
            return readShared({
              method: 'search', family, args: worker => [family, page, worker], keyArgs: page,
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
        claimWriter.provide(borrow => borrowGraph(borrow, 'claim-writer'), scope),
        standoffWriter.provide(borrow => borrowGraph(borrow, 'standoff-writer'), scope),
        inquiryReader.provide(borrow => borrowGraph(borrow, 'inquiry-reader'), scope),
        inquiryWriter.provide(borrow => borrowGraph(borrow, 'inquiry-writer'), scope),
      ]) };
    },
  };
}
