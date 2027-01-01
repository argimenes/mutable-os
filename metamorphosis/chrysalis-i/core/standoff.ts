/** Maintain one writer's authored header table, segment membership and type index.
 * The containing writer installs prepared patches alongside Block-local endpoint changes.
 * Text edits that only move surviving endpoints have no catalogue work.
 *
 * Glossary
 * [Standoff Property](../../ontology/glossary.md#term-property) — a semantic header with independently identified extents.
 * [Scalar gap](../../ontology/glossary.md#term-text-gap) — a boundary in the target Block's Unicode scalar sequence.
 * [Content token](../../ontology/glossary.md#term-content-token) — the owner history identity restored by replay.
 */
import { useRule, type ReferenceStage } from './local-references.ts';
import { captureSemanticValue, equalSemanticValues } from './semantic-json.ts';
import type {
  AssemblyPropertySeed,
  Diagnostics,
  AnnotationType,
  Mark,
  PropertyChange,
  PropertySet,
  RangePropertyBatch,
  ReplacementProperty,
  SegmentHit as SDKSegmentHit,
  SegmentPlacement,
  SegmentQuery,
  SemanticCommand,
  StandoffAnchor,
  StandoffHeader as SDKStandoffHeader,
  StandoffProperty as SDKStandoffProperty,
  StandoffSegment,
  StandoffHeaderTraversal,
  StandoffExtentInspection,
} from '../sdk.ts';
import type { BlockEdit, Edit, TextState } from './document-edit.ts';
import { requireAdmittedAnchorKind, requireAdmittedPropertyValue } from './registry.ts';

type StandoffHeader = SDKStandoffHeader<number, string | null>;
type StandoffProperty = SDKStandoffProperty<string | null>;
type SegmentHit = SDKSegmentHit<number, string | null>;

/** Cache the serialized value/metadata charge when its immutable header is admitted. A text edit
 * that retires the last segment or an inverse that restores it then charges only a numeric lookup.
 * Keys expire with the last live or historical reference. Each retained image is charged separately. */
const headerPayloadUnits = new WeakMap<StandoffHeader, number>();
const defaultPayloadUnits = JSON.stringify([true, {}]).length;

/** Freeze a header and record its history cost before it can enter live state. Legacy formatting
 * supplies the known constant charge for its true value and empty metadata. */
function captureHeaderForHistory(
  header: StandoffHeader,
  units = JSON.stringify([header.value, header.meta]).length,
): StandoffHeader {
  Object.freeze(header);
  headerPayloadUnits.set(header, units);
  return header;
}

/** Read this admitted header's charge in UTF-16 units for journal retention and eviction. */
export function retainedHeaderUnits(header?: StandoffHeader): number {
  return header ? headerPayloadUnits.get(header)! : 0;
}

/** Identity and authored placement of an extent. Its authoritative coordinates remain in Properties. */
export interface SegmentBinding {
  /** Header handle in this Document's Property namespace. */
  readonly property: number;
  /** Stable segment handle used in semantic commands. */
  readonly id: number;
  /** Key of its local Mark, preserved for existing Editor consumers. */
  readonly key: number;
  /** Target within the writer's Document. */
  readonly block: string;
  /** Authored segment order, independent of current scalar position. */
  readonly order: number;
  /** Cold position in this Property's segment array. Only equal ranks consult it.
   * Existing extents retain this position when they transfer between Blocks. */
  readonly sourceIndex?: number;
}
/** Allocate an address in the legacy Editor's per-Block Mark index. The initially
 * admitted extent can be found by its header handle. Other extents use the
 * disjoint negative segment namespace. Semantic clients use explicit IDs. */
function localMarkKey(segment: number, initialHeader?: number): number {
  return initialHeader ?? -segment;
}

/** Read and stage a single affected extent during structural admission. These
 * operations expose no live index or installation capability to the planner. */
export interface SplitPlanning {
  /** First unused authored rank at the start of this admission. */
  readonly nextOrder: number;
  /** Read a transferable extent. Refuse if the split would violate Block ownership. */
  requireTransferableBinding(id: number): Readonly<SegmentBinding>;
  /** Stage a fresh extent for the right half of a crossing Document-owned segment. */
  prepareAdditionalBinding(source: SegmentBinding, block: string, order: number): SegmentBinding;
}
interface Images<T> {
  /** Installed value before commit, absent on creation. */
  before?: T;
  /** Installed value after commit, absent on retirement. */
  after?: T;
}
export interface SemanticPatch {
  /** Header images shared by all affected Blocks. */
  headers: Images<StandoffHeader>[];
  /** Segment membership changes. Simple text rebasing produces none. */
  bindings: Images<SegmentBinding>[];
}
function captureMetadata(meta: unknown): StandoffHeader['meta'] {
  if (!meta || typeof meta !== 'object' || Array.isArray(meta))
    throw Error('Expected metadata object');
  return captureSemanticValue(meta) as StandoffHeader['meta'];
}

/** Expose current Block scalar gaps as a tagged anchor, including intentional points at EOF. */
export function anchorFromMark(mark: Mark): StandoffAnchor {
  return mark.pointAffinity
    ? { kind: 'point', at: mark.start, affinity: mark.pointAffinity }
    : { kind: 'range', start: mark.start, end: mark.end };
}
/** Read the discriminant and just the fields that belong to it before checking target lifetime. */
function captureSegmentQuery(query: SegmentQuery): SegmentQuery {
  const kind = query.kind;
  switch (kind) {
    case 'block':
      return { kind };
    case 'at':
    case 'boundary':
      return { kind, at: query.at };
    case 'intersect':
    case 'contained':
      return { kind, start: query.start, end: query.end };
    default:
      throw Error('Unknown semantic query');
  }
}
/** Admit one current extent before installation. Every placement must target an active Text Block
 * of this writer and satisfy the owning header's target restriction. */
