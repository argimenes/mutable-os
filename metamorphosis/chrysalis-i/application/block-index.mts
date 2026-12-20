/**
 * Build or read a derived, immutable edition of saved text Blocks. Index construction
 * belongs to explicit storage ingestion. A reader needs only keyed row access and never
 * opens an editor, looks up a Document root, or follows ownership relationships.
 *
 * Glossary
 * [Block](../../ontology/glossary.md#concept-block) — one independently addressable text source.
 * [Scalar gap](../../ontology/glossary.md#term-text-gap) — gap from the start of that Block at one saved revision.
 * [Standoff Property](../../ontology/glossary.md#term-property) — semantic header shared by identified extents.
 */
import type {
  Registry,
  Ref,
  RetrievedBlock,
  RetrievedBlockDescriptor,
  SegmentHit,
  StandoffAnchor,
  StandoffHeader,
  SourceInterval,
} from '../sdk.ts';
import { parseFile, requireValue } from './profile.mts';
import { decodeWireStandoff } from './standoff-codec.mts';
import {
  deriveSavedBlockPropertyContexts,
  type SavedBlockPropertyContext,
} from './saved-block-properties.mts';

import {
  PAGE_SCALARS,
  INLINE_POSTINGS,
  partitionPagePostings,
  bucketIntersectsFragment,
} from './fragment-postings.mts';

interface SegmentPosting {
  /** Persistent segment identity used to collapse references repeated across page boundaries. */
  id: string;
  /** Storage address of the single semantic header in this Document edition. */
  property: string;
  /** Complete source anchor; endpoints remain meaningful when only one page was read. */
  anchor: StandoffAnchor;
  /** Authored Property rank, position in the saved header array, Segment rank and position
   * in its header's segment array. Source positions break equal ranks without a live owner. */
  order: readonly [number, number, number, number];
}

interface IndexPage {
  /** At most PAGE_SCALARS of the indexed Block, with origin page number times PAGE_SCALARS. */
  text: string;
  /** Only segments touching this page. A long range contributes one posting per covered page. */
  postings: SegmentPosting[];
  /** Dense pages list only occupied intervals and point gaps, independently of hit count. */
  buckets?: number[];
}

interface IndexedBlockPresentation extends SavedBlockPropertyContext {
  /** Whether this edition incorporated registered whole-Block semantics and defaults. */
  blockPropertiesEnabled: boolean;
  /** Identifies the source-position tie rule. Earlier derived rows used runtime handles
   * and need rebuilding from their authored edition before serving ordered results. */
  orderFormat: 2 | 3;
  /** First source-only context profile. Prior rows could promote defaults and lacked
   * the originating authored type on inherited intrinsic contributions. */
  inheritanceFormat: 1;
  /** Registered type to dispatch when mounting this snapshot. */
  type: string;
  /** Document revision from which this edition was built. */
  revision: number;
  /** Immutable wire settings apart from the separately paged text. */
  settings: Readonly<Record<string, unknown>>;
}

/** A structural provider may own a data field named text. Only the registered Text capability
 * gives a descriptor source-scalar coordinates and permits reading lexical pages. */
type BlockDescriptor = IndexedBlockPresentation &
  (
    | {
        /** Structural snapshots expose settings without lexical pages. */
        kind: 'structural'
      }
    | {
        /** Text snapshots address lexical pages using source scalar gaps. */
        kind: 'text';
        /** Number of Unicode scalars from the start of this Block. */ length: number;
      }
  );
interface BlockIndexOptions {
  /** Include registered whole-Block semantics in this edition, enabled by default. */
  blockProperties?: boolean;
}
/** Keyed byte storage for one immutable index edition. The host owns the generation and
 * publishes a fresh, completely built namespace atomically. Readers pin that namespace
 * for all calls. Missing rows return undefined. A failed build's namespace is discarded. */
export interface BlockIndexReader {
  /** Fetch one row. A transport can abort in-flight I/O when the search generation expires. */
  read(key: string, signal?: AbortSignal): Promise<string | undefined>;
}

/** Write only to a fresh, unpublished index edition. All writes finish before the edition
 * becomes eligible to serve a query. Keys are opaque to hosts and may contain any Unicode. */
