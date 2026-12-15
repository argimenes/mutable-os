/** Project scalar identities over one Block, using a directory of lazily raised
 * pages. The editor advances the authoritative text first. This projection only
 * preserves materialised identities when an edit moves their scalars.
 *
 * Glossary
 * [Chrysalis Cell](../../ontology/glossary.md#term-cell) — A working identity for one scalar occurrence, retained when edits move that scalar within the projection.
 * [Cell page](../../ontology/glossary.md#term-cell-page) — A bounded group of consecutive scalar slots materialised together on demand.
 * [Directory](../../ontology/glossary.md#term-directory) — Ordered index that identifies which bounded part contains a requested position.
 * [Unicode scalar](../../ontology/glossary.md#term-unicode-scalar) — A Unicode code point other than a surrogate (U+D800–U+DFFF).
 * [Projection](../../ontology/glossary.md#term-projection) — A derived representation of authoritative state for a consumer, such as a sequence of Cells or an on-screen occurrence.
 * [Text splice](../../ontology/glossary.md#term-splice) — One replacement described by its starting gap, the removed text and the inserted text.
 * [Scalar index](../../ontology/glossary.md#term-scalar-index) — Zero-based position of an existing Unicode scalar inside its Block.
 * [Object identity](../../ontology/glossary.md#term-object-identity) — Two references can designate the same live object even after its address within an ordered sequence changes.
 */
import type { Cell } from '../sdk.ts';
import { replaceDirectoryPageSpan } from './directory.ts';

// I1-C compared neighbouring and random reads, allocations and reference copies.
// Its adopted page size bounds the objects created by a single miss.
const CELLS_PER_PAGE = 256;

/** One contiguous span [endScalarGap - scalarCount, endScalarGap) in the Block.
 * The directory can represent a large unseen insertion using only spans.
 * After reconciliation a page can contain both surviving Cells and empty
 * slots for newly inserted scalars. Its first read of an empty slot fills the gaps.
 * A present slot array has exactly scalarCount positions. For example [A, hole, B]
 * retains both neighbours of an insertion. Replacing a page transfers references
 * before recomputing cumulative ends through the suffix. At the end of the splice
 * the previous page ends exactly where this page begins, including at zero. */
interface CellPage {
  /** Exclusive Block-local scalar gap after this page. Reconciliation recomputes this cumulative
   * end through the suffix. */
  endScalarGap: number;
  /** Number of scalar slots covered by this page, including slots without a Cell object. Determines
   * its start together with endScalarGap. */
  scalarCount: number;
  /** Page-local references retained by this projection. Undefined means no array has been needed.
   * Empty slots in an allocated array have no Cell identity yet. */
  materialisedCells?: (Cell | undefined)[];
}

/** Optional totals for Cell allocation, survivor copies, removed identities,
 * cumulative ends rewritten and page-search comparisons. */
export interface CellWork {
  /** Cumulative number of frozen Cell objects created while filling missing slots. Allocating a
   * page or slot array contributes zero. */
  cellObjectsCreated: number;
  /** Cumulative surviving Cell references assigned to replacement page slots. Untouched pages and
   * empty source slots contribute zero. */
  survivingReferencesTransferred: number;
  /** Cumulative occupied slots in the removed scalar interval discarded by reconciliation. Closing
   * the directory adds zero; other consumers may still retain the objects. */
  removedCellReferencesDropped: number;
  /** One per page whose cumulative scalar end is assigned after a replacement, including surviving
   * suffix pages even if their value is unchanged. Initial partitioning adds zero. */
  pageEndsRewritten: number;
  /** One per binary-search loop comparison with a page's exclusive end, during lookup and
   * reconciliation. Searching a one-page directory takes zero comparisons. */
  pageSearchComparisons: number;
}

/** Give each requested scalar a stable identity for the lifetime of this
 * projection. The editor owns the text. This directory owns its pages and
 * borrows a reader for the editor's current text. Cells are frozen because
 * editing goes through the writer and several readers may hold the same Cell.
 * A surviving scalar keeps its object when its index changes. */
export class CellDirectory {
  /** Ordered projection-owned spans covering the installed text. Surviving Cells can move between
   * these pages when it changes. */
  #pages: CellPage[] = [];
  /** Borrowed reader of current authoritative text in Block-local scalar gaps. Release severs that
   * reference. */
  #readScalarRange: (startScalarGap: number, endScalarGap: number) => string;
  /** Optional caller-owned cumulative instrumentation. Absence also skips the scan that counts
   * removed materialised slots. */
  #workCounters?: CellWork;

