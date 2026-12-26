/** Folio's direct Scry policy. The owning lease limits every lookup to one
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
  let uncertain = false;
  for (const {header,segment} of lease.semantics.query(block,{kind:'intersect',start,end})) {
    const {anchor} = segment;
    if (!entityTypes.includes(header.type) || anchor.kind!=='range' ||
        anchor.start!==start || anchor.end!==end) continue;
    // Only a stored Cabinet-bound client reaches this comparison. A legacy
    // scalar GUID therefore has the same qualification as live Linked Text.
    const existing = qualifyEntityReference(header.value,target.cabinet);
    if (existing && entityReferenceKey(existing)!==entityReferenceKey(target)) continue;
    let extent;
    try { extent = lease.semantics.inspectPropertyExtents(header.id,revision); }
    catch { requireCurrentPassage(capture); uncertain = true; continue; }
    if (extent.kind==='multiple') continue;
    if (!existing || extent.kind!=='single' || extent.segment.block!==block ||
        extent.segment.anchor.kind!=='range' || extent.segment.anchor.start!==start ||
        extent.segment.anchor.end!==end) {
      uncertain = true;
      continue;
    }
    throw Error('Already linked to this Entity · duplicate skipped.');
  }
  if (uncertain) throw Error('Cannot determine whether this Link is a duplicate.');
}
