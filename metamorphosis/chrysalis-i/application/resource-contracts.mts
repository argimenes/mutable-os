/**
 * Public contracts for application providers and desktop hosts. Storage keys name files,
 * Ref values name semantic Blocks, epochs distinguish resident instances and Window client
 * IDs distinguish presentations. Command providers receive a read context and produce
 * candidate primitives; the resource lease controls admission and ownership.
 *
 * Glossary
 * [Resource](../../ontology/glossary.md#term-resource) — actor’s lease on a resident Document.
 * [Epoch](../../ontology/glossary.md#term-epoch) — identity of one load.
 * [Revision](../../ontology/glossary.md#term-revision) — owner-wide version.
 * [Grant](../../ontology/glossary.md#term-grant) — permitted command action family.
 * [Binding](../../ontology/glossary.md#term-binding) — filename and token for compare-and-replace storage.
 * [Placement](../../ontology/glossary.md#term-placement) — Window, Application or Document occurrence in the shell.
 * [Scalar gap](../../ontology/glossary.md#term-text-gap) — Block-local position between Unicode scalars.
 */
import type {
  BlockPropertyDescriptor,
  RetrievedBlock,
  BlockPropertyReader,
  BlockPresentationContext,
  BlockPropertyCommand,
  EditOrigin,
  Editor,
  Receipt,
  Ref,
  PropertySet,
  RangePropertyBatch,
  ReplacementProperty,
  ReplacementSource,
  RelationshipChange,
  SemanticCommand,
  StandoffAuthority,
  Topology,
  Work,
} from '../sdk.ts';
import type {
  CommandDescription,
  DiscoveredCommand,
  DiscoveryQuery,
  InvocationInput,
  SavedReceipt,
  Version,
} from './command-contracts.mts';

export interface StoredFile {
  /** Complete serialized file contents returned by the storage provider as a string. */
  bytes: string;
  /** Opaque version of those exact stored contents, supplied when conditionally replacing the file. */
  token: string;
}
export interface StoredReceipt {
  /** New storage version returned after the provider accepts replacement. */
  token: string;
  /** Provider’s reported level of persistence or content verification for this acknowledged write. */
  durability: string;
}
/** One authorised source revision and its separately acknowledged native binding. */
export interface DerivationCapture {
  /** Cabinet-relative filename of the source resident. */
  key: string;
  /** Canonical source Document identity. */
  owner: string;
  /** Token of the last acknowledged source file. It can precede the captured edits. */
  token: string;
  /** Complete native image of the captured live revision. */
  bytes: string;
}
/** read returns the current bytes and opaque token, or absence. replace must
 * compare the expected token (null for creation) before replacing bytes.
 * A lost acknowledgement is uncertain and requires read-back before retry. */
export interface StorageProvider {
  /** Read contents and their version together for a relative binding key. Null or undefined denotes an absent file. */
  read(key: string): Promise<StoredFile | null | undefined>;
  /** Install bytes only if the destination still has the expected token. Null requires an absent file. Return the installed token and durability. */
  replace(key: string, expected: string | null, bytes: string): Promise<StoredReceipt>;
}
/** The actor may inspect this Document’s semantics and request edits. Only the resident
 * writer determines which Blocks participate. The lease rechecks a grant on each one. */
