/**
 * Public contracts between the graph runtime, Block providers and editor projections. A
 * Ref identifies a semantic Block inside its owner. Mutation is versioned at Document
 * scope. Text commands use Block-local Unicode scalar gaps; native selection images use
 * UTF-16. The runtime owns mutable state and exposes read ports and subscription
 * lifetimes.
 *
 * Glossary
 * Ref — owner and Block ID together.
 * Role — declared relationship endpoint.
 * Scalar gap — position between Unicode scalars in one Block.
 * UTF-16 gap — DOM/string offset in code units.
 * Delta — changes published for one accepted revision.
 * Standoff — annotations stored outside the text.
 * History checkpoint — saved content identity captured before I/O.
 */
// Contracts shared by built-in and independently registered types.
export interface Ref {
  readonly owner: string;
  readonly id: string;
}
/** One endpoint of a relationship declared by a Block type. The peer must expose the named
 * capability; min and max count matching relationships at this endpoint. */
export interface Role {
  readonly name: string;
  readonly end: 'subject' | 'object';
  readonly kind: 'owned' | 'reference';
  readonly peer: string; // required capability on the other end
  readonly min: number;
  readonly max: number;
}
export type Direction = 'left' | 'right' | 'up' | 'down';
export interface NavigationIntent {
  readonly direction: Direction;
  readonly advance: boolean; // logical text order, independent of the physical key
}
export type VerticalTraversal = 'sequential' | 'directional';
/** Read-only view of the current policy domain while resolving a request. origin is the
 * initiating Block and scope is the presentation root. */
export interface NavigationContext {
  /** Nearest domain's policy for an Up/Down step, including this domain. */
  readonly verticalTraversal?: VerticalTraversal;
  readonly domain: Ref;
  readonly origin: Ref;
  readonly scope: Ref;
  children(role: string): readonly Ref[];
  readonly settings: Readonly<Record<string, unknown>>;
}
/** An ordered list nominates immediate children to enter. stop claims a boundary; delegate
 * asks an enclosing policy. */
export type Step = readonly Ref[] | 'stop' | 'delegate';
export interface NavigationPolicy {
  /** How nested ordered sequences handle Up/Down at native line boundaries. Inherits when omitted. */
  readonly verticalTraversal?: VerticalTraversal;
  /** Nominate direct children to enter in priority order, using logical traversal direction. */
  enter(context: NavigationContext, advance: boolean): readonly Ref[];
  /** Given the child being left and its role, decide whether to ascend, stop or enter another
   * child. */
  step(context: NavigationContext, child: Ref, role: string, intent: NavigationIntent): Step;
}
export interface Position {
  readonly parent: Ref;
  readonly role: string;
}
export interface BlockType {
  readonly navigation?: NavigationPolicy;
  /** Owned sequences this provider permits structural commands to modify. */
  readonly movableRoles?: readonly string[];
  readonly key: string;
  readonly capabilities: readonly string[];
  /** Optional cold-admission check for extension-owned authored data. */
  readonly validateData?: (data: Readonly<Record<string, unknown>>) => boolean;
  readonly roles: readonly Role[];
}
/** Endpoint affinity for inserted text. includeStart/includeEnd determine whether insertion
 * at the respective scalar gap becomes part of the range. */
export interface AnnotationType {
  readonly key: string;
  readonly label: string;
  readonly includeStart: boolean;
  readonly includeEnd: boolean;
}
export interface Batch {
  blocks?: readonly BlockType[];
  annotations?: readonly AnnotationType[];
}
/** Install the complete batch before admitting its instances. Failed admission
 * leaves previously installed definitions available. Lookups reject unknown keys. */
export interface Registry {
  install(batch: Batch): void;
  block(key: string): BlockType;
  annotation(key: string): AnnotationType;
}
export interface Block extends Ref {
  readonly type: string;
  readonly text?: string;
  readonly marks?: readonly Mark[];
  readonly settings?: Readonly<Record<string, unknown>>;
}
export interface Edge {
  readonly from: Ref;
  readonly to: Ref;
  readonly role: string;
}
/** Cold-admission input. Ordered edges describe membership and references; the runtime
 * validates them against both endpoint definitions. */
export interface Graph {
  blocks: readonly Block[];
  edges: readonly Edge[];
}
/** Immutable numeric image of a half-open, block-local scalar range. Resolve
 * the ID again after editing when current positions are required. */