function prepareLocalMark(
  header: StandoffHeader,
  binding: SegmentBinding,
  anchor: StandoffAnchor,
  requireScalarGap: (gap: number) => void,
  policy: AnnotationType,
): Mark {
  if (header.owner.kind === 'block' && header.owner.block !== binding.block)
    throw Error('Segment outside owning Block');
  const common = { id: binding.key, segment: binding.id, type: header.type };
  const kind = anchor.kind;
  requireAdmittedAnchorKind(policy, kind);
  if (kind === 'point') {
    const { at, affinity } = anchor;
    if (affinity !== 'before' && affinity !== 'after') throw Error('Invalid point affinity');
    requireScalarGap(at);
    return Object.freeze({ ...common, start: at, end: at, pointAffinity: affinity });
  }
  if (kind !== 'range') throw Error('Invalid anchor kind');
  const { start, end } = anchor;
  requireScalarGap(start);
  requireScalarGap(end);
  if (start >= end) throw Error('Expected nonempty scalar range');
  return Object.freeze({ ...common, start, end });
}
/** Build only the participating Block edits. A header-only edit still stamps and wakes each target once. */
class SemanticPlan {
  /** One reversible header/membership patch retained in owner history. */
  readonly patch: SemanticPatch = { headers: [], bindings: [] };
  /** Entries follow first target use, giving deterministic publication order. */
  readonly blocks = new Map<
    TextState,
    { state: TextState; properties: PropertyChange[]; headers?: number[] }
  >();
  /** Accumulate all changes for this Block in its single revision and publication. */
  getOrAddBlockParticipant(state: TextState) {
    let edit = this.blocks.get(state);
    if (!edit) {
      edit = { state, properties: [] };
      this.blocks.set(state, edit);
    }
    return edit;
  }
  /** Share the single-Block path with lexical edits. Additional participants carry only semantics. */
  prepareOwnerEdit(): Extract<Edit, { text: BlockEdit }> {
    const [text, ...participants] = this.blocks.values();
    if (!text) throw Error('Missing semantic participant');
    return { text, participants, semantics: this.patch };
  }
}
interface CatalogueHost {
  /** Resolve an active local receiver in this owner without actor-facing disclosure. */
  resolveLocalType?: (id:string)=>string;
  /** Resolve an active Text Block by local ID; failed resolution aborts admission. */
  requireActiveTextBlock(block: string): TextState;
  /** Reserve a unique positive numeric handle within this writer. */
  allocateSemanticId(): number;
  /** False while an owning Block is retained only for structural replay. */
  isTextBlockActive(block: string): boolean;
  /** Capture a registered policy for local installation and inverse replay. */
  resolveAnnotationPolicy(type: string): AnnotationType;
}
export class StandoffCatalogue {
  /** Document scope of the writer, or null while authoring one independent Block. */
  readonly document: string | null;
  /** Writer services borrowed for preparation and indexed reads. */
  readonly #host: CatalogueHost;
  /** Sole header by Property handle. Header changes replace this immutable value. */
  readonly #headers = new Map<number, StandoffHeader>();
  /** Segment-to-header and current target lookup. */
  readonly #bindings = new Map<number, SegmentBinding>();
  /** Segment handles per header, retained independently of endpoints. */
  readonly #members = new Map<number, Set<number>>();
  /** Property handles by registered type, updated with header changes. */
  readonly #byType = new Map<string, Set<number>>();
  /** Document-owned headers need one delivery per distinct target even when thousands of their
   * segments share a Block. Counts remove the target at its last departure. A Block-owned header
   * already identifies its only target; allocating this index for it would duplicate that fact. */
  #documentTargets = new Map<number, Map<string, number>>();
  /** Cold array position of each restored immutable header. Only ties consult this map.
   * History retains the same images on undo and redo. Retired images can be collected. */
  readonly #headerSourceIndexes = new WeakMap<StandoffHeader, number>();
  /** High-water mark for authored order, preserved across removal and replay. */
  #nextOrder = 0;
  /** Only the writer installs semantic changes. The structural planner borrows this limited port. */
  readonly splitPlanning: SplitPlanning;

