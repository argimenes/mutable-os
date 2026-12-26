/** Explicit Opened Document demand. The invoking lease owns native reads; the
 * Instrument retains only exact-revision descriptors, bounded reusable wording
 * and the current query's result. Canonical ranks are separate Graph evidence.
 *
 * Glossary: [Text gap](../../../ontology/glossary.md#term-text-gap) is a
 * Block-local scalar boundary; [Entity](../../../ontology/glossary.md#concept-entity)
 * is a qualified Knowledge address; [Bounded work](../../../ontology/glossary.md#term-bounded-work)
 * includes acquisition before a returned page.
 */
import { readQualification } from '../../media/entity-qualification.mjs';
import type { Resource } from '@metamorphosis/chrysalis-i1/application';
import { entityReferenceKey } from '@metamorphosis/chrysalis-i1/knowledge/identity';
import { entityTypes } from '../../extensions/edition-mentions.mjs';
import { qualifyLiveEntityTarget } from '../document-gateway.mts';
import type { KnowledgeQuery, KnowledgeReader, KnowledgeTarget } from '../knowledge-contracts.mts';

type QualifiedHeader = { property: number; target: KnowledgeTarget };
type Membership = {
  headers: QualifiedHeader[];
  targets: Map<string, KnowledgeTarget>;
  /** Count of native handles visited, including inactive handles. */
  visited: number;
  /** Headers unavailable to the admitted qualified membership. */
  unsupported: number;
};
export type LinkedExtent = QualifiedHeader & {
  owner: string; revision: number; segment: number; block: string; start: number; end: number;
};
type ExtentObservation = { extents: LinkedExtent[]; unsupported: number };
type Wording = { original: string; normalized: string };
export type LinkedExample = { extent: LinkedExtent; wording: string; clipped: boolean };
export type LinkedGroup = { target: KnowledgeTarget; count: number; examples: LinkedExample[] };

const wordingBudgetBytes = 1024 * 1024; // local estimated retained-byte allowance, eviction only
const scalarStep = 4096; // bounded read slice; full-range normalization preserves Unicode across slices
const workStep = 128; // cooperative yield above this many descriptor/filter operations
const yieldTask = () => new Promise<void>(resolve => setTimeout(resolve, 0));

/** Own one exact invoking revision's demand. Query retirement does not discard
 * a still-eligible in-flight membership acquisition; scope retirement does. */
