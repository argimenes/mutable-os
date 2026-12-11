/** Admit checked factories and record successful required acquisitions for
 * one Application generation. ApplicationHost owns provider selection,
 * activation and retirement. Domain authorities remain responsible for effects.
 *
 * Glossary
 * [Capability](../../ontology/glossary.md#term-capability) — behaviour supplied under a declared contract.
 * [Resident Service](../../ontology/glossary.md#concept-resident-service) — Application whose readiness is scoped to its admitted generation.
 */
import { isGuardedServiceFactory } from './capabilities.mts';
import type { ApplicationGrant, AuthorityManagedService, ServiceCapabilityFactory } from './contracts.mts';

export interface ServiceReadiness {
  /** Successful required acquisitions and their additional lifetimes, grouped by key. */
  readonly acquisitions: Map<string, Set<AbortSignal>>;
  /** Ends with the generation, a required provider or an admitted requirement. */
  signal: AbortSignal;
  /** Published only after the whole activation is eligible. */
  factories?: ReadonlyMap<string, ServiceCapabilityFactory>;
}

/** Copy composition's exact adapter bindings, then validate each provider's
 * returned declaration before it can expose operations or claim readiness. */
export function createServiceFactoryAdmission(bindings: readonly AuthorityManagedService[] = []) {
  const adapters = new Map(bindings.map(({ factory, definition, capability, authority }) => [
    factory, { definition, capability, authority },
  ]));
  return (definition: string, declared: readonly string[], offered?: ReadonlyMap<string, ServiceCapabilityFactory>) => {
    const factories = new Map(offered);
    if (factories.size !== declared.length || declared.some(name => typeof factories.get(name) !== 'function'))
      throw Error('Service factories differ from the declared capabilities');
    /* <site id="service.admit-factory-boundary" contributes="assertion:ServiceUniversalLifetimeEnforcement"/> */
    for (const [capability, factory] of factories) {
      const adapter = adapters.get(factory);
      if (!isGuardedServiceFactory(factory, capability) &&
          !(adapter?.definition === definition && adapter.capability === capability && adapter.authority))
        throw Error('Service factory is not admitted: ' + capability);
    }
    return factories;
  };
}

interface CapabilityAdmission {
  /** Declared key used to charge a successful required acquisition. */
  name: string;
  /** Callable already validated against the current provider's declaration. */
  factory: ServiceCapabilityFactory;
  /** Original unforgeable Application identity. */
  grant: ApplicationGrant;
  /** Application or, for a required port, its own readiness lifetime. */
  consumer: AbortSignal;
  /** Exact ready provider generation. */
  provider: AbortSignal;
  /** Application-owned lifetime narrower than the consumer and provider. */
  lifetime?: AbortSignal;
  /** When supplied, a required port contributes to this dependent's readiness. */
  dependant?: ServiceReadiness;
}

/** Open one eligible capability. Collect authority lifetimes during the
 * attempt. Record only an opened, validated and still eligible required port.
 * After readiness, a required borrow can only use the established conditions. */
export function openServiceCapability({ name, factory, grant, consumer, provider, lifetime, dependant }: CapabilityAdmission) {
  const signal = AbortSignal.any([consumer, provider, ...(lifetime ? [lifetime] : [])]);
  const conditions = new Set<AbortSignal>();
  const stageCondition = (condition: AbortSignal) => {
    condition.throwIfAborted();
    if (dependant?.factories && !dependant.acquisitions.get(name)?.has(condition))
      throw Error('Required Service acquisition scope must be admitted during startup: ' + name);
    conditions.add(condition);
  };
  signal.throwIfAborted();
  if (dependant && lifetime) stageCondition(lifetime);
  const acquired = factory({ grant, signal, stageAuthorityLifetime: dependant ? stageCondition : undefined });
  signal.throwIfAborted();
  for (const condition of conditions) condition.throwIfAborted();
  if (acquired !== undefined && dependant && !dependant.factories) {
    const existing = dependant.acquisitions.get(name) ?? new Set<AbortSignal>();
    for (const condition of conditions) existing.add(condition);
    dependant.acquisitions.set(name, existing);
  }
  return acquired;
}

/** Install service availability at the final activation boundary, after all
 * callbacks that can retire startup. A later withdrawal keeps existing borrows
 * tied to the expired generation. */
export function publishServiceReadiness(
  readiness: ServiceReadiness,
  required: Iterable<string>,
  factories: ReadonlyMap<string, ServiceCapabilityFactory>,
) {
  const conditions = [...readiness.acquisitions.values()].flatMap(scopes => [...scopes]);
  if (conditions.length) readiness.signal = AbortSignal.any([readiness.signal, ...conditions]);
  if (readiness.signal.aborted) throw Error('Required Service retired during startup');
  for (const dependency of required) {
    if (!readiness.acquisitions.has(dependency))
      throw Error('Acquire required Service during startup: ' + dependency);
  }
  /* <site id="service.publish-ready-generation" contributes="assertion:ResidentServiceRegistration assertion:ServiceRequiredAcquisitionReadiness assertion:ServiceComposedEligibilityOutcomeIntegrity"/> */
  readiness.factories = factories;
}
