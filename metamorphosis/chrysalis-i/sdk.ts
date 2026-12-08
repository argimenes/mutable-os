// Contracts shared by built-in and independently registered types.
export interface Ref {
  readonly owner: string;
  readonly id: string;
}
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
export interface NavigationContext {
  /** Nearest domain's policy for an Up/Down step, including this domain. */
  readonly verticalTraversal?: VerticalTraversal;
  readonly domain: Ref;
  readonly origin: Ref;
  readonly scope: Ref;
  children(role: string): readonly Ref[];
  readonly settings: Readonly<Record<string, unknown>>;
}
export type Step = readonly Ref[] | 'stop' | 'delegate';
export interface NavigationPolicy {
  /** How nested ordered sequences handle Up/Down at native line boundaries. Inherits when omitted. */
  readonly verticalTraversal?: VerticalTraversal;
  enter(context: NavigationContext, advance: boolean): readonly Ref[];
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
  readRange(start: number, end: number): string;
  read(): string;
  /** Current numeric snapshot. A supplied owner revision must still be current. */
  mark(id: number, expectedRevision?: number): Mark | undefined;
  /** Resolve exact pre/post images during this target's synchronous delivery. */
  detail(delta: Delta, id: number): MarkDetail;
  /** Current IDs with either endpoint at this scalar gap. */
  boundaries(gap: number): readonly number[];
  marks(): readonly Mark[];
  intersect(start: number, end: number): readonly Mark[];
  scalarAt(unit: number): number;
  unitAt(scalar: number): number;
  dispatch(command: Command, expectedRevision: number, origin?: EditOrigin): Receipt;
  subscribe(
    receive: (delta: Delta) => void,
    onOwnerClose?: () => void,
    onFailure?: (reason: unknown) => void,
  ): () => void;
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
export interface Assembly {
  create?: readonly Omit<Block, 'owner' | 'marks'>[];
  place: readonly Move[];
  retire?: readonly string[];
  truncate?: { block: string; at: number };
}
export interface Runtime extends Topology {
  assemble(
    root: Ref,
    plan: Assembly,
    revision: number,
    origin?: EditOrigin,
    admit?: () => void,
  ): Receipt;
  editorRevision(ref: Ref): number | undefined;
  members(owner: string): readonly Ref[];
  relationshipRevision(ref: Ref): number | undefined;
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
  dispose(): void;
  work(): Readonly<Work>;
  diagnostics(): Readonly<Diagnostics>;
}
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
