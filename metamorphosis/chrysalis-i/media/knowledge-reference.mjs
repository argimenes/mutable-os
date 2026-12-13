/** Durable Cabinet Knowledge target values shared by edition authoring and readers.
 * Glossary
 * [Relationship](../../ontology/glossary.md#concept-relationship) — an identified directional association.
 * [Cabinet](../../ontology/glossary.md#concept-cabinet) — durable authority named by a UUID independently of its current route.
 */
export const cabinetKnowledgeNamespace = 'mutable/cabinet-knowledge@1';
const uuid = /^[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i;

/** Qualify a canonical GUID for one durable Cabinet, including its record family. */
/* <site id="persistence.qualify-knowledge-target" contributes="assertion:QualifiedKnowledgeReferenceContinuity"/> */
export function cabinetKnowledgeTarget(cabinet, family, id) {
  return { cabinet, namespace: cabinetKnowledgeNamespace, family, id };
}

/** Recognise a qualified value without rewriting lexical or unknown references. */
export function isCabinetKnowledgeTarget(value, family) {
  return !!value && typeof value === 'object' && !Array.isArray(value) &&
    Object.keys(value).length === 4 && value.namespace === cabinetKnowledgeNamespace &&
    value.family === family && typeof value.cabinet === 'string' && uuid.test(value.cabinet) &&
    typeof value.id === 'string' && uuid.test(value.id);
}

/** Recognise the scalar identifier of a recognised Entity-reference Property.
 * The nil value represents no target. Historical UUIDs can predate version 4. */
export function isLocalEntityGuid(value) {
  return typeof value === 'string' && uuid.test(value) && value !== '00000000-0000-0000-0000-000000000000';
}

/** Describe an authored Entity referent within the publishing Cabinet's graph.
 * A structured value supplies its own authority. This projection never changes
 * the Property, and can describe a target that is missing or retired. */
/* <site id="knowledge.interpret-entity-reference" contributes="assertion:SemanticReferentIdentity assertion:ReferenceMutabilityContinuity"/> */
export function qualifyEntityReference(value, cabinet) {
  if (isCabinetKnowledgeTarget(value, 'entities')) return value;
  if (cabinet && isLocalEntityGuid(value)) return cabinetKnowledgeTarget(cabinet, 'entities', value);
}

/** Key the mention index and resonance by referent in the supplied scope.
 * Preserve the lexical key when the caller has no Cabinet or known identity. */
export function entityReferenceKey(value, cabinet) {
  const target = qualifyEntityReference(value, cabinet);
  if (target) return '\0' + JSON.stringify(cabinetKnowledgeTarget(target.cabinet, 'entities', target.id));
  if (typeof value === 'string') return value.startsWith('\0') ? '\0' + value : value;
  if (value && typeof value.namespace === 'string' && typeof value.id === 'string')
    return '\0' + JSON.stringify(value);
}

/** Recover the original lexical value or detached qualified target from an index key. */
export function entityReferenceFromKey(key) {
  if (key.startsWith('\0\0')) return key.slice(1);
  return key.startsWith('\0') ? JSON.parse(key.slice(1)) : key;
}

// Imported assertions and canonical relationships have distinct qualified identities.
export const historicalRelationshipSource = 'codex/meta-relation-reference';
export const importedRelationshipNamespace = 'mutable/imported-meta-relation@1';

/** Return whether a target names the narrow imported assertion family. */
export function isImportedRelationshipTarget(value) {
  return value?.namespace === importedRelationshipNamespace &&
    isCabinetKnowledgeTarget({ ...value, namespace: cabinetKnowledgeNamespace }, 'relationships');
}

/** Return whether a Standoff writer can persist this value independently of access. */
export function isRelationshipReference(value) {
  return isLocalEntityGuid(value) || isCabinetKnowledgeTarget(value, 'relationships') ||
    isImportedRelationshipTarget(value);
}

/** Translate a mark into an exact scoped lookup. Preserve the imported namespace
 * in the returned record. Only the request to the Cabinet uses its transport shape. */
export function relationshipInspection(value) {
  if (isLocalEntityGuid(value)) return { target: value, source: historicalRelationshipSource };
  if (isImportedRelationshipTarget(value))
    return { target: { ...value, namespace: cabinetKnowledgeNamespace }, source: historicalRelationshipSource };
  if (isCabinetKnowledgeTarget(value, 'relationships')) return { target: value };
}

/** Test an exact relationship response against the request's namespace and
 * authority. An unqualified historical UUID uses the current borrowed Cabinet. */
export function matchesRelationshipInspection(request, target) {
  if (!request || target?.family !== 'relationships') return false;
  if (request.source === historicalRelationshipSource) {
    if (!isImportedRelationshipTarget(target)) return false;
    if (typeof request.target === 'string') return target.id === request.target;
    return target.id === request.target.id && target.cabinet === request.target.cabinet;
  }
  return isCabinetKnowledgeTarget(target, 'relationships') && target.id === request.target.id &&
    target.cabinet === request.target.cabinet;
}
