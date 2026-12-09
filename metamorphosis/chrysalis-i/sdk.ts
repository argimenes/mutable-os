/**
 * Public contracts between the graph runtime, Block providers and editor projections. A
 * Ref identifies a semantic Block inside its owner. Mutation is versioned at Document
 * scope. Text commands use Block-local Unicode scalar gaps; native selection images use
 * UTF-16. The runtime owns mutable state and exposes read ports and subscription
 * lifetimes. For a semantic extension, install an AnnotationType in the registry
 * supplied to createRuntime, then dispatch through the target editor, for example
 * `editor.dispatch({kind: 'annotate', type: 'notes/citation@1', start: 0, end: 1}, editor.revision)`.
 * The range must exist and contain text. Keep the unsubscribe function returned
 * by editor.subscribe when projecting subsequent changes. For a complete
 * separately registered text Block and HTML view, see [the provider qualification](./test/external.test.mjs).
 * [Topology providers](./extensions/topology.ts) demonstrate traversal policies.
 *
 * Glossary
 * [Ref](../ontology/glossary.md#term-ref) — owner and Block ID together.
 * [Role](../ontology/glossary.md#term-role) — declared relationship endpoint.
 * [Scalar gap](../ontology/glossary.md#term-text-gap) — position between Unicode scalars in one Block.
 * [UTF-16 gap](../ontology/glossary.md#term-utf16-unit) — DOM/string offset in code units.
 * [Delta](../ontology/glossary.md#term-delta) — changes published for one accepted revision.
 * [Standoff](../ontology/glossary.md#term-standoff) — annotations stored outside the text.
 * [History checkpoint](../ontology/glossary.md#term-checkpoint) — saved content identity captured before I/O.
 */
// Contracts shared by built-in and independently registered types.
/** Name one authored Block within its owner. The same pair can be stored and resolved on a later opening. Availability depends on current graph membership. */
export interface Ref {
  /** Persistent identity of the Document or Workspace containing the Block. */
  readonly owner: string;
  /** Block identifier local to that owner. Other owners may reuse the same string. */
  readonly id: string;
}
/** One endpoint of a relationship declared by a Block type. The peer must expose the named
 * capability; min and max count matching relationships at this endpoint. */
export interface Role {
  /** Relationship name exposed by this endpoint for traversal and validation. */
  readonly name: string;
  /** Which participant declares the constraint: the subject initiates the relationship and the object receives it. */
  readonly end: 'subject' | 'object';
  /** An owned relationship gives its child a parent. A reference can target a Block that already has a parent. */
  readonly kind: 'owned' | 'reference';
  /** Capability required of the Block at the opposite endpoint. */
  readonly peer: string; // required capability on the other end
  /** Fewest matching relationships this endpoint can have in an admitted graph. */
  readonly min: number;
  /** Greatest allowed matching count. Infinity permits any number. */
  readonly max: number;
}
export type Direction = 'left' | 'right' | 'up' | 'down';
export interface NavigationIntent {
  /** Physical arrow direction supplied by the browser adapter. */
  readonly direction: Direction;
  /** True when moving forward in logical reading order, including across bidirectional text. */
  readonly advance: boolean; // logical text order, independent of the physical key
}
export type VerticalTraversal = 'sequential' | 'directional';
/** Read-only view of the current policy domain while resolving a request. origin is the
 * initiating Block and scope is the presentation root. */
export interface NavigationContext {
  /** Nearest domain's policy for an Up/Down step, including this domain. */
  readonly verticalTraversal?: VerticalTraversal;
  /** Block whose navigation policy is deciding which child to enter or leave. */
  readonly domain: Ref;
  /** Block where this navigation request began. */
  readonly origin: Ref;
  /** Root of the mounted presentation within which a destination must remain reachable. */
  readonly scope: Ref;
  /** Read the domain’s current children in traversal order for the supplied role. */
  children(role: string): readonly Ref[];
  /** Frozen authored configuration exposed to this policy by the domain. */
  readonly settings: Readonly<Record<string, unknown>>;
}
/** An ordered list nominates immediate children to enter. stop claims a boundary; delegate
 * asks an enclosing policy. */
