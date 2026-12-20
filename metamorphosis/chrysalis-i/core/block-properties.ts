/** Admit immutable whole-Block or occurrence descriptors. The owning writer
 * supplies the ordered active descriptors and commits the resulting image.
 * These operations have no access to the graph, text, history or presentation.
 *
 * Glossary
 * [Block](../../ontology/glossary.md#concept-block) — A whole authored unit, including structural Blocks.
 * [Occurrence](../../ontology/glossary.md#term-occurrence) — One placement with its own eligible overrides.
 * [Admission](../../ontology/glossary.md#term-admission) — Capture and validate before authoritative mutation.
 */
import type {
  BlockPropertyCommand,
  BlockPropertyDescriptor,
  BlockPropertyType,
  BlockPropertyValue,
  JsonValue,
  InstalledVocabulary,
} from '../sdk.ts';
import { requireBlockPropertyType } from './registry.ts';
import { captureSemanticValue, equalSemanticValues } from './semantic-json.ts';

type Scope = 'entity' | 'occurrence';

/** Allocate an opaque durable descriptor ID on first authorship. Both supported
 * hosts supply Web Crypto. This small capability declaration keeps the SDK
 * usable by a headless consumer without browser DOM type declarations. */
function allocateDescriptorId(): string {
  const host = globalThis as typeof globalThis & {
    /** Optional platform entropy source. Allocation refuses in an unsupported host. */
    crypto?: {
      /** Generate one opaque persistent descriptor identity. */
      randomUUID(): string
    }
  };
  if (!host.crypto?.randomUUID) throw Error('Block Property authoring requires a UUID source');
  return host.crypto.randomUUID();
}
/** Shared immutable baseline for Blocks without any directly authored descriptors. */
export const emptyBlockProperties: readonly BlockPropertyDescriptor[] = Object.freeze([]);

/** Detach the JSON payload before a provider sees it. All validation runs before
 * installation. A rejecting or throwing provider leaves the prior image usable. */
function capturePropertyValue(
  definition: NonNullable<ReturnType<InstalledVocabulary['blockProperty']>>,
  value: JsonValue,
) {
  const captured = captureSemanticValue(value);
  if (definition.validateValue(captured) !== true)
    throw Error('Invalid Block Property value for ' + definition.key);
  return captured;
}

/** Capture one entity's complete locally implied slot list before installation or presentation.
 * Intrinsic outputs are terminal defaults. They do not recursively invoke another intrinsic.
 * An absent target, forbidden entity scope or invalid JSON/value refuses the whole list.
 * A known well-formed slot for a different Block capability simply does not apply here.
 *
 * Pseudocode
 * Ask the entity’s installed type what other presentation slots its value implies.
 * Validate the whole answer and keep the slots that apply to this Block’s capabilities.
 * Example: a heading can supply a default size. That size contributes a value without
 *   starting another chain of implied properties.
 */
export function captureIntrinsicContributions(
  registry: InstalledVocabulary,
  capabilities: readonly string[],
  definition: BlockPropertyType,
  value: JsonValue,
): readonly BlockPropertyValue[] {
  if (!definition.intrinsic) return [];
  const offered = definition.intrinsic(value);
  if (!Array.isArray(offered))
    throw Error('Invalid intrinsic contribution list for ' + definition.key);
  const applicable: BlockPropertyValue[] = [];
  for (const { type, value: implied } of offered) {
    const target = registry.blockProperty(type);
    if (!target || !target.scopes.includes('entity'))
      throw Error('Unavailable intrinsic entity type: ' + type);
    const validated = capturePropertyValue(target, implied);
    if (target.appliesTo.some((capability) => capabilities.includes(capability))) {
      applicable.push(Object.freeze({ type, value: validated }));
    }
  }
  return Object.freeze(applicable);
}

/** A descriptor's immutable value was accepted by this exact installed definition.
 * The weak key lives only as long as a caller or a history image retains that descriptor.
 * New wire objects and other registries still perform full admission. This permits
 * reading or replaying a valid descriptor after its provider breaks its purity promise. */
