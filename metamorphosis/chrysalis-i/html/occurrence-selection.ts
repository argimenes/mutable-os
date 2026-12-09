/** Translate directed native selections for one mounted, native text occurrence.
 *
 * Glossary
 * [Occurrence](../../ontology/glossary.md#term-occurrence) — One mounted presentation of a Block.
 * [UTF-16 gap](../../ontology/glossary.md#term-utf16-unit) — A code-unit boundary measured from the start of this occurrence.
 * [Anchor/head](../../ontology/glossary.md#concept-selection) — The fixed and moving ends of the directed native selection.
 */
import { createTextProjection, type TextProjection } from './text-projection.ts';
import type { BlockUtf16Gap } from '../sdk.ts';

export interface SelectionUnits {
  /** Fixed native selection endpoint in UTF-16 code units from the occurrence’s start. */
  anchor: BlockUtf16Gap;
  /** Moving native endpoint measured in the same Text node’s UTF-16 code units. */
  head: BlockUtf16Gap;
}
/** Borrow the surface and its Text node for this mount. Read and install directed UTF-16
 * selection images in the surface's own Document. These operations cannot edit authored
 * content, start a composition or restore selection in a different occurrence. */
export function bindOccurrenceSelection(surface: HTMLElement, source: Text | TextProjection) {
  const projection = 'boundaryAt' in source ? source : createTextProjection(surface, source);
  /** Translate one native endpoint from its run or direct-child boundary into occurrence UTF-16 units. */
  const convertDomBoundaryToTextOffset = projection.offsetAt;
  /** Keep direction when both endpoints belong to this occurrence's current committed DOM.
   * A browser-owned provisional wrapper has no canonical mapping until composition commits. */
  function readDirectedUtf16Selection(): SelectionUnits | undefined {
    const selection = surface.ownerDocument.getSelection();
    if (
      !selection ||
      !surface.contains(selection.anchorNode) ||
      !surface.contains(selection.focusNode)
    )
      return;
    try {
      return {
        anchor: projection.offsetAt(selection.anchorNode, selection.anchorOffset),
        head: projection.offsetAt(selection.focusNode, selection.focusOffset),
      };
    } catch {
      return;
    }
  }
  /** Install directed source offsets on their current native runs without moving an already
   * matching caret. Repartition can change the containing node while preserving the offset. */
  function setDirectedUtf16Selection(anchor: BlockUtf16Gap, head: BlockUtf16Gap) {
    const selection = surface.ownerDocument.getSelection();
    const start = projection.boundaryAt(anchor);
    const end = projection.boundaryAt(head);
    if (
      !selection ||
      (selection.anchorNode === start.node &&
        selection.anchorOffset === start.offset &&
        selection.focusNode === end.node &&
        selection.focusOffset === end.offset)
    )
      return;
    selection.setBaseAndExtent(start.node, start.offset, end.node, end.offset);
  }
  return { convertDomBoundaryToTextOffset, readDirectedUtf16Selection, setDirectedUtf16Selection };
}