export type Step = readonly Ref[] | 'stop' | 'delegate';
/** A provider decides how to enter a composition or leave one of its children. The navigator resolves each nominated child inside the mounted focus scope. */
export interface NavigationPolicy {
  /** How nested ordered sequences handle Up/Down at native line boundaries. Inherits when omitted. */
  readonly verticalTraversal?: VerticalTraversal;
  /** Nominate direct children to enter in priority order, using logical traversal direction. */
  enter(context: NavigationContext, advance: boolean): readonly Ref[];
  /** Given the child being left and its role, decide whether to ascend, stop or enter another
   * child. */
  step(context: NavigationContext, child: Ref, role: string, intent: NavigationIntent): Step;
}
/** Locate an ownership relationship by its parent and role. An ordered placement also needs the child’s index within that role. */
export interface Position {
  /** Owner-qualified reference to the parent that currently owns the child. */
  readonly parent: Ref;
  /** Name of the parent’s relationship under which the child appears. */
  readonly role: string;
}
/** Declare the semantic capabilities and relationship obligations shared by instances of one Block type. The registry checks and retains this provider declaration before instances are admitted. */
export interface BlockType {
  /** Policy that nominates or orders focus destinations for this type. Omission leaves traversal to the enclosing domain. */
  readonly navigation?: NavigationPolicy;
  /** Owned sequences this provider permits structural commands to modify. */
  readonly movableRoles?: readonly string[];
  /** Registered type identifier stored in Block records. */
  readonly key: string;
  /** Named abilities used to admit relationship peers, select views and identify editable text. */
  readonly capabilities: readonly string[];
  /** Optional cold-admission check for extension-owned authored data. */
  readonly validateData?: (data: Readonly<Record<string, unknown>>) => boolean;
  /** Endpoint constraints used to validate owned and reference relationships for this Block type. */
  readonly roles: readonly Role[];
}
/** Endpoint affinity for inserted text. includeStart/includeEnd determine whether insertion
 * at the respective scalar gap becomes part of the range. */
export interface AnnotationType {
  /** Registry key recorded as the type of each Property of this kind. */
  readonly key: string;
  /** Presentation name exposed to inspectors and annotation controls. */
  readonly label: string;
  /** True when text inserted at the start boundary joins the annotated range. */
  readonly includeStart: boolean;
  /** True when text inserted at the end boundary joins the annotated range. */
  readonly includeEnd: boolean;
}
/** Offer a set of type definitions for atomic installation into one registry. Both families share the namespace of versioned type keys. */
export interface Batch {
  /** Block types proposed together for installation. Omit when contributing only annotation types. */
  blocks?: readonly BlockType[];
  /** Annotation types proposed together for installation. Omit when contributing only Block types. */
  annotations?: readonly AnnotationType[];
}
/** Install the complete batch before admitting its instances. Failed admission
 * leaves previously installed definitions available. Lookups reject unknown keys. */
export interface Registry {
  /** Validate both type families and publish the entire batch together. Invalid or duplicate definitions fail before publication. */
  install(batch: Batch): void;
  /** Get the installed Block definition for the exact key. An unknown key raises an error. */
  block(key: string): BlockType;
  /** Get the installed annotation definition for the exact key. An unknown key raises an error. */
  annotation(key: string): AnnotationType;
}
/** Supply the initial record for one identifiable unit of authored content or composition. Admission resolves its declared type and builds a live node. The Document writer binds a text port to its Block-local buffer. */
export interface Block extends Ref {
  /** Registry key providing the Block’s capabilities and relationship roles. */
  readonly type: string;
  /** Initial content of a text-bearing Block. Omit for a structural Block. */
  readonly text?: string;
  /** Initial numeric Property images for the supplied text, in Block-local scalar gaps. */
  readonly marks?: readonly Mark[];
  /** Provider-owned admission input. The runtime clones and freezes these values before exposing them to views or policies. */
  readonly settings?: Readonly<Record<string, unknown>>;
}
/** Connect two named Blocks in the graph admission input. The declarations at both ends determine whether the relationship conveys ownership or a reference. */
export interface Edge {
  /** Relationship subject, identified within its semantic owner. */
  readonly from: Ref;
  /** Owner-qualified object at the opposite end of this relationship. */
  readonly to: Ref;
  /** Name declared at both participating endpoints for this relationship. */
  readonly role: string;
}
/** Cold-admission input. Ordered edges describe membership and references; the runtime
 * validates them against both endpoint definitions. */
