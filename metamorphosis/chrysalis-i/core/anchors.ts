/**
 * Keep standoff endpoints attached to their chosen neighbours as text changes.
 * Properties owns the records. This ordered directory shares one mutable handle
 * per (block-local scalar gap, affinity) among all records using that endpoint.
 * Both the ID table and the interval tree borrow these handles.
 *
 * At scalar gap g, key 2*g sticks to the left neighbour and 2*g+1 sticks to
 * the right. Inserting before the right neighbour translates a single suffix.
 * Example: inserting two scalars at gap 3 leaves key 6 fixed and moves key 7
 * to 11. Empty-text boundaries use the same encoding.
 *
 * Glossary
 * [Standoff anchor handle](../../ontology/glossary.md#term-anchor-handle) — A shared mutable endpoint owned by a Block’s anchor directory.
 * [Endpoint affinity](../../ontology/glossary.md#term-affinity) — The side of a gap an endpoint follows when text is inserted exactly there.
 * [Text gap](../../ontology/glossary.md#term-text-gap) — A boundary between scalars, including the two ends of the text.
 * [Text coordinates](../../ontology/glossary.md#term-coordinates) — The origin and unit used to interpret an index or gap in text.
 * [Directory page](../../ontology/glossary.md#term-page) — Grouping of ordered endpoint handles that share one base.
 * [Unicode scalar](../../ontology/glossary.md#term-unicode-scalar) — A Unicode code point other than a surrogate (U+D800–U+DFFF).
 */
import type { Diagnostics } from '../sdk.ts';

// Counts of distinct handles. Splitting a full page halfway leaves slack.
// A quarter-full merge trigger avoids splitting again on the next insertion.
// These inherited packing parameters have no recorded individual calibration.
const PAGE_CAPACITY = 128;
const SPLIT_AT = PAGE_CAPACITY / 2;
const MERGE_BELOW = PAGE_CAPACITY / 4;

/** Identity survives page movement. offset is in encoded-key units relative
 * to the current page base. The sets identify start/end users independently
 * of the encoded left/right affinity. Final release unlinks the handle. */
export interface Anchor {
  /** Page whose base currently participates in this handle's key. Reassigned when pages split or
   * merge; borrowers keep the same Anchor. */
  page: Page;
  /** Distance in encoded-key units from page.base. Their sum encodes both the scalar gap and the
   * endpoint's insertion affinity. */
  offset: number;
  /** Property IDs currently borrowing this handle for a range start. The same handle can also have
   * end users. */
  start: Set<number>;
  /** Property IDs borrowing this handle for a range end. Final detachment from both sets makes the
   * handle reclaimable. */
  end: Set<number>;
}

/** Nonempty directory pages are globally ordered. Within one page moving
 * base translates all keys, preserving intra-page offsets and identity. */
interface Page {
  /** Shared origin in encoded-key units. Moving a whole suffix page changes this origin once for
   * all its handles. */
  base: number;
  /** Distinct handles in ascending encoded-key order. A live page is nonempty and its last key
   * precedes the next page's first. */
  items: Anchor[];
}

export function readEncodedAnchorKey(anchor: Anchor) {
  return anchor.page.base + anchor.offset;
}

export function readAnchorScalarGap(anchor: Anchor) {
  return Math.floor(readEncodedAnchorKey(anchor) / 2);
}

/** In a sorted sequence find the first entry that does not precede the
 * query. Returns length when the key lies after the last entry. */
function findFirstNonPrecedingIndex(length: number, precedes: (index: number) => boolean) {
  let lower = 0;
  let upper = length;
  while (lower < upper) {
    const middle = Math.floor((lower + upper) / 2);
    if (precedes(middle)) {
      lower = middle + 1;
    } else {
      upper = middle;
    }
  }
  return lower;
}

/** One directory per Block's Property store. Its callers detach irreversibly
 * consumed endpoints before requesting suffix movement, so the keys of
 * remaining handles stay distinct and ordered through forward and undo. */
export class Anchors {
  /** Ordered nonempty pages owned by this Block's anchor index. An empty directory has no live
   * endpoints. */
  #pages: Page[] = [];
  /** Borrowed runtime diagnostics for handle lifetime, search and relocation; shared with the
   * writer. */
  #work: Diagnostics;
  constructor(work: Diagnostics) {
    this.#work = work;
  }

