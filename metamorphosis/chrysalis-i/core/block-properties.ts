/** Admit immutable whole-Block or occurrence descriptors. The owning writer
 * supplies the ordered active descriptors and commits the resulting image.
 * These operations have no access to the graph, text, history or presentation.
 *
 * Glossary
 * [Block](../../ontology/glossary.md#concept-block) — A whole authored unit, including structural Blocks.
 * [Occurrence](../../ontology/glossary.md#term-occurrence) — One placement with its own eligible overrides.
 * [Admission](../../ontology/glossary.md#term-admission) — Capture and validate before authoritative mutation.
 */
import type { BlockPropertyCommand, BlockPropertyDescriptor, JsonValue, Registry } from '../sdk.ts';
import { requireBlockPropertyType } from './registry.ts';
import { captureSemanticValue, equalSemanticValues } from './semantic-json.ts';

type Scope = 'entity' | 'occurrence';

/** Allocate an opaque durable descriptor ID on first authorship. Both supported
 * hosts supply Web Crypto. This small capability declaration keeps the SDK
 * usable by a headless consumer without browser DOM type declarations. */
function allocateDescriptorId(): string {
  const host = globalThis as typeof globalThis & { crypto?: { randomUUID(): string } };
  if (!host.crypto?.randomUUID) throw Error('Block Property authoring requires a UUID source');
  return host.crypto.randomUUID();
}
/** Shared immutable baseline for Blocks without any directly authored descriptors. */
export const emptyBlockProperties: readonly BlockPropertyDescriptor[] = Object.freeze([]);

/** Detach the JSON payload before a provider sees it. All validation runs before
 * installation. A rejecting or throwing provider leaves the prior image usable. */
function capturePropertyValue(
  definition: NonNullable<ReturnType<Registry['blockProperty']>>,
  value: JsonValue,
) {
  const captured = captureSemanticValue(value);
  if (definition.validateValue(captured) !== true)
    throw Error('Invalid Block Property value for ' + definition.key);
  return captured;
}

/** Admit a saved scope in array order. Identity is unique within the Block or
 * placement. Duplicate group membership refuses the whole candidate. The wire
 * adapter owns opaque records and supplies the registered subset here. */
export function admitBlockProperties(
  registry: Registry,
  capabilities: readonly string[],
  scope: Scope,
  descriptors: readonly BlockPropertyDescriptor[],
): readonly BlockPropertyDescriptor[] {
  if (!Array.isArray(descriptors)) throw Error('Expected Block Property descriptors');
  if (!descriptors.length) return emptyBlockProperties;
  const ids = new Set<string>();
  const groups = new Set<string>();
  return Object.freeze(
    Array.from(descriptors, ({ id, type, value }) => {
      const definition = requireBlockPropertyType(registry, capabilities, type, scope);
      if (typeof id !== 'string' || !id || ids.has(id))
        throw Error('Invalid or duplicate Block Property identity');
      if (groups.has(definition.group))
        throw Error('Conflicting Block Property group ' + definition.group);
      ids.add(id);
      groups.add(definition.group);
      return Object.freeze({ id, type, value: capturePropertyValue(definition, value) });
    }),
  );
}

/** Prepare one edit against an admitted scope. A group replacement occupies the
 * prior slot and keeps its identity. Return the original image for equal values.
 * Work follows this scope's direct descriptors. Ancestors and descendants are
 * resolved separately by readers. */
export function prepareBlockPropertyChange(
  registry: Registry,
  capabilities: readonly string[],
  scope: Scope,
  existing: readonly BlockPropertyDescriptor[],
  command: BlockPropertyCommand,
): readonly BlockPropertyDescriptor[] {
  if (command.kind === 'remove') {
    const id = command.id;
    const index = existing.findIndex((property) => property.id === id);
    if (index < 0) throw Error('Unknown Block Property identity');
    return Object.freeze(existing.toSpliced(index, 1));
  }
  if (command.kind !== 'set') throw Error('Unknown Block Property command');
  const { type, value } = command;
  const definition = requireBlockPropertyType(registry, capabilities, type, scope);
  const captured = capturePropertyValue(definition, value);
  const index = existing.findIndex(
    (property) => registry.blockProperty(property.type)?.group === definition.group,
  );
  const previous = existing[index];
  if (previous?.type === type && equalSemanticValues(previous.value, captured)) return existing;
  const descriptor = Object.freeze({
    id: previous?.id ?? allocateDescriptorId(),
    type,
    value: captured,
  });
  return Object.freeze(
    previous ? existing.toSpliced(index, 1, descriptor) : [...existing, descriptor],
  );
}