export interface Graph {
  /** Initial Block records for all owners being admitted together. */
  blocks: readonly Block[];
  /** Initial relationships. Array order establishes the order of targets within each subject role. */
  edges: readonly Edge[];
}
/** Immutable numeric image of a half-open, block-local scalar range. Resolve
 * the ID again after editing when current positions are required. */
export interface Mark {
  /** Numeric Property handle within this owner, usable for a fresh lookup after editing. */
  readonly id: number;
  /** Numeric identity of the particular segment represented by this range. */
  readonly segment: number;
  /** Installed annotation type that controls endpoint affinity. */
  readonly type: string;
  /** Inclusive start gap in Unicode scalars from the beginning of the containing Block. */
  readonly start: number;
  /** Exclusive end gap in the same Block-local scalar coordinate space. */
  readonly end: number;
}
export type PropertyChange =
  | {
      /** Selects the reversible images present: creation has an after image, retirement a before image and reanchoring both. */
      readonly kind: 'created';
      /** Numeric range image at the installed revision. */
      readonly after: Mark;
    }
  | {
      /** Selects the reversible images present: creation has an after image, retirement a before image and reanchoring both. */
      readonly kind: 'retired';
      /** Numeric range image immediately before this edit. */
      readonly before: Mark;
    }
  | {
      /** Selects the reversible images present: creation has an after image, retirement a before image and reanchoring both. */
      readonly kind: 'reanchored';
      /** Which endpoint bindings the edit must replace when installing or replaying this change. */
      readonly boundary: 'start' | 'end' | 'both';
      /** Numeric range image immediately before this edit. */
      readonly before: Mark;
      /** Numeric range image at the installed revision. */
      readonly after: Mark;
    };
export interface MarkDetail {
  /** Property image at the base revision, absent for creation or a previously unknown ID. */
  readonly before?: Mark;
  /** Property image at the published revision, absent for retirement or an unknown ID. */
  readonly after?: Mark;
  /** True when removed text overlaps the before range or inserted text overlaps the after range. A Property-only edit leaves this flag false. */
  readonly membershipChanged: boolean;
}
/** One reversible text replacement. at and unit both denote its start in the preimage.
 * Scalar counts drive model rebasing; strings supply the native patch and history payload. */
export interface Splice {
  /** Start of the replaced interval in Unicode scalar gaps from the Block’s pre-edit start. */
  readonly at: number; // scalar gap
  /** The same pre-edit start in UTF-16 code units, directly usable with a DOM Text node. */
  readonly unit: number; // corresponding UTF-16 gap in the preimage
  /** Number of Unicode scalars deleted after the start gap. Zero for a pure insertion. */
  readonly removedScalars: number;
  /** Number of Unicode scalars in the replacement. Zero for a pure deletion. */
  readonly insertedScalars: number;
  /** Exact pre-edit string retained for native patch lengths and inverse replay. */
  readonly removed: string;
  /** Exact replacement string installed at the start gap. */
  readonly inserted: string;
}
/** One accepted writer revision. The splice implies reversible suffix movement.
 * properties lists exceptions requiring explicit images, including creation and
 * retirement. A subscriber can resolve exact images during synchronous delivery. */
export interface Delta {
  /** Owner-qualified Block that received this text or Property change. */
  readonly target: Ref;
  /** Owner revision after the change was installed. */
  readonly revision: number;
  /** Whether the owner’s installed content differs from its acknowledged save checkpoint. */
  readonly dirty: boolean;
  /** Text replacement for this revision. Omit for a Property-only change. */
  readonly splice?: Splice;
  /** Owner revision immediately before this change. */
  readonly baseRevision: number;
  /** Explicit Property creations, retirements and boundary rebindings. Consumers rebase ordinary surviving ranges from the splice. */
  readonly properties: readonly PropertyChange[];
}
/** Request a primitive operation from a Block’s Document writer. Application command providers resolve actions and permissions before using this port. Undo and redo traverse the history shared by all Blocks in the owner. */
export type Command =
  | {
      /** Selects the writer primitive and therefore the arguments admitted for this request. */
      kind: 'replace';
      /** Inclusive Block-local scalar gap of the replacement or annotation. */
      start: number;
      /** Exclusive Block-local scalar gap of the replacement or annotation. */
      end: number;
      /** Well-formed replacement text. An empty string requests deletion. */
      text: string;
    }
  | {
      /** Selects the writer primitive and therefore the arguments admitted for this request. */
      kind: 'annotate';
      /** Inclusive Block-local scalar gap of the replacement or annotation. */
      start: number;
      /** Exclusive Block-local scalar gap of the replacement or annotation. */
      end: number;
      /** Registered annotation key used for each new Property. */
      type: string;
    }
  | {
      /** Selects the writer primitive and therefore the arguments admitted for this request. */
      kind: 'annotateMany';
      /** Block-local scalar intervals to annotate as one writer transaction. */
      ranges: readonly {
        /** Inclusive scalar gap of this annotation interval. */
        start: number;
        /** Exclusive scalar gap of this annotation interval. */
        end: number;
      }[];
      /** Registered annotation key used for each new Property. */
      type: string;
    }
  | {
      /** Selects the writer primitive and therefore the arguments admitted for this request. */
      kind: 'remove';
      /** Numeric handle of the Property to remove from the target Block. */
      id: number;
    }
  | {
      /** Selects the writer primitive and therefore the arguments admitted for this request. */
      kind: 'undo' | 'redo';
    };