/* <site id="scry.observe-live-linked-wording" contributes="assertion:ScopedCacheCoherence assertion:ScryQuerySelectionIndependence assertion:BoundedRetrievalByDefault"/> */
export function createLiveLinkedTextDemand(lease: Resource, cabinet: string, legacyBound: boolean,
  requireSource: () => void, lifetime: AbortSignal) {
  const revision = lease.revision;
  let membership: Promise<Membership> | undefined;
  let extentObservation: Promise<ExtentObservation> | undefined;
  const wordingCache = new Map<string, Wording & { charge: number }>();
  let retainedBytes = 0;
  /** One full-range read owns temporary text even across cooperative yields. */
  let wordingRead: Promise<Wording> | undefined;
  // Counters describe the cumulative acquisition/filter work during this
  // demand and present retained cache charge, never persistent telemetry.
  const work = {
    headerSteps: 0, visitedHeaders: 0, returnedHeaders: 0, extentInspections: 0,
    rangeReads: 0, attemptedScalars: 0, cacheHits: 0, cacheMisses: 0, evictions: 0,
    maxOriginalUnits: 0, maxNormalizedUnits: 0,
  };

  function requireCurrent(interest = lifetime) {
    lifetime.throwIfAborted();
    interest.throwIfAborted();
    requireSource();
    if (lease.revision !== revision) throw Error('Source revision changed.');
  }

  lifetime.addEventListener('abort', () => {
    wordingCache.clear();
    retainedBytes = 0;
    membership = undefined;
    extentObservation = undefined;
  }, { once: true });

  /** Traverse only existing reference-type indexes. Every physical step
   * accounts for actual visits, including an empty sparse step. */
  async function acquireMembership(): Promise<Membership> {
    const headers: QualifiedHeader[] = [];
    const targets = new Map<string, KnowledgeTarget>();
    let unsupported = 0;
    let visited = 0;
    for (const type of new Set(entityTypes)) {
      requireCurrent();
      const traversal = lease.semantics.openHeaderTraversal(type, revision);
      try {
        for (;;) {
          requireCurrent();
          const step = traversal.next();
          work.headerSteps++;
          work.visitedHeaders += step.visited;
          work.returnedHeaders += step.rows.length;
          visited += step.visited;
          for (const header of step.rows) {
            const {nomination} = readQualification(header);
            if (nomination==='UNDECIDED') continue;
            if (nomination==='INVALID') { unsupported++; continue; }
            const target = header.document === lease.owner
              ? qualifyLiveEntityTarget(header.value, cabinet, legacyBound) : undefined;
            if (!target) { unsupported++; continue; }
            const key = entityReferenceKey(target)!;
            targets.set(key, target);
            headers.push({ property: header.id, target });
          }
          if (step.done) break;
          await yieldTask();
        }
      } finally {
        traversal.close();
      }
    }
    requireCurrent();
    return { headers, targets, visited, unsupported };
  }

  /** Inspect cardinality before reading an extent. No large sibling snapshot. */
  async function acquireExtents(): Promise<ExtentObservation> {
    const all = await getMembership();
    const extents: LinkedExtent[] = [];
    let unsupported = all.unsupported;
    for (let index = 0; index < all.headers.length; index++) {
      if (index && index % workStep === 0) await yieldTask();
      requireCurrent();
      const header = all.headers[index];
      work.extentInspections++;
      let inspection;
      try { inspection = lease.semantics.inspectPropertyExtents(header.property, revision); }
      catch { requireCurrent(); unsupported++; continue; }
      if (inspection.kind !== 'single' || inspection.segment.anchor.kind !== 'range') {
        unsupported++;
        continue;
      }
      const { id: segment, block, anchor } = inspection.segment;
      if (anchor.start >= anchor.end) { unsupported++; continue; }
      extents.push({ ...header, owner: lease.owner, revision, segment, block, start: anchor.start, end: anchor.end });
    }
    requireCurrent();
    return { extents, unsupported };
  }

  function getMembership() {
    requireCurrent();
    return membership ??= acquireMembership().catch(error => { membership = undefined; throw error; });
  }

  function getExtents() {
    requireCurrent();
    return extentObservation ??= acquireExtents().catch(error => { extentObservation = undefined; throw error; });
  }

  /** Read exact scalar chunks and normalize the complete range together, so
   * compatibility composition and context-sensitive lowercase cannot split.
   * A single unusually long extent can still allocate a large temporary image. */
  async function materialiseWording(extent: LinkedExtent, interest: AbortSignal): Promise<Wording> {
    requireCurrent(interest);
    // Within this captured owner/revision, coincident exact ranges share
    // wording while their independent Property/Segment evidence stays distinct.
    const rangeKey = JSON.stringify([extent.block, extent.start, extent.end]);
    const hit = wordingCache.get(rangeKey);
    if (hit) {
      work.cacheHits++;
      wordingCache.delete(rangeKey);
      wordingCache.set(rangeKey, hit);
      return hit;
    }
    work.cacheMisses++;
    const editor = lease.editor({ owner: lease.owner, id: extent.block });
    if (extent.end > editor.length || extent.start < 0) throw Error('Linked range unavailable.');
    const chunks: string[] = [];
    for (let start = extent.start; start < extent.end; start += scalarStep) {
      requireCurrent(interest);
      const end = Math.min(start + scalarStep, extent.end);
      work.rangeReads++;
      work.attemptedScalars += end - start;
      const chunk = editor.readRange(start, end);
      if (!chunk.isWellFormed() || [...chunk].length !== end - start)
        throw Error('Linked range read was incomplete.');
      chunks.push(chunk);
      if (end < extent.end) await yieldTask();
    }
    requireCurrent(interest);
    const original = chunks.join('');
    const normalized = original.normalize('NFKC').toLowerCase();
    work.maxOriginalUnits = Math.max(work.maxOriginalUnits, original.length);
    work.maxNormalizedUnits = Math.max(work.maxNormalizedUnits, normalized.length);
    const charge = 2 * (original.length + normalized.length + rangeKey.length) + 96;
    if (charge <= wordingBudgetBytes) {
      // A replacement of an existing cache entry can only happen via
      // independent query progress; account for the actual installed entry.
      const old = wordingCache.get(rangeKey);
      if (old) { retainedBytes -= old.charge; wordingCache.delete(rangeKey); }
      while (retainedBytes + charge > wordingBudgetBytes) {
        const oldest = wordingCache.keys().next().value!;
        retainedBytes -= wordingCache.get(oldest)!.charge;
        wordingCache.delete(oldest);
        work.evictions++;
      }
      wordingCache.set(rangeKey, { original, normalized, charge });
      retainedBytes += charge;
    }
    return { original, normalized };
  }

  /** Serialize whole-range temporaries across query supersession and explicit
   * detail reads. A queued request rechecks its own lifetime before acquisition. */
  function readWording(extent: LinkedExtent, interest: AbortSignal): Promise<Wording> {
    const previous = wordingRead;
    const current = (async () => {
      if (previous) await previous.catch(() => {});
      requireCurrent(interest);
      return materialiseWording(extent, interest);
    })();
    wordingRead = current;
    return current.finally(() => {
      if (wordingRead === current) wordingRead = undefined;
    });
  }

  /** Query changes reuse the current native descriptor inventory. Each
   * independent match can be superseded without reviving a stale result. */
  async function matchWording(query: string, exact: boolean, interest: AbortSignal) {
    if (!query || query.length > 1000 || query.includes('\0') || !query.isWellFormed())
      throw Error('Enter valid linked wording.');
    const key = query.normalize('NFKC').toLowerCase();
    const observation = await getExtents();
    const groups = new Map<string, LinkedGroup>();
    const targets = new Map<string, KnowledgeTarget>();
    let unsupported = observation.unsupported;
    for (let index = 0; index < observation.extents.length; index++) {
      if (index && index % workStep === 0) await yieldTask();
      requireCurrent(interest);
      const extent = observation.extents[index];
      let words: Wording;
      try { words = await readWording(extent, interest); }
      catch (error) {
        requireCurrent(interest);
        unsupported++;
        continue;
      }
      if (exact ? words.normalized !== key : !words.normalized.includes(key)) continue;
      const targetKey = entityReferenceKey(extent.target)!;
      let group = groups.get(targetKey);
      if (!group) {
        group = { target: extent.target, count: 0, examples: [] };
        groups.set(targetKey, group);
        targets.set(targetKey, extent.target);
      }
      group.count++;
      if (group.examples.length < 2) {
        let preview = '';
        let scalars = 0;
        for (const scalar of words.original) {
          if (scalars++ === 160) break;
          preview += scalar;
        }
        const clipped = preview.length < words.original.length;
        if (!group.examples.some(example => !example.clipped && !clipped && example.wording === preview))
          group.examples.push({ extent, wording: preview, clipped });
      }
    }
    requireCurrent(interest);
    return { groups, targets, unsupported };
  }

  return {
    membership: getMembership,
    match: matchWording,
    async exampleWording(example: LinkedExample, interest: AbortSignal) {
      return (await readWording(example.extent, interest)).original;
    },
    work: () => ({ ...work, retainedBytes }),
  };
}
export type LiveLinkedTextDemand = ReturnType<typeof createLiveLinkedTextDemand>;