export interface BlockIndexWriter {
  /** Install one row under the new generation, failing the build on storage error. */
  write(key: string, json: string): Promise<void>;
}

/** Encode an owner-qualified row address without interpreting opaque IDs as paths. */
type RowKind = 'block' | 'page' | 'property' | 'bucket';
type PageAddress = number | readonly [page: number, bucket: number];

function rowKey(owner: string, kind: RowKind, id: string, page?: PageAddress) {
  return JSON.stringify([owner, kind, id, page]);
}

/** Recover one generated JSON row and verify its destination address and immutable build
 * generation. This detects partial rebuilds and accidental cross-Block or cross-Document
 * responses. The host remains responsible for the authenticity of the storage namespace. */
function decodeIndexRow(bytes: string, key: string, edition?: string) {
  const row = JSON.parse(bytes);
  requireValue(
    row?.key === key && typeof row.edition === 'string' && row.edition.length > 0,
    'Incorrect Block index row',
  );
  requireValue(edition === undefined || edition === row.edition, 'Mixed Block index editions');
  requireValue(row.data && typeof row.data === 'object', 'Missing indexed record');
  return row as {
    /** Requested and verified address in the pinned index. */
    key: string;
    /** Build identity repeated in every row of this saved edition. */
    edition: string;
    /** Row payload checked by the corresponding descriptor or page reader. */
    data: Record<string, unknown>;
  };
}

/** Generate independently addressable projections from saved Mutable JSON bytes. This is
 * an explicit import/build operation. It validates the saved source and retains text
 * pages and per-covered-page postings until writing finishes, and never acquires a live owner. */
export async function indexSavedTextBlocks(
  bytes: string,
  registry: Registry | Pick<Registry, 'block'>,
  target: BlockIndexWriter,
  options: BlockIndexOptions = {},
) {
  return buildSavedBlockIndex(bytes, registry, target, options, false);
}
/** Build an edition containing all whole-Block descriptors as well as Text pages. Structural
 * settings and group descriptors remain addressable without fabricating an editor or anchor. */
export function indexSavedBlocks(
  bytes: string,
  registry: Registry,
  target: BlockIndexWriter,
  options: BlockIndexOptions = {},
) {
  return buildSavedBlockIndex(bytes, registry, target, options, true);
}
/** Build one unpublished namespace. Both public builders use the same edition, Property
 * admission, text fragmentation and posting logic. Only descriptor coverage differs. */
