/** Declare the browser resource client's Cabinet and lease boundaries. Transport choices are
 * opaque grants. Acquisition owns one registered Document session even for a headless client.
 *
 * Glossary
 * [Lifetime-scoped observation](../../ontology/glossary.md#concept-lifetime-scoped-observation) — independently revocable entry to an observer during one client lifetime.
 * [Cabinet](../../ontology/glossary.md#concept-cabinet) — selected directory granting access to native files.
 * [Lease](../../ontology/glossary.md#term-lease) — access to one shared writer during a client's lifetime.
 */
import type {
  ApplicationSession,
  createResolver,
  Resource,
  ResidentEcho,
  StorageProvider,
  StoredReceipt,
  WorkspaceRoute,
  Workspace,
} from '@metamorphosis/chrysalis-i1/application';
import type { Ref, InstalledVocabulary, RetrievedBlock, RetrievedBlockDescriptor } from '../sdk.ts';
import type { CheckedDocumentSource } from '../application/resolver.mts';
import type { SavedEditionCoverage } from '../host/saved-editions.mts';
import type {
  SavedOriginatorRead, SavedTransclusionCoverage, SavedTransclusionDiscovery, SavedTransclusionQuery,
} from '../host/saved-transclusions.mts';
import type { BlockBindingAddress } from '../extensions/block-binding.mts';
export type {
  SavedOriginatorRead, SavedTransclusionCoverage, SavedTransclusionDiscovery, SavedTransclusionMatch, SavedTransclusionQuery,
} from '../host/saved-transclusions.mts';
import type {
  ApplicationGrant,
  Arrangement,
  createApplicationHost,
} from '@metamorphosis/chrysalis-i1/desktop';
import type { mediaServices } from '@metamorphosis/chrysalis-i1/media';

export type ChoiceKind = 'cabinet' | 'folder' | 'create' | 'external';
export type CabinetMode = 'open' | 'initialise' | 'create';
interface Choice {
  /** Opaque command-line or native picker grant. */ id: string;
  /** Requested filesystem operation family. */ kind: ChoiceKind;
  /** Human-readable filename. */ name: string;
}
interface RootGrant {
  /** Revocable authority for this activation only. */ id: string;
  /** Repeatable selection used on a later launch. */ choice: string;
  /** Directory label. */ name: string;
  /** Opaque identity of the verified local Cabinet and marker, stable across pathname changes. */
  blockBindingScope?: string;
}
export interface SelectedFile {
  /** Original user-authorised selection, when obtained externally. */ choice?: string;
  /** Authority relinquished after conversion or final Adoption. */ source: string;
  /** Selected filename. */ name: string;
  /** Original text interpreted before granting edit access. */ text: string;
  /** Observed file generation. */ token: string;
}
export interface CabinetEntry {
  /** Cabinet-local filename without parent components. */ name: string;
  /** Directory entries can be expanded. */ kind: string;
}
interface CabinetReplies {
  /** Available authorised selections. */ choices: Choice[];
  /** Single picker grant. */ pick: string;
  /** Newly verified Cabinet activation. */ activate: RootGrant;
  /** Release acknowledgement. */ 'release-root': unknown;
  /** Release acknowledgement. */ 'release-source': unknown;
  /** Borrowed contents of an external selection. */ external: SelectedFile;
  /** Borrowed contents of a Cabinet file. */ inspect: SelectedFile;
  /** Checked native evidence, or an Explorer-owned grant for non-native media. */
  'read-document-source': CheckedDocumentSource | { kind: 'selection'; selection: SelectedFile };
  /** Result of a native reveal request. */ reveal: unknown;
  /** Successful exclusive publication. */ adopt: unknown;
  /** Independently acknowledged native derivative and its saved coverage. */ 'save-as': DerivedSaveReceipt;
  /** Addressed native property page under the admitted route. */
  'saved-entity-membership': DocumentMembershipPage;
  /** Exact saved Block lookup in the verified Cabinet, independent of residency. */ 'saved-block': {
    /** Current, stale or unavailable coverage. */ edition: SavedEditionCoverage;
    /** Exact requested data when present in the current edition. */ block?: RetrievedBlock | RetrievedBlockDescriptor;
  };
  /** Coverage after offering a verified generation to background publication. */ 'retry-saved-edition': SavedEditionCoverage;
  /** Coverage of an explicit inventory of saved native Transclusion. */ 'rebuild-transclusion-index': SavedTransclusionCoverage;
  /** Observed receiving relationships with source and generation status. */ 'saved-transclusions': SavedTransclusionDiscovery;
  /** Exact supported saved Text from the verified source edition. */ 'saved-originator': SavedOriginatorRead;
  /** Immediate children of one folder. */ list: CabinetEntry[];
}
export interface DerivedSaveReceipt extends StoredReceipt {
  /** Exclusive destination filename within the captured Cabinet. */ key: string;
  /** Canonical identity of the new Document. */ owner: string;
  /** Independent saved edition outcome for the installed file. */ edition: SavedEditionCoverage;
}
export interface CabinetTransport {
  /** This adapter can negotiate a checked native source from the installed host. */
  supportsCheckedDocumentSources?: true;
  /** Send an ordinary Cabinet operation and receive its operation-specific reply. */ call<
    K extends keyof CabinetReplies,
  >(
    op: K,
    /** Typed body for saved Transclusion operations and an optional negotiation signal.
     * Adopt, Save As and explicit rebuild can retire before their commitment boundary. */
    ...request: K extends keyof SavedTransclusionRequests
      ? [body: SavedTransclusionRequests[K], negotiation?: AbortSignal]
      : [body?: Record<string, unknown>, negotiation?: AbortSignal]
  ): Promise<CabinetReplies[K]>;
  /** Bind conditional reads and replacements to one root and namespace. */ storage(
    root: string,
    system?: boolean,
  ): StorageProvider;
}

