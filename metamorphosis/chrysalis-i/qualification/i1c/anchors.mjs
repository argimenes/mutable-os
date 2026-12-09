/** Compare annotation storage strategies under the same scalar edits. Each adapter presents
 * numeric half-open mark ranges and returns preimages for inverse replay. The numeric
 * model scans all marks; the indexed and Cell models use different representations to
 * arrive at the same ranges. Counters describe operations performed by these experimental
 * models. */

/**
 * Glossary
 * [Mark](../../../ontology/glossary.md#term-property) — One annotation ID with a half-open range of scalar gaps.
 * [Affinity](../../../ontology/glossary.md#term-affinity) — The left and right flags decide whether a scalar inserted exactly at an
 * endpoint joins the mark.
 * [Preimage](../../../ontology/glossary.md#term-preimage) — The numeric range before the edit, retained for inverse replay.
 * [Handle](../../../ontology/glossary.md#term-anchor-handle) — A reference to a page-relative endpoint; its absolute scalar gap is page.base +
 * offset.
 * [Interning](../../../ontology/glossary.md#term-interning) — A shared handle collects users of the same gap so a translated page can move
 * them together.
 */

/** Predict the new bounds of one numeric mark after replacing [startGap, endGap). left and
 * right admit text inserted at the respective boundary. A fully consumed mark takes the
 * replacement text or retires when it is empty. Return a new numeric record or undefined;
 * the original is an inverse preimage. */
export function predictMarkAfterReplacement(mark, startGap, endGap, insertedScalars) {
  let { start: markStart, end: markEnd } = mark;
  const scalarDelta = insertedScalars - (endGap - startGap);
  if (startGap === endGap) {
    if (markStart > startGap || (markStart === startGap && !mark.left))
      markStart += insertedScalars;
    if (markEnd > startGap || (markEnd === startGap && mark.right)) markEnd += insertedScalars;
  } else if (markStart >= endGap) {
    markStart += scalarDelta;
    markEnd += scalarDelta;
  } else if (markEnd > startGap) {
    if (markStart >= startGap && markEnd <= endGap) {
      if (!insertedScalars) return;
      markStart = startGap;
      markEnd = startGap + insertedScalars;
    } else {
      if (markStart >= startGap) markStart = startGap + insertedScalars;
      markEnd = markEnd <= endGap ? startGap : markEnd + scalarDelta;
    }
  }
  return { ...mark, start: markStart, end: markEnd };
}
// Each model owns one cumulative record for its trial. Fields start at zero; the harness
// snapshots them before an operation and subtracts the earlier totals.
const emptyWorkCounters = () => ({
  /** One per mark examined in a numeric scan or per affected mark resolved by the endpoint or Cell strategy. */
  examined: 0,
  /** One per changed numeric record; indexed and Cell models charge each affected preimage processed for rewriting or retirement. */
  written: 0,
  /** Two per mark added to a handle/Cell model, including when both ends share one object. */
  rebound: 0,
  /** One per translated handle offset in a straddling page. Moving a whole-page base adds zero. */
  relocated: 0,
  /** Model-specific steps: indexed page comparisons, scanned or retargeted entries and translated pages; Cell boundary visits and surviving suffix index assignments. */
  indexOps: 0,
  /** Endpoint handles created or scalar Cells constructed according to the model. Numeric marks add zero. */
  allocated: 0,
  /** Endpoint handles reclaimed after the final user or scalar Cells removed from the sequence. This does not measure heap reclamation. */
  released: 0,
  /** One per endpoint converted to a numeric gap; a Cell-based range resolves both endpoints. */
  resolutions: 0,
  /** One per numeric mark tested against the requested half-open scalar interval. */
  queryVisits: 0,
  /** Estimated reference slots shifted: array insert/remove displacement for indexed pages and entries, or slice/concat copies for the Cell array. */
  slotsMoved: 0,
});
/** Keep one absolute range per ID. The explicit full scan supplies a control for measuring
 * endpoint sharing and suffix translation. */