  /** Partition a Block of initialScalarCount scalars before any Cell is requested.
   * The borrowed reader must return the text between two Block-local scalar gaps. */
  constructor(
    initialScalarCount: number,
    readScalarRange: (startScalarGap: number, endScalarGap: number) => string,
    workCounters?: CellWork,
  ) {
    this.#readScalarRange = readScalarRange;
    this.#workCounters = workCounters;
    for (let start = 0; start < initialScalarCount; start += CELLS_PER_PAGE) {
      const endScalarGap = Math.min(initialScalarCount, start + CELLS_PER_PAGE);
      this.#pages.push({ scalarCount: endScalarGap - start, endScalarGap });
    }
  }
  /** Number of scalar slots represented, including unmaterialised positions. Release empties the directory. */
  get scalarLength() {
    return this.#pages.at(-1)?.endScalarGap ?? 0;
  }

  /** Locate the page covering a Block-local scalar offset by its exclusive end.
   * At an internal boundary use the page on the right. Reconciliation may also
   * pass the final gap; use the last page, or insertion slot zero in an empty directory. */
  #findPageIndexForScalarOffset(scalarOffset: number): number {
    let low = 0;
    let high = this.#pages.length - 1;
    while (low < high) {
      if (this.#workCounters) {
        this.#workCounters.pageSearchComparisons++;
      }
      const middle = (low + high) >>> 1;
      if (this.#pages[middle].endScalarGap <= scalarOffset) {
        low = middle + 1;
      } else {
        high = middle;
      }
    }
    return low;
  }

  /** Return the Cell for a zero-based scalar index in this Block, or undefined
   * for a noninteger or out-of-range index. Repeated reads return the same object.
   *
   * A hit needs only a directory search and a page-local lookup. On a miss,
   * one bounded text read supplies neighbouring scalars together, so later
   * reads in that page can reuse their Cells. Allocate slots as needed and
   * freeze only missing identities. With diagnostics, charge search comparisons
   * and each new Cell. The page strategy and its alternatives were measured in
   * [I1-C](../CONSOLIDATION.md).
   *
   * Pseudocode
   * Find the page containing this scalar. Return its Cell right away if the slot is filled.
   * Otherwise read that page’s text once and fill its missing slots.
   * Example: reading “b” can allocate the nearby “c” so a later lookup reuses that object.
   */
  getOrMaterialiseCell(scalarIndex: number): Cell | undefined {
    if (!Number.isInteger(scalarIndex) || scalarIndex < 0 || scalarIndex >= this.scalarLength) {
      return;
    }

    const pageIndex = this.#findPageIndexForScalarOffset(scalarIndex);
    const containingPage = this.#pages[pageIndex];
    const pageStartScalarGap = containingPage.endScalarGap - containingPage.scalarCount;
    const requestedCellSlot = scalarIndex - pageStartScalarGap;

    const materialisedCells = containingPage.materialisedCells ??= new Array(containingPage.scalarCount);
    if (!materialisedCells[requestedCellSlot]) {
      const pageText = this.#readScalarRange(pageStartScalarGap, containingPage.endScalarGap);
      let currentCellSlot = 0;
      for (const scalarText of pageText) {
        if (!materialisedCells[currentCellSlot]) {
          materialisedCells[currentCellSlot] = Object.freeze({ scalar: scalarText });
          if (this.#workCounters) {
            this.#workCounters.cellObjectsCreated++;
          }
        }
        currentCellSlot++;
      }
    }

    return materialisedCells[requestedCellSlot];
  }

  /** Reconcile this projection with one text replacement already accepted by
   * its editor. startScalarGap and removedScalars describe the old Block.
   * insertedScalars counts the replacement. Preserve every surviving Cell
   * reference, leave inserted slots empty and repair subsequent page ends.
   * The writer has installed the new text, so copying survivors must use the old
   * pages. The next lookup can then read the new text at the repaired positions.
   *
   * Pseudocode
   * Take surviving Cell references from the two old boundary pages and place them at their new offsets.
   * Leave the replacement’s slots empty. Replace the touched pages and repair cumulative ends.
   * Example: replacing the middle of “abc” with “XY” preserves the original “a” and “c” objects.
   *   Later reads allocate the Cells for “X” and “Y” from the committed text.
   */
  reconcileCellsAfterTextReplacement(
    startScalarGap: number,
    removedScalars: number,
    insertedScalars: number,
  ) {
    const endScalarGap = startScalarGap + removedScalars;
    const firstPageIndex = this.#findPageIndexForScalarOffset(startScalarGap);
    const lastPageIndex = this.#findPageIndexForScalarOffset(endScalarGap);
    const left = this.#pages[firstPageIndex];
    const right = this.#pages[lastPageIndex];
    const prefixLength = left ? startScalarGap - (left.endScalarGap - left.scalarCount) : 0;
    const suffixLength = right ? right.endScalarGap - endScalarGap : 0;
    const totalLength = prefixLength + insertedScalars + suffixLength;

    // Balance the replacement pages so repeated small edits do not accumulate
    // tiny tail pages. Unaffected pages keep their existing identity arrays.
    const replacementPages: CellPage[] = [];
    const pageCount = Math.ceil(totalLength / CELLS_PER_PAGE);
    const width = pageCount ? Math.ceil(totalLength / pageCount) : CELLS_PER_PAGE;
    for (let start = 0; start < totalLength; start += width) {
      replacementPages.push({ scalarCount: Math.min(width, totalLength - start), endScalarGap: 0 });
    }

    // Indices in the old boundary pages are local. Destination offsets are in
    // the concatenated prefix + insertion + suffix. Leaving the middle sparse
    // keeps an unseen paste cheap even when both boundaries have been raised.
    const transferSurvivingCells = (
      source: CellPage | undefined,
      sourceSlot: number,
      count: number,
      destinationOffset: number,
    ) => {
      if (!source?.materialisedCells) {
        return;
      }
      for (let step = 0; step < count; step++) {
        const survivor = source.materialisedCells[sourceSlot + step];
        if (!survivor) {
          continue;
        }
        const offset = destinationOffset + step;
        const page = replacementPages[Math.floor(offset / width)];
        const slots = (page.materialisedCells ??= new Array(page.scalarCount));
        slots[offset % width] = survivor;
        if (this.#workCounters) {
          this.#workCounters.survivingReferencesTransferred++;
        }
      }
    };
    transferSurvivingCells(left, 0, prefixLength, 0);
    transferSurvivingCells(
      right,
      (right?.scalarCount ?? 0) - suffixLength,
      suffixLength,
      totalLength - suffixLength,
    );

    // Dropping pages releases our ownership. Only diagnostics need to visit
    // removed slots to distinguish actual objects from unmaterialised holes.
    if (this.#workCounters) {
      for (let pageIndex = firstPageIndex; pageIndex <= lastPageIndex; pageIndex++) {
        const oldPage = this.#pages[pageIndex];
        if (!oldPage?.materialisedCells) {
          continue;
        }
        const pageStartScalar = oldPage.endScalarGap - oldPage.scalarCount;
        const pastRemoved = Math.min(oldPage.scalarCount, endScalarGap - pageStartScalar);
        for (let slot = Math.max(0, startScalarGap - pageStartScalar); slot < pastRemoved; slot++) {
          if (oldPage.materialisedCells[slot]) {
            this.#workCounters.removedCellReferencesDropped++;
          }
        }
      }
    }
    this.#pages = replaceDirectoryPageSpan(this.#pages, firstPageIndex, lastPageIndex, replacementPages);
    // Restore cumulative ends through the suffix before the next lookup.
    let cumulativeScalarEnd = this.#pages[firstPageIndex - 1]?.endScalarGap ?? 0;
    for (let pageIndex = firstPageIndex; pageIndex < this.#pages.length; pageIndex++) {
      const page = this.#pages[pageIndex];
      cumulativeScalarEnd += page.scalarCount;
      page.endScalarGap = cumulativeScalarEnd;
      if (this.#workCounters) {
        this.#workCounters.pageEndsRewritten++;
      }
    }
  }
  /** Drop every page and the borrowed text reader. Existing external Cell references keep their own frozen scalar. */
  releasePagesAndReader() {
    this.#pages = [];
    this.#readScalarRange = () => '';
  }
}