/** Identify a structural focus destination that the initiating presentation can restore after replay. */
export interface FocusBookmark {
  /** Block ID within the originating owner whose occurrence should regain focus. */
  readonly id: string;
  /** Fixed endpoint of the directed selection in Block-local scalar gaps. */
  readonly anchor: number;
  /** Moving endpoint of the directed selection in Block-local scalar gaps. */
  readonly head: number;
}
/** Occurrence identity controls restoration of directed UTF-16 selections. typingGroup
 * groups compatible typing. Structural focus bookmarks instead name a Block and scalar
 * selection within a focus scope. */
export interface EditOrigin {
  /** Identity shared by occurrences within which a structural focus bookmark may be restored. */
  readonly scope?: object;
  /** Block and scalar selection to restore on inverse structural replay, when supplied by the caller. */
  readonly beforeFocus?: FocusBookmark;
  /** Block and scalar selection to restore after forward structural replay. */
  readonly afterFocus?: FocusBookmark;
  /** Opaque object identity for the initiating presentation, used to restrict native selection restoration. */
  readonly occurrence: object;
  /** Opaque token shared by compatible consecutive typing edits in this occurrence. Omit for an independent history entry. */
  readonly typingGroup?: object;
  /** Directed native anchor and head before the edit, in UTF-16 gaps within the original Block. */
  readonly before?: readonly [number, number]; // directed UTF-16 selection
  /** Directed native anchor and head after the edit, in UTF-16 gaps within the installed Block text. */
  readonly after?: readonly [number, number];
}
/** Report the result of a synchronous writer request to its initiator, including any selection or focus restoration applicable to that occurrence. */
export interface Receipt {
  /** Optional structural focus destination for the initiating scope, expressed in Block-local scalar gaps. */
  readonly focus?: FocusBookmark;
  /** Optional directed native anchor and head in UTF-16 gaps for the originating occurrence. */
  readonly selection?: readonly [number, number];
  /** Installed owner revision, including the unchanged current revision for a no-op. */
  readonly revision: number;
  /** Whether the operation installed a change in canonical owner state. */
  readonly changed: boolean;
}
/** A snapshot delivered to a Document observer after installation or acknowledgement of a save. */
export interface OwnerState {
  /** Monotonic owner version observed by this delivery. */
  readonly revision: number;
  /** True if the current content token differs from the acknowledged saved token. */
  readonly dirty: boolean;
}
/** A Block-local editing port over its Document writer. Dispatch requires the
 * current owner revision. read() may assemble the entire Block. Use readRange
 * for local work. Keep the release function from each subscription. */
