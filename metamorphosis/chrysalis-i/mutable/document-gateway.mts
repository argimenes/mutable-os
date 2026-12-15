/** Acquire Document sessions through the installed resource provider. The resolver
 * and existing writer own identity, bindings, persistence and eligibility.
 * Glossary
 * [Lease](../../ontology/glossary.md#term-lease) — one participant's access to a potentially shared Document writer.
 * [Cabinet](../../ontology/glossary.md#concept-cabinet) — active scope of relative filenames.
 */
import type { ApplicationContext, ApplicationDefinition, AuthorityManagedService, ServiceBorrow } from '@metamorphosis/chrysalis-i1/desktop';
import type { ParticipantResources, ResourceClient, ResourceAcquisition } from './resource-contracts.mts';

export const documentAccess = 'mutable/document-access@1';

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
