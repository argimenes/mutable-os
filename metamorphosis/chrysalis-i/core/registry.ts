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
import type {
  AnnotationType,
  BlockType,
  JsonValue,
  Registry,
  Role,
  StandoffAnchor,
} from '../sdk.ts';

/** Require a namespaced name and positive major version. Return the validated original string for lookup. */
function validateTypeKey(key: string) {
  if (typeof key !== 'string' || !/^[\w.-]+\/[\w.-]+@[1-9]\d*$/.test(key)) {
    throw Error('invalid type key');
  }
  return key;
}
/** Require an actual array at the JavaScript SDK boundary before copying provider declarations. A string iterable cannot stand in for a list of capability names. */
function requireRegistrationList<T>(value: readonly T[], field: string): readonly T[] {
  if (!Array.isArray(value)) throw Error('expected array for ' + field);
  return value;
}
function isNonemptyName(value: unknown): value is string {
  return typeof value === 'string' && value.length > 0;
}
/** Check a captured anchor discriminant before the writer stages a local Mark.
 * Registration has already validated the policy list and any range-to-point
 * conversion, so text editing and inverse installation need no policy calls. */
export function requireAdmittedAnchorKind(policy: AnnotationType, kind: StandoffAnchor['kind']) {
  if (policy.anchorKinds && !policy.anchorKinds.includes(kind)) {
    throw Error('Anchor kind ' + kind + ' rejected by ' + policy.key);
  }
}
/** Apply the registered value schema during admission. The caller supplies
 * immutable JSON. A throwing or declining provider leaves the candidate uninstalled. */
export function requireAdmittedPropertyValue(policy: AnnotationType, value: JsonValue) {
  if (policy.validateValue && policy.validateValue(value) !== true) {
    throw Error('Property value rejected by ' + policy.key);
  }
}
/** Validate relationship direction, kind and cardinality. Freeze a copy so a later caller mutation cannot alter the installed rule. */
function validateAndFreezeRole(rule: Role) {
  const { name, peer, end, kind, min, max } = rule;
  const ruleImage = Object.freeze({ name, peer, end, kind, min, max });
  if (
    !isNonemptyName(ruleImage.name) ||
    !isNonemptyName(ruleImage.peer) ||
    !['subject', 'object'].includes(ruleImage.end) ||
    !['owned', 'reference'].includes(ruleImage.kind) ||
    !Number.isSafeInteger(ruleImage.min) ||
    ruleImage.min < 0 ||
    !(ruleImage.max === Infinity || Number.isSafeInteger(ruleImage.max)) ||
    ruleImage.max < ruleImage.min
  ) {
    throw Error('invalid relationship declaration');
  }
  return ruleImage;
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
      const admittedBlocks = Array.from(
        requireRegistrationList(batch.blocks ?? [], 'blocks'),
        (provider) => {
          const {
            key,
            roles: offeredRoles,
            navigation: offeredNavigation,
            validateData,
            capabilities,
            movableRoles,
          } = provider;
          const navigation =
            offeredNavigation &&
            Object.freeze({
              enter: offeredNavigation.enter,
              step: offeredNavigation.step,
              verticalTraversal: offeredNavigation.verticalTraversal,
            });
          const movable = Object.freeze([
            ...requireRegistrationList(movableRoles ?? [], 'movable roles'),
          ]);
          const admittedCapabilities = Object.freeze([
            ...requireRegistrationList(capabilities, 'capabilities'),
          ]);
          if (!admittedCapabilities.every(isNonemptyName)) throw Error('invalid capability name');
          if (validateData !== undefined && typeof validateData !== 'function') {
            throw Error('invalid data validator');
          }
          const roles = Array.from(
            requireRegistrationList(offeredRoles, 'roles'),
            validateAndFreezeRole,
          );
          if (new Set(roles.map((role) => role.end + '/' + role.name)).size !== roles.length) {
            throw Error('ambiguous role');
          }
          if (
            navigation &&
            (typeof navigation.enter !== 'function' ||
              typeof navigation.step !== 'function' ||
              (navigation.verticalTraversal !== undefined &&
                !['sequential', 'directional'].includes(navigation.verticalTraversal)))
          ) {
            throw Error('invalid navigation policy');
          }
          for (const name of movable) {
            if (
              !roles.some(
                (role) => role.name === name && role.end === 'subject' && role.kind === 'owned',
              )
            ) {
              throw Error('movable role must declare owned children');
            }
          }
          return Object.freeze({
            key,
            navigation,
            movableRoles: movable,
            validateData,
            roles: Object.freeze(roles),
            capabilities: admittedCapabilities,
          });
        },
      );
      const admittedAnnotations = Array.from(
        requireRegistrationList(batch.annotations ?? [], 'annotations'),
        (provider) => {
          const {
            key,
            label,
            includeStart,
            includeEnd,
            replaced,
            deleted,
            finalSegment,
            anchorKinds: suppliedKinds,
            validateValue,
          } = provider;
          const anchorKinds = Object.freeze(
            suppliedKinds === undefined
              ? (['range', 'point'] as const)
              : Array.from(requireRegistrationList(suppliedKinds, 'anchor kinds')),
          );
          const convertsRangeToPoint = deleted === 'pointBefore' || deleted === 'pointAfter';
          if (
            !anchorKinds.length ||
            anchorKinds.some((kind) => kind !== 'range' && kind !== 'point') ||
            new Set(anchorKinds).size !== anchorKinds.length ||
            (convertsRangeToPoint && anchorKinds.length !== 2)
          ) {
            throw Error('Invalid anchor kinds for annotation policy');
          }
          if (
            !isNonemptyName(label) ||
            typeof includeStart !== 'boolean' ||
            typeof includeEnd !== 'boolean' ||
            (validateValue !== undefined && typeof validateValue !== 'function') ||
            (replaced !== undefined && !['coverReplacement', 'retireSegment'].includes(replaced)) ||
            (deleted !== undefined &&
              !['removeSegment', 'pointBefore', 'pointAfter'].includes(deleted)) ||
            (finalSegment !== undefined &&
              !['retireProperty', 'refuseRemoval'].includes(finalSegment))
          ) {
            throw Error('invalid range policy');
          }
          return Object.freeze({
            key,
            label,
            includeStart,
            includeEnd,
            replaced,
            deleted,
            finalSegment,
            anchorKinds,
            validateValue,
          });
        },
      );
      // A provider getter may have installed an independent definition while its inputs were
      // being copied. Check all captured keys after the last provider call and before publishing.
      for (const definition of admittedBlocks) reserveTypeKey(definition.key);
      for (const definition of admittedAnnotations) reserveTypeKey(definition.key);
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
