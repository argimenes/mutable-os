/** Admit extension-defined Block types and annotation policies before graphs use
 * them. Both families share one namespace. Each batch validates into private
 * frozen definitions before either lookup table is changed.
 *
 * Glossary
 * [Capability](../../ontology/glossary.md#term-capability) — A named behaviour or participation a type offers.
 * [Relationship role](../../ontology/glossary.md#term-role) — The declaration governing one end of a named edge.
 * [Registration](../../ontology/glossary.md#term-registration) — A particular listener or extension entry installed with an owner.
 * [Admission](../../ontology/glossary.md#term-admission) — The boundary at which an owner checks a requested change or declaration against its current constraints.
 */
import type { AnnotationType, BlockType, Registry, Role } from '../sdk.ts';

/** Require a namespaced name and positive major version. Return the validated original string for lookup. */
function validateTypeKey(key: string) {
  if (typeof key !== 'string' || !/^[\w.-]+\/[\w.-]+@[1-9]\d*$/.test(key)) {
    throw Error('invalid type key');
  }
  return key;
}
/** Validate relationship direction, kind and cardinality. Freeze a copy so a later caller mutation cannot alter the installed rule. */
function validateAndFreezeRole(rule: Role) {
  if (
    !rule.name ||
    !rule.peer ||
    !['subject', 'object'].includes(rule.end) ||
    !['owned', 'reference'].includes(rule.kind) ||
    !Number.isSafeInteger(rule.min) ||
    rule.min < 0 ||
    !(rule.max === Infinity || Number.isSafeInteger(rule.max)) ||
    rule.max < rule.min
  ) {
    throw Error('invalid relationship declaration');
  }
  return Object.freeze({ ...rule });
}
/** Create an isolated type namespace shared by graphs that receive this registry. */
export function createRegistry(): Registry {
  const blocks = new Map<string, BlockType>();
  const annotations = new Map<string, AnnotationType>();
  return Object.freeze<Registry>({
    /** Prepare every declaration before publishing any. Freeze policy data while preserving executable extension callbacks by reference. */
    install(batch) {
      const batchKeys = new Set<string>();
      /** Reserve a validated key in this tentative batch. Reject collisions with earlier entries of either type family. */
      function reserveTypeKey(key: string) {
        if (batchKeys.has(validateTypeKey(key)) || blocks.has(key) || annotations.has(key)) {
          throw Error('duplicate type: ' + key);
        }
        batchKeys.add(key);
      }
      /** Admit owned-child declarations and traversal callbacks together so hosts cannot see a partially checked Block contract. */
      const admittedBlocks = (batch.blocks ?? []).map((definition) => {
        reserveTypeKey(definition.key);
        if (
          definition.validateData !== undefined &&
          typeof definition.validateData !== 'function'
        ) {
          throw Error('invalid data validator');
        }
        const roles = definition.roles.map(validateAndFreezeRole);
        if (new Set(roles.map((role) => role.end + '/' + role.name)).size !== roles.length) {
          throw Error('ambiguous role');
        }
        const navigation = definition.navigation;
        if (
          navigation &&
          (typeof navigation.enter !== 'function' ||
            typeof navigation.step !== 'function' ||
            (navigation.verticalTraversal !== undefined &&
              !['sequential', 'directional'].includes(navigation.verticalTraversal)))
        ) {
          throw Error('invalid navigation policy');
        }
        for (const name of definition.movableRoles ?? []) {
          if (
            !roles.some(
              (role) => role.name === name && role.end === 'subject' && role.kind === 'owned',
            )
          ) {
            throw Error('movable role must declare owned children');
          }
        }
        return Object.freeze({
          key: definition.key,
          navigation:
            navigation &&
            Object.freeze({
              enter: navigation.enter,
              step: navigation.step,
              verticalTraversal: navigation.verticalTraversal,
            }),
          movableRoles: Object.freeze([...(definition.movableRoles ?? [])]),
          validateData: definition.validateData,
          roles: Object.freeze(roles),
          capabilities: Object.freeze([...definition.capabilities]),
        });
      });
      const admittedAnnotations = (batch.annotations ?? []).map((definition) => {
        reserveTypeKey(definition.key);
        if (
          !definition.label ||
          typeof definition.includeStart !== 'boolean' ||
          typeof definition.includeEnd !== 'boolean'
        ) {
          throw Error('invalid range policy');
        }
        return Object.freeze({ ...definition });
      });
      for (const definition of admittedBlocks) {
        blocks.set(definition.key, definition);
      }
      for (const definition of admittedAnnotations) {
        annotations.set(definition.key, definition);
      }
    },
    /** Return the admitted Block contract or reject an uninstalled key. */
    block(key) {
      const definition = blocks.get(key);
      if (!definition) {
        throw Error('unknown block type: ' + key);
      }
      return definition;
    },
    /** Resolve the range policy captured when a Property is admitted. Unknown types fail before edits install. */
    annotation(key) {
      const definition = annotations.get(key);
      if (!definition) {
        throw Error('unknown annotation type: ' + key);
      }
      return definition;
    },
  });
}