  /** Search page maxima; a result equal to page count means append. */
  #findPageIndexForKey(targetKey: number) {
    return findFirstNonPrecedingIndex(this.#pages.length, (index) => {
      this.#work.anchorIndexSteps++;
      return readEncodedAnchorKey(this.#pages[index].items.at(-1)!) < targetKey;
    });
  }

  /** Find the first equal-or-greater encoded key within this page. Both
   * directory lookups charge the caller's diagnostic search counter. */
  #findSlotIndexForKey(page: Page, targetKey: number) {
    return findFirstNonPrecedingIndex(page.items.length, (index) => {
      this.#work.anchorIndexSteps++;
      return readEncodedAnchorKey(page.items[index]) < targetKey;
    });
  }

  /** Bind one Property endpoint to a key. A shared key adds only the ID.
   * First use inserts a handle and may split a page. Both halves keep the
   * same base so updating moved handles' page pointers preserves every key. */
  attachPropertyEndpoint(targetKey: number, endpoint: 'start' | 'end', propertyId: number) {
    const pages = this.#pages;
    const pageIndex = Math.max(0, Math.min(this.#findPageIndexForKey(targetKey), pages.length - 1));
    let page = pages[pageIndex];
    if (!page) {
      page = { base: 0, items: [] };
      pages[pageIndex] = page;
    }
    const slot = this.#findSlotIndexForKey(page, targetKey);
    let handle = page.items[slot];
    if (!handle || readEncodedAnchorKey(handle) !== targetKey) {
      handle = { page, offset: targetKey - page.base, start: new Set(), end: new Set() };
      this.#work.liveAnchors++;
      this.#work.anchorIndexSteps += page.items.length - slot + 1;
      page.items.splice(slot, 0, handle);
      if (page.items.length > PAGE_CAPACITY) {
        const upperPage = { base: page.base, items: page.items.splice(SPLIT_AT) };
        for (const moved of upperPage.items) {
          moved.page = upperPage;
        }
        this.#work.anchorIndexSteps += upperPage.items.length + pages.length - pageIndex;
        pages.splice(pageIndex + 1, 0, upperPage);
      }
    }
    handle[endpoint].add(propertyId);
    return handle;
  }

  /** Remove a previously acquired membership. Unlink the handle only when
   * neither endpoint set has remaining users. An underfull page may then
   * absorb its neighbour, preserving the absolute keys of all survivors. */
  detachPropertyEndpoint(handle: Anchor, endpoint: 'start' | 'end', propertyId: number) {
    handle[endpoint].delete(propertyId);
    if (handle.start.size || handle.end.size) {
      return;
    }

    const page = handle.page;
    const targetKey = readEncodedAnchorKey(handle);
    if (page.items.length === 1) {
      const pageIndex = this.#findPageIndexForKey(targetKey);
      this.#work.anchorIndexSteps += this.#pages.length - pageIndex;
      this.#pages.splice(pageIndex, 1);
    } else {
      const slot = this.#findSlotIndexForKey(page, targetKey);
      this.#work.anchorIndexSteps += page.items.length - slot;
      page.items.splice(slot, 1);
      if (page.items.length < MERGE_BELOW && this.#pages.length > 1) {
        this.#mergeUnderfullPage(page);
      }
    }
    this.#work.liveAnchors--;
  }

  /** Try the left neighbour when it has room for a quarter page, otherwise
   * try the right. Failure to fit leaves both pages valid as they are. */
  #mergeUnderfullPage(page: Page) {
    const index = this.#findPageIndexForKey(readEncodedAnchorKey(page.items[0]));
    const canUseLeft =
      index > 0 && this.#pages[index - 1].items.length <= PAGE_CAPACITY - MERGE_BELOW;
    const lowerIndex = canUseLeft ? index - 1 : index;
    const lowerPage = this.#pages[lowerIndex];
    const upperPage = this.#pages[lowerIndex + 1];
    if (!upperPage || lowerPage.items.length + upperPage.items.length > PAGE_CAPACITY) {
      return;
    }

    const baseDifference = upperPage.base - lowerPage.base;
    for (const moved of upperPage.items) {
      moved.offset += baseDifference;
      moved.page = lowerPage;
      lowerPage.items.push(moved);
    }
    this.#work.anchorIndexSteps += upperPage.items.length + this.#pages.length - lowerIndex - 1;
    this.#pages.splice(lowerIndex + 1, 1);
  }

  /** Visit borrowed handles in inclusive encoded-key order. Used during
   * planning, before detachment can change the directory being traversed. */
  visitAnchorsInKeyRange(firstKey: number, lastKey: number, visit: (anchor: Anchor) => void) {
    for (let index = this.#findPageIndexForKey(firstKey); index < this.#pages.length; index++) {
      const page = this.#pages[index];
      for (let slot = this.#findSlotIndexForKey(page, firstKey); slot < page.items.length; slot++) {
        this.#work.anchorIndexSteps++;
        const handle = page.items[slot];
        if (readEncodedAnchorKey(handle) > lastKey) {
          return;
        }
        visit(handle);
      }
    }
  }

  /** Translate keys >= firstKey by a signed distance in encoded-key units.
   * Whole suffix pages cost one base write each. Only the straddling page
   * needs individual handle writes. No ID sets or interval nodes are rebuilt.
   *
   * Pseudocode
   * Find the first page that can contain an endpoint at or beyond the cutoff.
   * If the whole page moves, change its base once. If the cutoff falls inside the page,
   *   move just the handles at or beyond it.
   * Example: after inserting at the start of a Block, a page of later marks can follow its
   *   text with one base change while the marks keep their existing handles.
   */
  translateAnchorSuffix(firstKey: number, keyDelta: number) {
    if (!keyDelta) {
      return;
    }
    for (let index = this.#findPageIndexForKey(firstKey); index < this.#pages.length; index++) {
      const page = this.#pages[index];
      this.#work.anchorIndexSteps++;
      if (readEncodedAnchorKey(page.items[0]) >= firstKey) {
        page.base += keyDelta;
      } else {
        for (
          let slot = this.#findSlotIndexForKey(page, firstKey);
          slot < page.items.length;
          slot++
        ) {
          page.items[slot].offset += keyDelta;
          this.#work.anchorsRelocated++;
        }
      }
    }
  }

  /** Drop this store's directory and subtract its remaining handles from the
   * shared live count. The owner has finished using the borrowed intervals. */
  releaseAllAnchorPages() {
    for (const page of this.#pages) {
      this.#work.liveAnchors -= page.items.length;
    }
    this.#pages.length = 0;
  }
}