export interface Editor {
  /** This target's accepted delta during synchronous publication. */
  readonly publishing: Delta | undefined;
  /** Stable reference of the text Block this port addresses. */
  readonly target: Ref;
  /** Current revision shared by all Blocks in the Document owner. */
  readonly revision: number; // owner version
  /** Whether this owner has content beyond its acknowledged save checkpoint. */
  readonly dirty: boolean;
  /** Current number of Unicode scalars in the Block. The same number is the final scalar gap. */
  readonly length: number;
  /** Read the half-open scalar interval. Use this for a local slice when a full Block read
   * would materialise unrelated text. */
  readRange(start: number, end: number): string;
  /** Read the whole Block as one string. The buffer may join its text leaves and retain the result until the next edit. */
  read(): string;
  /** Current numeric snapshot. A supplied owner revision must still be current. */
  mark(id: number, expectedRevision?: number): Mark | undefined;
  /** Resolve the before/after image for one ID during this target's synchronous delivery.
   * The first request indexes all exceptional changes in this delta. Further requests
   * reuse that index. A noncurrent delta or another target fails the publication check. */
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
  /** Revision associated with the oldest retained undo entry. Undefined when no undo entry remains. */
  readonly oldestUndoableRevision: number | undefined;
  /** True when an inverse operation is available on the owner’s undo stack. */
  readonly canUndo: boolean;
  /** True when the owner has an undone operation available for forward replay. */
  readonly canRedo: boolean;
  /** Capture the current history identity. Acknowledge only after verified storage. */
  checkpoint(): () => void;
}
/** Inspect the live composition through a read port. Navigation and renderers can depend on these four queries without receiving edit, history or lifetime authority. */
export interface Topology {
  /** Resolve an active Block reference to its registered type key. */
  type(ref: Ref): string;
  /** Get an ordered snapshot of the active relationship targets under this Block and role. */
  targets(ref: Ref, role: string): readonly Ref[];
  /** Find the owning Block and role of an active child. A root has no parent. */
  parent(ref: Ref): Position | undefined;
  /** Read the cloned, frozen provider settings for an active Block reference. */
  settings(ref: Ref): Readonly<Record<string, unknown>>;
}
/** A move supplies old and new indexed roles. A compound assembly instead releases and
 * mounts affected role lists in two phases to preserve occurrence identity. */
export type RelationshipChange =
  | {
      /** An ordinary move omits this field. A compound assembly sends release before mount so occurrences detach before new parents claim them. */
      readonly phase?: undefined;
      /** Owner revision in which the relationship update was installed. */
      readonly revision: number;
      /** Moved Block, retaining the same owner-qualified identity at both positions. */
      readonly child: Ref;
      /** Pre-move parent, role and zero-based index of the child. */
      readonly from: Position & {
        /** Zero-based index in the source role before removal. */
        readonly index: number;
      };
      /** Post-move parent, role and zero-based sibling index. */
      readonly to: Position & {
        /** Zero-based index in the destination role after the move. */
        readonly index: number;
      };
    }
  | {
      /** Owner revision in which the relationship update was installed. */
      readonly revision: number;
      /** An ordinary move omits this field. A compound assembly sends release before mount so occurrences detach before new parents claim them. */
      readonly phase: 'release' | 'mount';
      /** Names of the affected roles at this notification’s parent. Each occurrence can update only its subscribed roles. */
      readonly roles: readonly string[];
    };
/** Propose one indexed change of ownership within a Document. The runtime validates both roles and the destination ancestry before publication. */
export interface Move {
  /** ID of the existing Block to move within the named owner. */
  child: string;
  /** ID of the new parent Block in the same owner. */
  parent: string;
  /** Destination ownership role that must admit this child’s capabilities. */
  role: string;
  /** Zero-based destination position in the sibling sequence after detaching the child. */
  index: number;
}
/** A structural command candidate for one owner: allocate Blocks, apply ordered child
 * placements, retire Blocks and optionally truncate text from a scalar gap. */
