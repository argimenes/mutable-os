/** Dispatch an explicit follow from a scoped, already observed source page.
 * Glossary. [Document](../../../ontology/glossary.md#concept-document) is the
 * logical owner. A [Segment](../../../ontology/glossary.md#term-segment) is
 * one placement of a mark. Saved offsets never control a live selection. */
import { isNominated } from '../../media/entity-qualification.mjs';
import type { ApplicationContext } from '@metamorphosis/chrysalis-i1/desktop';
import type { ResourceClient } from '@metamorphosis/chrysalis-i1/desktop/resources';
import type { KnowledgeTarget, SavedEntitySource, SavedDocument } from '../knowledge-contracts.mts';
import { qualifyLiveEntityTarget } from '../document-gateway.mts';
import { entityReferenceKey } from '../../media/knowledge-reference.mjs';
import { editionProperties } from '../../media/vocabulary.mjs';

export const sourceKind = 'mutable/saved-entity-source@1';
/** A request to locate must supply the complete saved observation. */
export type SourceOffer = {
  /** Entity to recheck independently of wording. */ target: KnowledgeTarget;
  /** Page and Cabinet must still hold at destination admission. */ signal: AbortSignal;
} & (
  /** Only a saved mark permits precise location. */
  | { locate: true; row: SavedEntitySource }
  /** Either perspective can ask the owner to open the Document alone. */
  | { locate: false; row: SavedDocument | SavedEntitySource }
);
// The desktop transfers object identity unchanged. Neither a copied row nor
// a raw path is an opening request. No command or reader travels to Flint.
const offers = new WeakMap<object, SourceOffer>();

/** Ask the installed handler once. Retire even an unconsumed ticket on failure. */
export async function requestSource(context: ApplicationContext, offer: SourceOffer) {
  offer.signal.throwIfAborted();
  if ('cabinet' in offer.row && offer.row.cabinet !== offer.target.cabinet)
    throw Error('The source belongs to another Cabinet.');
  if (offer.locate && (offer.row.kind === 'historical' || !offer.row.coordinate)) {
    const reason = offer.row.kind === 'historical' ? 'This historical row lacks a native range.' :
      'The saved row does not identify one exact range.';
    throw Error('Mention location unavailable. ' + reason + ' Choose Open document to continue.');
  }
  const ticket = {};
  // A tab change can revoke the originating Graph proxy synchronously.
  // Detach only the descriptive fields before the destination publishes.
  const { row, target, signal, locate } = offer;
  const common = { target: { ...target }, signal };
  if (locate) {
    offers.set(ticket, { ...common, locate, row: { ...row, blocks: [...row.blocks] } });
  } else {
    const { kind, document, path, title } = row;
    offers.set(ticket, { ...common, locate, row: { cabinet: target.cabinet, kind, document, path, title } });
  }
  try { await context.open({ kind: sourceKind, value: ticket }); }
  finally { offers.delete(ticket); }
}

/** Refuse replay before Flint considers acquiring any resource. */
export function takeSource(ticket: unknown) {
  const offer = offers.get(ticket as object);
  if (!offer) throw Error('This source request is unavailable. Refresh the source page.');
  offers.delete(ticket as object);
  offer.signal.throwIfAborted();
  return offer;
}

/** Check the actual admitted resource. Converted historical working images
 * must prove their own source binding and owner for Document-only use. */
export function matchesDocument(client: ResourceClient, row: SourceOffer['row']) {
  return !client.lease.closed && client.lease.owner === row.document &&
    (row.kind === 'native' ? !!client.blockBindingScope && client.key === row.path :
      !!client.draft && client.savedSource?.key === row.path);
}

/** Gate Edition navigation, which can otherwise choose the first segment.
 * A single saved range and a single current range must agree on Block and
 * target. Gaps may have changed while editing. */
export function locationFailure(client: ResourceClient, { row, target }: SourceOffer & { locate: true }) {
  if (row.kind !== 'native') return 'Historical rows lack a proven native location.';
  if (!row.coordinate || row.blocks.length !== 1) return 'The saved row does not identify one exact range.';
  const marks = client.lease.semantics;
  const handle = marks.handleForAuthoredId(row.property);
  const mark = handle === undefined ? undefined : marks.property(handle);
  if (!mark || !isNominated(mark) || mark.type !== editionProperties.entityReference ||
      entityReferenceKey(qualifyLiveEntityTarget(mark.value, target.cabinet, !!client.blockBindingScope)) !== entityReferenceKey(target))
    return 'The original Entity reference is missing or changed.';
  const [segment] = mark.segments;
  if (mark.segments.length !== 1 || segment.block !== row.blocks[0] ||
      segment.anchor.kind !== 'range' || segment.anchor.start >= segment.anchor.end)
    return 'The live reference has no unique matching range.';
}
