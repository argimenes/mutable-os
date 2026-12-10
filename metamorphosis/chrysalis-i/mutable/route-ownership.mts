/** Authorise canonical routes for one resource service. The host authenticates the
 * instance lifetime, the Workspace owns durable membership, and each reservation object
 * exclusively owns one in-flight or live acquisition generation in its Cabinet.
 *
 * Glossary
 * [Application](../../ontology/glossary.md#concept-application) — participant whose instance retains a route.
 * [Lease](../../ontology/glossary.md#term-lease) — revocable use of the Document behind that route.
 */
import type { ApplicationGrant } from '@metamorphosis/chrysalis-i1/desktop';
import type { Resource, WorkspaceRoute } from '@metamorphosis/chrysalis-i1/application';
import type { GrantVerifier, PreparedCabinet, ResourceService } from './resource-contracts.mts';

/** Construct a coordinator without granting any client access. bindHost may install
 * one verifier once. Foreign hosts and caller-created lookalikes have no authority. */
/* <authority id="route.ownership" realises="concept:RouteOwnership" serves="concept:ResourceOwnership" governedBy="concept:ApplicationSovereignty concept:NexusOrientedEngineering" delegatesAuthenticationTo="concept:ApplicationHost" delegatesDurableMembershipTo="concept:Workspace" model="AS-IS" scope="one coordinator instance"/> */
export function createRouteOwnership() {
  /* <binding id="route.verifier" ownedBy="anchor:route.ownership" binds="concept:GrantVerifier" writtenBy="anchor:route.bind-host" readBy="anchor:route.authenticate"/> */
  let verify: GrantVerifier | undefined;
  // Current generation for each occupied canonical route, isolated by Cabinet activation.
  /* <state id="route.occupied" ownedBy="anchor:route.ownership" represents="concept:AcquisitionGeneration" mutatedBy="anchor:route.reserve-existing anchor:route.commit-new anchor:route.release" scope="PreparedCabinet object identity / canonical route ID" claim="Each occupied key maps to one current reservation token."/> */
  const occupied = new WeakMap<PreparedCabinet, Map<string, symbol>>();
  // Routes created or restored by this exact grant. Retirement expires the object key.
  /* <state id="route.admitted" ownedBy="anchor:route.ownership" represents="concept:GrantScopedMembership" writtenBy="anchor:route.remember-admission" mutatedBy="anchor:route.remove-membership" scope="ApplicationGrant object identity" claim="Records IDs admitted through this grant; not the durable Workspace record."/> */
  const admitted = new WeakMap<ApplicationGrant, Set<string>>();
  /* <nexus id="route.bind-host" realises="concept:VerifierInstallation" writes="anchor:route.verifier" guard="Same verifier may be rebound; a different verifier is rejected once bound." obligationFor="concept:TrustedComposition" obligation="supplies the host verifier."/> */
  function bindHost(next: GrantVerifier) {
    if (verify && verify !== next) throw Error('Resource service is bound to another host');
    verify = next;
  }
  /** Refuse fabricated, foreign and retired bearers before looking up a route. */
  /* <guard id="route.authenticate" realises="concept:LiveGrantAdmission" reads="anchor:route.verifier" delegatesTo="concept:ApplicationHost" protects="anchor:route.reserve anchor:route.commit" guard="verifier(grant) returns an identity whose signal is not aborted."/> */
  function authenticate(grant: ApplicationGrant) {
    const identity = verify?.(grant);
    if (!identity || identity.signal.aborted)
      throw Error('Resource acquisition requires a live Application grant');
    return identity;
  }
  /** Reserve a named reference before the first asynchronous read. A new binding receives
   * an identity only after its Document Save is acknowledged. Failure relinquishes the
   * reservation. A later generation is protected by identity comparison on every release. */
  /* <nexus id="route.reserve" realises="concept:ResourceAcquisition" participatesIn="concept:AcquisitionLifecycle" requires="anchor:route.authenticate" precedes="anchor:route.commit" creates="anchor:route.token" obligationFor="concept:ResourceService" obligation="invokes reserve before asynchronous resolution."/> */
  function reserve(grant: ApplicationGrant, cabinet: PreparedCabinet | undefined, id?: string) {
    const owner = authenticate(grant);
    const occupiedInRoot = cabinet
      ? (occupied.get(cabinet) ?? new Map<string, symbol>())
      : undefined;
    if (cabinet) occupied.set(cabinet, occupiedInRoot!);
    /* <identity id="route.token" denotes="concept:AcquisitionGeneration" scopes="anchor:route.commit anchor:route.release" claim="Fresh Symbol per reservation; distinct from durable route and Application IDs."/> */
    const token = Symbol();
    let record: WorkspaceRoute | undefined;
    let routeId = id;
    if (id) {
      record = cabinet?.workspace.getResourceRoute(id);
      /* <guard id="route.restore-admission" realises="concept:CanonicalRouteOwnership" reads="anchor:route.admitted" governs="anchor:route.reserve-existing" guard="record has key; definition matches; instance ID matches if present; ID admitted by host or this grant."/> */
      if (
        !record?.key ||
        record.definition !== owner.definition ||
        (record.instanceId && record.instanceId !== owner.id) ||
        (!owner.routes.has(id) && !admitted.get(grant)?.has(id))
      )
        throw Error('Workspace route does not belong to this Application grant');
      /* <admission id="route.reserve-existing" realises="concept:ExclusiveRouteReservation" guardedBy="anchor:route.restore-admission" writes="anchor:route.occupied" uses="anchor:route.token" claim="Reject occupied route then install token synchronously, before returning to caller."/> */
      if (occupiedInRoot!.has(id)) throw Error('Workspace route already acquired');
      occupiedInRoot!.set(id, token);
    }
    /* <reaction id="route.pending-abort" observes="concept:ApplicationGrantAbort" invokes="anchor:route.release" endsAt="anchor:route.mark-live" claim="Pending abort releases the reservation without removing durable membership."/> */
    const abortPending = () => release(false);
    owner.signal.addEventListener('abort', abortPending, { once: true });
    /** Admit the resolved resource only while the reserved membership still matches. */
    /* <nexus id="route.commit" realises="concept:ResourceAdmission" participatesIn="concept:AcquisitionLifecycle" requires="anchor:route.authenticate" precededBy="anchor:route.reserve" obligationFor="concept:ResourceService" obligation="confirms current Cabinet after I/O and admits only an acknowledged stored binding." claim="Reauthenticates; requires a captured Cabinet; restores or adds durable membership."/> */
    function commit(lease: Resource) {
      authenticate(grant);
      if (!cabinet) throw Error('Resource route requires a Cabinet');
      if (record) {
        const current = cabinet.workspace.getResourceRoute(record.id);
        /* <guard id="route.commit-restored" realises="concept:PostIORevalidation" reads="anchor:route.occupied" uses="anchor:route.token" protects="concept:CanonicalRouteOwnership" guard="Reservation token and current definition, instance, key and Document identity match captured record."/> */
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
        /* <guard id="route.document-identity" realises="concept:DocumentIdentityContinuity" protects="anchor:route.commit" guard="lease.root.(owner,id) equals record.document.(owner,id)."/> */
        if (record.document.owner !== lease.root.owner || record.document.id !== lease.root.id)
          throw Error('The restored filename now identifies another Document');
        /* <transition id="route.claim-legacy" realises="concept:LegacyRouteClaim" guardedBy="anchor:route.commit-restored anchor:route.document-identity" delegatesTo="concept:Workspace"/> */
        if (record.legacy) cabinet.workspace.claimLegacyRoute(record.id, owner);
      } else if (!routeId) {
        /* <transition id="route.commit-new" realises="concept:DurableRouteCreation" delegatesTo="concept:Workspace" writes="anchor:route.occupied" uses="anchor:route.token" claim="New route ID comes from Workspace; then token occupies it." obligationFor="concept:ResourceService" obligation="checks lease.stored before committing a new binding."/> */
        routeId = cabinet.workspace.addResourceRoute(owner, lease);
        occupiedInRoot!.set(routeId, token);
      }
      /* <mutation id="route.remember-admission" writes="anchor:route.admitted" supports="anchor:route.restore-admission"/> */
      const membership = admitted.get(grant) ?? new Set<string>();
      membership.add(routeId!);
      admitted.set(grant, membership);
    }
    /** Relinquish only this reservation. Explicit removal also retires its durable membership. */
    /* <nexus id="route.release" realises="concept:AcquisitionRetirement" participatesIn="concept:AcquisitionLifecycle" uses="anchor:route.token" writes="anchor:route.occupied" claim="remove distinguishes durable removal from reservation-only relinquishment."/> */
    function release(remove: boolean) {
      owner.signal.removeEventListener('abort', abortPending);
      /* <guard id="route.release-generation-guard" realises="concept:GenerationSensitiveRelease" guards="anchor:route.release" reads="anchor:route.occupied" guard="routeId exists AND occupiedInRoot[routeId] is this reservation token." claim="An obsolete reservation cannot proceed to route removal through this guard."/> */
      if (!routeId || occupiedInRoot?.get(routeId) !== token) return;
      try {
        /* <mutation id="route.remove-membership" realises="concept:ExplicitRouteRemoval" guardedBy="anchor:route.release-generation-guard" delegatesTo="concept:Workspace" writes="anchor:route.admitted" guard="remove is true and Workspace still contains routeId."/> */
        if (remove && cabinet!.workspace.getResourceRoute(routeId)) {
          cabinet!.workspace.removeResourceRoute(routeId, owner);
          admitted.get(grant)?.delete(routeId);
        }
      } finally {
        /* <mutation id="route.relinquish-token" realises="concept:ReservationRelinquishment" guardedBy="anchor:route.release-generation-guard" writes="anchor:route.occupied" claim="finally clears occupation even if durable removal throws."/> */
        occupiedInRoot.delete(routeId);
      }
    }
    return {
      owner,
      record,
      get id() {
        return routeId;
      },
      commit,
      release,
      /* <handoff id="route.mark-live" realises="concept:AcquisitionLifecycleHandoff" retires="anchor:route.pending-abort" obligationFor="concept:ResourceService" obligation="installs live-client abort cleanup before markLive." claim="Removes pending abort listener; does not itself install a live listener."/> */
      markLive() {
        owner.signal.removeEventListener('abort', abortPending);
      },
    };
  }
  /** Remove one deliberately abandoned membership. The caller must own its live grant
   * and have no acquisition in flight. Historical ownerless routes require host admission. */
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
    if (occupied.get(cabinet)?.has(routeId)) throw Error('Workspace route already acquired');
    if (!route.instanceId) cabinet.workspace.claimLegacyRoute(routeId, owner);
    cabinet.workspace.removeResourceRoute(routeId, owner);
    admitted.get(grant)?.delete(routeId);
  }
  /** Forget only the memberships of this admitted close. The trusted host supplies
   * the original restoration list, even for a dormant instance. A live grant also covers
   * routes acquired later. A reused instance name alone never authorises removal. */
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
  return { bindHost, reserve, abandonRoute, abandonRoutes };
}
