/** Request revision-checked edits and observe accepted Block changes or Document history.
 *
 * Glossary
 * [Ref](../../ontology/glossary.md#term-ref) — Identifies one Block by its owner and local ID.
 * [Scalar gap](../../ontology/glossary.md#term-text-gap) — Boundary between Unicode scalars from the beginning of one Block.
 * [UTF-16 gap](../../ontology/glossary.md#term-utf16-unit) — Boundary measured in code units from the start of the native Text.
 * [History checkpoint](../../ontology/glossary.md#term-checkpoint) — Content identity captured for explicit save acknowledgement.
 */
import type { BlockAddress, BlockReference, PropertySegmentSnapshot } from './records.ts';
import type { BlockScalarGap, BlockUtf16Gap, DirectedUtf16Selection } from './text-coordinates.ts';

export type PropertyChange =
  | {
      /** Selects the reversible images present: creation has an after image, retirement a before image and reanchoring both. */
      readonly kind: 'created';
      /** Numeric range image at the installed revision. */
      readonly after: PropertySegmentSnapshot;
    }
  | {
      /** Selects the reversible images present: creation has an after image, retirement a before image and reanchoring both. */
      readonly kind: 'retired';
      /** Numeric range image immediately before this edit. */
      readonly before: PropertySegmentSnapshot;
    }
  | {
      /** Selects the reversible images present: creation has an after image, retirement a before image and reanchoring both. */
      readonly kind: 'reanchored';
      /** Which endpoint bindings the edit must replace when installing or replaying this change. */
      readonly boundary: 'start' | 'end' | 'both';
      /** Numeric range image immediately before this edit. */
      readonly before: PropertySegmentSnapshot;
      /** Numeric range image at the installed revision. */
      readonly after: PropertySegmentSnapshot;
    };
export interface MarkDetail {
  /** Property image at the base revision, absent for creation or a previously unknown ID. */
  readonly before?: PropertySegmentSnapshot;
  /** Property image at the published revision, absent for retirement or an unknown ID. */
  readonly after?: PropertySegmentSnapshot;
  /** True when removed text overlaps the before range or inserted text overlaps the after range. A Property-only edit leaves this flag false. */
  readonly membershipChanged: boolean;
}
/** One reversible text replacement. at and unit both denote its start in the preimage.
 * Scalar counts drive model rebasing; strings supply the native patch and history payload. */
