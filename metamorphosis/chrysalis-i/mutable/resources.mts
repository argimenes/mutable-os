/** Browser-side Cabinet resource service. The selected root owns its resolver and Workspace.
 * Clients acquire independent resource sessions. Selection, verification and publication
 * are independent of client presentation. Only explicit Save captures authored bytes.
 *
 * Glossary
 * [Continuous Cabinet activation](../../ontology/glossary.md#concept-continuous-cabinet-activation) — uninterrupted selection interval used for observation eligibility.
 * [Lifetime-scoped observation](../../ontology/glossary.md#concept-lifetime-scoped-observation) — independently revocable entry to an observer during one client lifetime.
 * [Retirement disposition](../../ontology/glossary.md#concept-retirement-disposition) — private membership intent for one release.
 * [Cabinet](../../ontology/glossary.md#concept-cabinet) — ordinary directory with a verified system marker.
 * [Lease](../../ontology/glossary.md#term-lease) — one client's revocable access to a resident writer.
 */
import { applicationRegistry } from '@metamorphosis/chrysalis-i1/application';
import type { ApplicationSession, Resource } from '@metamorphosis/chrysalis-i1/application';
import { documentAssetReferences } from '@metamorphosis/chrysalis-i1/media';
import type {
  ParticipantResources,
  ResourceClient,
  ResourceAcquisition,
  ResourceRequest,
  DocumentRouteDescription,
  ResolvedModel,
  Draft,
  ResourceService,
  CabinetTransport,
  PreparedCabinet,
  SelectedFile,
} from './resource-contracts.mts';
import { createRouteOwnership } from './route-ownership.mts';
import { createWorkingImages } from './working-images.mts';
import { createCabinetPersistence } from './cabinet-persistence.mts';
import type { BlockBindingAddress } from '@metamorphosis/chrysalis-i1/edition';
import { createAdmissionObservations } from './admission-observation.mts';
export type * from './resource-contracts.mts';
/** Return Cabinet, publication and resource-session capabilities for any registered participant. */
export function createResourceService(
  transport: CabinetTransport,
  media: ResourceService['media'],
): ResourceService {
  const observations = createAdmissionObservations();
  const clients = new Set<ResourceClient>(),
    clientDrafts = new WeakMap<ResourceClient, Draft>();
  // Native Echo offers require both delivered clients to belong to the
  // uninterrupted Cabinet selection, even if a prepared root is reused.
  const clientIntervals = new WeakMap<ResourceClient, object>();
  // New filename bindings have no canonical Workspace reference until the writer acknowledges its first Save.
  const pendingRoutes = new Map<ResourceClient, () => void>();
  const ownership = createRouteOwnership(),
    working = createWorkingImages(transport, media);
  const cabinets = createCabinetPersistence(
    transport,
    media,
    () => {
      /* <site id="resources.admit-pending" contributes="assertion:FirstSaveAdmission"/> */
      for (const ensure of pendingRoutes.values()) ensure();
    },
    observations.clearWithdrawnObservations,
  );
  // Current accepted Save and Adoption operations. Reads, mounts and background queries do not change this count.
  let operations = 0;
  /** Give an existing source client an occurrence-scoped offer and connect its
   * exact receiving binding through the active Workspace. No resource is loaded
   * and no source grant is available from the binding alone. */
  /* <site id="resources.connect-mounted-text-echo" contributes="assertion:MountedResidentTextEcho"/> */
  const connectBlockEcho: NonNullable<ParticipantResources['connectBlockEcho']> =
    ({ receiver, binding, source, target, lifetime }) => {
      const cabinet = cabinets.current, activation = cabinets.knowledgeActivation;
      const scope = cabinet?.blockBindingScope;
      const interval = cabinets.observationInterval;
      if (!cabinet || !activation || !scope || receiver.blockBindingScope !== scope ||
          source.blockBindingScope !== scope || receiver.owner !== source.owner ||
          clientIntervals.get(source) !== interval || clientIntervals.get(receiver) !== interval ||
          !clients.has(source) || !clients.has(receiver) || !source.route || !receiver.route)
        throw Error('The source and receiving clients need current Workspace routes in this Cabinet');
      const signal = AbortSignal.any([lifetime, activation.signal]);
      signal.throwIfAborted();
      const gateway = cabinet.workspace.createTransclusionGateway(cabinet.resolver, { lifetime: signal, cabinetScope: scope });
      const issued = gateway.offerOriginator({ source: { lease: source.lease, route: source.route }, target });
      try {
        const echo = gateway.connectEcho(issued.offer, { receiver: { lease: receiver.lease, route: receiver.route }, binding });
        echo.signal.addEventListener('abort', issued.close, { once: true });
        return echo;
      } catch (error) {
        issued.close();
        throw error;
      }
    };

  /** Borrow an exact source from the existing resolver on explicit demand.
   * Native acquisition verifies its owner and Block at the resident or a known
   * location. The receiving client, Cabinet activation and caller each bound
   * the borrow. Retiring any one releases only this read lease and its callbacks. */
  /* <site id="realignment.borrow-qualified-document-source" contributes="assertion:RealignmentBindingPersistenceContinuity assertion:RealignmentInstrumentScopedDelivery"/> */
  async function borrowBlockSource(receiver: ResourceClient, source: BlockBindingAddress, lifetime: AbortSignal) {
    const cabinet = cabinets.current;
    const activation = cabinets.knowledgeActivation;
    if (!cabinet || !activation || !clients.has(receiver) || receiver.blockBindingScope !== source.scope ||
      receiver.lease.owner === source.owner) throw Error('Source belongs to a different Cabinet or Document scope');
    lifetime.throwIfAborted();
    activation.signal.throwIfAborted();
    const ref = { owner: source.owner, id: source.block };
    const resident = cabinet.resolver.currentResidentLocation(source.owner);
    const hints = resident ? [resident] : [...new Set([
      ...cabinet.workspace.routes.filter(route => route.document.owner === source.owner).map(route => route.key),
      source.hint,
    ].filter((key): key is string => typeof key === 'string'))];
    if (!hints.length) throw Error('Source location unavailable');
    const receivingLifetime = new AbortController();
    const stopReceiver = receiver.lease.onClose(() => receivingLifetime.abort());
    const signal = AbortSignal.any([lifetime, activation.signal, receivingLifetime.signal]);
    let delivered = false;
    try {
      for (const key of hints) {
        try {
          const lease = await cabinet.resolver.openReadOnlyResource(key, ref, signal);
          if (signal.aborted || !clients.has(receiver)) {
            lease.close();
            throw Error('Source request retired');
          }
          const retire = () => lease.close();
          signal.addEventListener('abort', retire, { once: true });
          lease.onClose(() => {
            signal.removeEventListener('abort', retire);
            stopReceiver();
          });
          delivered = true;
          return lease;
        } catch (error) {
          signal.throwIfAborted();
          if (resident || hints.length === 1) throw error;
        }
      }
      throw Error('Exact source unavailable at the admitted locations');
    } finally {
      if (!delivered) stopReceiver();
    }
  }
  async function resolveModel(
    request: ResourceRequest,
    cabinet?: PreparedCabinet,
  ): Promise<ResolvedModel> {
    if (request.duplicate) {
      if (!clients.has(request.duplicate)) throw Error('Resource client expired');
      return { key: request.duplicate.key, draft: clientDrafts.get(request.duplicate) };
    }
    if (request.seed) return working.createTemporaryImage(request.seed);
    if (request.external) {
      const selection = await transport.call('external', { choice: request.external });
      return working.selectedModel({ ...selection, choice: request.external });
    }
    if (!cabinet) throw Error('Open a Cabinet first');
    if (!request.key) throw Error('Expected a Cabinet-relative filename');
    if (request.create) return { key: request.key, create: true };
    if (transport.supportsCheckedDocumentSources) return { key: request.key, offeredNative: true };
    const selection = await transport.call('inspect', { root: cabinet.id, key: request.key });
    return working.selectedModel(selection, request.key, cabinet);
  }

  /** Resolve a fresh Explorer offer to a scoped native lease or a converted
   * working image. The Resolver shares only native admission. A portable
   * selection grant belongs to the initiating filename offer and is released
   * if that offer ends before conversion can take responsibility for it. */
  async function acquireFilenameOffer(
    cabinet: PreparedCabinet,
    key: string,
    lifetime: AbortSignal,
  ): Promise<ResolvedModel & { lease?: Resource }> {
    /** Selection captured for this single caller, until handed to conversion. */
    let selected: SelectedFile | undefined;
    try {
      // Pseudocode: enter the slot first. Route a separate media grant only
      // to its initiator. Other callers can share the verified native result.
      const lease = await cabinet.resolver.openOfferedResource(key, async (fileKey, { observation, signal }) => {
        signal.throwIfAborted();
        // Receive a possible selection grant even after local withdrawal so
        // the same caller can release it. Native slot delivery still checks
        // cancellation and can serve another eligible waiter.
        const reply = await transport.call('read-document-source', {
          root: cabinet.id, key: fileKey, observation, select: true,
        });
        if (reply.kind === 'selection' && 'selection' in reply) {
          if (lifetime.aborted || signal.aborted) {
            await transport.call('release-source', { source: reply.selection.source });
          } else {
            selected = reply.selection;
          }
        }
        signal.throwIfAborted();
        return reply;
      }, lifetime);
      return { key, lease };
    } catch (error) {
      lifetime.throwIfAborted();
      if ((error as { code?: string }).code !== 'selection-required') throw error;
      // A strict route or another Explorer can have won the cold slot. If
      // it found portable media, this borrower needs its own source grant.
      selected ??= await transport.call('inspect', { root: cabinet.id, key });
      lifetime.throwIfAborted();
      const source = selected;
      selected = undefined;
      const model = await working.selectedModel(source, key, cabinet);
      if (!model.draft) throw Error('The selected source changed during acquisition. Open it again.');
      return model;
    } finally {
      if (selected) await transport.call('release-source', { source: selected.source }).catch(console.error);
    }
  }
  /** Allocate a leased resource session for the supplied provider. The caller owns presentation
   * and decides when to release the live client; route retention is independent of mount lifetime. */
  /* <site id="resources.acquire" implements="concept:AcquireClient concept:ResourceAcquisitionOrchestration" contributes="concept:ResourceAcquisition assertion:HeadlessNoManufacturedWindow"/> */
  async function acquire({
    grant,
    request,
    present,
    negotiation,
  }: Parameters<ResourceService['acquire']>[0]): Promise<ResourceClient> {
    /* <site id="resources.reserve-before-open" contributes="assertion:ReserveBeforeIO"/> */
    const cabinet = cabinets.current,
      claim = ownership.reserve(grant, cabinet, request.route, negotiation);
    const { definition, id: owner, signal } = claim.owner;
    // Fresh filename proofs are valid only through their original activation.
    // Admitted routes keep the existing delivery-time observation contract.
    const activation = cabinets.knowledgeActivation;
    let pending = claim.pending;
    let session: ApplicationSession<HTMLElement> | undefined, draft: Draft | undefined;
    /** Native offer's lease until the Application session takes ownership. */
    let offeredLease: Resource | undefined;
    try {
      /* <site id="resources.resolve-model" contributes="concept:ResourceAcquisition"/> */
      let model: ResolvedModel = claim.record
        ? { key: claim.record.key, route: claim.record }
        : await resolveModel(request, cabinet);
      if (model.offeredNative && cabinet && model.key) {
        if (activation) pending = AbortSignal.any([claim.pending, activation.signal]);
        const offered = await acquireFilenameOffer(cabinet, model.key, pending);
        model = offered;
        offeredLease = offered.lease;
      }
      draft = model.draft;
      if (draft) draft.count++;
      pending.throwIfAborted();
      /* <site id="resources.after-model-io" contributes="assertion:RestoreRevalidation"/> */
      if (cabinet !== cabinets.current) throw Error('Cabinet changed');
      const resolver = draft?.resolver ?? cabinet?.resolver,
        key = draft?.key ?? model.key;
      if (!resolver || !key) throw Error('Resource binding unavailable');
      // The resolver shares its writer. Each independent mount factory belongs to
      // this one acquisition and cannot be accidentally reused for another client.
      const sessions = applicationRegistry<HTMLElement>();
      sessions.register(definition, async () => ({
        resource: offeredLease ?? await (model.create
          ? resolver.create(key, { text: model.text, signal: pending })
          : resolver.open(key, { signal: pending })),
        present,
      }));
      /* <site id="resources.open-session" contributes="concept:ResourceAcquisition"/> */
      const opened = await sessions.start(definition, {
        key,
      });
      session = opened;
      offeredLease = undefined;
      pending.throwIfAborted();
      /* <site id="resources.after-session-io" contributes="assertion:RestoreRevalidation"/> */
      if (cabinet !== cabinets.current) throw Error('Cabinet changed');
      const lease = session.resource;
      /* <site id="resources.admit-stored" contributes="assertion:FirstSaveAdmission"/> */
      if (!draft && lease.stored) claim.commit(lease);
      /* <site id="resources.retire-live" contributes="assertion:ReleasePolarity"/> */
      const retireWithOwner = () => client.release(signal.reason !== 'close');
      // Acquisition has completed its existing Cabinet checks. Observation begins with live
      // delivery, even if the same prepared Cabinet was withdrawn and reused during I/O.
      const interval = cabinets.observationInterval;
      const observation = observations.createClientObservation(
        () =>
          clients.has(client) &&
          !signal.aborted &&
          !lease.closed &&
          cabinets.current === cabinet &&
          cabinets.observationInterval === interval,
      );
      /** Both Save and explicit publication finish deferred admission here. A failed commit
       * keeps subscriptions available for an ordinary retry. Once the route exists, new
       * registrations are inert. Only the completed transition reaches deferred dispatch. */
      /* <site id="resources.pending-first-save" implements="concept:RouteAdmissionDelivery" contributes="assertion:FirstSaveAdmission assertion:AdmissionEventBoundary"/> */
      function admitStoredClientRoute() {
        if (!lease.stored) return;
        claim.commit(lease);
        pendingRoutes.delete(client);
        const route = claim.id;
        if (route) observation.scheduleAdmission(route);
      }
      const client: ResourceClient = {
        onRouteAdmitted(observer) {
          return observation.subscribe(observer, !draft && !claim.id);
        },
        owner,
        session,
        lease,
        draft: draft ? Object.freeze({ adoptable: !!draft.source }) : undefined,
        get route() {
          return claim.id;
        },
        key: model.key,
        get blockBindingScope() {
          if (!draft && cabinet && cabinets.current === cabinet && clients.has(client) && !lease.closed)
            return cabinet.blockBindingScope;
        },
        get savedSource() {
          if (!cabinet || !clients.has(client)) return;
          if (draft?.savedSource) return { ...draft.savedSource, activation: cabinet.id };
          if (draft || !model.key) return;
          const token = cabinet.resolver.readAcknowledgedGeneration(model.key, lease.epoch);
          if (token) return { key: model.key, token, activation: cabinet.id };
        },
        name: draft?.name ?? key.split('/').at(-1) ?? key,
        fidelity: draft?.fidelity ?? resolver.readFidelity(key, lease.epoch),
        /* <site id="resources.release-client" implements="concept:ClientRelease"/> */
        release(keepRoute = false) {
          if (!clients.delete(client)) return;
          observation.clearRegistrations();
          signal.removeEventListener('abort', retireWithOwner);
          clientDrafts.delete(client);
          pendingRoutes.delete(client);
          try {
            /* <site id="resources.release-polarity" contributes="assertion:ReleasePolarity"/> */
            claim.release(keepRoute ? 'RetainMembership' : 'RemoveMembership');
          } finally {
            /* <site id="resources.close-session" contributes="assertion:ReleasePolarity"/> */
            opened.close({ discard: true });
            if (draft) {
              draft.count--;
              void working.forgetUnusedDraft(draft).catch(console.error);
            }
          }
        },
      };
      if (!draft && !claim.id) pendingRoutes.set(client, admitStoredClientRoute);
      if (draft) clientDrafts.set(client, draft);
      Object.freeze(client);
      /* <site id="resources.register-client" contributes="assertion:InstallLiveCleanup"/> */
      clients.add(client);
      clientIntervals.set(client, interval);
      /* <site id="resources.install-live-abort" contributes="assertion:InstallLiveCleanup"/> */
      signal.addEventListener('abort', retireWithOwner, { once: true });
      /* <site id="resources.install-lease-close" contributes="assertion:InstallLiveCleanup assertion:ReleasePolarity"/> */
      lease.onClose(() => client.release(true));
      claim.markLive();
      /* <site id="resources.deliver-client" contributes="assertion:InstallLiveCleanup assertion:FirstSaveAdmission"/> */
      return client;
    } catch (error) {
      /* <site id="resources.failed-acquire" contributes="assertion:PendingAbortRetention"/> */
      claim.release('RetainMembership');
      session?.close({ discard: true });
      offeredLease?.close({ discard: true });
      if (draft) {
        draft.count--;
        await working.forgetUnusedDraft(draft);
      }
      throw error;
    }
  }
  /** Detect whether the proposed set of closing instances contains every participating
   * client of a dirty resident. This query occurs only on explicit lifecycle decisions. */
  function wouldDiscard(client: ResourceClient, closing: ReadonlySet<string>) {
    return (
      client.lease.dirty &&
      ![...clients].some(
        (c) =>
          !closing.has(c.owner) &&
          clientDrafts.get(c) === clientDrafts.get(client) &&
          c.key === client.key &&
          c.lease.owner === client.lease.owner,
      )
    );
  }
  async function save(client: ResourceClient) {
    if (!clients.has(client)) throw Error('Resource client expired');
    if (client.draft) throw Error('This Document requires Adoption');
    operations++;
    try {
      /* <site id="resources.save-lease" contributes="assertion:FirstSaveAdmission"/> */
      await client.lease.save();
      /* <site id="resources.save-admit" contributes="assertion:FirstSaveAdmission"/> */
      pendingRoutes.get(client)?.();
    } finally {
      operations--;
    }
  }
  /** Capture the exact client and its Cabinet before publishing a new binding.
   * The client and active Cabinet can cancel preparation. A successful host
   * acknowledgement describes the derivative alone. */
  async function saveAs(client: ResourceClient, key: string, lifetime?: AbortSignal) {
    const activation = cabinets.knowledgeActivation;
    if (!activation || !client.blockBindingScope || !clients.has(client) || client.draft)
      throw Error('Choose a saved native Document in the active Cabinet');
    const leaseLifetime = new AbortController();
    const releaseLeaseObserver = client.lease.onClose(() => leaseLifetime.abort());
    const negotiation = AbortSignal.any([activation.signal, leaseLifetime.signal, ...(lifetime ? [lifetime] : [])]);
    operations++;
    try {
      negotiation.throwIfAborted();
      const from = client.lease.captureForDerivation();
      return await transport.call('save-as', { root: activation.root, key, from }, negotiation);
    } finally {
      releaseLeaseObserver();
      operations--;
    }
  }
  /** Copy an external working image through the active Cabinet's native
   * publication authority. Keep the source lease and captured Cabinet interval
   * eligible through negotiation. The host owns effects after installation. */
  async function adopt(
    client: ResourceClient,
    key: string,
    chooseAsset: (locator: string) => Promise<string>,
    lifetime?: AbortSignal,
  ) {
    lifetime?.throwIfAborted();
    const activation = cabinets.knowledgeActivation;
    if (!activation) throw Error('Open a Cabinet first');
    const draft = clientDrafts.get(client);
    if (!draft?.source) throw Error('Choose an external or converted working copy');
    if (draft.busy) throw Error('Adoption already in progress');
    if ([...clients].some((c) => !c.draft && c.lease.owner === client.lease.owner && c.key !== key))
      throw Error(
        'Close the Cabinet Document with this identity before adopting its working copy.',
      );
    const leaseLifetime = new AbortController();
    const releaseLeaseObserver = client.lease.onClose(() => leaseLifetime.abort());
    const negotiation = AbortSignal.any([activation.signal, leaseLifetime.signal, ...(lifetime ? [lifetime] : [])]);
    draft.busy = true;
    operations++;
    try {
      const bytes = draft.resolver.captureForAdoption(draft.key),
        assets = [];
      for (const locator of documentAssetReferences(JSON.parse(bytes)).local) {
        negotiation.throwIfAborted();
        assets.push([locator, await chooseAsset(locator)]);
      }
      negotiation.throwIfAborted();
      /* <site id="resources.relay-adoption-negotiation" contributes="assertion:DocumentNegotiationAndLeaseIndependence"/> */
      await transport.call('adopt', { root: activation.root, key, bytes, source: draft.source, assets }, negotiation);
      negotiation.throwIfAborted();
    } finally {
      releaseLeaseObserver();
      operations--;
      draft.busy = false;
    }
  }
  const isClient = (value: unknown): value is ResourceClient =>
    clients.has(value as ResourceClient);

  /** Sample the caller's eligible bound routes and matching live clients. Only
   * current Cabinet clients contribute availability, and only rows admitted
   * by route ownership are disclosed. This explicit read never opens a lease
   * or consults a file, Document graph or presentation. */
  /* <site id="resources.describe-document-routes" contributes="assertion:AgentAccessScopedDocumentDiscovery"/> */
  function describeDocumentRoutes(grant: ResourceAcquisition['grant']): readonly DocumentRouteDescription[] {
    const routes = ownership.readAdmittedBoundRoutes(grant, cabinets.current);
    if (!routes.length) return [];
    const interval = cabinets.observationInterval;
    const deliveredByRoute = new Map<string, ResourceClient>();
    for (const client of clients) {
      if (client.route && clientIntervals.get(client) === interval && !client.lease.closed)
        deliveredByRoute.set(client.route, client);
    }
    return routes.map(({ id, definition, key, document }) => {
      const delivered = deliveredByRoute.get(id);
      const live = delivered && delivered.key === key &&
        delivered.lease.root.owner === document.owner && delivered.lease.root.id === document.id;
      return { id, definition, key, document, availability: live ? 'live' : 'unknown' };
    });
  }

  const list = (key = '') => transport.call('list', { root: cabinets.root().id, key });
  // Applications receive a separate object. A narrowed TypeScript type alone would
  // still expose every administrative method to JavaScript consumers.
  const { block, blockProperty, blockPropertyDefaults, annotation } = media.registry;
  const participants: ParticipantResources = Object.freeze({
    media: Object.freeze({
      registry: Object.freeze({ block, blockProperty, blockPropertyDefaults, annotation }),
    }),
    /* <site id="resources.abandon-one" contributes="concept:ParticipantAbandonment"/> */
    abandonRoute(grant: ResourceAcquisition['grant'], routeId: string) {
      ownership.abandonRoute(grant, cabinets.root(), routeId);
    },
    acquire,
    describeDocumentRoutes,
    borrowBlockSource,
    connectBlockEcho,
    isClient,
    wouldDiscard,
    save,
    saveAs,
    adopt,
    list,
    get current() {
      const r = cabinets.current;
      return r ? Object.freeze({ id: r.id, name: r.name }) : undefined;
    },
    get busy() {
      return operations > 0;
    },
    transport: Object.freeze({
      call(op: 'choices' | 'pick' | 'reveal', body?: Record<string, unknown>) {
        if (op !== 'choices' && op !== 'pick' && op !== 'reveal')
          throw Error('Cabinet operation requires administrative authority');
        return transport.call(op, op === 'reveal' ? { root: cabinets.root().id } : op === 'pick' ? { kind: body?.kind } : undefined);
      },
    }) as ParticipantResources['transport'],
  });
  return {
    participants,
    transport,
    media,
    bindHost: ownership.bindHost,
    /* <site id="resources.abandon-host" contributes="concept:HostAbandonment"/> */
    abandonRoutes(owner, restoredRoutes) {
      if (cabinets.current) ownership.abandonRoutes(cabinets.current, owner, restoredRoutes);
    },
    isClient,
    acquire,
    wouldDiscard,
    save,
    saveAs,
    adopt,
    prepare: cabinets.prepare,
    release: cabinets.release,
    saveArrangement: cabinets.saveArrangement,
    get current() {
      return cabinets.current;
    },
    get busy() {
      return operations > 0;
    },
    get knowledgeActivation() { return cabinets.knowledgeActivation; },
    use: cabinets.use,
    list,
  };
}
