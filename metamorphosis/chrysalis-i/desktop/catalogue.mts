/** Own immutable admitted definitions, shortcut lookup and identity-specific release handles.
 * The host coordinates vetoable withdrawal before asking this catalogue to uninstall.
 *
 * Glossary
 * [Application](../../ontology/glossary.md#concept-application) — independently registered runtime participant.
 */
import type { ApplicationDefinition, ApplicationDescription } from './contracts.mts';
/** Create an empty catalogue for a single host. Stale releases cannot remove later installations. */
export function createDefinitionCatalogue(
  withdraw: (key: string) => Promise<boolean>,
  changed?: () => void,
) {
  const definitions = new Map<string, ApplicationDefinition>();
  const registrations = new Map<string, symbol>();
  const shortcuts = new Map<string, ApplicationDefinition[]>();
  /** Service keys belong to one admitted definition at a time. */
  const providers = new Map<string, ApplicationDefinition>();
  /** Copy and validate extension-declared vocabulary before publication to untyped callers. */
  function copyKeys(keys: readonly string[] | undefined) {
    if (keys === undefined) return undefined;
    if (!Array.isArray(keys)) throw Error('Invalid Application vocabulary');
    const copy = [...keys];
    if (copy.some((key) => typeof key !== 'string')) throw Error('Invalid Application vocabulary');
    return Object.freeze(copy);
  }
  /** Freeze declared policy once. Runtime readiness is maintained by the host. */
  function register(definition: ApplicationDefinition) {
    const { key, title, icon, launcher, handles, requires, start } = definition;
    if (
      typeof key !== 'string' ||
      typeof title !== 'string' ||
      (icon !== undefined && typeof icon !== 'string') ||
      (launcher !== undefined && typeof launcher !== 'boolean') ||
      !key ||
      !title ||
      typeof start !== 'function' ||
      definitions.has(key)
    )
      throw Error('Invalid Application registration');
    const resident = definition.resident && Object.freeze({
      activation: definition.resident.activation ?? 'boot',
      provides: copyKeys(definition.resident.provides) ?? Object.freeze([]),
      requires: copyKeys(definition.resident.requires),
      optional: copyKeys(definition.resident.optional),
    });
    const presentation = definition.presentation ?? (resident ? 'headless' : undefined);
    if (presentation !== undefined && presentation !== 'headless' && presentation !== 'optional')
      throw Error('Invalid Application presentation policy');
    if (resident) {
      const dependencies = [...(resident.requires ?? []), ...(resident.optional ?? [])];
      if ((resident.activation !== 'boot' && resident.activation !== 'explicit') ||
          new Set(resident.provides).size !== resident.provides.length ||
          resident.provides.some(name => !name || providers.has(name)) ||
          dependencies.some(name => !name) || new Set(dependencies).size !== dependencies.length ||
          requires?.length)
        throw Error('Invalid resident Service registration, dependency or capability collision');
    }
    definition = Object.freeze({
      key,
      title,
      icon,
      launcher: resident ? launcher ?? false : launcher,
      presentation,
      resident,
      suppliesContext: definition.suppliesContext,
      singleton: definition.singleton ?? (resident ? true : undefined),
      persistent: resident ? false : definition.persistent,
      launchGesture: definition.launchGesture,
      start: Function.prototype.bind.call(start, definition),
      requires: copyKeys(requires),
      handles: copyKeys(handles),
    });
    const generation = Symbol();
    registrations.set(definition.key, generation);
    definitions.set(definition.key, definition);
    for (const capability of resident?.provides ?? []) providers.set(capability, definition);
    if (definition.launchGesture)
      shortcuts.set(definition.launchGesture, [
        ...(shortcuts.get(definition.launchGesture) ?? []),
        definition,
      ]);
    changed?.();
    return () =>
      registrations.get(definition.key) === generation
        ? withdraw(definition.key)
        : Promise.resolve(true);
  }
  function remove(def: ApplicationDefinition) {
    const key = def.key;
    definitions.delete(key);
    for (const capability of def.resident?.provides ?? []) providers.delete(capability);
    registrations.delete(key);
    if (def.launchGesture) {
      const remaining = shortcuts.get(def.launchGesture)?.filter((d) => d !== def) ?? [];
      if (remaining.length) shortcuts.set(def.launchGesture, remaining);
      else shortcuts.delete(def.launchGesture);
    }
  }
  return {
    register,
    remove,
    // The admitted arrays contain only frozen strings. Sharing these immutable lists
    // avoids recopying vocabulary while keeping every executable registration private.
    discover: (): readonly ApplicationDescription[] =>
      [...definitions.values()].map(({ key, title, icon, launcher, handles, requires, resident, presentation, singleton }) =>
        Object.freeze({ key, title, icon, launcher, handles, requires, ...(resident ? { resident } : {}),
          ...(presentation === undefined ? {} : { presentation }),
          ...(singleton === undefined ? {} : { singleton }) }),
      ),
    get: (key: string) => definitions.get(key),
    serviceProvider: (capability: string) => providers.get(capability),
    residents: () => [...definitions.values()].filter(definition => definition.resident),
    shortcuts: (gesture: string) => shortcuts.get(gesture) ?? [],
  };
}