export interface Splice {
  /** Start of the replaced interval in Unicode scalar gaps from the Block’s pre-edit start. */
  readonly at: BlockScalarGap; // scalar gap
  /** The same pre-edit start in UTF-16 code units, directly usable with a DOM Text node. */
  readonly unit: BlockUtf16Gap; // corresponding UTF-16 gap in the preimage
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
export interface Delta<Address extends BlockAddress = BlockReference> {
  /** Changed semantic headers applicable to this target. Absence means no header damage. */
  readonly headers?: readonly number[];
  /** Address of the Block that received this text or Property change in this writer. */
  readonly target: Address;
  /** Owner revision after the change was installed. */
  readonly revision: number;
  /** Whether the owner’s installed content differs from its acknowledged save checkpoint. */
  readonly dirty: boolean;
  /** Text replacement for this revision. Omit for a Property-only change. */
  readonly splice?: Splice;
  /** Atomic surround-range publication, or its inverse. Exactly two text
   * splices in application order, each in the coordinates immediately before
   * it applies. Exclusive with splice. Consumers apply both before observation. */
  readonly splices?: readonly [Splice, Splice];
  /** Owner revision immediately before this change. */
  readonly baseRevision: number;
  /** Explicit Property creations, retirements and boundary rebindings. Consumers rebase ordinary surviving ranges from the splice. */
  readonly properties: readonly PropertyChange[];
}
/** Request a primitive operation from a Block’s Document writer. Application command providers resolve actions and permissions before using this port. Undo and redo traverse the history shared by all Blocks in the owner. */
export type WriterPrimitive =
  | {
      /** Selects the writer primitive and therefore the arguments admitted for this request. */
      kind: 'replace';
      /** Inclusive Block-local scalar gap of the replacement or annotation. */
      start: BlockScalarGap;
      /** Exclusive Block-local scalar gap of the replacement or annotation. */
      end: BlockScalarGap;
      /** Well-formed replacement text. An empty string requests deletion. */
      text: string;
    }
  | {
      /** Insert two literal strings at the ordered boundaries of one native range. */
      kind: 'surroundRange';
      /** Inclusive start and exclusive end in the Block's current scalar gaps. */
      start: BlockScalarGap;
      end: BlockScalarGap;
      /** Nonempty well-formed native punctuation, or other explicit literal text. */
      prefix: string;
      suffix: string;
    }
  | {
      /** Selects the writer primitive and therefore the arguments admitted for this request. */
      kind: 'annotate';
      /** Inclusive Block-local scalar gap of the replacement or annotation. */
      start: BlockScalarGap;
      /** Exclusive Block-local scalar gap of the replacement or annotation. */
      end: BlockScalarGap;
      /** Registered annotation key used for each new Property. */
      type: string;
    }
  | {
      /** Selects the writer primitive and therefore the arguments admitted for this request. */
      kind: 'annotateMany';
      /** Block-local scalar intervals to annotate as one writer transaction. */
      ranges: readonly {
        /** Inclusive scalar gap of this annotation interval. */
        start: BlockScalarGap;
        /** Exclusive scalar gap of this annotation interval. */
        end: BlockScalarGap;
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
  readonly anchor: BlockScalarGap;
  /** Moving endpoint of the directed selection in Block-local scalar gaps. */
  readonly head: BlockScalarGap;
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
  readonly before?: DirectedUtf16Selection; // directed UTF-16 selection
  /** Directed native anchor and head after the edit, in UTF-16 gaps within the installed Block text. */
  readonly after?: DirectedUtf16Selection;
}
/** Report the result of a synchronous writer request to its initiator, including any selection or focus restoration applicable to that occurrence. */
export interface Receipt {
  /** Optional structural focus destination for the initiating scope, expressed in Block-local scalar gaps. */
  readonly focus?: FocusBookmark;
  /** Optional directed native anchor and head in UTF-16 gaps for the originating occurrence. */
  readonly selection?: DirectedUtf16Selection;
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
export interface Editor<Address extends BlockAddress = BlockReference> {
  /** This target's accepted delta during synchronous publication. */
  readonly publishing: Delta<Address> | undefined;
  /** Stable reference of the text Block this port addresses. */
  readonly target: Address;
  /** Current revision shared by all Blocks in the Document owner. */
  readonly revision: number; // owner version
  /** Whether this owner has content beyond its acknowledged save checkpoint. */
  readonly dirty: boolean;
  /** Current number of Unicode scalars in the Block. The same number is the final scalar gap. */
  readonly length: number;
  /** Read the half-open scalar interval. Use this for a local slice when a full Block read
   * would materialise unrelated text. */
  readRange(start: BlockScalarGap, end: BlockScalarGap): string;
  /** Read the whole Block as one string. The buffer may join its text leaves and retain the result until the next edit. */
  read(): string;
  /** Current numeric snapshot. A supplied owner revision must still be current. */
  mark(id: number, expectedRevision?: number): PropertySegmentSnapshot | undefined;
  /** Resolve the before/after image for one ID during this target's synchronous delivery.
   * The first request indexes all exceptional changes in this delta. Further requests
   * reuse that index. A noncurrent delta or another target fails the publication check. */
  detail(delta: Delta<Address>, id: number): MarkDetail;
  /** Current IDs with either endpoint at this scalar gap. */
  boundaries(gap: BlockScalarGap): readonly number[];
  /** Materialise the current complete mark inventory for this Block. Incremental consumers
   * normally resolve individual IDs from deltas. */
  marks(): readonly PropertySegmentSnapshot[];
  /** Return marks overlapping this half-open Block-local scalar range. */
  intersect(start: BlockScalarGap, end: BlockScalarGap): readonly PropertySegmentSnapshot[];
  /** Convert a Block-local UTF-16 gap to a scalar gap. An offset inside a surrogate pair is
   * invalid. */
  scalarAt(unit: BlockUtf16Gap): BlockScalarGap;
  /** Convert a Block-local scalar gap to the UTF-16 offset used by DOM Text and JavaScript
   * strings. */
  unitAt(scalar: BlockScalarGap): BlockUtf16Gap;
  /** Admit against the expected owner revision, install accepted changes and publish coherent
   * deltas before returning the receipt. */
  dispatch(
    command: WriterPrimitive,
    expectedRevision: number,
    origin?: EditOrigin,
    /** An actor adapter rechecks the originating grant here if the type's
     * external value validator ran during legacy annotation admission.
     * Independent ports also recheck the active borrow before installing
     * Text edits or replay after reading caller-supplied data. */
    revalidateAnnotation?: () => void,
  ): Receipt;
  /** Receive this Block’s edits synchronously after installation. Retain the returned
   * unsubscribe handle; the optional callbacks report closure and observer failure. */
  subscribe(
    receive: (delta: Delta<Address>) => void,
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

/** Observe and replay one resident Document without borrowing a text Block. Every live Block in that owner resolves to the same authority. Closure revokes it. */
export interface DocumentAuthority<Scope extends string | null = string> extends OwnerState {
  /** Revision-checked authoring and indexed reads for both Property owner scopes. */
  readonly semantics: import('./standoff.ts').StandoffAuthority<Scope>;
  /** Inspect the owner's shared undo history and capture a token for manual save acknowledgement. */
  readonly history: History;
  /** Replay the next retained owner history entry at the expected current revision. The origin restricts focus restoration to its initiating occurrence or scope. */
  replay(direction: 'undo' | 'redo', expectedRevision: number, origin?: EditOrigin): Receipt;
  /** Observe only the selected owner field, with subscription closure and failure governed by the owner lifetime. */
  subscribeOwner: Editor['subscribeOwner'];
}

/** Compatibility spelling for WriterPrimitive. */
export type Command = WriterPrimitive;
