/** Admit extension-defined Block types and annotation policies before graphs use
 * them. All three families share one namespace. Each batch validates into private
 * frozen definitions before the registry publishes any key.
 *
 * Glossary
 * [Capability](../../ontology/glossary.md#term-capability) — A named behaviour or participation a type offers.
 * [Typology](../../ontology/glossary.md#term-typology) — Declared capabilities and relationship roles of one versioned Block type.
 * [Relationship role](../../ontology/glossary.md#term-role) — The declaration governing one end of a named edge.
 * [Registration](../../ontology/glossary.md#term-registration) — A particular listener or extension entry installed with an owner.
 * [Admission](../../ontology/glossary.md#term-admission) — The boundary at which an owner checks a requested change or declaration against its current constraints.
 */
import type {
  AnnotationType,
  BlockType,
  BlockPropertyType,
  BlockPropertyScope,
  JsonValue,
  Registry,
  Role,
  StandoffAnchor,
} from '../sdk.ts';
import { captureSemanticValue } from './semantic-json.ts';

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
/** Admit a whole-Block definition before any member of the provider batch becomes visible.
 * Capture arrays and default JSON before invoking the extension's schema. Later caller
 * mutations cannot change the registry, including during re-entrant installation. */
function captureBlockPropertyDefinition(provider: BlockPropertyType): BlockPropertyType {
  const {
    key,
    group,
    appliesTo,
    scopes,
    inherit,
    validateValue,
    defaultValue,
    intrinsic,
    invalidates,
    multiplicity,
  } = provider;
  const capabilities = Object.freeze([
    ...requireRegistrationList(appliesTo, 'applicable capabilities'),
  ]);
  const owners = Object.freeze([...requireRegistrationList(scopes, 'Block Property scopes')]);
  const damage = Object.freeze([
    ...requireRegistrationList(invalidates ?? [], 'presentation damage'),
  ]);
  if (
    (multiplicity !== undefined && multiplicity !== 'onePerGroup') ||
    !isNonemptyName(group) ||
    !capabilities.every(isNonemptyName) ||
    !owners.length ||
    owners.some((scope) => scope !== 'entity' && scope !== 'occurrence') ||
    new Set(owners).size !== owners.length ||
    typeof inherit !== 'boolean' ||
    typeof validateValue !== 'function' ||
    (intrinsic !== undefined && typeof intrinsic !== 'function') ||
    damage.some((kind) => !['style', 'geometry', 'overlay'].includes(kind))
  ) {
    throw Error('Invalid Block Property declaration: ' + key);
  }
  const capturedDefault =
    defaultValue === undefined ? undefined : captureSemanticValue(defaultValue);
  if (capturedDefault !== undefined && validateValue(capturedDefault) !== true) {
    throw Error('Invalid registered Block Property default: ' + key);
  }
  return Object.freeze({
    key,
    group,
    multiplicity: 'onePerGroup' as const,
    appliesTo: capabilities,
    scopes: owners,
    inherit,
    validateValue,
    defaultValue: capturedDefault,
    intrinsic,
    invalidates: damage,
  });
}

/** Return the installed definition eligible for this owner's write. Fail before the caller
 * invokes its value schema if the type is unknown, scoped elsewhere or inapplicable.
 * Capability matching uses alternatives, with an empty declaration declining every Block. */
