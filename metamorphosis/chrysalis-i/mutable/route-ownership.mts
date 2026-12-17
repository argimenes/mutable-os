/** Authorise canonical routes for one resource service. The host authenticates the
 * instance lifetime, the Workspace owns durable membership, and each reservation object
 * exclusively owns one in-flight or live acquisition generation in its Cabinet.
 *
 * Glossary
 * [Retirement disposition](../../ontology/glossary.md#concept-retirement-disposition) — private membership intent for one release.
 * [Application](../../ontology/glossary.md#concept-application) — participant whose instance retains a route.
 * [Lease](../../ontology/glossary.md#term-lease) — revocable use of the Document behind that route.
 */
import type { ApplicationGrant } from '@metamorphosis/chrysalis-i1/desktop';
import type { Resource, WorkspaceRoute } from '@metamorphosis/chrysalis-i1/application';
import type { GrantVerifier, PreparedCabinet, ResourceService } from './resource-contracts.mts';

/** A private caller chooses what should happen to canonical membership on release.
 * RetainMembership relinquishes only occupation. RemoveMembership asks for removal;
 * only a current claim may forward that request to the Workspace writer, which may throw. */
/* <site id="route.retirement-disposition" represents="concept:RetirementDisposition"/> */
type RetirementDisposition = 'RetainMembership' | 'RemoveMembership';

/** Construct a coordinator without granting any client access. bindHost may install
 * one verifier once. Foreign hosts and caller-created lookalikes have no authority. */