type Rank = NonNullable<Awaited<ReturnType<KnowledgeReader['search']>>['ranks']>[number];
export type CanonicalFilter = {
  /** Raw lexical term; empty for admitted native linked membership or blank browse. */ term: string;
  /** Effective globally ordered primary projection. */ sort: 'name' | 'type' | 'created';
  /** Independent primary direction; absent means compatible ascending. */ direction?: 'asc' | 'desc';
  /** Canonical field predicate, independent of native linked wording. */ field: 'name' | 'alias' | 'name-or-alias';
  /** Complete normalized key or literal substring. */ match: 'exact' | 'contains';
};
export type ScryRankAssembly = {
  members: ReadonlyMap<string, KnowledgeTarget>;
  filter: CanonicalFilter;
  ranks: readonly Rank[];
  consistency?: string;
  unresolved: number;
  /** Physical rank batches and actual merge comparisons for this assembly. */
  work: { partitions: number; comparisons: number };
};

/** SQLite's BINARY order compares UTF-8 strings by scalar sequence. JS UTF-16
 * lexical comparison is insufficient for supplementary versus BMP values. */
function compareScalarText(left: string, right: string): number {
  let a = 0, b = 0;
  while (a < left.length && b < right.length) {
    const x = left.codePointAt(a)!, y = right.codePointAt(b)!;
    if (x !== y) return x - y;
    a += x > 0xffff ? 2 : 1;
    b += y > 0xffff ? 2 : 1;
  }
  return left.length - a - (right.length - b);
}
/** Match SQLite BINARY primary order across individually sorted partitions.
 * Unknown dates always follow known dates; identity ties are ascending. */
