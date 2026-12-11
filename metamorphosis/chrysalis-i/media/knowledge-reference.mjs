/** Durable Cabinet Knowledge target values shared by edition authoring and readers.
 * Glossary
 * [Cabinet](../../ontology/glossary.md#concept-cabinet) — durable authority named by a UUID independently of its current route.
 */
export const cabinetKnowledgeNamespace = 'mutable/cabinet-knowledge@1';

/** Qualify a canonical GUID for one durable Cabinet, including its record family. */
/* <site id="persistence.qualify-knowledge-target" contributes="assertion:QualifiedKnowledgeReferenceContinuity"/> */
export function cabinetKnowledgeTarget(cabinet, family, id) {
  return { cabinet, namespace: cabinetKnowledgeNamespace, family, id };
}

/** Recognise a qualified value without rewriting lexical or unknown references. */
export function isCabinetKnowledgeTarget(value, family) {
  const uuid = /^[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i;
  return !!value && typeof value === 'object' && !Array.isArray(value) &&
    Object.keys(value).length === 4 && value.namespace === cabinetKnowledgeNamespace &&
    value.family === family && typeof value.cabinet === 'string' && uuid.test(value.cabinet) &&
    typeof value.id === 'string' && uuid.test(value.id);
}

/** Use a scalar key for the mention index and resonance. Escape the reserved
 * marker if it occurs literally in a historical reference. */
export function entityReferenceKey(value) {
  if (typeof value === 'string') return value.startsWith('\0') ? '\0' + value : value;
  if (isCabinetKnowledgeTarget(value, 'entities'))
    return '\0' + JSON.stringify(cabinetKnowledgeTarget(value.cabinet, 'entities', value.id));
}

/** Recover the original lexical value or detached qualified target from an index key. */
export function entityReferenceFromKey(key) {
  if (key.startsWith('\0\0')) return key.slice(1);
  return key.startsWith('\0') ? JSON.parse(key.slice(1)) : key;
}