export interface LeasedStandoff
  extends Pick<StandoffAuthority, 'property' | 'properties' | 'headers' | 'segment' | 'query' | 'openHeaderTraversal' | 'inspectPropertyExtents'> {
  /** Read the authored ID for a live local handle. For unsaved marks this is
   * the ID the current writer would persist, without capturing file bytes. */
  authoredId(handle: number): string | undefined;
  /** Read a live handle by exact authored ID within this Document. */
  handleForAuthoredId(id: string): number | undefined;
  /** Submit a detached semantic candidate against this live load at the stated revision.
   * Expiry of the lease or optional borrowing interaction during a target grant refuses the complete command. */
  dispatch(
    command: SemanticCommand,
    revision: number,
    lifetime?: AbortSignal,
  ): ReturnType<StandoffAuthority['dispatch']>;
  /** One detached edit on this exact load, subject to the final participant grant. */
  applyPropertySet(set: PropertySet, revision: number,
    lifetime?: AbortSignal): ReturnType<StandoffAuthority['applyPropertySet']>;
  /** Create independent local ranges under one revision and every participant's edit grant. */
  createRangeProperties(batch: RangePropertyBatch, revision: number,
    lifetime?: AbortSignal): ReturnType<StandoffAuthority['createRangeProperties']>;
  /** Install one revision containing a replacement and its typed range. The lease
   * checks owner, residency and target grant; ordinary refusal leaves both effects absent. */
  replaceAndAnnotate(
    source: ReplacementSource,
    replacement: string,
    spec: ReplacementProperty,
  ): ReturnType<StandoffAuthority['dispatch']>;
}
/** One client lease on a resident Document. Sibling leases share writer and
 * history. Keep epoch and revision together for invocation. close expires this
 * client and releases owned subscriptions. The last client of a dirty Document may need
 * an explicit discard decision. Save captures its bytes before asynchronous I/O. */
