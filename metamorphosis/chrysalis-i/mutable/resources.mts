/** Browser-side Cabinet resource service. The selected root owns its resolver and Workspace.
 * Clients acquire independent resource sessions. Selection, verification and publication
 * are independent of client presentation. Only explicit Save captures authored bytes.
 *
 * Glossary
 * [Lifetime-scoped observation](../../ontology/glossary.md#concept-lifetime-scoped-observation) — independently revocable entry to an observer during one client lifetime.
 * [Retirement disposition](../../ontology/glossary.md#concept-retirement-disposition) — private membership intent for one release.
 * [Cabinet](../../ontology/glossary.md#concept-cabinet) — ordinary directory with a verified system marker.
 * [Lease](../../ontology/glossary.md#term-lease) — one client's revocable access to a resident writer.
 */
import { applicationRegistry } from '@metamorphosis/chrysalis-i1/application';
import type { ApplicationSession } from '@metamorphosis/chrysalis-i1/application';
import { documentAssetReferences } from '@metamorphosis/chrysalis-i1/media';
import type {
  ParticipantResources,
  ResourceClient,
  ResourceAcquisition,
  ResourceRequest,
  ResolvedModel,
  Draft,
  ResourceService,
  CabinetTransport,
  PreparedCabinet,
} from './resource-contracts.mts';
import { createRouteOwnership } from './route-ownership.mts';
import { createWorkingImages } from './working-images.mts';
import { createCabinetPersistence } from './cabinet-persistence.mts';
export type * from './resource-contracts.mts';
type AdmissionObserver = Parameters<NonNullable<ResourceClient['onRouteAdmitted']>>[0];
// Each map belongs to one client. Duplicate functions receive distinct registration identities.
type AdmissionRegistrations = Map<symbol, AdmissionObserver>;
const cancelInertRegistration = () => {};

/** Register one callback and return a revoker independent of the callback and client.
 * The activation indexes only nonempty maps so withdrawal can clear queued callbacks
 * immediately, including when the same prepared Cabinet is later reactivated. */
function registerAdmissionObserver(
  registrations: AdmissionRegistrations,
  activation: Set<AdmissionRegistrations>,
  observer: AdmissionObserver,
) {
  const token = Symbol();
  registrations.set(token, observer);
  activation.add(registrations);
  return cancelAdmissionRegistration.bind(undefined, registrations, activation, token);
}

/** Drop this registration alone and release an empty client map from the activation index. */
function cancelAdmissionRegistration(
  registrations: AdmissionRegistrations,
  activation: Set<AdmissionRegistrations>,
  token: symbol,
) {
  registrations.delete(token);
  if (!registrations.size) activation.delete(registrations);
}

