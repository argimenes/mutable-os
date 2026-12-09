/**
 * Bound cold reads on a densely annotated search page. A posting names an authored
 * segment. Small pages carry their postings inline. A dense page instead stores the
 * addresses of occupied intervals and point gaps; each addressed row contains only
 * segments covering that entire interval or coincident with that point. This directory
 * belongs to the saved search edition and never participates in live endpoint maintenance.
 *
 * Glossary
 * [Scalar gap](../../ontology/glossary.md#term-text-gap) — source boundary counted from one Text Block's start.
 * [Segment](../../ontology/glossary.md#term-segment) — identified extent of one Standoff Property.
 */
import type { SourceInterval, StandoffAnchor } from '../sdk.ts';

/** Maximum page text in scalars. A power of two lets a positive bucket key encode its
 * complete binary-tree interval. This uncalibrated size trades extra edge text for I/O. */
export const PAGE_SCALARS = 512;
/** Maximum surplus posting candidates decoded with one sparse page, regardless of how
 * many segments touch adjacent scalars. The threshold counts postings, has no timing
 * calibration and does not affect semantics. */
export const INLINE_POSTINGS = 32;

/** Partition a dense page's postings by their exact coverage in page coordinates. The
 * root key 1 covers [0,512), its children cover the halves, and leaf 512+i covers [i,i+1).
 * Negative key -(i+1) denotes the single point gap i, including an EOF at 512. An extent
 * uses at most two aligned intervals at each level. This bounds replication with depth. */
export function partitionPagePostings<T extends { anchor: StandoffAnchor }>(
  postings: readonly T[],
  origin: number,
) {
  const buckets = new Map<number, T[]>();
  function appendPosting(key: number, posting: T) {
    const bucket = buckets.get(key);
    if (bucket) bucket.push(posting);
    else buckets.set(key, [posting]);
  }
  for (const posting of postings) {
    const anchor = posting.anchor;
    if (anchor.kind === 'point') {
      appendPosting(-(anchor.at - origin + 1), posting);
      continue;
    }
    // Consume unpaired children from the left and right edges. Each remaining adjacent
    // pair is represented by its one parent at the next level. Bounds remain half-open.
    let left = PAGE_SCALARS + Math.max(0, anchor.start - origin);
    let right = PAGE_SCALARS + Math.min(PAGE_SCALARS, anchor.end - origin);
    while (left < right) {
      if (left % 2 === 1) appendPosting(left++, posting);
      if (right % 2 === 1) appendPosting(--right, posting);
      left = Math.floor(left / 2);
      right = Math.floor(right / 2);
    }
  }
  return buckets;
}

/** Decide whether every posting under this key contributes to the given source interval.
 * The at-most 1536 possible keys bound the directory read independently of annotation
 * density. Invalid addresses refuse a corrupted index before the next I/O. */
export function bucketIntersectsFragment(
  key: number,
  origin: number,
  interval: SourceInterval,
  includesEndPoint: boolean,
) {
  if (
    !Number.isSafeInteger(key) ||
    key === 0 ||
    key < -(PAGE_SCALARS + 1) ||
    key >= 2 * PAGE_SCALARS
  )
    throw Error('Invalid posting bucket');
  if (key < 0) {
    const gap = origin - key - 1;
    return (
      interval.start <= gap && (gap < interval.end || (gap === interval.end && includesEndPoint))
    );
  }
  const firstKeyAtLevel = 2 ** Math.floor(Math.log2(key));
  const width = PAGE_SCALARS / firstKeyAtLevel;
  const start = origin + (key - firstKeyAtLevel) * width;
  return interval.start < interval.end && start < interval.end && interval.start < start + width;
}