const admittedDefinitions = new WeakMap<BlockPropertyDescriptor, BlockPropertyType>();

/** Capture an identity and bind its frozen value to the versioned schema that admitted it. */
function makeAdmittedDescriptor(id: string, definition: BlockPropertyType, value: JsonValue) {
  const descriptor = Object.freeze({ id, type: definition.key, value });
  admittedDefinitions.set(descriptor, definition);
  return descriptor;
}

/** Admit a saved scope in array order. Identity is unique within the Block or
 * placement. Duplicate group membership refuses the whole candidate. The wire
 * adapter owns opaque records and supplies the registered subset here. */
export function captureDirectBlockProperties(
  registry: InstalledVocabulary,
  capabilities: readonly string[],
  scope: Scope,
  descriptors: readonly BlockPropertyDescriptor[],
): readonly BlockPropertyDescriptor[] {
  if (!Array.isArray(descriptors)) throw Error('Expected Block Property descriptors');
  if (!descriptors.length) return emptyBlockProperties;
  const ids = new Set<string>();
  const groups = new Set<string>();
  return Object.freeze(
    Array.from(descriptors, (descriptor) => {
      const { id, type, value } = descriptor;
      const definition = requireBlockPropertyType(registry, capabilities, type, scope);
      if (typeof id !== 'string' || !id || ids.has(id))
        throw Error('Invalid or duplicate Block Property identity');
      if (groups.has(definition.group))
        throw Error('Conflicting Block Property group ' + definition.group);
      ids.add(id);
      groups.add(definition.group);
      if (admittedDefinitions.get(descriptor) === definition) return descriptor;
      return makeAdmittedDescriptor(id, definition, capturePropertyValue(definition, value));
    }),
  );
}

/** Admit a complete cold scope before a Document, Workspace or derived edition is published.
 * Only entities produce intrinsic defaults. Occurrence overrides are terminal explicit
 * presentation values, even for a type that also offers entity-derived defaults. */
export function admitBlockProperties(
  registry: InstalledVocabulary,
  capabilities: readonly string[],
  scope: Scope,
  descriptors: readonly BlockPropertyDescriptor[],
): readonly BlockPropertyDescriptor[] {
  const direct = captureDirectBlockProperties(registry, capabilities, scope, descriptors);
  if (scope === 'entity') {
    for (const descriptor of direct) {
      const definition = registry.blockProperty(descriptor.type)!;
      if (definition.intrinsic)
        captureIntrinsicContributions(registry, capabilities, definition, descriptor.value);
    }
  }
  return direct;
}

/** Prepare one edit against an admitted scope. A group replacement occupies the
 * prior slot and keeps its identity. Return the original image for equal values.
 * Work follows this scope's direct descriptors. Ancestors and descendants are
 * resolved separately by readers.
 *
 * Pseudocode
 * For removal, find the descriptor by ID and return an image with that entry omitted.
 * For assignment, validate the type, scope and value, including any entity defaults it implies.
 * Find the descriptor occupying the same group. If its value is equal, reuse the current image.
 * Example: choosing a new heading level replaces the existing heading slot and preserves
 *   its descriptor ID. Setting the same level again gives the writer no change to commit.
 */
/* <site id="block-property.prepare-authored-change" contributes="concept:EffectiveChange"/> */
export function prepareBlockPropertyChange(
  registry: InstalledVocabulary,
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
  if (scope === 'entity' && definition.intrinsic) {
    captureIntrinsicContributions(registry, capabilities, definition, captured);
  }
  const index = existing.findIndex(
    (property) => registry.blockProperty(property.type)?.group === definition.group,
  );
  const previous = existing[index];
  if (previous?.type === type && equalSemanticValues(previous.value, captured)) return existing;
  const descriptor = makeAdmittedDescriptor(
    previous?.id ?? allocateDescriptorId(),
    definition,
    captured,
  );
  return Object.freeze(
    previous ? existing.toSpliced(index, 1, descriptor) : [...existing, descriptor],
  );
}