export interface Resource extends Topology, BlockPropertyReader {
  /** Request a single durable Block Property change under the actor's edit grant for this Block. */
  changeBlockProperty(ref: Ref, command: BlockPropertyCommand, revision: number): Receipt;
  /** Explicitly restricted semantic reader and actor-authorised writer for this load. */
  readonly semantics: LeasedStandoff;
  /** Move an owned child within the current owner under the structure grant. Index is the zero-based post-detachment destination position. */
  moveChild(parent: Ref, role: string, child: Ref, index: number): Receipt;
  /** Listen for committed parent relationship changes. The returned unsubscribe and lease close both release the listener. */
  subscribeStructure(
    ref: Ref,
    changed: (event: RelationshipChange) => void,
    failed?: (reason: unknown) => void,
    /** Called once at permanent target retirement or lease closure. Explicit withdrawal is silent. */
    closed?: () => void,
  ): () => void;
  /** True once this client lease has expired, even if sibling leases remain active. */
  readonly closed: boolean;
  /** Relative storage filename bound to the resident Document. */
  readonly key: string;
  /** Persistent semantic Document identity read from the file. */
  readonly owner: string;
  /** Reference to the root Block in this Document. */
  readonly root: Ref;
  /** Block reference selected when this lease was opened or created. */
  readonly target: Ref;
  /** Text hint from cold admission while that Block remains active. A load without text or retirement of that Block yields absence. */
  readonly first?: Ref;
  /** Observe owner status through this lease even when there are no text Blocks. */
  subscribeOwner: Editor['subscribeOwner'];
  /** Identity shared by clients of this resident load and replaced on a fresh load. */
  readonly epoch: string;
  /** Current owner-wide revision shared by all editor ports for this Document. */
  readonly revision: number;
  /** True when this is the last client and closing would discard unsaved content. */
  readonly needsCloseDecision: boolean;
  /** Whether the resident owner differs from its acknowledged save checkpoint. */
  readonly dirty: boolean;
  /** Whether the filename binding has an acknowledged existing version. */
  readonly stored: boolean;
  /** Owner revision of the oldest retained undo entry, or undefined for an empty undo stack. */
  readonly oldestUndoableRevision: number | undefined;
  /** Acquire the lease-checked text port for an active text Block. Repeated calls may reuse its restricted wrapper. */
  editor(ref: Ref): Editor;
  /** Get the registered type key for an active Block while the lease is live. */
  type(ref: Ref): string;
  /** Return ordered targets for a live Block and role within this lease. */
  targets(ref: Ref, role: string): readonly Ref[];
  /** Resolve the current wire relation for an authored or generated route ID. Retired
   * relationships may be absent. */
  route(id: string):
    | {
        /** Persistent relation ID or stable generated membership ID being resolved. */
        id: string;
        /** Whether the returned relationship owns the target or refers to it. */
        kind: 'owned' | 'reference';
        /** Block ID at the origin of this relationship. */
        subject: string;
        /** Owner-qualified reference at the destination of this relationship. */
        object: Ref;
        /** Authored, namespaced role spelling of the persisted relationship. */
        role: string;
        /** Current sibling ordering number under the subject and role. */
        order: number;
      }
    | undefined;
  /** Query descriptors against this target and captured input. Returned availability can
   * change before invocation. */
  discover(ref: Ref, filters?: DiscoveryQuery, input?: InvocationInput): DiscoveredCommand[];
  /** Borrow a known installation without enumerating the command catalogue. No execution grant is conveyed. */
  commandRegistration?(key: string): AbortSignal | undefined;
  /** Get detached command descriptors with availability evaluated for the supplied target or lease default. */
  describe(ref?: Ref): CommandDescription[];
  /** Execute the registered command for the chosen target at the captured epoch and revision.
   * A caller callback may refuse before the final grant. A platform AbortSignal can
   * expire through that grant and still prevent installation.
   * Admission can refuse with an Error carrying code (including invalid,
   * unsupported, forbidden, stale or inapplicable). Inspect the code before
   * retrying. Saving returns a promise and may also report a storage failure. */
  dispatch(
    ref: Ref,
    key: string,
    args: object,
    expected: Version,
    origin?: EditOrigin,
    input?: InvocationInput,
    current?: (() => void) | AbortSignal,
  ): Receipt | Promise<SavedReceipt>;
  /** Capture and save this resident Document to its bound key. The receipt names the captured
   * revision, which may already precede live edits. */
  save(): Promise<SavedReceipt>;
  /** Capture the current revision under this lease's Save grant for independent derivation. */
  captureForDerivation(): DerivationCapture;
  /** Copy runtime work counters for qualification while this lease remains live. */
  work(): Readonly<Work>;
  /** Register a callback released with this lease. Return an unregister function for earlier removal. */
  onClose(dispose: () => void): () => void;
  /** Expire the lease and release its subscriptions. The last client of a dirty owner
   * requires an explicit discard or a successful save. */
  close(options?: {
    /** True explicitly permits losing a dirty last client’s unsaved state. */
    discard?: boolean;
  }): void;
}
export interface OpenOptions {
  /** Require current native wire on a cold slot, bypassing a retained closed image. */
  fresh?: boolean;
  /** New Document wire template supplied for creation. An existing file or occupied binding conflicts. */
  seed?: object;
  /** Optional target to verify within the resident Document. Omit to open its root. */
  ref?: Ref;
  /** Cancellation of this acquisition attempt. Other waiters retain their own pins. */
  signal?: AbortSignal;
  /** Caller identity passed to the host authorizer on each command authority check. */
  actor?: unknown;
}
/** Acquisitions for an existing key share a resident owner but receive independent leases.
 * A new Document remains dirty until its first manual save. */
export interface Resolver {
  /** Acquire a lease on an existing file. Concurrent opens may share one load and writer. */
  open(key: string, options?: OpenOptions): Promise<Resource>;
  /** Reserve an unused key and acquire a lease on a newly seeded Document. Persistence waits for manual Save. */
  create(
    key: string,
    options?: OpenOptions & {
      /** Initial text for the default seed when a complete seed was not supplied. */
      text?: string;
    },
  ): Promise<Resource>;
}
/** Workspace placement in CSS pixels with a distinct nonnegative integer stacking order. */
export interface Bounds {
  /** Left edge of the Window in desktop CSS pixels. */
  x: number;
  /** Top edge of the Window in desktop CSS pixels. */
  y: number;
  /** Window’s horizontal extent in positive CSS pixels. */
  width: number;
  /** Window’s vertical extent in positive CSS pixels. */
  height: number;
  /** Nonnegative integer stacking order in the Workspace. A larger value is closer to the front. */
  z: number;
}
/** Detached shell projection. client identifies this placement; application and document
 * identify reusable semantic objects. Surface routes can target selected parts of the
 * Document. */
