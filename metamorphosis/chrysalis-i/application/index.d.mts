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
  RelationshipChange,
  Move,
  Assembly,
  Topology,
  Command,
  EditOrigin,
  Editor,
  Receipt,
  Ref,
  Registry,
  Work,
} from '../sdk.ts';
import type { AnySchema } from 'ajv';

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
/** read returns the current bytes and opaque token, or absence. replace must
 * compare the expected token (null for creation) before replacing bytes.
 * A lost acknowledgement is uncertain and requires read-back before retry. */
export interface StorageProvider {
  /** Read contents and their version together for a relative binding key. Null or undefined denotes an absent file. */
  read(key: string): Promise<StoredFile | null | undefined>;
  /** Install bytes only if the destination still has the expected token. Null requires an absent file. Return the installed token and durability. */
  replace(key: string, expected: string | null, bytes: string): Promise<StoredReceipt>;
}
/** Capture these fields together. Reopening the same filename may start a different epoch
 * even if its file revision is unchanged. */
export interface Version {
  /** Identity of this resident load. Reopening an owner can produce a different epoch at the same revision. */
  epoch: string;
  /** Document-wide revision observed when this command source was captured. */
  revision: number;
}
export interface SavedReceipt extends Receipt {
  /** Storage acknowledgement for the captured revision, including content confirmed by read-back. */
  durability: string;
}
export type Grant = 'structure' | 'save' | 'history' | 'edit';
/** Captured occurrence input. Directed anchor/head, hit and range boundaries are Block-
 * local scalar gaps; items carries selected sibling IDs in order. */
export interface InvocationInput {
  /** Optional fixed endpoint of the invoking selection, in scalar gaps from the target Block’s start. */
  anchor?: number;
  /** Optional moving endpoint in the same scalar coordinate space. It may precede the anchor. */
  head?: number;
  /** Optional scalar gap picked at the pointer or caret, used for point-specific commands. */
  hit?: number;
  /** Optional ordered list of selected sibling Block IDs for multi-item structural commands. */
  items?: readonly string[];
  /** Optional detached collection of Block-local scalar intervals supplied by a tool. */
  ranges?: readonly {
    /** Inclusive start scalar gap for one prepared interval. */
    start: number;
    /** Exclusive end scalar gap for the same interval. */
    end: number;
  }[];
}
/** Live read-only target queries available to a command provider during preparation.
 * Retained methods are lease-checked; they supply no mutation authority. */
export interface CommandState extends Pick<Topology, 'parent' | 'targets' | 'type'> {
  /** Root of the Document lease through which this command is being prepared. */
  readonly root: Ref;
  /** Read registered capability names for the given live Block reference. */
  capabilities(ref: Ref): readonly string[];
  /** Check whether the parent’s type permits structural edits in the named ownership role. */
  movable(ref: Ref, role: string): boolean;
  /** Get the scalar length of the target editor. For a non-text target, the compatibility context borrows the resident Document’s first editor. */
  length(): number;
  /** Read the half-open scalar interval from the context’s selected editor, or the first resident editor when the target lacks text. */
  readRange(start: number, end: number): string;
  /** Get current Property images overlapping the scalar interval in the context’s selected editor. */
  intersect(start: number, end: number): ReturnType<Editor['intersect']>;

  /** Reference against which the command’s applicability and preparation are evaluated. */
  readonly target: Ref;
  /** Owner revision observed when this context snapshot was built. */
  readonly revision: number;
  /** Whether the owner had an inverse history entry when this snapshot was created. */
  readonly canUndo: boolean;
  /** Whether the owner had an undone entry available for forward replay. */
  readonly canRedo: boolean;
}
type CommandMetadata = {
  /** Unique versioned command identifier used for registration, discovery and dispatch. */
  key: string;
  /** JSON Schema that validates caller-supplied arguments before the provider prepares a primitive. */
  args: AnySchema;
  /** Human-facing discovery label; the registry uses the command key when omitted. */
  title?: string;
  /** Admissible target category. Defaults to text for edit commands and Document for other actions. */
  targetKind?: 'standoff.text' | 'document' | 'block';
  /** True when preparation needs the live read-only target state and captured invocation input. */
  contextual?: boolean;
  /** Enumerate explicit argument alternatives for an available command during discovery. */
  choices?(
    context: CommandState,
    input?: InvocationInput,
  ): readonly {
    /** Human-facing text that distinguishes this argument alternative. */
    label: string;
    /** Argument object to submit when the user selects this alternative. */
    args: object;
  }[];
  /** Return true to admit this candidate, false to mark it unavailable or a string explaining the refusal. */
  applicable?(context: CommandState, input?: InvocationInput): boolean | string;
};
/** Only a contextual registration receives Document state and invocation input during
 * preparation. All registrations produce a plan for later admission. */
