/** Folio's direct and reviewed Scry policy. The owning lease limits every lookup to one
 * Document. A hit in a continuation is evidence to inspect, never a whole
 * Property by itself. Glossary. [Segment](../../../ontology/glossary.md#term-segment)
 * is a native part. [Text gaps](../../../ontology/glossary.md#term-text-gap)
 * are zero-based scalar boundaries from this Block's beginning. */
import { isNominated } from '../../media/entity-qualification.mjs';
import { entityTypes } from '../../extensions/edition-mentions.mjs';
import { entityReferenceKey, isCabinetKnowledgeTarget, isLocalEntityGuid,
  qualifyEntityReference } from '../../media/knowledge-reference.mjs';

/** Refuse a stale source even when the same text has been restored by Undo.
 * A different Open of the file has no part in this check. */
export function requireCurrentPassage(capture) {
  const {lease,epoch,revision} = capture;
  if (lease.closed || lease.epoch !== epoch || lease.revision !== revision || !capture.current())
    throw Error('The passage changed. Select it again.');
}

/** Check for a whole duplicate at nomination and again at synchronous admission.
 * Reject stale or denied edits first. Skip the query for deliberate duplicates.
 * Resolve only exact local hits, continuing past uncertainty in case a later
 * hit proves a duplicate. Two Segments cannot equal this single range. */
export function requireDirectLink(capture,target,suppress,facts=undefined) {
  requireCurrentPassage(capture);
  if (!capture.canEdit()) throw Error('Read only · Link unavailable.');
  if (!isCabinetKnowledgeTarget(target,'entities') || !isLocalEntityGuid(target.id))
    throw Error('Choose a current Entity.');
  if (!suppress) return;
  const {lease,revision,block,passage:{start,end}} = capture;
  const reason = duplicateReason(facts ?? wholeReferences(lease,revision,{block,start,end},target.cabinet),target);
  requireCurrentPassage(capture);
  if (reason) throw Error(reason);
}

/** Retain one detached comparison per possible whole hit at this revision.
 * A known key can disprove a duplicate even if the extent is unavailable.
 * Only positive evidence of equal extent sets whole. Omit proven mismatches. */
export function wholeReferences(lease,revision,{block,start,end},cabinet) {
  const facts = [];
  let hits;
  try { hits = lease.semantics.query(block,{kind:'intersect',start,end}); }
  catch { return [{key:undefined,whole:false}]; }
  for (const {header,segment} of hits) {
    const {anchor} = segment;
    if (!entityTypes.includes(header.type) || anchor.kind!=='range' ||
        anchor.start!==start || anchor.end!==end) continue;
    // Bound legacy GUIDs share live Linked Text's Cabinet interpretation.
    const key = entityReferenceKey(qualifyEntityReference(header.value,cabinet));
    let extent;
    try { extent = lease.semantics.inspectPropertyExtents(header.id,revision); }
    catch { facts.push({key,whole:false}); continue; }
    if (extent.kind==='multiple') continue;
    if (extent.kind==='single') {
      const part = extent.segment;
      if (part.block!==block || part.anchor.kind!=='range' ||
          part.anchor.start!==start || part.anchor.end!==end) continue;
    }
    facts.push({key,whole:extent.kind==='single',nominated:isNominated(header)});
  }
  return facts;
}

/** A known match wins even when another candidate cannot be resolved. */
export function duplicateReason(facts,target) {
  const proposed = entityReferenceKey(target);
  let uncertain = false;
  for (const {key,whole,nominated} of facts) {
    if (key && key!==proposed) continue;
    if (key && whole) return (nominated ? 'Already linked to this Entity.' : 'Reference already retained.') +
      ' Inspect references to revise it, or clear duplicate suppression for another Property.';
    uncertain = true;
  }
  return uncertain ? 'Cannot determine whether this Link is a duplicate.' : '';
}
