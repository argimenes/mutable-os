/**
 * Translate authored Block or placement Property arrays between Mutable files and a registered
 * consumer. The source owner retains unknown records and extension fields at their original
 * positions. Only registered descriptors take part in semantic validation and mutation.
 *
 * Glossary
 * [Wire record](../../ontology/glossary.md#term-wire-record) — persistent source template.
 * [Block](../../ontology/glossary.md#concept-block) — the entity described by a direct Property.
 * [Placement](../../ontology/glossary.md#term-placement) — the owner of occurrence overrides.
 */
import type { BlockPropertyDescriptor, Registry } from '../sdk.ts';
import type { WireBlockProperty } from './wire.mts';

/** Extract descriptors for installed definitions. The caller admits them together against
 * the target capabilities and group constraints before publishing its owner or saved edition. */
export function registeredWireBlockProperties(
  registry: Registry,
  records: readonly WireBlockProperty[],
): readonly BlockPropertyDescriptor[] {
  return records
    .filter((record) => registry.blockProperty(record.type))
    .map(({ id, type, value }) => ({ id, type, value }));
}

/** Merge one owner's admitted descriptors back into its original slots. A removed known
 * descriptor disappears. Replacements retain the slot, metadata and opaque fields of their
 * stable ID. Newly authored descriptors append in writer order with an empty metadata object.
 * Refuse any collision with an opaque identity before writing the file. */
export function captureWireBlockProperties(
  original: readonly WireBlockProperty[],
  admittedIds: ReadonlySet<string> | undefined,
  descriptors: readonly BlockPropertyDescriptor[],
): WireBlockProperty[] {
  const remaining = new Map(descriptors.map((property) => [property.id, property]));
  const result: WireBlockProperty[] = [];
  for (const record of original) {
    if (!admittedIds?.has(record.id)) {
      if (remaining.has(record.id)) throw Error('Block Property conflicts with opaque identity');
      result.push(record);
      continue;
    }
    const property = remaining.get(record.id);
    if (property) {
      result.push({ ...record, ...property });
      remaining.delete(record.id);
    }
  }
  for (const property of remaining.values()) result.push({ ...property, meta: {} });
  return result;
}

/** Refuse a candidate whose wire slots would acquire competing meanings on the next open.
 * A provider may have been installed since admission or since a valid edit. Look up its
 * immutable group name without invoking its schema or any extension callback during capture. */
export function requireDistinctWirePropertyGroups(
  registry: Registry,
  records: readonly WireBlockProperty[],
) {
  const groups = new Set<string>();
  for (const property of records) {
    const definition = registry.blockProperty(property.type);
    if (!definition) continue;
    if (groups.has(definition.group))
      throw Error('Conflicting saved Block Property group ' + definition.group);
    groups.add(definition.group);
  }
}