type Preparation<A, P> =
  | {
      /** Selects whether preparation receives live target queries and captured invocation input. */
      contextual: true;
      /** Return a primitive under the registration’s declared grant. The registry rechecks the target and authority before installation. */
      prepare(args: A, state: CommandState, input?: InvocationInput): P;
    }
  | {
      /** Selects whether preparation receives live target queries and captured invocation input. */
      contextual?: false;
      /** Return a primitive under the registration’s declared grant. The registry rechecks the target and authority before installation. */
      prepare(args: A): P;
    };
/** Extensions prepare a primitive under their declared grant. Preparation sees
 * read-only context when contextual is enabled. The host checks arguments,
 * authority, target freshness and registration before admitting the result. */
export type CommandDefinition<A extends object> = CommandMetadata &
  (
    | ({
        /** Authority required for this family of prepared primitive, checked at discovery and dispatch. */
        action: 'edit';
      } & Preparation<
        A,
        Exclude<
          Command,
          {
            /** Writer operation selected by the prepared candidate. It must agree with the declared action. */
            kind: 'undo' | 'redo';
          }
        >
      >)
    | ({
        /** Authority required for this family of prepared primitive, checked at discovery and dispatch. */
        action: 'structure';
      } & Preparation<
        A,
        | (Move & {
            /** Writer operation selected by the prepared candidate. It must agree with the declared action. */
            kind: 'move';
          })
        | (Assembly & {
            /** Writer operation selected by the prepared candidate. It must agree with the declared action. */
            kind: 'assemble';
            /** Optional Block-local focus destination to restore after a structural commit succeeds. */
            focus?: {
              /** ID of the target Block within the command’s owner. */
              id: string;
              /** Collapsed caret position in Block-local scalar gaps after installation. */
              gap: number;
            };
          })
      >)
    | ({
        /** Authority required for this family of prepared primitive, checked at discovery and dispatch. */
        action: 'history';
      } & Preparation<
        A,
        Extract<
          Command,
          {
            /** Writer operation selected by the prepared candidate. It must agree with the declared action. */
            kind: 'undo' | 'redo';
          }
        >
      >)
    | ({
        /** Authority required for this family of prepared primitive, checked at discovery and dispatch. */
        action: 'save';
      } & Preparation<
        A,
        {
          /** Writer operation selected by the prepared candidate. It must agree with the declared action. */
          kind: 'save';
        }
      >)
  );
export interface CommandDescription {
  /** Category of target on which this command is eligible to operate. */
  targetKind: 'document' | 'standoff.text' | 'block';
  /** Human-facing label used when presenting this detached descriptor. */
  title: string;
  /** Versioned command identifier required for invocation. */
  key: string;
  /** Detached JSON Schema for the accepted invocation argument object. */
  args: AnySchema;
  /** Schema describing the receipt returned by a successful invocation. */
  result: AnySchema;
  /** Grant family the caller must hold before dispatch. */
  action: Grant;
  /** True when this target presently passes the discovery checks. Dispatch revalidates. */
  available: boolean;
}
/** Descriptive contributions belong to their contributor. Modalities choose discovery
 * surfaces; relationships point to other command keys. */
export interface Vocabulary {
  /** Alternative search or slash spellings contributed for this command. */
  aliases?: readonly string[];
  /** Discovery labels used for exact filtering and shared-tag relationships. */
  tags?: readonly string[];
  /** Grouping labels used for exact category filters. */
  categories?: readonly string[];
  /** Presentation channels through which the contribution exposes the command. */
  modalities?: readonly string[];
  /** Directional links to other registered commands, dropped from discovery if their target is withdrawn. */
  relations?: readonly {
    /** Whether the linked command is an opposite, alternative or prerequisite. */
    kind: 'antonym' | 'alternative' | 'prerequisite';
    /** Versioned command identifier at the far end of the link. */
    key: string;
  }[];
}
/** Combine exact tag/category/modality or relation filters with a case-insensitive
 * key/title/alias search. */
export interface DiscoveryQuery {
  /** Restrict candidates to contributions indexed for this presentation channel. */
  modality?: string;
  /** Case-insensitive substring matched against command key, title or aliases. */
  query?: string;
  /** Require this exact contributed tag. */
  tag?: string;
  /** Require this exact contributed category. */
  category?: string;
  /** Command key whose contributed tags form the comparison set. */
  sharesTags?: string;
  /** Restrict results to commands named by relationships from the given source. */
  related?: {
    /** Source command whose contributed relationships are examined. */
    key: string;
    /** Relationship category to follow from that source. */
    kind: 'antonym' | 'alternative' | 'prerequisite';
  };
}
/** Detached description at discovery time. Status may contain a provider refusal. Choices
 * supply explicit label/argument pairs for overlapping or ambiguous targets. */