interface SavedTransclusionScope {
  /** Route issued for the active Cabinet. */ root: string;
  /** Cabinet namespace against which owner identities are interpreted. */ scope: string;
}
interface SavedTransclusionRequests {
  /** Read one descriptor or an annotated interval within the qualified saved TextBlock. */
  'saved-block': {
    root: string;
    ref: Ref;
    annotated?: boolean;
    expectedToken?: string;
    /** Half-open gaps in Unicode scalars from the named Block's start. */
    interval?: { start: number; end: number };
  };
  /** Capture coverage by explicit traversal of the selected Cabinet. */
  'rebuild-transclusion-index': SavedTransclusionScope & {
    /** Maximum entries to classify in this request. An omitted value uses the host default. */
    maxEntries?: number;
  };
  /** Ask about one exact source, receiving owner or known unresolved relationships. */
  'saved-transclusions': SavedTransclusionScope & { query: SavedTransclusionQuery };
  /** Read one exact Text, with optional content and Standoff rather than only its descriptor. */
  'saved-originator': SavedTransclusionScope & { source: BlockBindingAddress; annotated?: boolean };
}
export interface PreparedCabinet extends RootGrant {
  /** Authoritative Workspace routes, loaded before publishing an incoming Cabinet. */ workspace: Workspace;
  /** Access to application-independent arrangement storage. */ system: StorageProvider;
  /** Native resource authority for this activation. */ resolver: ReturnType<typeof createResolver>;
  /** Untrusted arrangement bytes parsed by the migration or host boundary. */ layout?: unknown;
  /** Conditionally publish the captured Desktop image at this Cabinet. Verify a pending
   * lost acknowledgement against its original image before a later replacement. */
  saveLayoutImage(bytes: string): Promise<StoredReceipt>;
  /** Serialises explicit Workspace publication. */ queue: Promise<void>;
}
export interface SessionSeed {
  /** Provider-chosen display name. */ name: string;
  /** In-memory resolver binding. */ key: string;
  /** Initial editable text. */ text: string;
  /** Provider's explanation of this temporary binding. */ notice: string;
}
export interface Draft {
  /** Resource identity for reuse during one session. */ identity: string;
  /** Saved Cabinet image from which this portable working copy was interpreted. */
  savedSource?: { key: string; token: string };
  /** Number of currently acquiring or live client leases. */ count: number;
  /** In-memory binding. */ key: string;
  /** Human-readable title. */ name: string;
  /** Explanation of local-only persistence or conversion. */ fidelity: string;
  /** External selection authority, absent for temporary provider seeds. */ source?: string;
  /** Prevent concurrent Adoption of an external selection. */ busy?: boolean;
  /** Resident resource authority for this draft only. */ resolver: ReturnType<
    typeof createResolver
  >;
}
/* <site id="sdk.client" declares="concept:ResourceClient"/> */
export interface ResourceClient {
  /** Observe the first canonical route assigned after live delivery. Read route then subscribe
   * in the same turn. Each callback receives only the identifier and runs later, at most once.
   * Cancellation is idempotent. An assigned route does not replay; a retired client refuses.
   * The identifier records in-memory admission, independently of storage acknowledgement or
   * later membership. Observer failure is isolated. Save and publication do not await it.
   * Presence denotes support, allowing older structural providers to remain compatible. */
  /* <site id="sdk.observe-admission" declares="concept:ObserveRouteAdmission"/> */
  onRouteAdmitted?(observer: (route: string) => void | PromiseLike<void>): () => void;
  /** ID of the Application that acquired this lease. */ owner: string;
  /** Resource session that can mount zero or more presentations. */ session: ApplicationSession<HTMLElement>;
  /** Revocable resource authority. */ lease: Resource;
  /** Persistence status of an in-memory working copy. Its resolver and external file grant stay private. */ draft?: {
    /** True when exclusive publication into a Cabinet is available. */ readonly adoptable: boolean;
  };
  /* <site id="sdk.optional-route" declares="assertion:FirstSaveAdmission"/> */
  /** Optional canonical Workspace route ID. */ route?: string;
  /** Local scope for this live native Cabinet client. External copies receive no scope. */
  readonly blockBindingScope?: string;
  /** Relative key of the Cabinet file, absent for external resources. */ key?: string;
  /** Acknowledged Cabinet file binding for historical inspection, when available. */
  readonly savedSource?: {
    /** Direct Cabinet-relative media binding. */ readonly key: string;
    /** Continuous Cabinet activation that issued this file binding. */ readonly activation: string;
    /** Exact saved source generation acknowledged by the publisher. */ readonly token: string;
  };
  /** Current title. */ name: string;
  /** Media fidelity notice for this resource. */ fidelity?: string;
  /* <site id="sdk.release" declares="concept:ClientRelease assertion:ReleasePolarity"/> */
  /** Close this client once, optionally retaining its canonical route for restoration. */ release(
    keepRoute?: boolean,
  ): void;
}
export interface ResourceRequest {
  /** Join an existing resource without revealing its resolver. */ duplicate?: ResourceClient;
  /** Open an independent session-only working image. */ seed?: SessionSeed;
  /** Selected external file authority. */ external?: string;
  /** Open a previously saved Workspace route. */ route?: string;
  /** Create this relative binding if it does not exist. */ create?: boolean;
  /** Cabinet-relative filename. */ key?: string;
  /** Explicit cold acquisition requests the full checked native body. */ fresh?: boolean;
}
export type GrantVerifier = ReturnType<typeof createApplicationHost>['authenticate'];
export interface ResourceAcquisition {
  /** Opaque lifetime issued by the host bound to this Cabinet service. */ grant: ApplicationGrant;
  /** How to acquire the Document. */ request: ResourceRequest;
  /** Optional narrower negotiation lifetime. A delivered lease follows its
   * original Application grant and ResourceService authority thereafter. */
  negotiation?: AbortSignal;
  /** Mount one occurrence on demand and return its release. */ present(
    resource: Resource,
    ref: Ref,
    element: HTMLElement,
  ): () => void;
}
/** A point-in-time description of an admitted bound route in the active Cabinet. */
export interface DocumentRouteDescription {
  /** Canonical Workspace route identity. */
  readonly id: string;
  /** Exact installed Application definition that owns the route. */
  readonly definition: string;
  /** Cabinet-relative saved binding from the canonical route. */
  readonly key: string;
  /** Detached owner-qualified Document root reference. */
  readonly document: Readonly<Ref>;
  /** Live when a matching delivered native client is in the active Cabinet interval.
   * Unknown when no such client is observed. A copy carries no future eligibility. */
  readonly availability: 'live' | 'unknown';
}
/** Public ports for normal Applications. The frozen runtime object omits every root administration,
 * persistence and authenticator-installation operation. Interactive picker grants require user input. */