export class Numeric {
  constructor() {
    /** Marks owned by this model, keyed by Property ID. Numeric stores gap images; subclasses store endpoint or Cell references. */
    this.records = new Map();
    /** Cumulative operation counters for this trial, snapshotted before each comparison. */
    this.work = emptyWorkCounters();
  }
  addMark(mark) {
    this.records.set(mark.id, mark);
  }
  removeMark(id) {
    this.records.delete(id);
  }
  readAllMarks() {
    return [...this.records.values()];
  }
  /** Update numeric records for one splice; return old records with an endpoint on or
   * inside the edit for the caller’s inverse. Scanning counts even records whose
   * coordinates stay fixed. */
  reconcileMarksAfterReplacement(startGap, endGap, insertedScalars) {
    const touched = [];
    for (const [id, mark] of this.records) {
      this.work.examined++;
      const updatedMark = predictMarkAfterReplacement(mark, startGap, endGap, insertedScalars);
      if (!updatedMark || updatedMark.start !== mark.start || updatedMark.end !== mark.end) {
        this.work.written++;
        if (updatedMark) this.addMark(updatedMark);
        else this.removeMark(id);
      }
      if (
        (mark.start >= startGap && mark.start <= endGap) ||
        (mark.end >= startGap && mark.end <= endGap)
      )
        touched.push(mark);
    }
    return touched;
  }
  /** Materialise the model’s current numeric ranges and select those strictly overlapping
   * the requested scalar interval. Charge one visit per tested mark. */
  findMarksOverlappingRange(startGap, endGap) {
    return this.readAllMarks().filter((mark) => {
      this.work.queryVisits++;
      return mark.start < endGap && mark.end > startGap;
    });
  }
}
// Sorted small pages permit a whole suffix page to translate as one unit.
// Numeric mode gives each endpoint its own entry; sparse mode interns gaps.
class Endpoints {
  /** Ordered nonempty endpoint pages for this model. Each page has a scalar-gap base and sorted handle offsets; an empty array means no live handles. */
  pages = [];
  constructor(shared, work) {
    /** True interns handles at equal gaps. False creates a distinct handle for each acquired endpoint. */
    this.shared = shared;
    /** Borrowed cumulative counters from the indexed model; page lookup, translation and release charge the same trial record. */
    this.work = work;
  }
  /** Resolve a borrowed handle to its block-local scalar gap. Page translation changes this
   * result while preserving the handle’s identity. */
  getHandleScalarGap(handle) {
    this.work.resolutions++;
    return handle.page.base + handle.offset;
  }
  /** Find the first page whose final gap reaches the target, falling back to the last page
   * for an append. An empty directory yields -1; acquisition creates its first page. */
  findPageIndexForGap(scalarGap) {
    let lower = 0;
    let upper = this.pages.length;
    while (lower < upper) {
      this.work.indexOps++;
      const middle = (lower + upper) >>> 1;
      const page = this.pages[middle];
      if (page.base + page.items.at(-1).offset < scalarGap) lower = middle + 1;
      else upper = middle;
    }
    return Math.min(lower, this.pages.length - 1);
  }
  /** Register a mark ID at the scalar gap and return its endpoint handle. Shared mode
   * reuses a matching gap; dedicated mode creates a handle for each endpoint. A split
   * updates each moved handle’s page before it can be resolved again. */
  acquireEndpointHandle(scalarGap, id) {
    let page = this.pages[this.findPageIndexForGap(scalarGap)];
    if (!page) {
      page = { base: 0, items: [] };
      this.pages.push(page);
    }
    let endpointSlot = 0;
    const offset = scalarGap - page.base;
    while (endpointSlot < page.items.length && page.items[endpointSlot].offset < offset) {
      endpointSlot++;
      this.work.indexOps++;
    }
    let handle = page.items[endpointSlot];
    if (!this.shared || !handle || handle.offset !== offset) {
      // page owns the slot, offset is relative to its base scalar gap, and users holds
      // unique mark IDs. A split can replace the page while the same handle survives.
      handle = { page, offset, users: new Set() };
      this.work.slotsMoved += page.items.length - endpointSlot;
      page.items.splice(endpointSlot, 0, handle);
      this.work.allocated++;
      // Historical comparison policy: splitting a page of 129 entries after slot 64
      // keeps both halves available for later edits. These sizes are not correctness limits.
      if (page.items.length > 128) {
        // All offsets in this suffix currently use the same base. Reassign each moved
        // handle’s page before exposing the new directory entry.
        const splitPage = { base: page.base, items: page.items.splice(64) };
        for (const item of splitPage.items) item.page = splitPage;
        const originalPageIndex = this.pages.indexOf(page);
        this.work.indexOps += originalPageIndex + 1;
        this.work.slotsMoved += this.pages.length - originalPageIndex - 1;
        this.pages.splice(originalPageIndex + 1, 0, splitPage);
        this.work.indexOps += splitPage.items.length;
      }
    }
    handle.users.add(id);
    return handle;
  }
  /** Remove this mark ID from the handle’s users. Reclaim the slot when the last user
   * leaves, then drop a page that became empty. Counters charge directory scans and
   * shifted slots independently. */
  releaseEndpointHandle(handle, id) {
    handle.users.delete(id);
    if (handle.users.size) return;
    const page = handle.page;
    const index = page.items.indexOf(handle);
    this.work.indexOps += index + 1;
    this.work.slotsMoved += page.items.length - index - 1;
    page.items.splice(index, 1);
    this.work.released++;
    if (!page.items.length) {
      const i = this.pages.indexOf(page);
      this.work.indexOps += i + 1;
      this.work.slotsMoved += this.pages.length - i - 1;
      this.pages.splice(i, 1);
    }
  }
  /** Collect distinct mark IDs with at least one endpoint in the closed interval. Both
   * boundaries matter because insertion affinity can separate marks sharing a gap. */
  findMarkIdsAtEditedGaps(startGap, endGap) {
    const ids = new Set();
    for (let i = Math.max(0, this.findPageIndexForGap(startGap)); i < this.pages.length; i++) {
      const page = this.pages[i];
      for (const handle of page.items) {
        this.work.indexOps++;
        const scalarGap = page.base + handle.offset;
        if (scalarGap > endGap) return ids;
        if (scalarGap >= startGap) for (const id of handle.users) ids.add(id);
      }
    }
    return ids;
  }
  /** Move endpoints strictly beyond endGap by the signed scalar delta. A whole trailing
   * page moves by changing its base; a straddling page requires individual offset writes. */
  translateEndpointsAfterGap(endGap, scalarDelta) {
    if (!scalarDelta) return;
    for (let i = Math.max(0, this.findPageIndexForGap(endGap)); i < this.pages.length; i++) {
      const page = this.pages[i];
      this.work.indexOps++;
      if (page.base + page.items[0].offset > endGap) {
        page.base += scalarDelta;
        continue;
      }
      for (const handle of page.items) {
        this.work.indexOps++;
        if (page.base + handle.offset > endGap) {
          handle.offset += scalarDelta;
          this.work.relocated++;
        }
      }
    }
  }
}
/** Store two endpoint handles per mark. Only boundary-dependent records are resolved and
 * rebound on edit; page bases translate the untouched suffix. */
