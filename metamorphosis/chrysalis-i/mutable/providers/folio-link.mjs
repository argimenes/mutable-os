/** Folio's direct and reviewed Scry policy. The owning lease limits every lookup to one
 * Document. A hit in a continuation is evidence to inspect, never a whole
 * Property by itself. Glossary. [Segment](../../../ontology/glossary.md#term-segment)
 * is a native part. [Text gaps](../../../ontology/glossary.md#term-text-gap)
 * are zero-based scalar boundaries from this Block's beginning. */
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
export function requireDirectLink(capture,target,suppress) {
  requireCurrentPassage(capture);
  if (!capture.canEdit()) throw Error('Read only · Link unavailable.');
  if (!isCabinetKnowledgeTarget(target,'entities') || !isLocalEntityGuid(target.id))
    throw Error('Choose a current Entity.');
  if (!suppress) return;
  const {lease,revision,block,passage:{start,end}} = capture;
  const reason = duplicateReason(wholeReferences(lease,revision,{block,start,end},target.cabinet),target);
  requireCurrentPassage(capture);
  if (reason) throw Error(reason);
}

/** Return qualified keys for whole matching extents in this one Block. An
 * undefined key records an indeterminate comparison. Review can reuse these
 * facts across nominations at the same revision without repeating Find. */
export function wholeReferences(lease,revision,{block,start,end},cabinet) {
  const keys = [];
  let hits;
  try { hits = lease.semantics.query(block,{kind:'intersect',start,end}); }
  catch { return [undefined]; }
  for (const {header,segment} of hits) {
    const {anchor} = segment;
    if (!entityTypes.includes(header.type) || anchor.kind!=='range' ||
        anchor.start!==start || anchor.end!==end) continue;
    // Only a stored Cabinet-bound client reaches this comparison. A legacy
    // scalar GUID therefore has the same qualification as live Linked Text.
    const existing = qualifyEntityReference(header.value,cabinet);
    let extent;
    try { extent = lease.semantics.inspectPropertyExtents(header.id,revision); }
    catch { keys.push(undefined); continue; }
    if (extent.kind==='multiple') continue;
    if (!existing || extent.kind!=='single' || extent.segment.block!==block ||
        extent.segment.anchor.kind!=='range' || extent.segment.anchor.start!==start ||
        extent.segment.anchor.end!==end) {
      keys.push(undefined);
      continue;
    }
    keys.push(entityReferenceKey(existing));
  }
  return keys;
}

/** A known match wins even when another candidate cannot be resolved. */
export function duplicateReason(keys,target) {
  if (keys.includes(entityReferenceKey(target))) return 'Already linked to this Entity · duplicate skipped.';
  return keys.includes(undefined) ? 'Cannot determine whether this Link is a duplicate.' : '';
}
