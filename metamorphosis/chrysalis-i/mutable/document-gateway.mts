/** Acquire Document sessions through the installed resource provider. The resolver
 * and existing writer own identity, bindings, persistence and eligibility.
 * Glossary
 * [Lease](../../ontology/glossary.md#term-lease) — one participant's access to a potentially shared Document writer.
 * [Cabinet](../../ontology/glossary.md#concept-cabinet) — active scope of relative filenames.
 */
import { readQualification } from '../media/entity-qualification.mjs';
import type { ApplicationContext, ApplicationDefinition, AuthorityManagedService, ServiceBorrow } from '@metamorphosis/chrysalis-i1/desktop';
import type { ParticipantResources, ResourceClient, ResourceAcquisition, DocumentMembershipRequest, DocumentMembershipCursor, DocumentMembershipPage } from './resource-contracts.mts';

import type { KnowledgeInspection, KnowledgeReader, KnowledgeTarget } from './knowledge-contracts.mts';
import { graphRead } from './graph-gateway.mjs';
import { entityReferenceKey, isLocalEntityGuid, qualifyEntityReference } from '../media/knowledge-reference.mjs';
import type { Resource } from '@metamorphosis/chrysalis-i1/application';
import { entityTypes } from '../extensions/edition-mentions.mjs';

export const documentAccess = 'mutable/document-access@1';

/** Qualify only the native local Entity reference convention explicitly
 * admitted for this Cabinet. No bare GUID or foreign Cabinet is inferred. */
export function qualifyLiveEntityTarget(value: unknown, cabinet: string, legacyBound: boolean): KnowledgeTarget | undefined {
  const target = qualifyEntityReference(value, legacyBound ? cabinet : undefined);
  return target && target.cabinet === cabinet && isLocalEntityGuid(target.id) ? { ...target } : undefined;
}

/** Project the authored Entity membership of an already-admitted occurrence.
 * The caller checks its publication before and after this synchronous demand.
 * Visit each registered reference header once, deduplicate exact local IDs and
 * return detached evidence. The originating lease owns the native read. */
/* <site id="scry.observe-live-membership" contributes="assertion:QualifiedKnowledgeReferenceContinuity assertion:DocumentReferentialIndependence"/> */
export function observeLiveEntityMembership(lease: Resource, cabinet: string, legacyBound = false) {
  const targets = new Map<string, KnowledgeTarget>();
  let inspected = 0;
  let unsupported = 0;
  for (const type of entityTypes) {
    for (const header of lease.semantics.headers(type)) {
      inspected++;
      const {nomination} = readQualification(header);
      if (nomination==='UNDECIDED') continue;
      if (nomination==='INVALID') { unsupported++; continue; }
      const qualified = qualifyLiveEntityTarget(header.value, cabinet, legacyBound);
      if (!qualified) {
        unsupported++;
        continue;
      }
      targets.set(entityReferenceKey(qualified)!, { ...qualified });
    }
  }
  return { targets: [...targets.values()], inspected, unsupported };
}

/** Expose the independently replaceable participant contract under the host's
 * original grant. Explicitly delivered clients retain their established lease. */