export class Indexed extends Numeric {
  constructor(shared) {
    super();
    /** Endpoint directory owned by this indexed representation; every mark retains handles supplied by it. */
    this.ends = new Endpoints(shared, this.work);
  }
  /** Bind both endpoints before installing this ID and account for both new references. */
  addMark(mark) {
    const { start, end, ...markAttributes } = mark;
    this.records.set(mark.id, {
      ...markAttributes,
      start: this.ends.acquireEndpointHandle(start, mark.id),
      end: this.ends.acquireEndpointHandle(end, mark.id),
    });
    this.work.rebound += 2;
  }
  /** Release both endpoint memberships before dropping the owning record. */
  removeMark(id) {
    const mark = this.records.get(id);
    if (mark) {
      this.ends.releaseEndpointHandle(mark.start, id);
      this.ends.releaseEndpointHandle(mark.end, id);
      this.records.delete(id);
    }
  }
  /** Resolve current page-relative endpoints into a detached numeric mark for comparison. */
  resolveMarkRange(mark) {
    return {
      ...mark,
      start: this.ends.getHandleScalarGap(mark.start),
      end: this.ends.getHandleScalarGap(mark.end),
    };
  }
  readAllMarks() {
    return [...this.records.values()].map((mark) => this.resolveMarkRange(mark));
  }
  /** Snapshot and detach marks at the boundaries before translating the suffix. Rebind
   * surviving affected marks and return their numeric preimages for exact inversion. */
  reconcileMarksAfterReplacement(startGap, endGap, insertedScalars) {
    const affectedPreimages = [];
    for (const id of this.ends.findMarkIdsAtEditedGaps(startGap, endGap)) {
      const mark = this.resolveMarkRange(this.records.get(id));
      affectedPreimages.push(mark);
      this.removeMark(id);
      this.work.examined++;
    }
    this.ends.translateEndpointsAfterGap(endGap, insertedScalars - (endGap - startGap));
    for (const mark of affectedPreimages) {
      const updatedMark = predictMarkAfterReplacement(mark, startGap, endGap, insertedScalars);
      if (updatedMark) this.addMark(updatedMark);
      this.work.written++;
    }
    return affectedPreimages;
  }
}
/** Bind endpoints to the first and last included scalar Cells. Every scalar has a Cell in
 * this model, including unannotated text. A surviving Cell keeps its identity when its
 * numeric index changes. */