async function buildSavedBlockIndex(
  bytes: string,
  registry: Registry | Pick<Registry, 'block'>,
  target: BlockIndexWriter,
  options: BlockIndexOptions,
  includeStructural: boolean,
) {
  const file = parseFile(bytes, 'document');
  const edition = crypto.randomUUID();
  /** Stamp even a header or page with its address and edition. A storage adapter returning
   * an old page under the new descriptor cannot silently attach stale semantic data. */
  function writeRow(key: string, data: unknown) {
    return target.write(key, JSON.stringify({ key, edition, data }));
  }
  const { properties, identity } = decodeWireStandoff(file);
  const contexts =
    options.blockProperties !== false && 'blockProperty' in registry
      ? deriveSavedBlockPropertyContexts(registry, file)
      : undefined;
  const pagesByBlock = new Map<string, IndexPage[]>();
  const descriptors = new Map<string, Extract<BlockDescriptor, {
    /** Select only descriptor records which admit source-scalar intervals. */
    kind: 'text'
  }>>();
  for (const block of file.blocks) {
    // A structural provider may use a setting named text. Only a registered text
    // capability grants that wire slot its canonical editable meaning.
    const presentation = {
      orderFormat: 2 as const,
      inheritanceFormat: 1 as const,
      blockPropertiesEnabled: !!contexts,
      ...(contexts?.get(block.id) ?? { blockProperties: [], inheritedBlockProperties: [] }),
      type: block.type,
      revision: file.rev,
    };
    if (!registry.block(block.type).capabilities.includes('standoff.text')) {
      if (includeStructural) {
        await writeRow(rowKey(file.owner, 'block', block.id), {
          ...presentation,
          kind: 'structural',
          settings: block.data,
        });
      }
      continue;
    }
    const { text, ...settings } = block.data;
    if (typeof text !== 'string' || !text.isWellFormed()) throw Error('Invalid indexed text');
    const pages: IndexPage[] = [];
    const scalars = Array.from(text);
    for (let i = 0; i < scalars.length; i += PAGE_SCALARS) {
      pages.push({ text: scalars.slice(i, i + PAGE_SCALARS).join(''), postings: [] });
    }
    // Even an empty Block owns gap zero and can have an intentional point there.
    if (!pages.length) pages.push({ text: '', postings: [] });
    pagesByBlock.set(block.id, pages);
    descriptors.set(block.id, {
      ...presentation,
      kind: 'text',
      length: scalars.length,
      settings,
    });
  }
  for (const [propertyIndex, property] of properties.entries()) {
    const { owner, order } = property;
    const propertyId = identity.headers.get(property.id)!.id;
    await writeRow(rowKey(file.owner, 'property', propertyId), {
      id: propertyId,
      document: file.owner,
      type: property.type,
      value: property.value,
      meta: property.meta,
      owner,
      order,
    });
    for (const [segmentIndex, segment] of property.segments.entries()) {
      const pages = pagesByBlock.get(segment.block);
      const descriptor = descriptors.get(segment.block);
      if (!pages || !descriptor) throw Error('Segment target is not an indexed Text Block');
      if (owner.kind === 'block' && owner.block !== segment.block)
        throw Error('Segment outside owning Block');
      const anchor = segment.anchor;
      const first = anchor.kind === 'point' ? anchor.at : anchor.start;
      const last = anchor.kind === 'point' ? anchor.at : anchor.end - 1;
      if (
        !Number.isSafeInteger(first) ||
        !Number.isSafeInteger(last) ||
        first < 0 ||
        last < first ||
        (anchor.kind === 'point' ? last > descriptor.length : last >= descriptor.length)
      ) {
        throw Error('Invalid indexed segment anchor');
      }
      // A point belongs to the page starting at its gap. At EOF use the last existing page.
      const firstPage = Math.min(pages.length - 1, Math.floor(first / PAGE_SCALARS));
      const lastPage = Math.min(pages.length - 1, Math.floor(last / PAGE_SCALARS));
      const posting: SegmentPosting = {
        id: identity.segments.get(segment.id)!,
        property: propertyId,
        anchor,
        order: [order, propertyIndex, segment.order, segmentIndex],
      };
      for (let i = firstPage; i <= lastPage; i++) pages[i].postings.push(posting);
    }
  }
  for (const [id, pages] of pagesByBlock) {
    await writeRow(rowKey(file.owner, 'block', id), descriptors.get(id));
    for (const [number, page] of pages.entries()) {
      if (page.postings.length > INLINE_POSTINGS) {
        const buckets = partitionPagePostings(page.postings, number * PAGE_SCALARS);
        page.buckets = [...buckets.keys()];
        page.postings = [];
        for (const [key, postings] of buckets) {
          await writeRow(rowKey(file.owner, 'bucket', id, [number, key]), { postings });
        }
      }
      await writeRow(rowKey(file.owner, 'page', id, number), page);
    }
  }
}

/** Make parsed, detached JSON immutable before handing its references to shared renderers. */
function freezeSnapshot<T>(value: T): T {
  if (value && typeof value === 'object' && !Object.isFrozen(value)) {
    for (const child of Object.values(value)) freezeSnapshot(child);
    Object.freeze(value);
  }
  return value;
}

/** Admit the addressed descriptor after verifying its storage key and edition. The row
 * boundary independently rejects malformed provenance or an incompatible older index. */
