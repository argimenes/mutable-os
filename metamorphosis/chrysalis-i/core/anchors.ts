import type { Diagnostics } from '../sdk.ts';

// A gap has two possible referents: the scalar on its left or on its right
// (including the start/end sentinels). Sorting left before right makes an
// insertion a translation of a single suffix, even at a shared boundary.
// An even key refers left and an odd key refers right at the same scalar gap.
// The two sets identify Properties using this handle as their start or end.
// Moving a page base translates every member without replacing those handles.
// The half split leaves space for growth. Waiting until a quarter remains
// before merging avoids ping-pong on alternating edits. These inherited
// packing parameters have no recorded per-constant calibration.
const PAGE_CAPACITY = 128;
const SPLIT_AT = PAGE_CAPACITY / 2;
const MERGE_BELOW = PAGE_CAPACITY / 4;

export interface Anchor {
  page: Page;
  offset: number;
  start: Set<number>;
  end: Set<number>;
}
interface Page {
  base: number;
  items: Anchor[];
}
export function key(anchor: Anchor) {
  return anchor.page.base + anchor.offset;
}
export function gap(anchor: Anchor) {
  return Math.floor(key(anchor) / 2);
}

function lowerBound(n: number, precedes: (i: number) => boolean) {
  let lo = 0,
    hi = n;
  while (lo < hi) {
    const mid = Math.floor((lo + hi) / 2);
    if (precedes(mid)) lo = mid + 1;
    else hi = mid;
  }
  return lo;
}

export class Anchors {
  #pages: Page[] = [];
  #work: Diagnostics;
  constructor(work: Diagnostics) {
    this.#work = work;
  }

  #page(k: number) {
    return lowerBound(this.#pages.length, (i) => {
      this.#work.anchorIndexSteps++;
      return key(this.#pages[i].items.at(-1)!) < k;
    });
  }
  #slot(page: Page, k: number) {
    return lowerBound(page.items.length, (i) => {
      this.#work.anchorIndexSteps++;
      return key(page.items[i]) < k;
    });
  }
  acquire(k: number, side: 'start' | 'end', id: number) {
    const pages = this.#pages;
    const p = Math.max(0, Math.min(this.#page(k), pages.length - 1));
    const page = pages[p] ?? (pages[p] = { base: 0, items: [] });
    const i = this.#slot(page, k);
    let handle = page.items[i];
    if (!handle || key(handle) !== k) {
      handle = { page, offset: k - page.base, start: new Set(), end: new Set() };
      this.#work.liveAnchors++;
      this.#work.anchorIndexSteps += page.items.length - i + 1;
      page.items.splice(i, 0, handle);
      if (page.items.length > PAGE_CAPACITY) {
        const next = { base: page.base, items: page.items.splice(SPLIT_AT) };
        for (const h of next.items) h.page = next;
        this.#work.anchorIndexSteps += next.items.length + pages.length - p;
        pages.splice(p + 1, 0, next);
      }
    }
    handle[side].add(id);
    return handle;
  }
  release(handle: Anchor, side: 'start' | 'end', id: number) {
    handle[side].delete(id);
    if (handle.start.size || handle.end.size) return;
    const page = handle.page,
      k = key(handle);
    if (page.items.length === 1) {
      const i = this.#page(k);
      this.#work.anchorIndexSteps += this.#pages.length - i;
      this.#pages.splice(i, 1);
    } else {
      const i = this.#slot(page, k);
      this.#work.anchorIndexSteps += page.items.length - i;
      page.items.splice(i, 1);
      // Keep an alternating pattern of deletions from leaving a directory
      // containing a single handle per page.
      if (page.items.length < MERGE_BELOW && this.#pages.length > 1) {
        const p = this.#page(key(page.items[0]));
        // Prefer the left sibling when it can accommodate a quarter page.
        const left = p && this.#pages[p - 1].items.length <= PAGE_CAPACITY - MERGE_BELOW ? p - 1 : p;
        const first = this.#pages[left],
          next = this.#pages[left + 1];
        if (next && first.items.length + next.items.length <= PAGE_CAPACITY) {
          for (const h of next.items) {
            h.offset += next.base - first.base;
            h.page = first;
            first.items.push(h);
          }
          this.#work.anchorIndexSteps += next.items.length + this.#pages.length - left - 1;
          this.#pages.splice(left + 1, 1);
        }
      }
    }
    this.#work.liveAnchors--;
  }
  between(lo: number, hi: number, visit: (anchor: Anchor) => void) {
    for (let p = this.#page(lo); p < this.#pages.length; p++) {
      const page = this.#pages[p];
      for (let i = this.#slot(page, lo); i < page.items.length; i++) {
        this.#work.anchorIndexSteps++;
        const h = page.items[i];
        if (key(h) > hi) return;
        visit(h);
      }
    }
  }
  // Both forward and inverse keep the surviving order. The writer detaches
  // non-invertible boundaries before moving any suffix.
  shift(from: number, amount: number) {
    if (!amount) return;
    for (let i = this.#page(from); i < this.#pages.length; i++) {
      const page = this.#pages[i];
      this.#work.anchorIndexSteps++;
      if (key(page.items[0]) >= from) page.base += amount;
      else {
        for (let j = this.#slot(page, from); j < page.items.length; j++) {
          page.items[j].offset += amount;
          this.#work.anchorsRelocated++;
        }
      }
    }
  }
  clear() {
    for (const p of this.#pages) this.#work.liveAnchors -= p.items.length;
    this.#pages.length = 0;
  }
}