export function requireBlockPropertyType(
  registry: Pick<Registry, 'blockProperty'>,
  capabilities: readonly string[],
  type: string,
  scope: BlockPropertyScope,
): BlockPropertyType {
  const definition = registry.blockProperty(type);
  if (!definition) throw Error('Unknown Block Property: ' + type);
  if (!definition.scopes.includes(scope)) {
    throw Error('Block Property disallowed in ' + scope + ' scope: ' + type);
  }
  if (!definition.appliesTo.some((capability) => capabilities.includes(capability))) {
    throw Error('Block Property inapplicable to target capabilities: ' + type);
  }
  return definition;
}
/** Create an isolated type namespace shared by graphs that receive this registry. */
export function createRegistry(): Registry {
  /** Installed Block definitions. Both exact lookup and discovery read this authoritative map. */
  const blocks = new Map<string, BlockType>();
  const annotations = new Map<string, AnnotationType>();
  const blockProperties = new Map<string, BlockPropertyType>();
  // Registration maintains this projection. A local resolver consults defaults for
  // capabilities its Block actually offers, independent of other registered types.
  const defaultsByCapability = new Map<string, BlockPropertyType[]>();
  return Object.freeze<Registry>({
    /** Prepare every declaration before publishing any. Freeze policy data while preserving executable extension callbacks by reference.
     *
     * Pseudocode
     * Read and validate all Block, annotation and Block Property definitions in the proposed batch.
     * After the last provider call, check the captured keys against one another and the live registry.
     * Only then install the batch and index its defaults by capability.
     * Example: if the last annotation is invalid, an earlier Block from this batch stays uninstalled.
     */
    install(batch) {
      const batchKeys = new Set<string>();
      /** Reserve a validated key in this tentative batch. Reject collisions with earlier entries in the shared namespace. */
      function reserveTypeKey(key: string) {
        if (
          batchKeys.has(validateTypeKey(key)) ||
          blocks.has(key) ||
          annotations.has(key) ||
          blockProperties.has(key)
        ) {
          throw Error('duplicate type: ' + key);
        }
        batchKeys.add(key);
      }
      /** Admit each Block's roles and provider callbacks together before publishing the batch. */
      const admittedBlocks = Array.from(
        requireRegistrationList(batch.blocks ?? [], 'blocks'),
        (provider) => {
          const {
            key,
            roles: offeredRoles,
            navigation: offeredNavigation,
            validateData,
            prepareIndependentCreation,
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
          if (prepareIndependentCreation !== undefined && typeof prepareIndependentCreation !== 'function') {
            throw Error('invalid independent Block creator');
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
            prepareIndependentCreation,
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
      const admittedProperties = Array.from(
        requireRegistrationList(batch.blockProperties ?? [], 'Block Properties'),
        captureBlockPropertyDefinition,
      );
      // A provider getter may have installed an independent definition while its inputs were
      // being copied. Check all captured keys after the last provider call and before publishing.
      /* <site id="registry.admit-batch-keys" checks="assertion:PreAdmissionBlockTypologyDiscovery"/> */
      for (const definition of admittedBlocks) reserveTypeKey(definition.key);
      for (const definition of admittedAnnotations) reserveTypeKey(definition.key);
      for (const definition of admittedProperties) reserveTypeKey(definition.key);
      for (const definition of admittedProperties) {
        blockProperties.set(definition.key, definition);
        if (definition.defaultValue !== undefined) {
          for (const capability of new Set(definition.appliesTo)) {
            const entries = defaultsByCapability.get(capability) ?? [];
            entries.push(definition);
            defaultsByCapability.set(capability, entries);
          }
        }
      }
      for (const definition of admittedBlocks) {
        blocks.set(definition.key, definition);
      }
      for (const definition of admittedAnnotations) {
        annotations.set(definition.key, definition);
      }
    },
    /** Give pre-admission tools a frozen snapshot of the registry's installed Block types.
     * Sort type keys and copy declared labels and roles on demand. The read visits only
     * registered Block definitions and calls no provider policy. Lend the function without
     * the registry when a tool needs only metadata.
     *
     * Pseudocode
     * Read the installed definitions in key order and copy their declared capabilities and roles.
     * Represent an unlimited role maximum as null in the returned metadata.
     * Example: a tool can show which Block roles are available before a Document admits an instance.
     */
    /* <site id="registry.describe-installed-block-types" contributes="assertion:PreAdmissionBlockTypologyDiscovery"/> */
    describeBlockTypes() {
      const definitions = [...blocks.values()].sort((a, b) => (a.key < b.key ? -1 : a.key > b.key ? 1 : 0));
      const descriptions = definitions.map(({ key, capabilities, roles }) => {
        const roleDescriptions = roles.map(({ name, end, kind, peer, min, max }) =>
          Object.freeze({
            name,
            end,
            kind,
            peer,
            min,
            // JSON has no Infinity. Null explicitly preserves the unbounded rule.
            max: max === Infinity ? null : max,
          }),
        );
        return Object.freeze({
          key,
          capabilities: Object.freeze([...capabilities]),
          roles: Object.freeze(roleDescriptions),
        });
      });
      return Object.freeze(descriptions);
    },
    /** Return the admitted Block contract or reject an uninstalled key. */
    block(key) {
      const definition = blocks.get(key);
      if (!definition) {
        throw Error('unknown block type: ' + key);
      }
      return definition;
    },
    blockProperty(key) {
      return blockProperties.get(key);
    },
    blockPropertyDefaults(capabilities) {
      const matching = new Set<BlockPropertyType>();
      for (const capability of capabilities) {
        for (const definition of defaultsByCapability.get(capability) ?? [])
          matching.add(definition);
      }
      return Object.freeze(
        [...matching].sort((a, b) => (a.key < b.key ? -1 : a.key > b.key ? 1 : 0)),
      );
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
