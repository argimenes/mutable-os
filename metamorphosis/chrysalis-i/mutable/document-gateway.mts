/** Acquire Document sessions through the installed resource provider. The resolver
 * and existing writer own identity, bindings, persistence and eligibility.
 * Glossary
 * [Lease](../../ontology/glossary.md#term-lease) — one participant's access to a potentially shared Document writer.
 * [Cabinet](../../ontology/glossary.md#concept-cabinet) — active scope of relative filenames.
 */
import type { ApplicationContext, ApplicationDefinition, ServiceBorrow } from '@metamorphosis/chrysalis-i1/desktop';
import type { ParticipantResources, ResourceClient } from './resource-contracts.mts';

export const documentAccess = 'mutable/document-access@1';

/** Expose the independently replaceable participant contract under the host's
 * original grant. Explicitly delivered clients retain their established lease. */
export function createDocumentGateway(resources: ParticipantResources): ApplicationDefinition {
  /* <site id="service.negotiate-document-lease" contributes="assertion:GatewayResponsibilityEconomy assertion:DocumentGatewaySharedAcquisition"/> */
  function borrowDocuments({ grant, signal }: ServiceBorrow): ParticipantResources {
    // Delivered clients carry the existing writer authority. The holder can
    // still save or participate in a dirty-close decision during replacement.
    const delivered = new WeakSet<ResourceClient>();
    function requireDeliveredClient(client: ResourceClient) {
      if (!delivered.has(client) || !resources.isClient(client)) throw Error('Document client unavailable to this borrower');
    }
    return {
      media: resources.media,
      async acquire(options) {
        signal.throwIfAborted();
        if (options.grant !== grant) throw Error('Document acquisition belongs to a different Application');
        const client = await resources.acquire(options);
        if (signal.aborted) {
          // An acquisition which never crossed this boundary has no new consumer.
          // Retain any canonical route needed by the existing Workspace.
          client.release(true);
          signal.throwIfAborted();
        }
        delivered.add(client);
        return client;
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
      get busy() { return resources.busy; },
      async save(client) {
        requireDeliveredClient(client);
        return resources.save(client);
      },
      async adopt(client, key, chooseAsset) {
        signal.throwIfAborted();
        requireDeliveredClient(client);
        return resources.adopt(client, key, chooseAsset);
      },
      list(key) {
        signal.throwIfAborted();
        return resources.list(key);
      },
      get current() { return signal.aborted ? undefined : resources.current; },
      transport: {
        call(op, body) {
          signal.throwIfAborted();
          return resources.transport.call(op, body);
        },
      },
    };
  }
  return {
    key: 'mutable/document-gateway@1',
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