export interface DiscoveredCommand
  extends Omit<CommandDescription, 'available'>,
    Required<Omit<Vocabulary, 'modalities'>> {
  /** Availability at discovery time. Unavailable entries may carry a provider’s reason. */
  status: string;
  /** Identities of providers contributing the exposed descriptive vocabulary. */
  contributors: readonly string[];
  /** Optional detached alternatives produced only for an available command. */
  choices?: readonly {
    /** Human-facing label of this detached choice. */
    label: string;
    /** Explicit arguments to supply when invoking this choice. */
    args: object;
  }[];
}
/** Extension-facing catalogue of named actions that can be offered to an application user.
 * A definition checks arguments and prepares one primitive. A Resource checks the invoking
 * actor, target and version before routing that primitive to its writer or storage binding.
 * Removing a vocabulary contribution changes discovery independently of the executable.
 *
 * This editor extension installs an insertion at scalar gap zero.
 * @example
 * const withdraw = commands.register<{ value: string }>({
 *   key: 'example/insert@1', action: 'edit',
 *   args: argumentsOf({ value: { type: 'string' } }),
 *   prepare: ({ value }) => ({ kind: 'replace', start: 0, end: 0, text: value }),
 * });
 * // The host supplies the Resource and the signal for this mounted editor.
 * const invocation = captureInvocation(resource, resource.first, { anchor: 0, head: 0 }, signal);
 * try {
 *   invocation.invoke('example/insert@1', { value: 'Hello' });
 * } finally {
 *   withdraw();
 * }
 */
export interface CommandRegistry {
  /** Install one executable definition and return its identity-specific withdrawal. A duplicate or invalid key fails. */
  register<A extends object>(definition: CommandDefinition<A>): () => void;
  /** Attach detached descriptive metadata from the named contributor to an existing key; return the withdrawal for this contribution. */
  contribute(owner: string, key: string, metadata: Vocabulary): () => void;
}
/** Create a registry whose executable definitions and descriptive contributions are isolated from other registries. */
export function commandRegistry(): CommandRegistry;
/** Register the owner-scoped command that moves an existing child to its post-detachment destination index. */
export function installMoveCommand(commands: CommandRegistry): void;
/** Install the built-in text, history and manual Save commands. Set collective to false to omit the batch annotation command. */
export function installCommands(commands: CommandRegistry, collective?: boolean): void;
/** Convert a primitive operation name to its versioned core command key. */
export function commandKey(kind: Command['kind'] | 'move' | 'save'): string;
/** Construct a closed object schema from named field schemas. Each supplied field is required. */
export function argumentsOf(properties?: Record<string, AnySchema>): AnySchema;
/** One client lease on a resident Document. Sibling leases share writer and
 * history. Keep epoch and revision together for invocation. close expires this
 * client and releases owned subscriptions. The last client of a dirty Document may need
 * an explicit discard decision. Save captures its bytes before asynchronous I/O. */
export interface Resource extends Topology {
  /** Move an owned child within the current owner under the structure grant. Index is the zero-based post-detachment destination position. */
  moveChild(parent: Ref, role: string, child: Ref, index: number): Receipt;
  /** Listen for committed parent relationship changes. The returned unsubscribe and lease close both release the listener. */
  subscribeStructure(
    ref: Ref,
    changed: (event: RelationshipChange) => void,
    failed?: (reason: unknown) => void,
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
  /** Reference to the first editable text Block chosen during admission. */
  readonly first: Ref;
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
  /** Get detached command descriptors with availability evaluated for the supplied target or lease default. */
  describe(ref?: Ref): CommandDescription[];
  /** Execute the registered command for the chosen target at the captured epoch and revision.
   * The optional current callback rechecks the caller’s preparation lifetime before admission.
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
    current?: () => void,
  ): Receipt | Promise<SavedReceipt>;
  /** Capture and save this resident Document to its bound key. The receipt names the captured
   * revision, which may already precede live edits. */
  save(): Promise<SavedReceipt>;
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
/** Create a Document residency manager for the supplied storage and registries. Each acquisition gets its own actor-scoped lease. */
export function createResolver(options: {
  /** Provider that reads and conditionally replaces files by binding key. */
  storage: StorageProvider;
  /** Type definitions used to reconstruct and validate the resident graph. */
  registry: Registry;
  /** Executable registry through which lease actions are discovered and admitted. */
  commands: CommandRegistry;
  /** Optional synchronous policy evaluated for this caller, action and resolved target. */
  authorize?: (request: {
    /** Identity supplied when the client acquired its lease. */
    actor: unknown;
    /** Primitive grant category under consideration. */
    action: Grant;
    /** Resource target presented to policy for this action, including the root for owner-wide actions. */
    target: Ref;
  }) => boolean;
}): Resolver;
/** Create an isolated in-memory conditional-replacement provider. The optional stage hook can exercise read, flush, installation and acknowledgement failures. */
export function memoryStorage(
  before?: (stage: 'read' | 'flush' | 'replace' | 'ack', key: string) => void | Promise<void>,
): StorageProvider;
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
export interface Workspace {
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
/** Read a Workspace shell from its relative filename, or seed an empty shell if the file is absent. Persist only on manual Save. */
export function openWorkspace(storage: StorageProvider, key: string): Promise<Workspace>;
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
  mount(host: H, target?: Ref): () => void;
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
      present: (resource: Resource, target: Ref, host: H) => () => void;
    }>,
  ): void;
  /** Resolve the provider, acquire its resource and return a session with independent mount lifetimes. */
  start(key: string, config: ApplicationConfig): Promise<ApplicationSession<H>>;
}
/** Create an isolated table of application starters. Each successful start owns a separate resource lease. */
export function applicationRegistry<H>(): Applications<H>;
/** Register the core editor starter so application creation or opening resolves a Document lease and mounts registered views. */
export function installEditorApplication<H>(
  apps: Applications<H>,
  resolver: Resolver,
  views: {
    /** Present the resolved editor resource at its target inside the supplied host and return cleanup. */
    mount(resource: Resource, target: Ref, surface: H): () => void;
  },
): void;

