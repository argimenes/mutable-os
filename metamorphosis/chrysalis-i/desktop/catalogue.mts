/** Own immutable admitted definitions, shortcut lookup and identity-specific release handles.
 * The host coordinates vetoable withdrawal before asking this catalogue to uninstall.
 *
 * Glossary
 * [Application](../../ontology/glossary.md#concept-application) — independently registered runtime participant.
 */
import type { ApplicationDefinition } from './contracts.mts';
/** Create an empty catalogue for a single host. Stale releases cannot remove later installations. */
export function createDefinitionCatalogue(
  withdraw: (key: string) => Promise<boolean>,
  changed?: () => void,
) {
  const definitions = new Map<string, ApplicationDefinition>();
  const registrations = new Map<string, symbol>();
  const shortcuts = new Map<string, ApplicationDefinition[]>();
  function register(definition: ApplicationDefinition) {
    if (
      !definition.key ||
      !definition.title ||
      typeof definition.start !== 'function' ||
      definitions.has(definition.key)
    )
      throw Error('Invalid Application registration');
    definition = Object.freeze({
      key: definition.key,
      title: definition.title,
      icon: definition.icon,
      launcher: definition.launcher,
      suppliesContext: definition.suppliesContext,
      singleton: definition.singleton,
      persistent: definition.persistent,
      launchGesture: definition.launchGesture,
      start: definition.start.bind(definition),
      requires: definition.requires && Object.freeze([...definition.requires]),
      handles: definition.handles && Object.freeze([...definition.handles]),
    });
    const generation = Symbol();
    registrations.set(definition.key, generation);
    definitions.set(definition.key, definition);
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
    discover: () => [...definitions.values()],
    get: (key: string) => definitions.get(key),
    shortcuts: (gesture: string) => shortcuts.get(gesture) ?? [],
  };
}