export interface Mark {
  readonly id: number;
  readonly segment: number;
  readonly type: string;
  readonly start: number;
  readonly end: number;
}
export type PropertyChange =
  | { readonly kind: 'created'; readonly after: Mark }
  | { readonly kind: 'retired'; readonly before: Mark }
  | {
      readonly kind: 'reanchored';
      readonly boundary: 'start' | 'end' | 'both';
      readonly before: Mark;
      readonly after: Mark;
    };
export interface MarkDetail {
  readonly before?: Mark;
  readonly after?: Mark;
  readonly membershipChanged: boolean;
}
/** One reversible text replacement. at and unit both denote its start in the preimage.
 * Scalar counts drive model rebasing; strings supply the native patch and history payload. */
export interface Splice {
  readonly at: number; // scalar gap
  readonly unit: number; // corresponding UTF-16 gap in the preimage
  readonly removedScalars: number;
  readonly insertedScalars: number;
  readonly removed: string;
  readonly inserted: string;
}
/** One accepted writer revision. The splice implies reversible suffix movement.
 * properties lists exceptions requiring explicit images, including creation and
 * retirement. A subscriber can resolve exact images during synchronous delivery. */
export interface Delta {
  readonly target: Ref;
  readonly revision: number;
  readonly dirty: boolean;
  readonly splice?: Splice;
  readonly baseRevision: number;
  readonly properties: readonly PropertyChange[];
}
export type Command =
  | { kind: 'replace'; start: number; end: number; text: string }
  | { kind: 'annotate'; start: number; end: number; type: string }
  | { kind: 'annotateMany'; ranges: readonly { start: number; end: number }[]; type: string }
  | { kind: 'remove'; id: number }
  | { kind: 'undo' | 'redo' };
export interface FocusBookmark {
  readonly id: string;
  readonly anchor: number;
  readonly head: number;
}
/** Occurrence identity controls restoration of directed UTF-16 selections. typingGroup
 * groups compatible typing. Structural focus bookmarks instead name a Block and scalar
 * selection within a focus scope. */
export interface EditOrigin {
  readonly scope?: object;
  readonly beforeFocus?: FocusBookmark;
  readonly afterFocus?: FocusBookmark;
  readonly occurrence: object;
  readonly typingGroup?: object;
  readonly before?: readonly [number, number]; // directed UTF-16 selection
  readonly after?: readonly [number, number];
}
export interface Receipt {
  readonly focus?: FocusBookmark;
  readonly selection?: readonly [number, number];
  readonly revision: number;
  readonly changed: boolean;
}
export interface OwnerState {
  readonly revision: number;
  readonly dirty: boolean;
}
/** A Block-local editing port over its Document writer. Dispatch requires the
 * current owner revision. read() may assemble the entire Block. Use readRange
 * for local work. Keep the release function from each subscription. */
export interface Editor {
  /** This target's accepted delta during synchronous publication. */
  readonly publishing: Delta | undefined;
  readonly target: Ref;
  readonly revision: number; // owner version
  readonly dirty: boolean;
  readonly length: number;
  /** Read the half-open scalar interval. Use this for a local slice when a full Block read
   * would materialise unrelated text. */
  readRange(start: number, end: number): string;
  read(): string;
  /** Current numeric snapshot. A supplied owner revision must still be current. */
  mark(id: number, expectedRevision?: number): Mark | undefined;
  /** Resolve exact pre/post images during this target's synchronous delivery. */
  detail(delta: Delta, id: number): MarkDetail;
  /** Current IDs with either endpoint at this scalar gap. */
  boundaries(gap: number): readonly number[];
  /** Materialise the current complete mark inventory for this Block. Incremental consumers
   * normally resolve individual IDs from deltas. */
  marks(): readonly Mark[];
  /** Return marks overlapping this half-open Block-local scalar range. */
  intersect(start: number, end: number): readonly Mark[];
  /** Convert a Block-local UTF-16 gap to a scalar gap. An offset inside a surrogate pair is
   * invalid. */
  scalarAt(unit: number): number;
  /** Convert a Block-local scalar gap to the UTF-16 offset used by DOM Text and JavaScript
   * strings. */
  unitAt(scalar: number): number;
  /** Admit against the expected owner revision, install accepted changes and publish coherent
   * deltas before returning the receipt. */
  dispatch(command: Command, expectedRevision: number, origin?: EditOrigin): Receipt;
  /** Receive this Block’s edits synchronously after installation. Retain the returned
   * unsubscribe handle; the optional callbacks report closure and observer failure. */
  subscribe(
    receive: (delta: Delta) => void,
    onOwnerClose?: () => void,
    onFailure?: (reason: unknown) => void,
  ): () => void;
  /** Listen to one owner field independently of local text delivery. Subscribe to dirty for
   * save indicators. */
  subscribeOwner(
    field: keyof OwnerState,
    receive: (state: OwnerState) => void,
    onClose?: () => void,
    onFailure?: (reason: unknown) => void,
  ): () => void;
}
/** Document-wide undo history. checkpoint captures the current content token.
 * Call the returned acknowledgement after the captured version is stored. */