export interface Assembly {
  /** New Block records staged in this owner before resolving placements. */
  create?: readonly Omit<Block, 'owner' | 'marks'>[];
  /** Ordered ownership changes to apply as one reversible structural operation. */
  place: readonly Move[];
  /** IDs of Blocks to deactivate as part of this assembly. */
  retire?: readonly string[];
  /** Optional removal of the suffix of one text Block, committed in the same owner revision as the structural edits. */
  truncate?: {
    /** Owner-local ID of the text Block whose suffix is removed. */
    block: string;
    /** Scalar gap at which the removed suffix begins, measured in the original Block. */
    at: number;
  };
}
/** Access admitted Blocks and their shared Document writers. The creator owns disposal. Views can borrow narrower topology or editor ports for their own lifetimes. */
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
  /** Get the last recorded relationship revision for this Block. Undefined if no revision was recorded. */
  relationshipRevision(ref: Ref): number | undefined;
  /** Reposition an owned child at its final sibling index under this root. The owner revision
   * must match and both roles must permit movement. */
  move(root: Ref, args: Move, revision: number): Receipt;
  /** Subscribe to post-install changes affecting this parent. Return the release callback for this listener. */
  subscribeStructure(
    parent: Ref,
    changed: (event: RelationshipChange) => void,
    failed?: (reason: unknown) => void,
  ): () => void;
  /** Get the shared Document history for the owner identified by this reference. */
  history(ref: Ref): History;
  /** Get the text port for an active text-bearing Block. Structural Blocks cannot supply this port. */
  editor(ref: Ref): Editor;
  /** Close resident writers and release graph state. Disposal during admission or publication
   * is rejected. */
  dispose(): void;
  /** Copy the runtime work counters so later operations do not change this measurement. */
  work(): Readonly<Work>;
  /** Copy the runtime’s detailed counters and live gauges for a qualification measurement. */
  diagnostics(): Readonly<Diagnostics>;
}
/** Measure detailed work across the runtime. Most fields accumulate; liveAnchors, historyUnits and historyPropertyChanges instead report retained state and may decrease. Compare snapshots at the same lifecycle point. */
export interface Diagnostics {
  /** Count each binary-search probe of supplementary positions in a text leaf, including preparation. A lookup in an empty position index adds zero. */
  coordinateSteps: number;
  /** Supplementary-position entries charged for initial indices, incoming text and any replacement index built during preparation. */
  pairWrites: number;
  /** Text leaves constructed while partitioning initial text or repacking a replacement. */
  chunksMade: number;
  /** UTF-16 code units charged for newly built text leaves or for inserted text on a single-leaf edit. */
  unitsIndexed: number;
  /** Count one entry when its two cumulative ends are recomputed. A suffix of three leaves charges three, even if recomputation yields the same numbers. */
  directoryWrites: number;
  /** Cumulative comparisons with a text leaf’s end during directory searches. A request can charge several comparisons, or zero in a one-leaf Block. This SDK field retains its original name. */
  lookups: number;
  /** Sum of UTF-16 units in whole-text strings rebuilt from leaves on cache misses. Cached reads and range reads add zero. */
  unitsJoined: number;
  /** Current retained UTF-16 units of inserted and removed text across undo and redo. Eviction, discarded redo and disposal subtract units. */
  historyUnits: number;
  /** Current number of retained explicit Property-change records across undo and redo. Eviction or disposal releases them. */
  historyPropertyChanges: number;
  /** Calls to the editor’s single-ID mark lookup after its live-target and optional revision checks pass, including misses. */
  propertyLookups: number;
  /** Current number of shared endpoint handles retained by anchor directories. Releasing the last endpoint removes its handle. */
  liveAnchors: number;
  /** Individual surviving anchor offsets rewritten inside a partially translated page. Whole-page base shifts add zero. */
  anchorsRelocated: number;
  /** Count each explicit start or end detachment or attachment during installation. Replacing both endpoints can charge four. Translating surviving handles adds zero. */
  boundaryWrites: number;
  /** Anchor-index work charged for search iterations, visited entries or pages and displaced slots on insert, removal, split or merge. */
  anchorIndexSteps: number;
  /** Interval-tree traversal and update visits charged for membership changes and exact or overlapping range searches. */
  intervalIndexSteps: number;
  /** Attempted owner metadata listener deliveries, including dirty transitions on save acknowledgement. */
  ownerDeliveries: number;
  /** Sum of Block listener counts sampled before dispatching each Block delta. */
  eligibleBlockListeners: number;
  /** Sum of eligible revision listeners plus dirty listeners on dirty transitions, sampled at commit before notification. */
  eligibleOwnerListeners: number;
}
/** Cumulative externally observable work categories for bounded-work checks. These counters
 * describe graph/runtime activity rather than elapsed time. */
export interface Work {
  /** Active graph node lookups charged by the runtime when resolving a Block reference. */
  blockReads: number;
  /** Requests to an editor for the whole Block string, including cache hits. Local range reads are excluded. */
  textReads: number;
  /** Requests to materialise a Block’s complete Property inventory. */
  markReads: number;
  /** Property IDs visited as possible edit exceptions or reported as overlapping query hits. */
  segmentVisits: number;
  /** Explicit Property-change records installed across commits, including history replay. */
  changedSegments: number;
  /** Owner edits installed and published by the writer. */
  transactions: number;
  /** Block subscription callbacks attempted for committed deltas. */
  deliveries: number;
  /** Failures observed while delivering, withdrawing or closing listeners, including failures of notification hooks. */
  listenerFailures: number;
}