export interface WindowRecord {
  /** Persistent ID of the Window Block in the Workspace owner. */
  id: string;
  /** Unique presentation ID of this Window placement. */
  client: string;
  /** ID of the Workspace Application Block this Window presents. */
  application: string;
  /** Registered starter key used to reconstruct the associated Application session. */
  definition: string;
  /** Workspace placement ID of the default Document presentation in this Window. */
  documentClient: string;
  /** Semantic Document reference to recover independently of its filename. */
  document: Ref;
  /** Last known storage path for the Document owner, absent when unlocated. */
  key?: string;
  /** Detached desktop CSS rectangle and stacking order for this Window. */
  bounds: Bounds;
  /** Additional source occurrences under the Document placement, in stored order. */
  surfaces: ReadonlyArray<{
    /** Unique occurrence ID for this mounted surface. */
    client: string;
    /** Owner-qualified semantic Block projected in this surface. */
    target: Ref;
    /** Relationship ID identifying the source route for this placement. */
    via: string;
    /** ID of the parent client placement in the presentation tree. */
    parent: string;
    /** Authored presentation overrides carried by this placement. */
    overrides: readonly unknown[];
  }>;
}
/** Own shell membership, placement and file locations. Shell edits advance its own
 * revision. Save writes the shell independently of Documents displayed within it. */
export type PlacementSource = Pick<Topology, 'type'> | Pick<RetrievedBlock, 'ref' | 'type'>;
/** Detached canonical resource reference. Legacy Window routes retain their historical appearance for recovery only. */
export interface WorkspaceRoute {
  /** Enduring reference identity. */ id: string;
  /** Application provider entitled to interpret the reference. */ definition: string;
  /** Owning running/restorable instance. Absent on unadopted historical Window records. */ instanceId?: string;
  /** External authored Document identity and target. */ document: Ref;
  /** Cabinet-relative verified binding hint. */ key?: string;
  /** Optional legacy Window geometry in Desktop CSS pixels. */ bounds?: Bounds;
  /** True only for an existing I2 Window chain. */ legacy?: boolean;
}
export interface Workspace {
  /** Lend a headless Transclusion Gateway for the exact routes and native leases
   * admitted in this live Workspace, scoped to the host's session lifetime. */
  createTransclusionGateway(
    resolver: Resolver,
    options: import('./transclusion.mts').WorkspaceTransclusionOptions,
  ): import('./transclusion.mts').TransclusionGateway;
  /** Read all resource references (with or without presentation) at an explicit recovery boundary. */ readonly routes: readonly WorkspaceRoute[];
  /** Read one detached canonical route by ID without copying unrelated participants. */ getResourceRoute(
    id: string,
  ): WorkspaceRoute | undefined;
  /** Add a stored native Document reference without mounting a Window. Called by the trusted Cabinet authority. */ addResourceRoute(
    owner: import('./workspace-routes.mts').ParticipantIdentity,
    lease: Resource,
  ): string;
  /** Attach a reacquired native lease to an existing route after the trusted
   * Cabinet acquisition checks its reservation, grant and saved binding. */
  admitRestoredResourceRoute(
    id: string,
    owner: import('./workspace-routes.mts').ParticipantIdentity,
    lease: Resource,
  ): void;
  /** Adopt one legacy Window route following authenticated arrangement restoration. */ claimLegacyRoute(
    id: string,
    owner: import('./workspace-routes.mts').ParticipantIdentity,
  ): void;
  /* <site id="sdk.workspace-remove" declares="concept:WorkspaceRouteRemoval assertion:WorkspaceRemovalOrder"/> */
  /** Remove this owner's reference only after its acquisition generation has relinquished it. */ removeResourceRoute(
    id: string,
    owner: import('./workspace-routes.mts').ParticipantIdentity,
  ): void;

