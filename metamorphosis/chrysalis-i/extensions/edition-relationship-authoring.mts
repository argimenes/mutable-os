/** Share one exact-association admission across presentations. The Graph
 * reader supplies identity and availability. The Edition capture owns its write.
 *
 * Glossary
 * [Relationship](../../ontology/glossary.md#concept-relationship) — an identified directional association.
 * [Occurrence](../../ontology/glossary.md#term-occurrence) — the mounted source that owns capture and focus.
 */
import { historicalRelationshipSource, matchesRelationshipInspection, relationshipInspection } from '../media/knowledge-reference.mjs';
import type { KnowledgeReader, KnowledgeTarget } from '../mutable/knowledge-contracts.mts';
import type { PassageCapture } from './edition-ports.mts';

interface RelationshipCitationIntent {
  /** Scoped exact Graph reader for the selected association. */
  reader: Pick<KnowledgeReader, 'inspect'> | undefined;
  /** Native Edition capture with the authored extent, revision and writer. */
  mark: PassageCapture | undefined;
  /** Fully qualified association selected explicitly by the caller. */
  target: KnowledgeTarget;
  /** Expires on retirement of the current instrument or admitted acquisition. */
  lifetime: AbortSignal;
  /** Check whether the caller still displays this selection. */
  stillCurrent(): boolean;
  /** Optional native Property handle to reassign, meaningful inside the capture. */
  property?: number;
}

/** Verify exact Graph identity, then invoke the existing captured Document writer.
 * A stale selection, retired lifetime or unresolved association refuses before
 * the Document receives a command. The Graph is read only. */
export async function commitCapturedRelationship({
  reader, mark, target, lifetime, stillCurrent, property,
}: RelationshipCitationIntent): Promise<void> {
  const request = relationshipInspection(target);
  if (!request || !mark?.citeRelationship || !reader?.inspect)
    throw Error('Choose an identified association and editable passage.');
  const convention = request.source ? historicalRelationshipSource : undefined;
  const answer = await reader.inspect('relationships', request.target, lifetime, convention);
  lifetime.throwIfAborted();
  if (!stillCurrent() || !mark.current?.()) throw Error('Selection changed. Capture the passage again.');
  if (answer.status !== 'resolved' || !matchesRelationshipInspection(request, answer.record?.target))
    throw Error('The selected association is no longer available.');
  mark.citeRelationship(target, lifetime, property);
}