export class CellReferences extends Numeric {
  constructor(length) {
    super();
    /** One Cell per scalar in sequence order. Marks borrow these identities while edits may change their scalarIndex. */
    this.cells = Array.from({ length }, (_, scalarIndex) => ({ scalarIndex }));
    this.work.allocated = length;
  }
  /** Bind a nonempty range to its two included Cells, converting its exclusive end to
   * an inclusive Cell index. A one-scalar range may use the same Cell twice. */
  addMark(mark) {
    const firstCell = this.cells[mark.start];
    const lastCell = this.cells[mark.end - 1];
    (firstCell.users ??= new Set()).add(mark.id);
    (lastCell.users ??= new Set()).add(mark.id);
    this.records.set(mark.id, { ...mark, start: firstCell, end: lastCell });
    this.work.rebound += 2;
  }
  /** Retire this ID from both endpoint Cells while keeping the Cells in the sequence. */
  removeMark(id) {
    const mark = this.records.get(id);
    if (mark) {
      mark.start.users.delete(id);
      mark.end.users.delete(id);
      this.records.delete(id);
    }
  }
  /** Read both current Cell indices and convert the last included index back to a gap. */
  resolveMarkRange(mark) {
    this.work.resolutions += 2;
    return { ...mark, start: mark.start.scalarIndex, end: mark.end.scalarIndex + 1 };
  }
  readAllMarks() {
    return [...this.records.values()].map((mark) => this.resolveMarkRange(mark));
  }
  /** Record endpoint users on removed and adjacent Cells, then splice the full Cell
   * array. Restore positions on surviving suffix Cells before rebinding affected marks.
   * Return the preimages required to invert retirements and boundary-affinity choices. */
  reconcileMarksAfterReplacement(startGap, endGap, insertedScalars) {
    const ids = new Set();
    for (let i = Math.max(0, startGap - 1); i < Math.min(this.cells.length, endGap + 1); i++) {
      this.work.indexOps++;
      for (const id of this.cells[i].users ?? []) ids.add(id);
    }
    const affectedPreimages = [...ids].map((id) => this.resolveMarkRange(this.records.get(id)));
    for (const mark of affectedPreimages) this.removeMark(mark.id);
    const added = Array.from({ length: insertedScalars }, (_, localIndex) => ({
      scalarIndex: startGap + localIndex,
    }));
    this.cells = this.cells.slice(0, startGap).concat(added, this.cells.slice(endGap));
    // Count the surviving references copied first by slice and again by concat.
    this.work.slotsMoved += 2 * (this.cells.length - insertedScalars) + insertedScalars;
    this.work.allocated += insertedScalars;
    this.work.released += endGap - startGap;
    for (let i = startGap + insertedScalars; i < this.cells.length; i++) {
      this.cells[i].scalarIndex = i;
      this.work.indexOps++;
    }
    for (const mark of affectedPreimages) {
      const updatedMark = predictMarkAfterReplacement(mark, startGap, endGap, insertedScalars);
      if (updatedMark) this.addMark(updatedMark);
    }
    this.work.examined += affectedPreimages.length;
    this.work.written += affectedPreimages.length;
    return affectedPreimages;
  }
}
export const anchorTypes = {
  numeric: (scalarLength) => new Numeric(),
  indexed: (scalarLength) => new Indexed(false),
  sparse: (scalarLength) => new Indexed(true),
  cells: (scalarLength) => new CellReferences(scalarLength),
};
/** Generate count nonempty half-open marks over a scalarLength-sized fixture. The named
 * layouts isolate suffix translation, sharing, crossings and local crowding. IDs and
 * affinity patterns remain stable across all representations. */
export function createMarkDistribution(scalarLength, count, distribution) {
  return Array.from({ length: count }, (_, id) => {
    const midpoint = Math.floor(scalarLength / 2);
    const distributionOffset = id % Math.max(1, midpoint - 10);
    let startGap;
    let endGap;
    switch (distribution) {
      case 'suffix':
        startGap = midpoint + distributionOffset;
        endGap = startGap + 3;
        break;
      case 'shared':
        startGap = midpoint;
        endGap = midpoint + 5;
        break;
      case 'long':
        startGap = distributionOffset;
        endGap = scalarLength - distributionOffset;
        break;
      case 'dense':
        startGap = midpoint - (id % 9);
        endGap = midpoint + 1 + (id % 11);
        break;
      case 'crossing':
        startGap = midpoint - 5 - (id % 7);
        endGap = midpoint + 6 + (id % 11);
        break;
      case 'hot':
        startGap = midpoint - 4 + (id % 8);
        endGap = startGap + 3;
        break;
      default:
        startGap = Math.floor((id * scalarLength) / Math.max(1, count));
        endGap = Math.min(scalarLength, startGap + 1);
    }
    return { id, start: startGap, end: endGap, left: !!(id % 2), right: !!(id % 3) };
  });
}
