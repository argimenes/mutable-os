/**
 * Allocate underline and bracket lanes inside a single mounted occurrence. Different
 * physical rows and disjoint intervals can reuse a lane. The caller releases placements
 * when their measured fragment changes, or when their Segment retires.
 *
 * Glossary
 * [Fragment](../../ontology/glossary.md#term-fragment) — one local browser-shaped rectangle.
 * [Occurrence](../../ontology/glossary.md#term-occurrence) — the sole owner of these stroke allocations.
 */
import type { LocalRangeBox } from './browser-range-geometry.ts';

interface Band {
  /** Fixed vertical midpoint of the text fragment that established this physical line. */
  center: number;
  /** Occupied non-overlapping intervals per lane, ordered by their left edge. */
  lanes: Map<number, Interval[]>;
}
interface Interval {
  /** Inclusive physical left edge in local CSS pixels. */
  left: number;
  /** Exclusive right edge; a point reserves one CSS pixel for its visible stroke. */
  right: number;
}
export interface LaneClaim {
  /** Row to which this installed claim belongs, valid until released. */
  band: Band;
  /** Zero-based physical lane retained for this fragment. */
  lane: number;
  /** Interval inserted into the band's sorted lane. */
  interval: Interval;
}

/** Find the first item at or beyond a numerical coordinate without visiting unrelated rows. */
export function lowerBound<T>(items: readonly T[], coordinate: number, value: (item: T) => number) {
  let left = 0,
    right = items.length;
  while (left < right) {
    const mid = Math.floor((left + right) / 2);
    if (value(items[mid]) < coordinate) left = mid + 1;
    else right = mid;
  }
  return left;
}
const centerOf = (band: Band) => band.center;
const leftOf = (interval: Interval) => interval.left;

/** Keep stable lane claims across additions and removals. Each candidate tests only its
 * nearest neighbours in each considered lane. Deep coincident ranges can require a pass
 * across the actual overlap depth; unrelated physical lines do not enter the search. */
export class FragmentLanes {
  /** Nonempty mounted line bands, sorted by vertical midpoint in local CSS pixels. */
  readonly #bands: Band[] = [];
  claim(box: LocalRangeBox, preferred?: number): LaneClaim {
    const center = box.y + box.height / 2;
    const index = lowerBound(this.#bands, center, centerOf);
    const bandCandidates = [this.#bands[index - 1], this.#bands[index]].filter(
      (band): band is Band => !!band && band.center >= box.y && band.center < box.y + box.height,
    );
    let band = bandCandidates.sort(
      (a, b) => Math.abs(a.center - center) - Math.abs(b.center - center),
    )[0];
    if (!band) {
      band = { center, lanes: new Map() };
      this.#bands.splice(index, 0, band);
    }
    const interval = { left: box.x, right: box.x + (box.width || 1) };
    function tryLane(lane: number): LaneClaim | undefined {
      const items = band.lanes.get(lane) ?? [];
      const at = lowerBound(items, interval.left, leftOf);
      if (
        (at > 0 && items[at - 1].right > interval.left) ||
        (at < items.length && items[at].left < interval.right)
      )
        return;
      items.splice(at, 0, interval);
      band.lanes.set(lane, items);
      return { band, lane, interval };
    }
    if (preferred !== undefined) {
      const retained = tryLane(preferred);
      if (retained) return retained;
    }
    for (let lane = 0; ; lane++) {
      const claim = tryLane(lane);
      if (claim) return claim;
    }
  }
  /** Withdraw an individual interval. Compatible neighbouring assignments stay installed,
   * even when a lower-numbered lane becomes free. Empty bands release their directory slot. */
  release(claim: LaneClaim) {
    const { band, lane, interval } = claim;
    const items = band.lanes.get(lane)!;
    items.splice(lowerBound(items, interval.left, leftOf), 1);
    if (!items.length) band.lanes.delete(lane);
    if (!band.lanes.size) this.#bands.splice(lowerBound(this.#bands, band.center, centerOf), 1);
  }
}