export function createDocumentGateway(resources: ParticipantResources):
  ApplicationDefinition & { readonly authorityAdapter: AuthorityManagedService } {
  /* <site id="service.negotiate-document-lease" contributes="assertion:DocumentNegotiationAndLeaseIndependence assertion:GatewayResponsibilityEconomy assertion:DocumentGatewaySharedAcquisition assertion:ServiceUniversalLifetimeEnforcement"/> */
  function borrowDocuments({ grant, signal }: ServiceBorrow): ParticipantResources {
    // Delivered clients carry the existing writer authority. The holder can
    // still save or participate in a dirty-close decision during replacement.
    const delivered = new WeakSet<ResourceClient>();
    function requireDeliveredClient(client: ResourceClient) {
      if (!delivered.has(client) || !resources.isClient(client)) throw Error('Document client unavailable to this borrower');
    }
    /** Deliver a read only while this negotiation is still eligible. */
    async function deliver<T>(operation: Promise<T>): Promise<T> {
      try { return await operation; }
      finally { signal.throwIfAborted(); }
    }
    /** Retire a successful native lease that never reached its intended holder. */
    async function acquireForBorrower(options: ResourceAcquisition): Promise<ResourceClient> {
      const negotiation = options.negotiation ? AbortSignal.any([signal, options.negotiation]) : signal;
      negotiation.throwIfAborted();
      if (options.grant !== grant) throw Error('Document acquisition belongs to a different Application');
      let client;
      try { client = await resources.acquire({ ...options, negotiation }); }
      catch (error) { negotiation.throwIfAborted(); throw error; }
      if (negotiation.aborted) {
        client.release(true);
        negotiation.throwIfAborted();
      }
      delivered.add(client);
      return client;
    }
    const describeDocumentRoutes = resources.describeDocumentRoutes?.bind(resources);
    return {
      get media() {
        signal.throwIfAborted();
        return resources.media;
      },
      acquire: acquireForBorrower,
      // Keep older providers replaceable when they cannot describe eligible routes.
      ...(describeDocumentRoutes && {
        /* <site id="service.describe-admitted-document-routes" contributes="assertion:AgentAccessScopedDocumentDiscovery"/> */
        describeDocumentRoutes(requester) {
          signal.throwIfAborted();
          if (requester !== grant) throw Error('Document discovery belongs to a different Application');
          const descriptions = describeDocumentRoutes(grant);
          signal.throwIfAborted();
          return descriptions;
        },
      }),
      ...(resources.readDocumentMembership && {
        readDocumentMembership(requester, request, lifetime, check) {
          signal.throwIfAborted();
          if (requester !== grant) throw Error('Document association belongs to another Application');
          return deliver(resources.readDocumentMembership!(grant, request, AbortSignal.any([signal, lifetime]), check));
        },
      }),
      async borrowBlockSource(receiver, source, lifetime) {
        requireDeliveredClient(receiver);
        const scope = AbortSignal.any([signal, lifetime]);
        scope.throwIfAborted();
        if (!resources.borrowBlockSource) throw Error('Document source reading unavailable');
        return resources.borrowBlockSource(receiver, source, scope);
      },
      connectBlockEcho(request) {
        requireDeliveredClient(request.source);
        requireDeliveredClient(request.receiver);
        const lifetime = AbortSignal.any([signal, request.lifetime]);
        lifetime.throwIfAborted();
        if (!resources.connectBlockEcho) throw Error('Resident Echo unavailable');
        return resources.connectBlockEcho({ ...request, lifetime });
      },
      abandonRoute(owner, route) {
        signal.throwIfAborted();
        if (owner !== grant) throw Error('Document route belongs to a different Application');
        resources.abandonRoute(grant, route);
      },
      isClient(value): value is ResourceClient {
        return !signal.aborted && resources.isClient(value);
      },
      // These receipts concern already admitted clients. In particular, a
      // provider withdrawal cannot bypass the existing last-writer dirty guard.
      wouldDiscard(client, closing) {
        requireDeliveredClient(client);
        return resources.wouldDiscard(client, closing);
      },
      // Busy is a native guard/diagnostic, including for already admitted clients.
      get busy() { return resources.busy; },
      async save(client) {
        requireDeliveredClient(client);
        return resources.save(client);
      },
      async saveAs(client, key, lifetime) {
        signal.throwIfAborted();
        requireDeliveredClient(client);
        return resources.saveAs(client, key, lifetime ? AbortSignal.any([signal, lifetime]) : signal);
      },
      async adopt(client, key, chooseAsset) {
        signal.throwIfAborted();
        requireDeliveredClient(client);
        return deliver(resources.adopt(client, key, chooseAsset, signal));
      },
      list(key) {
        signal.throwIfAborted();
        return deliver(resources.list(key));
      },
      get current() { return signal.aborted ? undefined : resources.current; },
      transport: {
        call(op, body) {
          signal.throwIfAborted();
          return deliver(resources.transport.call(op, body));
        },
      },
    };
  }
  const authorityAdapter = Object.freeze({
    definition: 'mutable/document-gateway@1',
    capability: documentAccess,
    authority: 'ResourceService',
    factory: borrowDocuments,
  });
  return {
    key: authorityAdapter.definition,
    authorityAdapter,
    title: 'Document Gateway',
    resident: { provides: [documentAccess] },
    start: () => ({ services: new Map([[documentAccess, borrowDocuments]]) }),
  };
}