export interface WireBlock {
  /** Persistent Block identifier local to this wire owner. */
  id: string;
  /** Registered provider type that interprets the data payload. */
  type: string;
  /** Most recent stored revision of this Block record. */
  rev: number;
  /** Provider-owned JSON payload, including the canonical text field for a text-bearing Block. */
  data: Record<string, unknown>;
  /** Attached extension-authored Block properties preserved through file round trips. */
  properties: unknown[];
}
/** Stored relationship identity and authored role spelling. order ranks siblings under the
 * same subject and role. */
export interface WireRelation {
  /** Persistent relation identity used by presentation routes. */
  id: string;
  /** Owned edges establish parentage; reference edges link without adopting the target. */
  kind: 'owned' | 'reference';
  /** Versioned wire role spelling used for validation and reconstruction. */
  role: string;
  /** Source Block ID in the owner storing this edge. */
  subject: string;
  /** Owner-qualified target, allowing cross-owner references where the profile supports them. */
  object: Ref;
  /** Nonnegative sibling ordering value scoped to the subject and role. */
  order: number;
}
/** Create a revision-zero wire Document with one editable Text Block. Owner defaults to a fresh ID and text defaults to the empty string. */
export function newDocument(
  owner?: string,
  text?: string,
): {
  /** Stable file-family discriminator used for cold admission. */
  format: 'mutable.chrysalis';
  /** Version of the Mutable Chrysalis wire profile emitted by this constructor. */
  schema: 1;
  /** Selects the Document branch of the file schema. */
  kind: 'document';
  /** Persistent identity of this newly seeded Document. */
  owner: string;
  /** ID of the Document root among the following Block records. */
  root: string;
  /** Initial owner revision before runtime commands are admitted. */
  rev: number;
  /** Root and initial editable text Block records for the new owner. */
  blocks: WireBlock[];
  /** Initial owned content edge linking the root to its text Block. */
  relations: WireRelation[];
  /** Initially empty inventory of persisted text Properties. */
  standoff: unknown[];
};
/** Construct a revision-zero wire Block with the supplied provider data and an empty attached-Property list. */
export function makeBlock(id: string, type: string, data?: Record<string, unknown>): WireBlock;
/** Construct an ordered wire edge. Subject and target are Block IDs; owner qualifies the target. A short role is expanded to the core namespace and omitted order defaults to zero. */
export function relation(
  id: string,
  kind: WireRelation['kind'],
  role: string,
  subject: string,
  owner: string,
  target: string,
  order?: number,
): WireRelation;

export {
  inputGateway,
  lookupRegistry,
  type InputGateway,
  type LookupRegistry,
  type Disposition,
} from './input.ts';
/** Detach a target, directed input and owner version for a mounted occurrence. Discovery
 * and invocation recheck the lease, occurrence signal and version before use. */
export function captureInvocation(
  resource: Resource,
  ref: Ref,
  input: InvocationInput,
  signal: AbortSignal,
): {
  /** Frozen owner-qualified copy of the captured target. */
  readonly ref: Ref;
  /** Frozen resident epoch and owner revision against which future uses are checked. */
  readonly expected: Readonly<Version>;
  /** Recheck the source lifetime and version before querying commands for the captured input. */
  discover(filters?: DiscoveryQuery): DiscoveredCommand[];
  /** Revalidate the source and optional preparation signal, then dispatch against the captured version and target. Save resolves asynchronously. */
  invoke(
    key: string,
    args?: object,
    origin?: EditOrigin,
    preparation?: AbortSignal,
  ): Receipt | Promise<SavedReceipt>;
};
