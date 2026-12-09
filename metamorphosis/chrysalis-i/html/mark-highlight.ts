/**
 * Attach occurrence-owned DOM ranges to the browser's named highlight groups. Live editors
 * repair existing range endpoints after a splice; a detached reader installs each range once.
 *
 * Glossary
 * [Highlight](../../ontology/glossary.md#term-highlight) — named group of DOM ranges shared across occurrences.
 * [UTF-16 gap](../../ontology/glossary.md#term-utf16-unit) — native offset from the beginning of this Text node.
 */

import type { TextProjection } from './text-projection.ts';

/** Allocate one occurrence-owned Range in the registered style group. Returns undefined
 * when the host cannot paint CSS Custom Highlights. Disposal must remove only this Range. */
export function createMarkHighlight(name: string) {
  if (!globalThis.CSS?.highlights) return;
  let group = CSS.highlights.get(name);
  if (!group) {
    group = new Highlight();
    CSS.highlights.set(name, group);
  }
  const range = new Range();
  group.add(range);
  return { range, group };
}

/** Move an existing range to its current UTF-16 endpoints, avoiding writes to unchanged ends. */
export function reconcileHighlightEndpoints(
  range: Range,
  projection: TextProjection,
  start: number,
  end: number,
) {
  const first = projection.boundaryAt(start);
  const last = projection.boundaryAt(end);
  if (range.startContainer !== first.node || range.startOffset !== first.offset)
    range.setStart(first.node, first.offset);
  if (range.endContainer !== last.node || range.endOffset !== last.offset)
    range.setEnd(last.node, last.offset);
}
