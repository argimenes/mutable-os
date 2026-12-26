/** One live Folio demand. No excerpt, page or Knowledge record is indexed.
 * Glossary. [Property](../../../ontology/glossary.md#term-property) is the
 * counted assertion. [Segment](../../../ontology/glossary.md#term-segment)
 * is one of its native placements. */
import { observeMentions } from '../../extensions/edition-mentions.mjs';
import { readQualification } from '../../media/entity-qualification.mjs';
import { entityReferenceKey, isLocalEntityGuid, qualifyEntityReference } from '../../media/knowledge-reference.mjs';

/** Keep unsupported targets individually inspectable. Equal wording and
 * equal display names confer no identity. Qualification changes matter even
 * when no native Segment moved to a different group. */
export function classifyReference(property,cabinet) {
  const target=qualifyEntityReference(property.value,cabinet);
  const key=target && isLocalEntityGuid(target.id) ? entityReferenceKey(target) : 'unresolved/'+property.id;
  return {key,judgement:JSON.stringify(readQualification(property))};
}

/** Borrow Edition subscriptions exactly until the drawer withdraws. */
export function demandReferences(view,changed,cabinet,signal) {
  signal.throwIfAborted();
  const groups=new Map();
  const index=observeMentions(view,changed,cabinet,groups,classifyReference);
  signal.addEventListener('abort',()=>{index.close();groups.clear();},{once:true});
  return groups;
}

/** Capture this native generation before a page turn. Recheck the caller's
 * current membership and page intent before using any mounted geometry. */
export function revealGuard(lease,signal,eligible) {
  const {epoch,revision}=lease;
  return ()=>!signal.aborted && !lease.closed && epoch===lease.epoch &&
    revision===lease.revision && eligible();
}