/** Return Cabinet, publication and resource-session capabilities for any registered participant. */
export function createResourceService(
  transport: CabinetTransport,
  media: ResourceService['media'],
  features: {
    /** Expose lifetime-scoped admission observation on newly issued clients. */ routeAdmissionObservation?: boolean;
  } = {},
): ResourceService {
  const observeAdmission = features.routeAdmissionObservation ?? true;
  // Identity is one uninterrupted Cabinet activation, including re-selection after withdrawal.
  let admissionActivation = new Set<AdmissionRegistrations>();
  /** Invalidate every registration of the withdrawn activation before another Cabinet is visible. */
  function endAdmissionActivation() {
    for (const registrations of admissionActivation) registrations.clear();
    admissionActivation.clear();
    admissionActivation = new Set();
  }
  const clients = new Set<ResourceClient>(),
    clientDrafts = new WeakMap<ResourceClient, Draft>();
  // New filename bindings have no canonical Workspace reference until the writer acknowledges its first Save.
  const pendingRoutes = new Map<ResourceClient, () => void>();
  const ownership = createRouteOwnership(),
    working = createWorkingImages(transport, media);
  const cabinets = createCabinetPersistence(transport, media, () => {
    /* <site id="resources.admit-pending" contributes="assertion:FirstSaveAdmission"/> */
    for (const ensure of pendingRoutes.values()) ensure();
  });
  // Current accepted Save and Adoption operations. Reads, mounts and background queries do not change this count.
  let operations = 0;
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
    const selection = await transport.call('inspect', { root: cabinet.id, key: request.key });
    return working.selectedModel(selection, request.key, cabinet);
  }
  /** Allocate a leased resource session for the supplied provider. The caller owns presentation
   * and decides when to release the live client; route retention is independent of mount lifetime. */
  /* <site id="resources.acquire" implements="concept:AcquireClient" contributes="concept:ResourceAcquisition assertion:HeadlessNoManufacturedWindow"/> */
  async function acquire({
    grant,
    request,
    present,
  }: Parameters<ResourceService['acquire']>[0]): Promise<ResourceClient> {
    /* <site id="resources.reserve-before-open" contributes="assertion:ReserveBeforeIO"/> */
    const cabinet = cabinets.current,
      claim = ownership.reserve(grant, cabinet, request.route);
    const { definition, id: owner, signal } = claim.owner;
    let session: ApplicationSession<HTMLElement> | undefined, draft: Draft | undefined;
    try {
      /* <site id="resources.resolve-model" contributes="concept:ResourceAcquisition"/> */
      const model: ResolvedModel = claim.record
        ? { key: claim.record.key, route: claim.record }
        : await resolveModel(request, cabinet);
      draft = model.draft;
      if (draft) draft.count++;
      signal.throwIfAborted();
      /* <site id="resources.after-model-io" contributes="assertion:RestoreRevalidation"/> */
      if (cabinet !== cabinets.current) throw Error('Cabinet changed');
      const resolver = draft?.resolver ?? cabinet?.resolver,
        key = draft?.key ?? model.key;
      if (!resolver || !key) throw Error('Resource binding unavailable');
      // The resolver shares its writer. Each independent mount factory belongs to
      // this one acquisition and cannot be accidentally reused for another client.
      const sessions = applicationRegistry<HTMLElement>();
      sessions.register(definition, async () => ({
        resource: await (model.create
          ? resolver.create(key, { text: model.text })
          : resolver.open(key)),
        present,
      }));
      /* <site id="resources.open-session" contributes="concept:ResourceAcquisition"/> */
      const opened = await sessions.start(definition, {
        key,
      });
      session = opened;
      signal.throwIfAborted();
      /* <site id="resources.after-session-io" contributes="assertion:RestoreRevalidation"/> */
      if (cabinet !== cabinets.current) throw Error('Cabinet changed');
      const lease = session.resource;
      /* <site id="resources.admit-stored" contributes="assertion:FirstSaveAdmission"/> */
      if (!draft && lease.stored) claim.commit(lease);
      /* <site id="resources.retire-live" contributes="assertion:ReleasePolarity"/> */
      const retireWithOwner = () => client.release(signal.reason !== 'close');
      // Acquisition has completed its existing Cabinet checks. Observation begins with live
      // delivery, even if the same prepared Cabinet was withdrawn and reused during I/O.
      const activation = admissionActivation;
      let registrations: AdmissionRegistrations | undefined;
      /** Release callback references on retirement or delivery completion. */
      function clearAdmissionObservers() {
        if (!registrations) return;
        registrations.clear();
        activation.delete(registrations);
      }
      /** Check the exact service-issued client, grant, lease and uninterrupted Cabinet activation
       * before each external callback. Release during one callback retires later observers. */
      function canObserveAdmission() {
        return (
          clients.has(client) &&
          !signal.aborted &&
          !lease.closed &&
          cabinets.current === cabinet &&
          activation === admissionActivation
        );
      }
      /** Register only within this live client's observation lifetime. Initial routes never replay
       * and session-only drafts can never enter the deferred native admission path. */
      /* <site id="resources.observe-admission" implements="concept:ObserveRouteAdmission" contributes="assertion:AdmissionSubscriptionLifetime"/> */
      function onRouteAdmitted(observer: AdmissionObserver) {
        if (!canObserveAdmission()) throw Error('Resource client expired');
        if (claim.id || draft) return cancelInertRegistration;
        registrations ??= new Map();
        return registerAdmissionObserver(registrations, activation, observer);
      }
      /** Both Save and explicit publication finish deferred admission here. A failed commit
       * keeps subscriptions available for an ordinary retry. Once the route exists, new
       * registrations are inert, so this map contains exactly the still-eligible cohort. */
      /* <site id="resources.pending-first-save" implements="concept:RouteAdmissionDelivery" contributes="assertion:FirstSaveAdmission assertion:AdmissionEventBoundary"/> */
      function admitStoredClientRoute() {
        if (!lease.stored) return;
        claim.commit(lease);
        pendingRoutes.delete(client);
        const route = claim.id;
        const cohort = registrations;
        if (!route || !cohort?.size) return;
        /* <site id="resources.admission-delivery" contributes="concept:RouteAdmissionDelivery assertion:AdmissionDeliveryIsolation"/> */
        queueMicrotask(() => {
          for (const [token, notify] of cohort) {
            if (!canObserveAdmission()) break;
            cohort.delete(token);
            try {
              Promise.resolve(notify(route)).catch((error) =>
                console.error('Route admission observer failed', error),
              );
            } catch (error) {
              console.error('Route admission observer failed', error);
            }
          }
          clearAdmissionObservers();
        });
      }
      const client: ResourceClient = {
        ...(observeAdmission ? { onRouteAdmitted } : {}),
        owner,
        session,
        lease,
        draft: draft ? Object.freeze({ adoptable: !!draft.source }) : undefined,
        get route() {
          return claim.id;
        },
        key: model.key,
        name: draft?.name ?? key.split('/').at(-1) ?? key,
        fidelity: draft?.fidelity ?? cabinet?.fidelity.get(key),
        /* <site id="resources.release-client" implements="concept:ClientRelease"/> */
        release(keepRoute = false) {
          if (!clients.delete(client)) return;
          clearAdmissionObservers();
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
  async function adopt(
    client: ResourceClient,
    key: string,
    chooseAsset: (locator: string) => Promise<string>,
  ) {
    const cabinet = cabinets.root(),
      draft = clientDrafts.get(client);
    if (!draft?.source) throw Error('Choose an external or converted working copy');
    if (draft.busy) throw Error('Adoption already in progress');
    if ([...clients].some((c) => !c.draft && c.lease.owner === client.lease.owner && c.key !== key))
      throw Error(
        'Close the Cabinet Document with this identity before adopting its working copy.',
      );
    draft.busy = true;
    operations++;
    try {
      const bytes = draft.resolver.captureForAdoption(draft.key),
        assets = [];
      for (const locator of documentAssetReferences(JSON.parse(bytes)).local)
        assets.push([locator, await chooseAsset(locator)]);
      if (!clients.has(client) || cabinets.current !== cabinet)
        throw Error('Adoption authority expired');
      await transport.call('adopt', { root: cabinet.id, key, bytes, source: draft.source, assets });
    } finally {
      operations--;
      draft.busy = false;
    }
  }
  const isClient = (value: unknown): value is ResourceClient =>
    clients.has(value as ResourceClient);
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
    isClient,
    wouldDiscard,
    save,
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
        return transport.call(op, op === 'reveal' ? { root: cabinets.root().id } : body);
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
    adopt,
    prepare: cabinets.prepare,
    release(prepared) {
      if (prepared && prepared === cabinets.current) endAdmissionActivation();
      return cabinets.release(prepared);
    },
    saveArrangement: cabinets.saveArrangement,
    get current() {
      return cabinets.current;
    },
    get busy() {
      return operations > 0;
    },
    use(prepared) {
      if (prepared !== cabinets.current) endAdmissionActivation();
      cabinets.use(prepared);
    },
    list,
  };
}