function admitIndexedBlockDescriptor(
  record: Record<string, unknown>,
  target: Ref,
  expectedRevision?: number,
) {
  const descriptor = record as unknown as BlockDescriptor;
  requireValue(descriptor.orderFormat === 2 || descriptor.orderFormat === 3,
    'Rebuild the saved Block index for authored order');
  requireValue(descriptor.inheritanceFormat === 1, 'Rebuild the saved Block index for inherited context');
  requireValue(
    typeof descriptor.type === 'string' &&
      Number.isSafeInteger(descriptor.revision) &&
      descriptor.revision >= 0 &&
      (descriptor.kind === 'structural' ||
        (descriptor.kind === 'text' &&
          Number.isSafeInteger(descriptor.length) &&
          descriptor.length >= 0)) &&
      descriptor.settings &&
      typeof descriptor.settings === 'object' &&
      !Array.isArray(descriptor.settings),
    'Invalid indexed Block descriptor',
  );
  requireValue(
    typeof descriptor.blockPropertiesEnabled === 'boolean' &&
      Array.isArray(descriptor.blockProperties) &&
      Array.isArray(descriptor.inheritedBlockProperties),
    'Rebuild the saved Block index for Block Property context',
  );
  if (expectedRevision !== undefined && descriptor.revision !== expectedRevision)
    throw Error('Stale indexed revision');
  for (const property of descriptor.blockProperties) {
    requireValue(
      property &&
        typeof property.id === 'string' &&
        typeof property.type === 'string' &&
        Object.hasOwn(property, 'value'),
      'Invalid indexed Block Property',
    );
  }
  for (const row of descriptor.inheritedBlockProperties) {
    const origin = row?.provenance;
    requireValue(
      row &&
        typeof row.type === 'string' &&
        typeof row.group === 'string' &&
        Object.hasOwn(row, 'value') &&
        origin &&
        ['intrinsic', 'entity', 'inherited'].includes(origin.layer) &&
        typeof origin.property === 'string' &&
        (!origin.block ||
          (origin.block.owner === target.owner && typeof origin.block.id === 'string')),
      'Invalid indexed ancestor contribution',
    );
  }
  return descriptor;
}

/** Return only public, editor-independent fields. Data from structural providers retains
 * its original settings names, including text. The caller freezes the returned snapshot. */
function projectSavedBlockDescriptor(
  ref: Ref,
  descriptor: BlockDescriptor,
): RetrievedBlockDescriptor {
  return {
    ref,
    type: descriptor.type,
    revision: descriptor.revision,
    settings: descriptor.settings,
    blockPropertiesEnabled: descriptor.blockPropertiesEnabled,
    blockProperties: descriptor.blockProperties,
    inheritedBlockProperties: descriptor.inheritedBlockProperties,
  };
}

/** Read one Block's type, settings, direct descriptors and saved parent context by identity.
 * One storage read suffices for Text and non-text Blocks. A missing descriptor returns
 * absence; a mismatched address, revision, interrupted read or malformed record refuses. */
export async function retrieveSavedBlockDescriptor(
  source: BlockIndexReader,
  ref: Ref,
  request: {
    /** Require the saved owner revision, when supplied. */ expectedRevision?: number;
    /** Abort this single storage lookup. */ signal?: AbortSignal;
  } = {},
): Promise<RetrievedBlockDescriptor | undefined> {
  const target = { owner: ref.owner, id: ref.id };
  const { expectedRevision, signal } = request;
  const key = rowKey(target.owner, 'block', target.id);
  signal?.throwIfAborted();
  const bytes = await source.read(key, signal);
  signal?.throwIfAborted();
  if (bytes === undefined) return;
  const row = decodeIndexRow(bytes, key);
  return freezeSnapshot(
    projectSavedBlockDescriptor(
      target,
      admitIndexedBlockDescriptor(row.data, target, expectedRevision),
    ),
  );
}

/** Retrieve a whole Block or half-open source interval from one immutable index edition.
 * Returns undefined for a missing Block. Invalid bounds, stale expected revision and
 * incomplete editions fail before a snapshot escapes. Point queries include the start gap
 * and include the end only for a whole Block or a request for one empty gap. Header reads deduplicate
 * across all returned segments. Cold work follows requested pages, their postings and matching headers. */
