/**
 * Resolve the effective whole-Block semantics of one live or detached occurrence.
 * The caller owns ancestry and subscriptions. This pure read neither opens a Document
 * nor invokes an editor, a renderer or an authored mutation.
 *
 * Glossary
 * [Block](../../ontology/glossary.md#concept-block) — the entity identified by the target reference.
 * [Occurrence](../../ontology/glossary.md#term-occurrence) — one presentation with its own visual parent.
 * [Capability](../../ontology/glossary.md#term-capability) — a declared eligibility used during resolution.
 */
import type {
  BlockPropertyDescriptor,
  BlockPropertyProvenance,
  BlockPropertyResolutionInput,
  BlockPropertyScope,
  BlockPropertyType,
  BlockPropertyValue,
  InstalledVocabulary,
  ResolvedBlockProperty,
} from '../sdk.ts';
import { captureSemanticValue } from './semantic-json.ts';
import { captureDirectBlockProperties, captureIntrinsicContributions } from './block-properties.ts';

/** Select meanings allowed to cross a visual parent edge. Entity and intrinsic values
 * refer to a descriptor. An actual parent occurrence can supply its own identified
 * override. Defaults belong to each eligible consumer's presentation policy.
 * Saving or passing a default through a parent cannot give it inherited precedence. */
export function selectInheritableBlockProperties(registry: InstalledVocabulary, winners: readonly ResolvedBlockProperty[]) {
  return winners.filter((row) => row.provenance.property !== undefined && registry.blockProperty(row.type)?.inherit);
}

/** Compute one winner per group using host defaults, parent, intrinsic, entity and occurrence
 * precedence. Authored descriptors retain their stable source identity through inheritance.
 * Output order compares group strings as UTF-16 code units, independently of host locale.
 * Unknown authored extensions remain in storage and contribute no effect. Known invalid
 * presentation inputs throw before any result escapes. Cost follows local values, parent
 * slots and applicable defaults. No other Blocks or mounted occurrences are consulted.
 *
 * Pseudocode
 * Fill one slot per group from registered defaults, host defaults and eligible inherited values.
 * Apply entity-implied defaults, then explicit entity values, then the occurrence’s overrides.
 * Example: a heading can suggest a size, the Block can supply a size explicitly, and one
 *   mounted occurrence can display a different size of its own.
 * Return the winners in group order with their sources so the caller can explain each choice.
 */
export function resolveBlockProperties(
  registry: InstalledVocabulary,
  input: BlockPropertyResolutionInput,
): readonly ResolvedBlockProperty[] {
  const capabilities = registry.block(input.blockType).capabilities;
  const target = Object.freeze({ owner: input.target.owner, id: input.target.id });
  const slots = new Map<string, ResolvedBlockProperty>();
  /** Reuse the owner admission contract for known direct values supplied by a detached reader.
   * Storage owns unknown descriptors. Without their provider they contribute no interpretation. */
  function admittedContributions(
    descriptors: readonly BlockPropertyDescriptor[],
    scope: BlockPropertyScope,
  ) {
    return captureDirectBlockProperties(
      registry,
      capabilities,
      scope,
      descriptors.filter((row) => registry.blockProperty(row.type)),
    );
  }
  function findApplicableDefinition(type: string) {
    const definition = registry.blockProperty(type);
    return definition?.appliesTo.some((capability) => capabilities.includes(capability))
      ? definition
      : undefined;
  }

  /** Stage a detached validated result for this slot and replace a lower-precedence contribution.
   * Inherited values retain the original descriptor's owner-qualified source. */
  function placeContribution(
    type: BlockPropertyType,
    value: BlockPropertyValue['value'],
    provenance: BlockPropertyProvenance,
  ) {
    const captured = captureSemanticValue(value);
    if (type.validateValue(captured) !== true)
      throw Error('Invalid resolved Block Property: ' + type.key);
    const block = provenance.block;
    const origin = Object.freeze({
      ...provenance,
      ...(block && { block: Object.freeze({ owner: block.owner, id: block.id }) }),
    });
    slots.set(
      type.group,
      Object.freeze({ type: type.key, group: type.group, value: captured, provenance: origin }),
    );
  }

  for (const type of registry.blockPropertyDefaults(capabilities)) {
    placeContribution(type, type.defaultValue!, { layer: 'default', block: target, defaultSource: 'registered' });
  }
  for (const supplied of input.defaults ?? []) {
    const type = findApplicableDefinition(supplied.type);
    if (type) placeContribution(type, supplied.value, { layer: 'default', block: target, defaultSource: 'host' });
  }
  for (const parent of input.inherited ?? []) {
    const type = findApplicableDefinition(parent.type);
    if (type?.inherit && parent.provenance.property !== undefined)
      placeContribution(type, parent.value, { ...parent.provenance, layer: 'inherited' });
  }

  // Intrinsic defaults and explicit values are separate passes. A heading can supply
  // metrics even when an explicit size appears before that heading in the authored array.
  const entityWinners: ResolvedBlockProperty[] = [];
  for (const descriptor of admittedContributions(input.entity, 'entity')) {
    const type = registry.blockProperty(descriptor.type)!;
    const value = descriptor.value;
    const origin = Object.freeze({
      layer: 'entity' as const,
      block: target,
      property: descriptor.id,
    });
    entityWinners.push(
      Object.freeze({ group: type.group, type: type.key, value, provenance: origin }),
    );
    if (type.intrinsic) {
      // Validate the entire provider output before publishing its first result. An extension
      // breaking its determinism promise after admission loses only its implied slots.
      let contributions: readonly BlockPropertyValue[];
      try {
        contributions = captureIntrinsicContributions(registry, capabilities, type, value);
      } catch (error) {
        try {
          input.onIntrinsicFailure?.(type.key, error);
        } catch {
          // A diagnostic observer has no authority over the surviving winners.
        }
        continue;
      }
      for (const implied of contributions) {
        const impliedType = registry.blockProperty(implied.type)!;
        slots.set(impliedType.group, Object.freeze({
          group: impliedType.group, type: implied.type, value: implied.value,
          provenance: Object.freeze({ ...origin, layer: 'intrinsic' as const, intrinsicOf: type.key }),
        }));
      }
    }
  }
  for (const winner of entityWinners) slots.set(winner.group, winner);

  if (input.occurrence) {
    const { id, properties } = input.occurrence;
    for (const descriptor of admittedContributions(properties, 'occurrence')) {
      const type = registry.blockProperty(descriptor.type)!;
      const origin = Object.freeze({
        layer: 'occurrence' as const,
        block: target,
        property: descriptor.id,
        occurrence: id,
      });
      slots.set(
        type.group,
        Object.freeze({
          type: type.key,
          group: type.group,
          value: descriptor.value,
          provenance: origin,
        }),
      );
    }
  }
  return Object.freeze(
    [...slots.values()].sort((a, b) => (a.group < b.group ? -1 : a.group > b.group ? 1 : 0)),
  );
}
