/** Private observation mechanics for one ResourceService. The service informs this unit of
 * successful admission, client retirement and selection withdrawal. Only the service can
 * determine whether the same client, grant, lease and Cabinet interval remain eligible.
 *
 * Glossary
 * [Continuous Cabinet activation](../../ontology/glossary.md#concept-continuous-cabinet-activation) — uninterrupted selection interval used for observation eligibility.
 * [Lifetime-scoped observation](../../ontology/glossary.md#concept-lifetime-scoped-observation) — a separately revocable registration bounded by the live client.
 */
import type { ResourceClient } from './resource-contracts.mts';

type Observer = Parameters<NonNullable<ResourceClient['onRouteAdmitted']>>[0];
// Each map belongs to exactly one client. Keys distinguish registrations of the same function.
type Registrations = Map<symbol, Observer>;
const inertCancellation = () => {};

/** Cancel a registration using only its key and cleanup indexes.
 * An expired revoker must not retain the observer, live client or its authority predicate. */
function cancelRegistration(active: Set<Registrations>, registrations: Registrations, key: symbol) {
  registrations.delete(key);
  if (!registrations.size) active.delete(registrations);
}

/** Report one observer failure independently of route delivery. A substituted
 * diagnostic can throw immediately or return rejected work. Neither outcome can
 * escape this reporting task or prevent remaining registrations from being cleared. */
/* <site id="resources.report-observer-failure" contributes="assertion:AdmissionDeliveryIsolation"/> */
async function reportRouteObserverFailure(reason: unknown) {
  try {
    await console.error('Route admission observer failed', reason);
  } catch {
    // Admission has committed. There is no further diagnostic authority in this unit.
  }
}

/** Create the service's registration index. Only nonempty client maps enter it, so
 * Cabinet withdrawal visits outstanding observers without enumerating all live clients. */
export function createAdmissionObservations() {
  let active = new Set<Registrations>();

  /** Discard old callbacks after Cabinet selection changes. This index is cleanup state;
   * only the Cabinet selector issues interval identity and the caller decides eligibility. */
  function clearWithdrawnObservations() {
    for (const registrations of active) registrations.clear();
    active.clear();
    // Old revokers may outlive the interval. Detach their index from future registrations.
    active = new Set();
  }

  /** Bind observation to one live client's eligibility probe. Registration and every
   * callback entry consult the probe. The registration map is allocated on first use. */
  function createClientObservation(isEligible: () => boolean) {
    const index = active;
    let registrations: Registrations | undefined;

    /** Clear pending callbacks at release, or after dispatch. A queued turn may still run. */
    function clearRegistrations() {
      if (!registrations) return;
      registrations.clear();
      index.delete(registrations);
    }

    /** Accept a registration only on a live client. The issuer supplies its current
     * route eligibility; initial assignments, late subscriptions and drafts have no replay. */
    /* <site id="resources.observe-admission" implements="concept:ObserveRouteAdmission" contributes="concept:AdmissionObservationMechanics assertion:AdmissionSubscriptionLifetime"/> */
    function subscribe(observer: Observer, mayGainRoute: boolean) {
      if (!isEligible()) throw Error('Resource client expired');
      if (!mayGainRoute) return inertCancellation;
      registrations ??= new Map();
      const key = Symbol();
      registrations.set(key, observer);
      index.add(registrations);
      return cancelRegistration.bind(undefined, index, registrations, key);
    }

    /** Schedule eligible registrations after the issuer completes membership bookkeeping.
     * The route identifier is historical. Cancellation during iteration removes later
     * entries. Observer failure is diagnosed independently of admission and persistence. */
    /* <site id="resources.admission-delivery" contributes="concept:RouteAdmissionDelivery concept:AdmissionObservationMechanics assertion:AdmissionDeliveryIsolation"/> */
    function scheduleAdmission(route: string) {
      const cohort = registrations;
      if (!cohort?.size) return;
      queueMicrotask(() => {
        for (const [key, notify] of cohort) {
          if (!isEligible()) break;
          cohort.delete(key);
          try {
            Promise.resolve(notify(route)).catch(reportRouteObserverFailure);
          } catch (error) {
            void reportRouteObserverFailure(error);
          }
        }
        clearRegistrations();
      });
    }
    return { subscribe, scheduleAdmission, clearRegistrations };
  }
  return { createClientObservation, clearWithdrawnObservations };
}