export async function retrieveAnnotatedBlock(
  source: BlockIndexReader,
  ref: Ref,
  request: {
    /** Omit to read the full text Block. */
    readonly interval?: SourceInterval;
    /** Reject hits calculated against a different saved edition. */
    readonly expectedRevision?: number;
    /** Expire a superseded query and stop scheduling further reads. */
    readonly signal?: AbortSignal;
  } = {},
): Promise<RetrievedBlock | undefined> {
  const signal = request.signal;
  const rows = requestAnnotatedBlockRows(ref, request);
  let next = rows.next();
  while (!next.done) {
    signal?.throwIfAborted();
    const bytes = await source.read(next.value, signal);
    signal?.throwIfAborted();
    next = rows.next(bytes);
  }
  return next.value;
}

/** Assemble through a synchronous keyed reader inside one SQLite read transaction.
 * The caller pins the complete native head for the lifetime of all yielded addresses. */
export function retrievePinnedNativeBlock(
  read: (key: string) => string | undefined,
  ref: Ref,
  annotated: boolean,
  interval?: SourceInterval,
): RetrievedBlock | RetrievedBlockDescriptor | undefined {
  if (!annotated) {
    const key = rowKey(ref.owner, 'block', ref.id);
    const bytes = read(key);
    return bytes === undefined ? undefined : freezeSnapshot(projectSavedBlockDescriptor(
      ref, admitIndexedBlockDescriptor(decodeIndexRow(bytes, key).data, ref),
    ));
  }
  const rows = requestAnnotatedBlockRows(ref, { interval });
  let next = rows.next();
  while (!next.done) next = rows.next(read(next.value));
  return next.value;
}

/** Compare opaque wire keys independently of machine locale and insertion order. */
function comparePersistentKey(left: string, right: string) {
  return left < right ? -1 : left > right ? 1 : 0;
}

/** Yield only the qualified descriptor, pages, occupied buckets and mark headers
 * that serve the requested Block-local scalar interval. Both transports use this
 * assembly, including EOF and missing/corrupt row checks. */