  /** Legacy local removal represents a whole Property only for one Block-owned extent. */
  permitsLegacyRemoval(segment: number): boolean {
    const binding = this.#bindings.get(segment);
    return (
      !!binding &&
      this.#headers.get(binding.property)?.owner.kind === 'block' &&
      this.#members.get(binding.property)?.size === 1
    );
  }
  /** Borrowed runtime counters. Inventory and joined hits have distinct charges so local work is measurable. */
  #diagnostics: Diagnostics;
  constructor(document: string | null, host: CatalogueHost, diagnostics: Diagnostics) {
    this.document = document;
    this.#host = host;
    const catalogue = this;
    this.splitPlanning = Object.freeze<SplitPlanning>({
      get nextOrder() {
        return catalogue.#nextOrder;
      },
      requireTransferableBinding(id) {
        const binding = catalogue.#bindings.get(id)!;
        if (catalogue.#headers.get(binding.property)!.owner.kind === 'block')
          throw Error('Split would move an annotated range outside its owning Block');
        return binding;
      },
      prepareAdditionalBinding(source, block, order) {
        const id = host.allocateSemanticId();
        return { ...source, block, id, key: localMarkKey(id), order };
      },
    });
    this.#diagnostics = diagnostics;
  }

  /** Resolve a local hit without reading sibling extents. Both returned values survive later mutation. */
  resolveSegmentHit(mark: Mark): SegmentHit {
    this.#diagnostics.semanticHits++;
    const binding = this.#bindings.get(mark.segment)!;
    return {
      header: this.#headers.get(binding.property)!,
      segment: {
        id: binding.id,
        block: binding.block,
        order: binding.order,
        anchor: anchorFromMark(mark),
      },
    };
  }
  /** Resolve one stable Segment ID and its header using its current Block-local mark key.
   * A retired segment or replay-retained Block is absent from the active semantic view. */
  resolveActiveSegment(id: number): SegmentHit | undefined {
    const binding = this.#bindings.get(id);
    if (!binding || !this.#host.isTextBlockActive(binding.block)) return;
    const mark = this.#host
      .requireActiveTextBlock(binding.block)
      .properties.snapshotPropertyById(binding.key)!;
    return this.resolveSegmentHit(mark);
  }
  /** Compare two active headers by authored rank, breaking ties by their original sequence
   * in this Document. Legacy local marks are admitted first and have unique ranks among
   * themselves. A later authored header always receives a new rank. */
  #comparePropertyOrder = (left: StandoffHeader, right: StandoffHeader) => {
    if (left.id === right.id) return 0;
    return (
      left.order - right.order ||
      (this.#headerSourceIndexes.get(this.#headers.get(left.id)!) ?? -1) -
        (this.#headerSourceIndexes.get(this.#headers.get(right.id)!) ?? -1)
    );
  };
  /** Compare sibling extents by rank and original position in their Property. Rebinding
   * an anchor can change Block or traversal order while its authored precedence endures. */
  #compareSegmentOrder = (left: StandoffSegment, right: StandoffSegment) =>
    left.order - right.order ||
    (this.#bindings.get(left.id)!.sourceIndex ?? 0) -
      (this.#bindings.get(right.id)!.sourceIndex ?? 0);

  /** Return only the active immutable headers registered under this key. Does no anchor lookups. */
  listHeadersOfType(type: string) {
    const headers: StandoffHeader[] = [];
    for (const id of this.#byType.get(type) ?? []) {
      const header = this.#headers.get(id)!;
      if (header.owner.kind === 'document' || this.#host.isTextBlockActive(header.owner.block))
        headers.push(header);
    }
    return headers.sort(this.#comparePropertyOrder);
  }
  /** Borrow the existing type-set order for a bounded reader at a fixed owner
   * revision. The caller supplies revision/lifetime retirement. Set cardinality
   * avoids a speculative extra visit and distinguishes empty sparse steps. */
  /* <site id="standoff.open-bounded-header-traversal" contributes="assertion:BoundedRetrievalByDefault assertion:StandoffPluralityAndDomainSovereignty"/> */
  openHeaderTraversal(type: string): StandoffHeaderTraversal<string | null> {
    const handles = this.#byType.get(type);
    let remaining = handles?.size ?? 0;
    let iterator = handles?.values();
    let closed = false;
    function close() {
      closed = true;
      iterator = undefined;
    }
    return {
      next: (visitBudget = 128) => {
        if (closed) throw Error('Header traversal closed');
        if (!Number.isSafeInteger(visitBudget) || visitBudget < 1 || visitBudget > 1024)
          throw RangeError('Header visit budget must be between 1 and 1024');
        const rows: StandoffHeader[] = [];
        const visited = Math.min(remaining, visitBudget);
        for (let index = 0; index < visited; index++) {
          const id = iterator!.next().value!;
          const header = this.#headers.get(id)!;
          if (header.owner.kind === 'document' || this.#host.isTextBlockActive(header.owner.block))
            rows.push(header);
        }
        remaining -= visited;
        const done = remaining === 0;
        if (done) close();
        return { rows, visited, done };
      },
      close,
    };
  }

  /** Inspect the existing membership Set without snapshotting or sorting any
   * sibling extents. A sole inactive target is absent from the active view. */
  inspectPropertyExtents(id: number): StandoffExtentInspection {
    const header = this.#headers.get(id);
    if (!header || (header.owner.kind === 'block' && !this.#host.isTextBlockActive(header.owner.block)))
      return { kind: 'absent' };
    const members = this.#members.get(id);
    if (!members?.size) return { kind: 'empty' };
    if (members.size > 1) return { kind: 'multiple', count: members.size };
    const hit = this.resolveActiveSegment(members.values().next().value!);
    return hit ? { kind: 'single', segment: hit.segment } : { kind: 'absent' };
  }

  /** Materialise one complete Property for explicit semantic inspection or manual capture. */
  property(id: number): StandoffProperty | undefined {
    const header = this.#headers.get(id);
    if (
      !header ||
      (header.owner.kind === 'block' && !this.#host.isTextBlockActive(header.owner.block))
    )
      return;
    const segments: StandoffSegment[] = [];
    for (const member of this.#members.get(id)!) {
      const link = this.#bindings.get(member)!;
      const mark = this.#host
        .requireActiveTextBlock(link.block)
        .properties.snapshotPropertyById(link.key)!;
      segments.push(this.resolveSegmentHit(mark).segment);
    }
    return { ...header, segments: segments.sort(this.#compareSegmentOrder) };
  }
  /** Enumerate active headers and current anchors for manual capture, optionally using the type index. */
  properties(type?: string) {
    this.#diagnostics.semanticInventories++;
    const ids = type === undefined ? this.#headers.keys() : (this.#byType.get(type) ?? []);
    return Array.from(ids, (id) => this.property(id))
      .filter((p): p is StandoffProperty => !!p)
      .sort(this.#comparePropertyOrder);
  }
  /** Read only the target Block and its indexed hits. Half-open range queries exclude a point
   * at the end; an exact position query includes all points at that gap, including EOF.
   *
   * Pseudocode
   * Capture the request, then resolve the live Text Block and validate positions in its scalar gaps.
   * For a whole Block, use the local inventory. For a range or gap, ask the matching local index.
   * Example: querying gap 4 can find a point at the end of the Block. A range ending at gap 4
   *   excludes that point because its end is exclusive.
   * Return each matching segment with its Property, in authored order.
   */
  query(block: string, supplied: SegmentQuery) {
    // A getter on a caller-supplied interval may release this owner. Finish capturing it
    // before resolving the active target for the final read.
    const query = captureSegmentQuery(supplied);
    const { properties, buffer } = this.#host.requireActiveTextBlock(block);
    let marks: Mark[];
    switch (query.kind) {
      case 'block':
        marks = properties.snapshotAllProperties();
        break;
      case 'boundary':
      case 'at': {
        const at = query.at;
        buffer.blockScalarGapToUtf16Gap(at);
        marks =
          query.kind === 'at'
            ? properties.snapshotPropertiesAtPosition(at)
            : properties
                .findPropertyIdsAtGap(at)
                .map((key) => properties.snapshotPropertyById(key)!);
        break;
      }
      case 'intersect':
      case 'contained': {
        const { start, end } = query;
        buffer.blockScalarGapToUtf16Gap(start);
        buffer.blockScalarGapToUtf16Gap(end);
        if (end < start) throw Error('Reversed query interval');
        marks =
          query.kind === 'intersect'
            ? properties.snapshotOverlappingProperties(start, end)
            : properties.snapshotContainedProperties(start, end);
        break;
      }
      default:
        throw Error('Unknown semantic query');
    }
    return marks
      .map((mark) => this.resolveSegmentHit(mark))
      .sort(
        (a, b) =>
          this.#comparePropertyOrder(a.header, b.header) ||
          this.#compareSegmentOrder(a.segment, b.segment),
      );
  }
  /** Install both directions of membership together. Coordinates install under the same writer guard.
   * Every index is coherent before the first observer; no user callbacks run here.
   *
   * Pseudocode
   * Remove the old bindings and their membership counts, then install the destination bindings.
   * Update the header and type indexes under the same writer guard as the Block-local anchors.
   * Example: a moved segment keeps its identity, and looking it up after publication leads to
   *   its new Block and the anchor stored there.
   */
  installSemanticPatch(patch: SemanticPatch) {
    for (const { after } of patch.headers) {
      if (after?.owner.kind === 'document' && !this.#documentTargets.has(after.id)) {
        this.#documentTargets.set(after.id, new Map());
      }
    }
    for (const { before, after } of patch.bindings) {
      if (before) {
        this.#bindings.delete(before.id);
        const counts = this.#documentTargets.get(before.property);
        if (counts) {
          const remaining = counts.get(before.block)! - 1;
          if (remaining) counts.set(before.block, remaining);
          else counts.delete(before.block);
        }
        const group = this.#members.get(before.property)!;
        group.delete(before.id);
        if (!group.size) this.#members.delete(before.property);
      }
      if (after) {
        this.#bindings.set(after.id, Object.freeze(after));
        const counts = this.#documentTargets.get(after.property);
        if (counts) counts.set(after.block, (counts.get(after.block) ?? 0) + 1);
        let group = this.#members.get(after.property);
        if (!group) {
          group = new Set();
          this.#members.set(after.property, group);
        }
        group.add(after.id);
        this.#nextOrder = Math.max(this.#nextOrder, after.order + 1);
      }
    }
    for (const { before, after } of patch.headers) {
      if (before && !after) {
        this.#headers.delete(before.id);
        this.#documentTargets.delete(before.id);
        const ids = this.#byType.get(before.type)!;
        ids.delete(before.id);
        if (!ids.size) this.#byType.delete(before.type);
      }
      if (after) {
        this.#headers.set(after.id, after);
        let ids = this.#byType.get(after.type);
        if (!ids) {
          ids = new Set();
          this.#byType.set(after.type, ids);
        }
        ids.add(after.id);
        this.#nextOrder = Math.max(this.#nextOrder, after.order + 1);
      }
    }
  }
  /** Produce reversible membership images for legacy single-range creation and text-driven retirement.
   * Unchanged and rebound ranges have no catalogue writes. Count retired siblings without reading them.
   *
   * Pseudocode
   * For a newly annotated range, prepare its header and binding. For a retired segment, save its old binding.
   * If the edit retires all segments of a Property, check whether its type permits retiring the header.
   * Example: deleting the only marked phrase can remove its Property, while deleting one of two
   *   extents leaves the shared Property available through the other extent.
   * Moving the endpoints of a surviving mark needs no membership change.
   */
  prepareLocalMembershipChanges(edit: BlockEdit): SemanticPatch | undefined {
    let patch: SemanticPatch | undefined;
    const retiring = new Map<number, number>();
    let nextOrder = this.#nextOrder;
    for (const change of edit.properties) {
      if (change.kind === 'reanchored') continue;
      patch ??= { headers: [], bindings: [] };
      if (change.kind === 'created') {
        const mark = change.after;
        const block = edit.state.ref.id;
        if (!Number.isSafeInteger(nextOrder)) throw Error('Property order exhausted');
        const header: StandoffHeader = captureHeaderForHistory(
          {
            id: mark.id,
            document: this.document,
            owner: Object.freeze({ kind: 'block', block }),
            type: mark.type,
            value: true,
            meta: Object.freeze({}),
            order: nextOrder++,
          },
          defaultPayloadUnits,
        );
        patch.headers.push({ after: header });
        patch.bindings.push({
          after: { id: mark.segment, property: mark.id, key: mark.id, block, order: 0 },
        });
      } else {
        const binding = this.#bindings.get(change.before.segment)!;
        patch.bindings.push({ before: binding });
        const count = (retiring.get(binding.property) ?? 0) + 1;
        retiring.set(binding.property, count);
        if (count === this.#members.get(binding.property)!.size) {
          const header = this.#headers.get(binding.property)!;
          this.requireFinalSegmentRemovalPolicy(header);
          patch.headers.push({ before: header });
        }
      }
    }
    return patch;
  }
  /** Refuse automatic or explicit segment retirement when policy requires a surviving anchor. */
  requireFinalSegmentRemovalPolicy(header: StandoffHeader) {
    if (this.#host.resolveAnnotationPolicy(header.type).finalSegment === 'refuseRemoval')
      throw Error('Final segment is required by its policy');
  }
  /** Plan both fresh authoring and cold reconstruction through the same scope, schema and coordinate checks. */
  preparePropertyCreation(
    record: StandoffProperty,
    source: 'authoring' | 'restoration' = 'authoring',
  ): Edit {
    const plan = new SemanticPlan();
    this.#stagePropertyCreation(plan, record, source, this.#host.requireActiveTextBlock);
    return plan.prepareOwnerEdit();
  }
  /** Stage one Block-local Property for a planned replacement. Only its declared
   * participant sees the prospective scalar length. No text or mark is installed here. */
  prepareReplacementProperty(
    state: TextState,
    spec: ReplacementProperty,
    range: { start: number; end: number; scalarLength: number },
  ) {
    const property = this.#host.allocateSemanticId();
    const block = state.ref.id;
    const plan = new SemanticPlan();
    this.#stagePropertyCreation(plan, {
      ...spec, id: property, document: this.document, owner: { kind: 'block', block },
      order: this.#nextOrder, meta: spec.meta === undefined ? {} : spec.meta,
      segments: [{ id: property, block, order: 0,
        anchor: { kind: 'range', start: range.start, end: range.end } }],
    }, 'authoring', this.#host.requireActiveTextBlock, { block, scalarLength: range.scalarLength });
    return { property, edit: plan.prepareOwnerEdit(), changed: true };
  }
  /** Stage independent headers for existing text without touching live indexes.
   * The first segment shares its header handle. Failed reservations may leave ID gaps.
   * SemanticPlan groups repeated Blocks into one history participant. */
  /* <site id="standoff.stage-independent-ranges" contributes="assertion:StandoffPluralityAndDomainSovereignty"/> */
  prepareRangeProperties(batch: RangePropertyBatch) {
    if (!Array.isArray(batch.ranges) || !batch.ranges.length) throw Error('Missing range placements');
    const plan = new SemanticPlan();
    const properties: number[] = [];
    for (const { block, start, end } of batch.ranges) {
      if (!Number.isSafeInteger(start) || !Number.isSafeInteger(end) || start >= end)
        throw Error('Expected a nonempty scalar range');
      properties.push(this.#stageRange(plan, {block,start,end}, batch, properties.length));
    }
    return { properties: Object.freeze(properties), edit: plan.prepareOwnerEdit() };
  }
  /** Prepare one patch for an authored structural assembly. Only the provided
   * staged Block resolver may supply text. Header identities and ranks advance
   * in the receiving owner and segment ranks stay relative to their header. A transfer
   * caller can record the staged handles in input order for its final receipt. */
  prepareAssemblyStandoff(
    drafts: readonly AssemblyPropertySeed[],
    requireNewTextBlock: CatalogueHost['requireActiveTextBlock'],
    recordHandles?: (property: number, segments: readonly StandoffSegment[]) => void,
    first?: AssemblyPropertySeed,
  ): ReturnType<SemanticPlan['prepareOwnerEdit']> | undefined {
    if (!drafts.length && !first) return;
    // Mixed authoring uses one contiguous receiving order above existing
    // native ranks, regardless of the allocator's next numeric handle.
    let rank = this.#nextOrder;
    if (first && !Number.isSafeInteger(rank + drafts.length)) throw Error('Property order exhausted');
    const plan = new SemanticPlan();
    for (const draft of drafts) {
      const id = this.#host.allocateSemanticId();
      const record = {
        ...draft, id, document: this.document, order: first ? rank++ : id,
        segments: draft.segments.map((segment, index) => ({
          ...segment, id: index ? this.#host.allocateSemanticId() : id,
        })),
      };
      this.#stagePropertyCreation(plan, record, 'authoring', requireNewTextBlock);
      recordHandles?.(id, record.segments);
    }
    if (first) this.#stageFirstUse(plan, first, rank);
    return plan.prepareOwnerEdit();
  }
  /** Combine outgoing memberships with newly typed ranges in one reversible patch.
   * Start with the actual splice participant even when it loses no styles. Append
   * the retained Text second. Its ranges use its own buffer, while the point or
   * copy uses the active Text's prospective length. For example, a copy at EOF
   * legitimately ends beyond the old buffer. Never run the implicit fallback
   * on the combined patch, which would turn the attribution into boolean true. */
  preparePassageMarks(
    edit: BlockEdit,
    scalarLength: number,
    arrivals: readonly AssemblyPropertySeed[],
    retained: TextState | undefined,
    styles: readonly AssemblyPropertySeed[],
  ) {
    const plan = new SemanticPlan();
    plan.getOrAddBlockParticipant(edit.state).properties.push(...edit.properties);
    const losses = this.prepareLocalMembershipChanges(edit);
    if (losses) {
      plan.patch.headers.push(...losses.headers);
      plan.patch.bindings.push(...losses.bindings);
    }
    let order = this.#nextOrder;
    function participant(block: string) {
      if (block === edit.state.ref.id) return edit.state;
      if (retained && block === retained.ref.id) return retained;
      throw Error('Unexpected passage participant');
    }
    for (const seed of [...arrivals, ...styles]) {
      const id = this.#host.allocateSemanticId();
      if (seed.segments.length !== 1) throw Error('Expected one local extent');
      this.#stagePropertyCreation(plan, {
        ...seed, id, document: this.document, order: order++,
        segments: [{...seed.segments[0], id}],
      }, 'authoring', participant, {block:edit.state.ref.id, scalarLength});
    }
    const result = plan.prepareOwnerEdit();
    return {...result, text: {...edit, properties: result.text.properties}};
  }
  /** Resolve only the proved use on active Text. Its receiver is staged. */
  #stageFirstUse(plan: SemanticPlan, first: AssemblyPropertySeed, order: number) {
    const id = this.#host.allocateSemanticId();
    this.#stagePropertyCreation(plan, {...first, id, order, document: this.document,
      segments: first.segments.map(part => ({...part,id}))}, 'staged-target', this.#host.requireActiveTextBlock);
  }
  /** Build one inverse for the first active placement or for all actually
   * lost bindings. Surviving peers stay outside the mutation set. */
  prepareReferencePatch(stage:ReferenceStage){
    const plan=new SemanticPlan();
    if (stage.first) this.#stageFirstUse(plan, stage.first, this.#nextOrder);
    for(const [property,parts] of stage.lost??[]){
      const header=this.#headers.get(property);
      if(!header||header.owner.kind!=='document')throw Error('Invalid retirement owner');
      for(const id of parts){
        const binding=this.#bindings.get(id);
        if(!binding||binding.property!==property)throw Error('Retirement changed');
        this.#prepareSegmentRemoval(plan,binding);
      }
      if(parts.size===this.#members.get(property)!.size){
        if(this.#host.resolveAnnotationPolicy(header.type).finalSegment==='refuseRemoval')
          throw Error('Structural retirement requires disposition for '+header.type+' (refuseRemoval)');
        plan.patch.headers.push({before:header});
      }
    }
    return plan.prepareOwnerEdit();
  }
  /** Validate a header and all its extents into the supplied detached patch. */
  #stagePropertyCreation(
    plan: SemanticPlan,
    record: StandoffProperty,
    source: 'authoring' | 'restoration' | 'staged-target',
    requireTextBlock: CatalogueHost['requireActiveTextBlock'],
    prospective?: { readonly block: string; readonly scalarLength: number },
  ) {
    const { id, type, order, document } = record;
    if (document !== this.document || !Number.isSafeInteger(id) || id < 1 || this.#headers.has(id))
      throw Error('Invalid Property identity');
    if (!Number.isSafeInteger(order) || order < 0) throw Error('Invalid Property order');
    const policy = this.#host.resolveAnnotationPolicy(type);
    const supplied = record.owner;
    if (this.document === null && supplied.kind !== 'block') {
      throw Error('Independent Standoff must belong to its Block');
    }
    const owner =
      supplied.kind === 'block'
        ? { kind: 'block' as const, block: supplied.block }
        : { kind: supplied.kind };
    if (Object.keys(supplied).some((key) => !Object.hasOwn(owner, key)))
      throw Error('Invalid Property owner fields');
    if (owner.kind === 'block') requireTextBlock(owner.block);
    else if (owner.kind !== 'document') throw Error('Invalid Property owner');
    const header: StandoffHeader = captureHeaderForHistory({
      id,
      type,
      order,
      document,
      owner: Object.freeze(owner),
      value: captureSemanticValue(record.value),
      meta: captureMetadata(record.meta),
    });
    if (source === 'restoration') this.#headerSourceIndexes.set(header, this.#headers.size);
    requireAdmittedPropertyValue(policy, header.value);
    const target = useRule(policy);
    if (target && (owner.kind !== 'document' || typeof header.value !== 'string' ||
        (source !== 'staged-target' && this.#host.resolveLocalType?.(header.value) !== target.type) ||
        (source === 'authoring' && target.authoring?.wholeUse && record.segments.length !== 1)))
      throw Error('Invalid local reference');
    if (!record.segments.length) throw Error('Missing semantic participant');
    plan.patch.headers.push({ after: header });
    const seen = new Set<number>();
    for (const segment of record.segments) {
      const { id, block, order, anchor } = segment;
      if (!Number.isSafeInteger(id) || id < 1 || seen.has(id) || this.#bindings.has(id))
        throw Error('Invalid segment identity');
      if (!Number.isSafeInteger(order) || order < 0) throw Error('Invalid segment order');
      // Preserve the historical mark lookup for the first extent. Other extents need distinct local keys.
      // Negative keys address additional extents in the existing numeric Mark index. Durable
      // Property and Segment IDs stay positive, including at the maximum safe wire handle.
      const key = localMarkKey(id, seen.size ? undefined : header.id);
      const binding = { id, property: header.id, key, order, block, sourceIndex: seen.size };
      this.#prepareSegmentCreation(plan, header, binding, anchor, policy, { requireTextBlock, prospective });
      seen.add(id);
    }
  }
  /** Stage the new local extent and its header membership for simultaneous installation. */
  #prepareSegmentCreation(
    plan: SemanticPlan,
    header: StandoffHeader,
    binding: SegmentBinding,
    anchor: StandoffAnchor,
    policy = this.#host.resolveAnnotationPolicy(header.type),
    resolution?: { requireTextBlock: CatalogueHost['requireActiveTextBlock'];
      prospective?: { readonly block: string; readonly scalarLength: number } },
  ) {
    const state = (resolution?.requireTextBlock ?? this.#host.requireActiveTextBlock)(binding.block);
    const prospective = resolution?.prospective;
    const after = prepareLocalMark(header, binding, anchor, gap => {
      if (prospective?.block !== binding.block) {
        state.buffer.blockScalarGapToUtf16Gap(gap);
      } else if (!Number.isSafeInteger(gap) || gap < 0 || gap > prospective.scalarLength) {
        throw Error('Invalid prospective scalar gap');
      }
    }, policy);
    plan.patch.bindings.push({ after: binding });
    plan.getOrAddBlockParticipant(state).properties.push({ kind: 'created', after });
  }
  /** Prepare a complete reversible semantic operation against the current owner revision.
   * Failure leaves the header table, Block indexes, revision and history unchanged.
   *
   * Pseudocode
   * For creation, reserve IDs and prepare the new Property and its extents.
   * For an existing Property, compare any new value and prepare changes to the affected Blocks.
   * Example: relocating a segment from paragraph A to paragraph B prepares a departure and an arrival
   *   with the same segment ID. Removing the last segment follows the annotation type’s removal policy.
   * Return an edit for the Document writer and report whether the command changed anything.
   */
  prepareSemanticCommand(command: SemanticCommand) {
    if (command.kind === 'createProperty') {
      const property = this.#host.allocateSemanticId();
      const segments = command.segments.map((placement, index) => ({
        ...placement,
        id: index ? this.#host.allocateSemanticId() : property,
        order: index,
      }));
      const edit = this.preparePropertyCreation({
        id: property,
        document: this.document,
        owner: command.owner,
        type: command.type,
        value: command.value,
        meta: command.meta === undefined ? {} : command.meta,
        order: this.#nextOrder,
        segments,
      });
      return { property, edit, changed: true };
    }
    const plan = new SemanticPlan();
    const changed = this.#stageExistingProperty(plan, command);
    return { property: command.property, edit: plan.prepareOwnerEdit(), changed };
  }

  /** Share placement and identity rules for uniform ranges and
   * independently supplied marks. Ordinal is local to this preparation. */
  #stageRange(plan: SemanticPlan, range: RangePropertyBatch['ranges'][number],
    mark: ReplacementProperty, ordinal: number) {
    const {block,start,end} = range;
    const id = this.#host.allocateSemanticId();
    this.#stagePropertyCreation(plan, {
      id, document: this.document, owner: { kind: 'block', block },
      type: mark.type, value: mark.value, meta: mark.meta === undefined ? {} : mark.meta,
      order: this.#nextOrder + ordinal,
      segments: [{ id, block, order: 0, anchor: { kind: 'range', start, end } }],
    }, 'authoring', this.#host.requireActiveTextBlock);
    return id;
  }

  /** Stage an exact set without invoking any single-command dispatch.
   * Reserve independent handles only for creation. Revision rejects repeated
   * IDs and unchanged members so no elected decision can silently disappear. */
  preparePropertySet(set: PropertySet) {
    if (set.owner !== this.document) throw Error('Different Property owner');
    const plan = new SemanticPlan();
    const properties: number[] = [];
    if (set.kind === 'createAtRange') {
      const { block, start, end } = set.range;
      if (!Array.isArray(set.marks) || !Number.isSafeInteger(start) ||
          !Number.isSafeInteger(end) || start >= end) throw Error('Invalid Property range');
      for (const mark of set.marks) {
        properties.push(this.#stageRange(plan, set.range, mark, properties.length));
      }
    } else if (set.kind === 'reviseProperties' && Array.isArray(set.changes)) {
      const seen = new Set<number>();
      for (const change of set.changes) {
        const { property } = change;
        if (seen.has(property)) throw Error('Repeated Property');
        seen.add(property);
        if (change.kind === 'remove') {
          this.#stageExistingProperty(plan, { kind: 'removeProperty', property });
        } else if (change.kind === 'metadata') {
          if (!this.#stageExistingProperty(plan, { kind: 'updateProperty', property, meta: change.meta }))
            throw Error('A selected metadata decision is unchanged');
        } else throw Error('Invalid Property decision');
        properties.push(property);
      }
    } else throw Error('Invalid Property set');
    if (!properties.length) throw Error('Empty Property set');
    return { properties: Object.freeze(properties), edit: plan.prepareOwnerEdit() };
  }

  /** Add one existing member to the caller's private plan. Each Block
   * accumulates every changed header before its one outward notification. */
  #stageExistingProperty(plan: SemanticPlan, command: Exclude<SemanticCommand,{kind:'createProperty'}>) {
    const property = command.property;
    const header = this.#headers.get(property);
    if (!header) throw Error('Unknown Property');
    const reference = useRule(this.#host.resolveAnnotationPolicy(header.type));
    if (command.kind !== 'removeProperty' && reference?.authoring?.wholeUse)
      throw Error('Explicit whole-use detachment required');
    let changed = true;
    if (command.kind === 'updateProperty') {
      const { value: suppliedValue, meta: suppliedMeta } = command;
      if (suppliedValue === undefined && suppliedMeta === undefined)
        throw Error('Expected a semantic value or metadata update');
      const value =
        suppliedValue === undefined ? header.value : captureSemanticValue(suppliedValue);
      if (suppliedValue !== undefined) {
        requireAdmittedPropertyValue(this.#host.resolveAnnotationPolicy(header.type), value);
        // The unchanged target was proved at admission. Recheck both ends
        // under the same writer guard before changing an ordinary reference.
        if (reference) for (const id of [header.value, value]) {
          if (typeof id !== 'string' || this.#host.resolveLocalType?.(id) !== reference.type)
            throw Error('Invalid local reference');
        }
      }
      const meta = suppliedMeta === undefined ? header.meta : captureMetadata(suppliedMeta);
      changed =
        !equalSemanticValues(value, header.value) || !equalSemanticValues(meta, header.meta);
      if (changed) {
        const after = captureHeaderForHistory({ ...header, value, meta });
        const sourceIndex = this.#headerSourceIndexes.get(header);
        if (sourceIndex !== undefined) this.#headerSourceIndexes.set(after, sourceIndex);
        plan.patch.headers.push({ before: header, after });
      }
      const targets =
        header.owner.kind === 'block'
          ? [header.owner.block]
          : this.#documentTargets.get(property)!.keys();
      for (const block of targets) {
        const state = this.#host.requireActiveTextBlock(block);
        (plan.getOrAddBlockParticipant(state).headers ??= []).push(property);
      }
    } else if (command.kind === 'addSegment') {
      if (!Number.isSafeInteger(this.#nextOrder)) throw Error('Segment order exhausted');
      const id = this.#host.allocateSemanticId();
      this.#prepareSegmentCreation(
        plan,
        header,
        { id, property, key: localMarkKey(id), block: command.block, order: this.#nextOrder },
        command.anchor,
      );
    } else if (command.kind === 'removeProperty') {
      plan.patch.headers.push({ before: header });
      for (const id of this.#members.get(property)!)
        this.#prepareSegmentRemoval(plan, this.#bindings.get(id)!);
    } else if (command.kind === 'setAnchor' || command.kind === 'removeSegment') {
      const binding = this.#bindings.get(command.segment);
      if (!binding || binding.property !== property) throw Error('Unknown segment of Property');
      if (command.kind === 'removeSegment') {
        if (this.#members.get(property)!.size === 1) {
          this.requireFinalSegmentRemovalPolicy(header);
          plan.patch.headers.push({ before: header });
        }
        this.#prepareSegmentRemoval(plan, binding);
      } else {
        changed = this.#prepareReassignment(plan, header, binding, command);
      }
    } else throw Error('Unknown semantic command');
    return changed;
  }
  /** Capture the current scalar preimage and binding before removing this segment from its Block. */
  #prepareSegmentRemoval(plan: SemanticPlan, binding: SegmentBinding) {
    const state = this.#host.requireActiveTextBlock(binding.block);
    const before = state.properties.snapshotPropertyById(binding.key)!;
    plan.getOrAddBlockParticipant(state).properties.push({ kind: 'retired', before });
    plan.patch.bindings.push({ before: binding });
  }
  /** A local rebind replaces endpoints in place. A transfer leaves one departure and one arrival
   * under the same segment identity; callbacks first observe the completed transfer. */
  #prepareReassignment(
    plan: SemanticPlan,
    header: StandoffHeader,
    binding: SegmentBinding,
    placement: SegmentPlacement,
  ) {
    const next = { ...binding, block: placement.block };
    const state = this.#host.requireActiveTextBlock(next.block);
    const policy = this.#host.resolveAnnotationPolicy(header.type);
    const after = prepareLocalMark(header, next, placement.anchor,
      gap => state.buffer.blockScalarGapToUtf16Gap(gap), policy);
    if (next.block === binding.block) {
      const before = state.properties.snapshotPropertyById(binding.key)!;
      const participant = plan.getOrAddBlockParticipant(state);
      if (
        before.start === after.start &&
        before.end === after.end &&
        before.pointAffinity === after.pointAffinity
      )
        return false;
      participant.properties.push({ kind: 'reanchored', before, after, boundary: 'both' });
    } else {
      this.#prepareSegmentRemoval(plan, binding);
      plan.patch.bindings.push({ after: next });
      plan.getOrAddBlockParticipant(state).properties.push({ kind: 'created', after });
    }
    return true;
  }
  /** Release local mappings after the last replay claim on an inactive Block ends. Terminal owner closure clears the catalogue as a whole. */
  discardRetiredBlockBindings(state: TextState) {
    const patch: SemanticPatch = { headers: [], bindings: [] };
    for (const id of state.properties.segmentIdsForRetirement()) {
      const binding = this.#bindings.get(id);
      if (!binding) continue;
      patch.bindings.push({ before: binding });
    }
    this.installSemanticPatch(patch);
    for (const { before } of patch.bindings) {
      if (!this.#members.has(before!.property)) {
        const header = this.#headers.get(before!.property);
        if (header) this.installSemanticPatch({ headers: [{ before: header }], bindings: [] });
      }
    }
  }
  /** Release all authored indexes when the containing owner is terminally closed. */
  dispose() {
    this.#headers.clear();
    this.#bindings.clear();
    this.#members.clear();
    this.#byType.clear();
    this.#documentTargets.clear();
  }
}
