/**
 * Choose a Folio block manifestation at a mounted occurrence.
 * The spatial provider supplies readers for the two leaf payloads; an ordinary continuous occurrence can still traverse the publication’s canonical children.
 *
 * Glossary
 * Occurrence — One mounted presentation of content that can also appear in another place.
 * Leaf — One occupant of a Folio spread, showing the original or the composed publication.
 */
import { createContext, useContext, type Component } from 'solid-js';
import type { BlockViewProps } from '../block-tree/types';
import { ChildBlocks } from './block-outlet';
/** A spatial occurrence supplies its own readers. Continuous occurrences expose canonical children. */
export const FolioReaders = createContext<{
  publication: Component<BlockViewProps>;
  original: Component<BlockViewProps>;
}>();
/**
 * Render through the nearest spatial provider when present; otherwise expose the block’s children to the current projection.
 */
export function FolioPublication(props: BlockViewProps) {
  const occurrenceReaders = useContext(FolioReaders);
  return occurrenceReaders ? (
    <occurrenceReaders.publication {...props} />
  ) : (
    <ChildBlocks parentKey={props.nodeKey} />
  );
}
/**
 * Render the managed PDF only inside a spatial provider.
 * Continuous reading leaves the original unmounted.
 */
export function FolioOriginal(props: BlockViewProps) {
  const occurrenceReaders = useContext(FolioReaders);
  return occurrenceReaders ? <occurrenceReaders.original {...props} /> : null;
}