export type DocumentMembershipObservation =
  /** Live writer epoch and owner revision from which headers were read. */
  | { kind: 'live'; epoch: string; revision: number }
  /** Exact native indexed generation token. */
  | { kind: 'saved'; token: string };

export type DocumentMembershipCursor =
  /** Zero-based offset in typed live headers at the named observation. */
  | { kind: 'live'; epoch: string; revision: number; offset: number }
  /** Exclusive persistent property key within one indexed generation. */
  | { kind: 'saved'; token: string; after: string };

export interface DocumentMembershipRequest {
  /** Canonical route admitted to this caller. */ route: string;
  /** Native Document identity under the Cabinet and admitted route. */ document: Ref;
  /** Source choice and, for saved reads, the exact intended generation. */
  source: { kind: 'live' } | { kind: 'saved'; token?: string };
  /** Continuation belonging to this route and Document. */
  cursor?: { route: string; document: Ref; position: DocumentMembershipCursor };
}

export type DocumentMembershipPage =
  /** No eligible membership from the requested observation. */
  | { status: 'stale' | 'unavailable' }
  | {
      status: 'current';
      /** Producer identity/version carried through every asynchronous consumer. */
      observation: DocumentMembershipObservation;
      /** Complete interpretation of this page, or partial when references are uninterpretable. */
      coverage: 'complete' | 'partial';
      /** Authored values and identities of Entity properties in this page. */
      references: readonly { property: string; value: unknown }[];
      /** Next address, independent of this page's coverage and distinct targets. */
      next?: DocumentMembershipCursor;
    };

