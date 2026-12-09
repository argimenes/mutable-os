/** Translate directed native selections for one mounted, single-Text-node occurrence.
 *
 * Glossary
 * [Occurrence](../../ontology/glossary.md#term-occurrence) — One mounted presentation of a Block.
 * [UTF-16 gap](../../ontology/glossary.md#term-utf16-unit) — A code-unit boundary measured from the start of this occurrence’s Text node.
 * [Anchor/head](../../ontology/glossary.md#concept-selection) — The fixed and moving ends of the directed native selection.
 */
import type { BlockUtf16Gap } from '../sdk.ts';

export interface SelectionUnits {
  /** Fixed native selection endpoint in UTF-16 code units from the occurrence Text node’s start. */
  anchor: BlockUtf16Gap;
  /** Moving native endpoint measured in the same Text node’s UTF-16 code units. */
  head: BlockUtf16Gap;
}
/** Borrow the surface and its Text node for this mount. Read and install directed UTF-16
 * selection images in the surface's own Document. These operations cannot edit authored
 * content, start a composition or restore selection in a different occurrence. */
export function bindOccurrenceSelection(surface: HTMLElement, node: Text) {
  /** Browser composition or an uncancellable native edit may temporarily replace or wrap our Text node. Only this exact layout has a direct mapping to the Block. */
  function hasCanonicalTextNode() {
    return surface.firstChild === node && surface.lastChild === node;
  }
  /** Convert a node-relative DOM selection boundary to a UTF-16 gap in the occurrence’s single Text node. Container boundaries
   * map to the start or end of the only Text node. */
  function convertDomBoundaryToTextOffset(container: Node | null, unit: number): BlockUtf16Gap {
    if (!hasCanonicalTextNode()) throw Error('native text shape changed');
    if (container === node && Number.isInteger(unit) && unit >= 0 && unit <= node.length) {
      return unit;
    }
    if (container === surface && (unit === 0 || unit === 1)) {
      return unit ? node.length : 0;
    }
    throw Error('selection outside the editor');
  }
  /** Read both directed endpoints only when this occurrence contains them. Return UTF-16
   * units as supplied by the DOM. */
  function readDirectedUtf16Selection(): SelectionUnits | undefined {
    const nativeSelection = surface.ownerDocument.getSelection();
    if (
      !nativeSelection ||
      !hasCanonicalTextNode() ||
      !surface.contains(nativeSelection.anchorNode) ||
      !surface.contains(nativeSelection.focusNode)
    ) {
      return;
    }
    return {
      anchor: convertDomBoundaryToTextOffset(
        nativeSelection.anchorNode,
        nativeSelection.anchorOffset,
      ),
      head: convertDomBoundaryToTextOffset(nativeSelection.focusNode, nativeSelection.focusOffset),
    };
  }
  /** Install a directed native selection using Block-local UTF-16 gaps. An already matching selection stays untouched to preserve the browser caret. */
  function setDirectedUtf16Selection(anchor: BlockUtf16Gap, head: BlockUtf16Gap) {
    const nativeSelection = surface.ownerDocument.getSelection();
    if (
      nativeSelection?.anchorNode === node &&
      nativeSelection.focusNode === node &&
      nativeSelection.anchorOffset === anchor &&
      nativeSelection.focusOffset === head
    ) {
      return;
    }
    nativeSelection?.setBaseAndExtent(node, anchor, node, head);
  }
  return { convertDomBoundaryToTextOffset, readDirectedUtf16Selection, setDirectedUtf16Selection };
}