/* <site id="native-index.read-qualified-rows" contributes="assertion:VerifiedNativeSavedEdition"/> */
function* requestAnnotatedBlockRows(
  ref: Ref,
  request: { interval?: SourceInterval; expectedRevision?: number },
): Generator<string, RetrievedBlock | undefined, string | undefined> {
  const target = { owner: ref.owner, id: ref.id };
  const requested = request.interval && { ...request.interval };
  const expectedRevision = request.expectedRevision;
  let edition: string | undefined;
  function* readRow(kind: RowKind, id: string, page?: PageAddress) {
    const key = rowKey(target.owner, kind, id, page);
    const bytes: string | undefined = yield key;
    if (bytes === undefined) return;
    const row = decodeIndexRow(bytes, key, edition);
    edition = row.edition;
    return row.data;
  }
  const record = yield* readRow('block', target.id);
  if (!record) return undefined;
  const descriptor = admitIndexedBlockDescriptor(record, target, expectedRevision);
  if (descriptor.kind === 'structural') return;
  const scalarLength = descriptor.length;
  const interval = requested ?? { start: 0, end: scalarLength };
  const { start, end } = interval;
  if (
    !Number.isSafeInteger(start) ||
    !Number.isSafeInteger(end) ||
    start < 0 ||
    end < start ||
    end > scalarLength
  ) {
    throw Error('Invalid fragment scalar interval');
  }
  // Whole-Block reads expose an EOF point. An explicitly clipped half-open interval
  // excludes its right edge. Requesting a single gap selects just its coincident points.
  const includesEndPoint = !requested || start === end;
  const finalPage = Math.max(0, Math.ceil(scalarLength / PAGE_SCALARS) - 1);
  const firstPage = Math.min(finalPage, Math.floor(start / PAGE_SCALARS));
  const lastPage = Math.max(firstPage, Math.floor((end - 1) / PAGE_SCALARS));
  const hits = new Map<string, SegmentPosting>();
  const pieces: string[] = [];
  /** Validate and select one page's inline candidates or one exact-coverage bucket. */
  function collectMatchingPostings(postings: readonly SegmentPosting[]) {
    for (const posting of postings) {
      requireValue(
        posting &&
          typeof posting.id === 'string' &&
          typeof posting.property === 'string' &&
          Array.isArray(posting.order) &&
          posting.order.length === 4 &&
          posting.order.every((rank) => Number.isSafeInteger(rank) && rank >= 0),
        'Invalid segment posting',
      );
      const a = posting.anchor;
      requireValue(
        a?.kind === 'range'
          ? Number.isSafeInteger(a.start) &&
              Number.isSafeInteger(a.end) &&
              a.start >= 0 &&
              a.start < a.end &&
              a.end <= scalarLength
          : a?.kind === 'point' &&
              Number.isSafeInteger(a.at) &&
              a.at >= 0 &&
              a.at <= scalarLength &&
              (a.affinity === 'before' || a.affinity === 'after'),
        'Invalid indexed anchor',
      );
      const visible =
        a.kind === 'range'
          ? start < end && a.start < end && start < a.end
          : start <= a.at && (a.at < end || (a.at === end && includesEndPoint));
      if (visible) hits.set(posting.id, posting);
    }
  }
  /* <site id="native-index.read-demanded-pages" contributes="assertion:ManagedNativeIndexEconomy"/> */
  for (let number = firstPage; number <= lastPage; number++) {
    const data = yield* readRow('page', target.id, number);
    if (data === undefined) throw Error('Missing indexed text page');
    const page = data as unknown as IndexPage;
    const origin = number * PAGE_SCALARS;
    requireValue(
      typeof page.text === 'string' && page.text.isWellFormed() && Array.isArray(page.postings),
      'Invalid indexed text page',
    );
    const pageScalars = Array.from(page.text);
    requireValue(
      pageScalars.length === Math.min(PAGE_SCALARS, scalarLength - origin),
      'Incorrect indexed text length',
    );
    pieces.push(pageScalars.slice(Math.max(0, start - origin), end - origin).join(''));
    requireValue(page.postings.length <= INLINE_POSTINGS, 'Unbounded inline posting count');
    collectMatchingPostings(page.postings);
    if (page.buckets !== undefined) {
      requireValue(
        Array.isArray(page.buckets) &&
          page.buckets.length <= PAGE_SCALARS * 3 &&
          new Set(page.buckets).size === page.buckets.length,
        'Invalid posting directory',
      );
      for (const key of page.buckets) {
        if (!bucketIntersectsFragment(key, origin, interval, includesEndPoint)) continue;
        const bucket = yield* readRow('bucket', target.id, [number, key]);
        requireValue(bucket && Array.isArray(bucket.postings), 'Missing posting bucket');
        collectMatchingPostings(bucket.postings);
      }
    }
  }
  const sorted = [...hits.values()].sort(
    (a, b) =>
      a.order[0] - b.order[0] ||
      (descriptor.orderFormat === 3 ? comparePersistentKey(a.property, b.property) : a.order[1] - b.order[1]) ||
      a.order[2] - b.order[2] ||
      a.order[3] - b.order[3] || (descriptor.orderFormat === 3 ? comparePersistentKey(a.id, b.id) : 0),
  );
  const headers = new Map<string, StandoffHeader<string>>();
  const segments: SegmentHit<string>[] = [];
  for (const posting of sorted) {
    let property = headers.get(posting.property);
    if (!property) {
      const data = yield* readRow('property', posting.property);
      if (data === undefined) throw Error('Missing indexed Property header');
      property = data as unknown as StandoffHeader<string>;
      requireValue(
        property.id === posting.property &&
          property.document === target.owner &&
          property.order === posting.order[0] &&
          typeof property.type === 'string' &&
          property.meta &&
          typeof property.meta === 'object' &&
          !Array.isArray(property.meta) &&
          Object.hasOwn(property, 'value') &&
          (property.owner?.kind === 'document' ||
            (property.owner?.kind === 'block' && property.owner.block === target.id)),
        'Invalid indexed Property header',
      );
      headers.set(posting.property, property);
    }
    segments.push({
      header: property,
      segment: {
        id: posting.id,
        block: target.id,
        anchor: posting.anchor,
        order: posting.order[2],
      },
    });
  }
  return freezeSnapshot({
    ...projectSavedBlockDescriptor(target, descriptor),
    interval,
    text: pieces.join(''),
    segments,
  });
}