  /** Monotonic publication revision of this shell, including Undo and Redo. */
  readonly revision: number;
  /** Return the admitted overrides for this occurrence after checking the actual source type. */
  placementProperties(client: string, source: PlacementSource): readonly BlockPropertyDescriptor[];
  /** Set or remove a descriptor through the Workspace writer. Source content is borrowed for capability checks. */
  changePlacementProperties(
    client: string,
    source: PlacementSource,
    command: BlockPropertyCommand,
    expectedRevision: number,
  ): Receipt;
  /** Observe only this placement's override edits. Removal closes this registration. */
  subscribePlacementProperties(
    client: string,
    changed: (revision: number) => void,
    closed?: () => void,
  ): () => void;
  /** Replay the latest eligible shell entry against its current revision. */
  replay(direction: 'undo' | 'redo', expectedRevision: number): Receipt;
  /** True when shell revision differs from the last acknowledged shell save. */
  readonly dirty: boolean;
  /** Detached Window projections derived from shell membership, routes and placements. */
  readonly windows: WindowRecord[];
  /** Add a Window for a live application session and return its new Workspace Block ID. */
  add<H>(session: ApplicationSession<H>): string;
  /** Remove this Window occurrence by ID. Last-window cleanup of an unstored application requires explicit discard. */
  close(
    id: string,
    options?: {
      /** Permits forgetting the last Window’s unstored application and any unshared binding. */
      discardUnstored?: boolean;
    },
  ): void;
  /** Validate and install changed bounds and stacking order for the named Window. */
  place(id: string, bounds: Bounds): void;
  /** Move the named Window to the front when another Window has a higher stacking order. */
  raise(id: string): void;
  /** Repair the path of a stored semantic Document after matching it to a live resource. */
  locate(resource: Resource): void;
  /** Capture and persist this Workspace shell independently of its displayed Documents. */
  save(): Promise<StoredReceipt>;
}
export interface ApplicationConfig extends OpenOptions {
  /** Optional persistent Application identity. The registry allocates one when omitted. */
  applicationId?: string;
  /** Relative filename used by the application starter to open or create its resource. */
  key: string;
  /** True requests new Document creation; omission requests an existing binding. */
  create?: boolean;
  /** Initial Block text for creation with the default seed. */
  text?: string;
}
/** One started definition bound to a resource. Each mount has its own release and expires
 * with the resource; closing the session closes the resource lease. */
export interface ApplicationSession<H> {
  /** Application instance identity retained across its mounted Windows. */
  readonly id: string;
  /** Registered application key used to start this session. */
  readonly definition: string;
  /** Current lifetime of the underlying resource, shared by all mounts of this session. */
  readonly closed: boolean;
  /** Live Document lease held by this session. */
  readonly resource: Resource;
  /** Close the session’s resource lease and release the mounts listening to that lease. */
  close(options?: {
    /** Explicit consent to discard unsaved changes if this is the last client. */
    discard?: boolean;
  }): void;
  /** Present a target into the supplied host, returning the release for this occurrence; defaults to the resource target. */
  mount(host: H, target?: Ref, context?: BlockPresentationContext): () => void;
}
/** Install named application starters. A starter supplies a live resource and a presenter
 * that returns cleanup for each mounted target. */
export interface Applications<H> {
  /** Bind a unique versioned definition key to the starter for future sessions. */
  register(
    key: string,
    start: (
      config: ApplicationConfig & {
        /** Nonempty instance identity already validated or allocated by the registry. */
        readonly applicationId: string;
      },
    ) => Promise<{
      /** Lease owned by this started session; its close event expires every presentation. */
      resource: Resource;
      /** Install one target into the supplied host and return the cleanup for that mount. */
      present: (
        resource: Resource,
        target: Ref,
        host: H,
        context?: BlockPresentationContext,
      ) => () => void;
    }>,
  ): void;
  /** Resolve the provider, acquire its resource and return a session with independent mount lifetimes. */
  start(key: string, config: ApplicationConfig): Promise<ApplicationSession<H>>;
}