/** Retrieve the versioned Document participant contract for one Application. */
export function requireDocumentGateway(context: ApplicationContext): ParticipantResources {
  const resources = context.service(documentAccess) as ParticipantResources | undefined;
  if (!resources) throw Error('Document Gateway unavailable');
  return resources;
}

export type DocumentAssociationPage =
  | Exclude<DocumentMembershipPage, { status: 'current' }>
  | (Omit<Extract<DocumentMembershipPage, { status: 'current' }>, 'next'> & {
      /** Current source cursor qualified by the caller's exact route and Document. */
      next?: { route: string; document: DocumentMembershipRequest['document']; position: DocumentMembershipCursor };
      /** Distinct qualified Graph targets in page order. */ targets: readonly KnowledgeTarget[];
      /** Independently observed Graph outcomes at the corresponding target positions. */
      fields: readonly KnowledgeInspection[];
    });

/** Read Entity metadata for one eligible Document membership page. The calling
 * Instrument separately borrows its Graph ticket and Document route. Returned
 * membership is fenced again after Graph work, even if every field resolved. */
export async function readAssociatedEntities(
  context: ApplicationContext, request: DocumentMembershipRequest, lifetime: AbortSignal = context.signal,
): Promise<DocumentAssociationPage> {
  const scope = new AbortController();
  const signal = AbortSignal.any([context.signal, lifetime, scope.signal]);
  signal.throwIfAborted();
  try {
    const reader = context.service(graphRead, signal) as KnowledgeReader | undefined;
    const documents = requireDocumentGateway(context);
    if (!reader?.referenceCabinet || !reader.resolveReferences || !documents.readDocumentMembership)
      return { status: 'unavailable' as const };
    // Capture the request before ticket admission can yield to mutable caller state.
    const captured = structuredClone(request);
    let cabinet;
    try { cabinet = await reader.referenceCabinet(signal); }
    catch (error) {
      signal.throwIfAborted();
      if (!error || typeof error !== 'object' || !('code' in error) || error.code !== 'unavailable') throw error;
      return { status: 'unavailable' };
    }
    const page = await documents.readDocumentMembership(context.grant, captured, signal);
    if (page.status !== 'current') return page;
    const distinct = new Map<string, KnowledgeTarget>();
    let coverage = page.coverage;
    for (const { value } of page.references) {
      const target = qualifyEntityReference(value, cabinet);
      if (!target) { coverage = 'partial'; continue; }
      const key = entityReferenceKey(target, cabinet);
      if (key !== undefined) distinct.set(key, target);
    }
    const targets = [...distinct.values()];
    let fields: readonly KnowledgeInspection[] = [];
    if (targets.length) {
      try { fields = await reader.resolveReferences(targets, signal, { evidence: 'observed' }); }
      catch (error) {
        signal.throwIfAborted();
        if (!error || typeof error !== 'object' || !('code' in error) ||
            (error.code !== 'unavailable' && error.code !== 'changed')) throw error;
        fields = targets.map(() => ({ status: 'unavailable' }));
      }
      const checked = await documents.readDocumentMembership(context.grant, captured, signal, page.observation);
      if (checked.status !== 'current') return checked;
    }
    signal.throwIfAborted();
    const next: { route: string; document: typeof captured.document; position: DocumentMembershipCursor } | undefined =
      page.next && { route: captured.route, document: captured.document, position: page.next };
    return { ...page, coverage, next, targets, fields };
  } finally {
    scope.abort();
  }
}