function compareRanks(left: Rank, right: Rank, filter: CanonicalFilter) {
  const direction = filter.direction === 'desc' ? -1 : 1;
  const identity = () => compareScalarText(left.id, right.id);
  if (filter.sort === 'created') {
    if (left.addedUtc == null && right.addedUtc != null) return 1;
    if (right.addedUtc == null && left.addedUtc != null) return -1;
    return direction * compareScalarText(left.addedUtc ?? '', right.addedUtc ?? '') || identity();
  }
  if (filter.sort === 'type') {
    if (left.kind === null && right.kind !== null) return -direction;
    if (right.kind === null && left.kind !== null) return direction;
    const kind = direction * compareScalarText(left.kind ?? '', right.kind ?? '');
    if (kind) return kind;
  }
  return direction * compareScalarText(left.nameKey, right.nameKey) || identity();
}

/** Express the canonical ordering through the compatible outer family sort
 * and the narrow nested date/direction extension. Exact keys and stamp remain
 * caller-owned; this function only constructs the common query fields. */
export function canonicalScryQuery(filter: CanonicalFilter): KnowledgeQuery {
  return {
    term: filter.term, sort: filter.sort === 'type' ? 'type' : 'name',
    canonical: { field: filter.field, match: filter.match,
      ...(filter.sort !== 'type' && { orderBy: filter.sort }), direction: filter.direction ?? 'asc' },
  };
}

/** Exact filter and qualified membership agreement permits reuse of rank
 * evidence; the subsequent page still checks its actual Graph consistency. */
export async function sameRankDemand(assembly: ScryRankAssembly, members: ReadonlyMap<string, KnowledgeTarget>,
  filter: CanonicalFilter, signal: AbortSignal) {
  if (assembly.members.size !== members.size || Object.keys(filter).some(key =>
    filter[key as keyof CanonicalFilter] !== assembly.filter[key as keyof CanonicalFilter])) return false;
  let visited = 0;
  for (const key of members.keys()) {
    if (++visited % workStep === 0) { await yieldTask(); signal.throwIfAborted(); }
    if (!assembly.members.has(key)) return false;
  }
  return true;
}

/** Collect rank-only physical partitions under a single Graph consistency.
 * Merge sorted runs cooperatively; no global sort of summary records or
 * arbitrary total ceiling. A failed/changed partition withholds the assembly. */