export interface ParticipantResources
  extends Pick<
    ResourceService,
    'busy' | 'isClient' | 'acquire' | 'wouldDiscard' | 'save' | 'saveAs' | 'adopt' | 'list'
  > {
  /** Inspect one admitted Document route. The optional observation asks for a
   * version gate instead of materializing another page after a Graph wait. */
  readDocumentMembership?(grant: ApplicationGrant, request: DocumentMembershipRequest,
    lifetime: AbortSignal, check?: DocumentMembershipObservation): Promise<DocumentMembershipPage>;
  /** Describe the caller's admitted bound native routes without acquiring a
   * client. The Gateway binds this optional owner read to its original borrower. */
  describeDocumentRoutes?(grant: ApplicationGrant): readonly DocumentRouteDescription[];
  /** Borrow a qualified non-presented reader while the receiving client,
   * Cabinet activation and caller lifetime all remain eligible. */
  borrowBlockSource?(receiver: ResourceClient, source: import('../extensions/block-binding.mts').BlockBindingAddress,
    lifetime: AbortSignal): Promise<Resource>;
  /** Issue an occurrence-owned source offer from two already acquired native
   * clients of this Application. Both routes must still be admitted. */
  connectBlockEcho?(request: {
    /** Client owning the authored receiving binding. */ receiver: ResourceClient;
    /** Existing receiving Block address. */ binding: Ref;
    /** Client already holding native source access, possibly the receiver. */ source: ResourceClient;
    /** Qualified source Text in that client. */ target: Ref;
    /** Presenter-owned lifetime. Retires the offer and connection together. */ lifetime: AbortSignal;
  }): ResidentEcho;
  /** Resolve installed types for rendering and navigation. Installers keep their own registry. */
  readonly media: {
    /** Live resolution of installed Block, property and annotation types for a participant. */
    readonly registry: InstalledVocabulary;
  };
  /* <site id="sdk.abandon-one" declares="concept:ParticipantAbandonment"/> */
  /** Deliberately forget one unresolved route admitted to this generation. */
  abandonRoute(grant: ApplicationGrant, routeId: string): void;
  /** Display identity of the active Cabinet, never its Workspace writer or storage. */ readonly current:
    | Pick<PreparedCabinet, 'id' | 'name'>
    | undefined;
  /** User selection and reveal only. Each operation is checked at runtime. */ transport: {
    /** A participant can list or pick authorised choices and reveal the active Cabinet. */ call<
      K extends 'choices' | 'pick' | 'reveal',
    >(
      op: K,
      body?: Record<string, unknown>,
    ): Promise<CabinetReplies[K]>;
  };
}
export interface ResourceService {
  /* <site id="sdk.abandon-host" declares="concept:HostAbandonment"/> */
  /** Remove enduring memberships at the host's approved explicit close boundary. */
  abandonRoutes: NonNullable<import('../desktop/contracts.mts').HostOptions['abandonRoutes']>;
  /** Separate runtime object suitable for delegation to installed providers. */ readonly participants: ParticipantResources;
  /** Install the composition host verifier once before starting providers. */ bindHost(
    verifier: GrantVerifier,
  ): void;
  /** Cabinet grant transport. */ transport: CabinetTransport;
  /** Installed media vocabulary and command descriptors. */ media: ReturnType<
    typeof mediaServices
  >;
  /** Host-only Knowledge route and uninterrupted selection lifetime. */
  readonly knowledgeActivation: { readonly root: string; readonly signal: AbortSignal } | undefined;
  /** Cabinet selected for file acquisition. */ readonly current: PreparedCabinet | undefined;
  /** True during explicit Save or Adoption. */ readonly busy: boolean;
  /** Verify a proposed duplication target belongs to this service and is live. */ isClient(
    value: unknown,
  ): value is ResourceClient;
  /* <site id="sdk.acquire" declares="concept:AcquireClient"/> */
  /** Acquire and pin one client. */ acquire(options: ResourceAcquisition): Promise<ResourceClient>;
  /** Whether closing this group would discard a dirty writer. */ wouldDiscard(
    client: ResourceClient,
    closing: ReadonlySet<string>,
  ): boolean;
  /** Save one native binding. */ save(client: ResourceClient): Promise<void>;
  /** Derive a saved native client into an unoccupied file in its active Cabinet. */
  saveAs(client: ResourceClient, key: string, lifetime?: AbortSignal): Promise<DerivedSaveReceipt>;
  /** Publish a new verified binding for an external working copy. */ adopt(
    client: ResourceClient,
    key: string,
    chooseAsset: (locator: string) => Promise<string>,
    /** Optional negotiation scope to recheck before initiating replacement. */
    lifetime?: AbortSignal,
  ): Promise<void>;
  /** Verify a root and read incoming generations. */ prepare(
    choice: string,
    mode: CabinetMode,
    name?: string,
  ): Promise<PreparedCabinet>;
  /** Revoke the prepared or previously active root. */ release(
    cabinet?: PreparedCabinet,
  ): Promise<void>;
  /** Activate a previously prepared Cabinet. */ use(cabinet?: PreparedCabinet): void;
  /** Serialise explicit publication, preserving the canonical Workspace first. */ saveArrangement(
    capture: () => Arrangement,
  ): Promise<void>;
  /** Enumerate a single directory. */ list(key?: string): Promise<CabinetEntry[]>;
}
export interface ResolvedModel {
  /** Cabinet-relative file or draft-specific binding. */ key?: string;
  /** A fresh filename offer uses Resolver-first admission when the host supports it. */
  offeredNative?: true;
  /** Live external or temporary working image. */ draft?: Draft;
  /** Authorisation to create an unbound native file or temporary image. */ create?: boolean;
  /** Optional text for a newly created temporary image. */ text?: string;
  /** Verified canonical Workspace reference. */ route?: WorkspaceRoute;
}