export interface History {
  readonly oldestUndoableRevision: number | undefined;
  readonly canUndo: boolean;
  readonly canRedo: boolean;
  /** Capture the current history identity. Acknowledge only after verified storage. */
  checkpoint(): () => void;
}
export interface Topology {
  type(ref: Ref): string;
  targets(ref: Ref, role: string): readonly Ref[];
  parent(ref: Ref): Position | undefined;
  settings(ref: Ref): Readonly<Record<string, unknown>>;
}
/** A move supplies old and new indexed roles. A compound assembly instead releases and
 * mounts affected role lists in two phases to preserve occurrence identity. */
export type RelationshipChange =
  | {
      readonly phase?: undefined;
      readonly revision: number;
      readonly child: Ref;
      readonly from: Position & { readonly index: number };
      readonly to: Position & { readonly index: number };
    }
  | {
      readonly revision: number;
      readonly phase: 'release' | 'mount';
      readonly roles: readonly string[];
    };
export interface Move {
  child: string;
  parent: string;
  role: string;
  index: number;
}
/** A structural command candidate for one owner: allocate Blocks, apply ordered child
 * placements, retire Blocks and optionally truncate text from a scalar gap. */
export interface Assembly {
  create?: readonly Omit<Block, 'owner' | 'marks'>[];
  place: readonly Move[];
  retire?: readonly string[];
  truncate?: { block: string; at: number };
}
export interface Runtime extends Topology {
  /** Validate the candidate under the owner root and revision. The optional admission
   * callback can refuse before installation. Success produces one history operation and
   * coherent publication. */
  assemble(
    root: Ref,
    plan: Assembly,
    revision: number,
    origin?: EditOrigin,
    admit?: () => void,
  ): Receipt;
  /** Return the available edit revision for the referenced text or absence. File capture uses
   * it for runtime-created Blocks. */
  editorRevision(ref: Ref): number | undefined;
  /** Enumerate all current Blocks of an owner for cold operations such as saving. */
  members(owner: string): readonly Ref[];
  relationshipRevision(ref: Ref): number | undefined;
  /** Reposition an owned child at its final sibling index under this root. The owner revision
   * must match and both roles must permit movement. */
  move(root: Ref, args: Move, revision: number): Receipt;
  subscribeStructure(
    parent: Ref,
    changed: (event: RelationshipChange) => void,
    failed?: (reason: unknown) => void,
  ): () => void;
  history(ref: Ref): History;
  type(ref: Ref): string;
  targets(ref: Ref, role: string): readonly Ref[];
  editor(ref: Ref): Editor;
  /** Close resident writers and release graph state. Disposal during admission or publication
   * is rejected. */
  dispose(): void;
  work(): Readonly<Work>;
  diagnostics(): Readonly<Diagnostics>;
}
/** Cumulative implementation work counters for qualification. Reading a snapshot permits
 * before/after deltas without timing layout, storage or command execution. */
export interface Diagnostics {
  coordinateSteps: number;
  pairWrites: number;
  chunksMade: number;
  unitsIndexed: number;
  directoryWrites: number;
  lookups: number;
  unitsJoined: number;
  historyUnits: number;
  historyPropertyChanges: number;
  propertyLookups: number;
  liveAnchors: number;
  anchorsRelocated: number;
  boundaryWrites: number;
  anchorIndexSteps: number;
  intervalIndexSteps: number;
  ownerDeliveries: number;
  eligibleBlockListeners: number;
  eligibleOwnerListeners: number;
}
/** Cumulative externally observable work categories for bounded-work checks. These counters
 * describe graph/runtime activity rather than elapsed time. */
export interface Work {
  blockReads: number;
  textReads: number;
  markReads: number;
  segmentVisits: number;
  changedSegments: number;
  transactions: number;
  deliveries: number;
  listenerFailures: number;
}