export async function assembleScryRanks(reader: KnowledgeReader, members: ReadonlyMap<string, KnowledgeTarget>,
  filter: CanonicalFilter, signal: AbortSignal): Promise<ScryRankAssembly> {
  let runs: Rank[][] = [];
  let consistency: string | undefined;
  let unresolved = 0;
  let partitions = 0, comparisons = 0;
  let batch: KnowledgeTarget[] = [];
  async function readBatch() {
    signal.throwIfAborted();
    const query = canonicalScryQuery(filter);
    const page = await reader.search('entities', {
      ...query, limit: 100,
      canonical: { ...query.canonical!, members: batch, rankOnly: true, consistency },
    }, signal);
    signal.throwIfAborted();
    if (!page.consistency || (consistency && page.consistency !== consistency) || !page.ranks ||
        page.ranks.length !== page.total || page.rows.length || page.ranks.length > batch.length)
      throw Error('Incomplete canonical rank partition.');
    const allowed = new Set(batch.map(target => entityReferenceKey(target)));
    if (page.ranks.some(rank => !allowed.delete(entityReferenceKey(rank.target)) || rank.id !== rank.target.id))
      throw Error('Invalid canonical rank identity.');
    consistency = page.consistency;
    unresolved += page.unresolved ?? 0;
    partitions++;
    runs.push([...page.ranks]);
    batch = [];
    await yieldTask();
  }
  for (const target of members.values()) {
    batch.push(target);
    if (batch.length === 100) await readBatch();
  }
  if (batch.length) await readBatch();
  while (runs.length > 1) {
    const next: Rank[][] = [];
    for (let index = 0; index < runs.length; index += 2) {
      const left = runs[index], right = runs[index + 1];
      if (!right) { next.push(left); continue; }
      const merged: Rank[] = [];
      let a = 0, b = 0;
      while (a < left.length || b < right.length) {
        if (merged.length && merged.length % workStep === 0) {
          await yieldTask();
          signal.throwIfAborted();
        }
        let takeLeft = b >= right.length;
        if (a < left.length && b < right.length) {
          comparisons++;
          takeLeft = compareRanks(left[a], right[b], filter) <= 0;
        }
        merged.push(takeLeft ? left[a++] : right[b++]);
      }
      next.push(merged);
      await yieldTask();
      signal.throwIfAborted();
    }
    runs = next;
  }
  signal.throwIfAborted();
  return { members, filter, ranks: runs[0] ?? [], consistency, unresolved, work: { partitions, comparisons } };
}

/** Resolve only the visible qualified keys at the same SQL observation.
 * Local positions represent the completed rank order, not remote authority. */
export async function readScryRankPage(reader: KnowledgeReader, assembly: ScryRankAssembly,
  offset: number, pageSize: number, signal: AbortSignal) {
  const { filter, ranks, consistency, unresolved } = assembly;
  if (!Number.isSafeInteger(offset) || offset < 0 || (ranks.length && offset >= ranks.length))
    throw Error('Invalid candidate page.');
  const keys = ranks.slice(offset, offset + pageSize);
  if (!keys.length) return { rows: [], total: 0, unresolved, consistency, next: undefined, previous: undefined };
  const query = canonicalScryQuery(filter);
  const request: KnowledgeQuery = {
    ...query, limit: pageSize, canonical: { ...query.canonical!, members: keys.map(rank => rank.target), consistency },
  };
  const page = await reader.search('entities', request, signal);
  signal.throwIfAborted();
  if (page.consistency !== consistency || page.rows.length !== keys.length ||
      page.rows.some((record, index) => entityReferenceKey(record.target) !== entityReferenceKey(keys[index].target)))
    throw Object.assign(Error('Entity results changed. Retry search.'), { code: 'changed' });
  return {
    rows: page.rows, total: ranks.length, unresolved, consistency,
    previous: offset ? String(Math.max(0, offset - pageSize)) : undefined,
    next: offset + pageSize < ranks.length ? String(offset + pageSize) : undefined,
  };
}
