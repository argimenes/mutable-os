import type {
  AnnotationType,
  Diagnostics,
  Mark,
  MarkDetail,
  PropertyChange,
  Splice,
  Work,
} from '../sdk.ts';
import { Anchors, gap, key, type Anchor } from './anchors.ts';
import { Intervals } from './intervals.ts';
import { reanchor } from './ranges.ts';

interface Entry {
  id: number;
  segment: number;
  policy: AnnotationType;
  start: Anchor;
  end: Anchor;
}
function snapshot(e: Entry): Mark {
  return Object.freeze({
    id: e.id,
    segment: e.segment,
    type: e.policy.key,
    start: gap(e.start),
    end: gap(e.end),
  });
}
const order = (marks: Mark[]) => marks.sort((a, b) => a.id - b.id);

// Logical order and intersection maxima reference the same sparse gap handles.
// Only irreversible referent changes need numerical pre/post images in history.
export class Properties {
  #records = new Map<number, Entry>();
  #anchors: Anchors;
  #intervals: Intervals;
  #work: Work;
  #diag: Diagnostics;
  constructor(work: Work, diag: Diagnostics) {
    this.#anchors = new Anchors(diag);
    this.#intervals = new Intervals(diag);
    this.#work = work;
    this.#diag = diag;
  }
  get(id: number) {
    const entry = this.#records.get(id);
    return entry && snapshot(entry);
  }
  all() {
    return order(Array.from(this.#records.values(), snapshot));
  }
  intersect(a: number, b: number) {
    const hits: Mark[] = [];
    if (a < b)
      this.#intervals.intersect(a, b, (id) => {
        this.#work.segmentVisits++;
        hits.push(this.get(id)!);
      });
    return order(hits);
  }
  #ids(lo: number, hi: number) {
    const ids = new Set<number>();
    this.#anchors.between(lo, hi, (h) => {
      for (const id of h.start) ids.add(id);
      for (const id of h.end) ids.add(id);
    });
    return ids;
  }
  boundaries(at: number) {
    return [...this.#ids(2 * at, 2 * at + 1)];
  }
  plan(s: Splice): PropertyChange[] {
    if (!s.removedScalars) return [];
    const end = s.at + s.removedScalars;
    const ids = this.#ids(2 * s.at + 1, 2 * end);
    // If neither referent was consumed, a replacement can still change
    // membership at the cut edges. Pure deletion only needs the exact pair
    // spanning the cut: its outward referents survive but its range is empty.
    if (s.insertedScalars) {
      this.#anchors.between(2 * s.at, 2 * s.at, (h) => {
        for (const id of h.start) ids.add(id);
      });
      this.#anchors.between(2 * end + 1, 2 * end + 1, (h) => {
        for (const id of h.end) ids.add(id);
      });
    } else {
      for (const id of this.#intervals.exact(2 * s.at, 2 * end + 1)) ids.add(id);
    }
    const changes: PropertyChange[] = [];
    for (const id of ids) {
      this.#work.segmentVisits++;
      const e = this.#records.get(id)!,
        before = snapshot(e);
      const after = reanchor(before, s.at, end, s.insertedScalars, e.policy);
      if (!after) {
        changes.push({ kind: 'retired', before });
        continue;
      }
      const rebound = (h: Anchor, pos: number) => {
        const k = key(h);
        if (k > 2 * s.at && k <= 2 * end) return true;
        const shift = k > 2 * end ? s.insertedScalars - s.removedScalars : 0;
        return pos !== gap(h) + shift;
      };
      const left = rebound(e.start, after.start),
        right = rebound(e.end, after.end);
      if (left || right)
        changes.push({
          kind: 'reanchored',
          before,
          after,
          boundary: left && right ? 'both' : left ? 'start' : 'end',
        });
    }
    return changes;
  }
  install(
    changes: readonly PropertyChange[],
    splice: Splice | undefined,
    policies: ReadonlyMap<string, AnnotationType>,
  ) {
    // Remove old interval entries while their handles still sort under the old
    // keys. Detach only endpoints whose referent cannot survive the splice.
    for (const c of changes) {
      if (c.kind === 'created') continue;
      const e = this.#records.get(c.before.id)!;
      this.#intervals.change(e.start, e.end, e.id, false);
      for (const side of ['start', 'end'] as const) {
        if (c.kind === 'retired' || c.boundary === 'both' || c.boundary === side) {
          this.#anchors.release(e[side], side, e.id);
          this.#diag.boundaryWrites++;
        }
      }
      if (c.kind === 'retired') this.#records.delete(e.id);
    }
    // The remaining handles preserve order. One suffix translation keeps both
    // the ID table and the interval maxima valid for unchanged Properties.
    if (splice)
      this.#anchors.shift(
        2 * (splice.at + splice.removedScalars) + 1,
        2 * (splice.insertedScalars - splice.removedScalars),
      );
    // Attach the exceptions in post-edit coordinates before publication.
    for (const c of changes) {
      if (c.kind === 'retired') continue;
      const m = c.after,
        policy = policies.get(m.type)!;
      const old = this.#records.get(m.id);
      const attach = (side: 'start' | 'end', right: boolean) => {
        if (c.kind === 'reanchored' && c.boundary !== 'both' && c.boundary !== side)
          return old![side];
        this.#diag.boundaryWrites++;
        return this.#anchors.acquire(2 * m[side] + Number(right), side, m.id);
      };
      const start = attach('start', !policy.includeStart),
        end = attach('end', policy.includeEnd);
      this.#records.set(m.id, { id: m.id, segment: m.segment, policy, start, end });
      this.#intervals.change(start, end, m.id, true);
    }
  }
  detail(id: number, s?: Splice, change?: PropertyChange): MarkDetail {
    const after = change && 'after' in change ? change.after : this.get(id);
    let before = change ? ('before' in change ? change.before : undefined) : after;
    if (!change && after && s) {
      const e = this.#records.get(id)!;
      const inverse = (h: Anchor) =>
        gap(h) +
        (key(h) > 2 * (s.at + s.insertedScalars) ? s.removedScalars - s.insertedScalars : 0);
      before = Object.freeze({ ...after, start: inverse(e.start), end: inverse(e.end) });
    }
    const overlaps = (m: Mark | undefined, count: number) =>
      !!m && count > 0 && m.start < s!.at + count && m.end > s!.at;
    const membershipChanged =
      !!s && (overlaps(before, s.removedScalars) || overlaps(after, s.insertedScalars));
    return Object.freeze({ before, after, membershipChanged });
  }
  clear() {
    this.#records.clear();
    this.#intervals.clear();
    this.#anchors.clear();
  }
}