/* <site id="route.ownership" implements="concept:RouteOwnership"/> */
export function createRouteOwnership() {
  /* <site id="route.verifier" represents="concept:GrantVerifier"/> */
  let verify: GrantVerifier | undefined;
  // Current generation for each occupied canonical route, isolated by Cabinet activation.
  /* <site id="route.occupied" represents="concept:CurrentReservationAssignment"/> */
  const occupied = new WeakMap<PreparedCabinet, Map<string, symbol>>();
  // Routes created or restored by this exact grant. Retirement expires the object key.
  /* <site id="route.admitted" represents="concept:GrantScopedMembership"/> */
  const admitted = new WeakMap<ApplicationGrant, Set<string>>();
  /* <site id="route.bind-host" implements="concept:VerifierInstallation"/> */
  function bindHost(next: GrantVerifier) {
    if (verify && verify !== next) throw Error('Resource service is bound to another host');
    verify = next;
  }
  /** Refuse fabricated, foreign and retired bearers before looking up a route. */
  /* <site id="route.authenticate" contributes="concept:LiveGrantAdmission"/> */
  function authenticate(grant: ApplicationGrant) {
    const identity = verify?.(grant);
    if (!identity || identity.signal.aborted)
      throw Error('Resource acquisition requires a live Application grant');
    return identity;
  }
  /** Check whether this exact host generation may address a bound route. The
   * canonical route must agree with the host's assignment or this grant's
   * admitted membership. Occupation and file verification belong to acquisition. */
  function isBoundRouteAdmittedToGrant(
    route: WorkspaceRoute | undefined,
    owner: ReturnType<typeof authenticate>,
    membership: ReadonlySet<string> | undefined,
  ): route is WorkspaceRoute & { key: string } {
    return !!route?.key &&
      route.definition === owner.definition &&
      (!route.instanceId || route.instanceId === owner.id) &&
      (owner.routes.has(route.id) || membership?.has(route.id) === true);
  }

  /** Read one exact bound route under the current grant, without reserving it. */
  function readAdmittedBoundRoute(grant: ApplicationGrant, cabinet: PreparedCabinet, id: string) {
    const owner = authenticate(grant);
    const route = cabinet.workspace.getResourceRoute(id);
    if (isBoundRouteAdmittedToGrant(route, owner, admitted.get(grant))) return route;
  }

  /** Read detached bound routes the exact live grant can address in the
   * selected Cabinet. Resolves only assigned or admitted IDs and makes no
   * reservations, file reads or changes to Workspace membership. */
  /* <site id="route.read-admitted-bound-routes" contributes="assertion:AgentAccessScopedDocumentDiscovery"/> */
  function readAdmittedBoundRoutes(grant: ApplicationGrant, cabinet: PreparedCabinet | undefined) {
    const owner = authenticate(grant);
    const membership = admitted.get(grant);
    const routes: Array<WorkspaceRoute & { key: string }> = [];
    if (!cabinet) return routes;
    for (const id of new Set([...owner.routes.ids(), ...(membership ?? [])])) {
      const route = cabinet.workspace.getResourceRoute(id);
      if (isBoundRouteAdmittedToGrant(route, owner, membership)) routes.push(route);
    }
    return routes;
  }

  /** Reserve a named reference before the first asynchronous read. A new binding receives
   * an identity only after its Document Save is acknowledged. Failure relinquishes the
   * reservation. A later generation is protected by identity comparison on every release. */
  /* <site id="route.reserve" contributes="concept:ResourceAcquisition assertion:ReserveBeforeIO"/> */
  function reserve(grant: ApplicationGrant, cabinet: PreparedCabinet | undefined, id?: string, negotiation?: AbortSignal) {
    const owner = authenticate(grant);
    const pending = negotiation ? AbortSignal.any([owner.signal, negotiation]) : owner.signal;
    pending.throwIfAborted();
    // First Save can admit a route after delivery. It then follows the live
    // Application and lease, while an unfinished negotiation may own neither.
    let acquiring = true;
    const occupiedInRoot = cabinet
      ? (occupied.get(cabinet) ?? new Map<string, symbol>())
      : undefined;
    /* <site id="route.install-occupation-map" contributes="concept:CurrentReservationAssignment"/> */
    if (cabinet) occupied.set(cabinet, occupiedInRoot!);
    /* <site id="route.token" represents="concept:AcquisitionGeneration"/> */
    const token = Symbol();
    let record: WorkspaceRoute | undefined;
    let routeId = id;
    if (id) {
      record = cabinet?.workspace.getResourceRoute(id);
      /* <site id="route.restore-admission" contributes="concept:CanonicalRouteOwnership"/> */
      if (!isBoundRouteAdmittedToGrant(record, owner, admitted.get(grant)))
        throw Error('Workspace route does not belong to this Application grant');
      /* <site id="route.reserve-existing" contributes="concept:ExclusiveRouteReservation assertion:ReserveBeforeIO"/> */
      if (occupiedInRoot!.has(id)) throw Error('Workspace route already acquired');
      occupiedInRoot!.set(id, token);
    }
    /* <site id="route.pending-abort" contributes="assertion:PendingAbortRetention"/> */
    const abortPending = () => release('RetainMembership');
    pending.addEventListener('abort', abortPending, { once: true });
    /** Admit the resolved resource only while the reserved membership still matches. */
    /* <site id="route.commit" implements="concept:ResourceAdmission"/> */
    function commit(lease: Resource) {
      authenticate(grant);
      if (acquiring) pending.throwIfAborted();
      if (!cabinet) throw Error('Resource route requires a Cabinet');
      if (record) {
        const current = cabinet.workspace.getResourceRoute(record.id);
        /* <site id="route.commit-restored" contributes="assertion:RestoreRevalidation"/> */
        if (
          occupiedInRoot?.get(record.id) !== token ||
          !current ||
          current.definition !== record.definition ||
          current.instanceId !== record.instanceId ||
          current.key !== record.key ||
          current.document.owner !== record.document.owner ||
          current.document.id !== record.document.id
        )
          throw Error('Workspace route changed during acquisition');
        /* <site id="route.document-identity" contributes="concept:DocumentIdentityContinuity assertion:RestoreRevalidation"/> */
        if (record.document.owner !== lease.root.owner || record.document.id !== lease.root.id)
          throw Error('The restored filename now identifies another Document');
        /* <site id="route.claim-legacy" contributes="concept:LegacyRouteClaim"/> */
        if (record.legacy) cabinet.workspace.claimLegacyRoute(record.id, owner);
        cabinet.workspace.admitRestoredResourceRoute(record.id, owner, lease);
      } else if (!routeId) {
        /* <site id="route.commit-new" contributes="concept:DurableRouteCreation assertion:FirstSaveAdmission"/> */
        routeId = cabinet.workspace.addResourceRoute(owner, lease);
        occupiedInRoot!.set(routeId, token);
      }
      /* <site id="route.remember-admission" contributes="concept:GrantScopedMembership"/> */
      const membership = admitted.get(grant) ?? new Set<string>();
      membership.add(routeId!);
      admitted.set(grant, membership);
    }
    /** Release this acquisition's claim. A stale caller can detach its own listener.
     * A current caller relinquishes occupation even if the Workspace writer throws.
     * Forget the grant's admission only after an actual removal returns successfully. */
    /* <site id="route.release" implements="concept:AcquisitionRetirement"/> */
    function release(disposition: RetirementDisposition) {
      pending.removeEventListener('abort', abortPending);
      /* <site id="route.release-generation-guard" checks="assertion:StaleReleaseIsolation" contributes="assertion:CurrentReleaseCleanup"/> */
      if (!routeId || occupiedInRoot?.get(routeId) !== token) return;
      try {
        /* <site id="route.remove-membership" contributes="assertion:CurrentReleaseCleanup assertion:ReleasePolarity"/> */
        if (disposition === 'RemoveMembership' && cabinet!.workspace.getResourceRoute(routeId)) {
          cabinet!.workspace.removeResourceRoute(routeId, owner);
          admitted.get(grant)?.delete(routeId);
        }
      } finally {
        /* <site id="route.relinquish-token" contributes="assertion:CurrentReleaseCleanup"/> */
        occupiedInRoot.delete(routeId);
      }
    }
    return {
      owner,
      /** Recheck this exact negotiation through the last asynchronous read. */
      pending,
      record,
      get id() {
        return routeId;
      },
      commit,
      release,
      /* <site id="route.mark-live" contributes="assertion:InstallLiveCleanup"/> */
      markLive() {
        acquiring = false;
        pending.removeEventListener('abort', abortPending);
      },
    };
  }
  /** Remove one deliberately abandoned membership. The caller must own its live grant
   * and have no acquisition in flight. Historical ownerless routes require host admission. */
  /* <site id="route.abandon-one" implements="concept:ParticipantAbandonment" contributes="assertion:AbandonmentDistinction"/> */
  function abandonRoute(grant: ApplicationGrant, cabinet: PreparedCabinet, routeId: string) {
    const owner = authenticate(grant);
    const route = cabinet.workspace.getResourceRoute(routeId);
    if (
      !route ||
      route.definition !== owner.definition ||
      (route.instanceId && route.instanceId !== owner.id) ||
      (!owner.routes.has(routeId) && !admitted.get(grant)?.has(routeId))
    )
      throw Error('Workspace route does not belong to this Application grant');
    /* <site id="route.abandon-vacancy" checks="assertion:AbandonmentDistinction"/> */
    if (occupied.get(cabinet)?.has(routeId)) throw Error('Workspace route already acquired');
    if (!route.instanceId) cabinet.workspace.claimLegacyRoute(routeId, owner);
    cabinet.workspace.removeResourceRoute(routeId, owner);
    /* <site id="route.abandon-forget" contributes="concept:GrantScopedMembership"/> */
    admitted.get(grant)?.delete(routeId);
  }
  /** Forget only the memberships of this admitted close. The trusted host supplies
   * the original restoration list, even for a dormant instance. A live grant also covers
   * routes acquired later. A reused instance name alone never authorises removal. */
  /* <site id="route.abandon-host" implements="concept:HostAbandonment" contributes="assertion:AbandonmentDistinction assertion:WorkspaceRemovalOrder"/> */
  function abandonRoutes(
    cabinet: PreparedCabinet,
    owner: Parameters<ResourceService['abandonRoutes']>[0],
    restoredRoutes: readonly string[],
  ) {
    const ids = new Set(restoredRoutes);
    if (owner.grant) {
      const generation = authenticate(owner.grant);
      if (generation.id !== owner.id || generation.definition !== owner.definition)
        throw Error('Retirement grant belongs to a different Application');
      for (const route of admitted.get(owner.grant) ?? []) ids.add(route);
    }
    for (const id of ids) {
      const route = cabinet.workspace.getResourceRoute(id);
      if (
        !route ||
        route.definition !== owner.definition ||
        (route.instanceId && route.instanceId !== owner.id)
      )
        continue;
      if (!route.instanceId) cabinet.workspace.claimLegacyRoute(id, owner);
      cabinet.workspace.removeResourceRoute(id, owner);
    }
  }
  return { bindHost, reserve, readAdmittedBoundRoute, readAdmittedBoundRoutes, abandonRoute, abandonRoutes };
}
