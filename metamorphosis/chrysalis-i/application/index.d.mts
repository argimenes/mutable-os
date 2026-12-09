/**
 * Public contracts for application providers and desktop hosts. Storage keys name files,
 * Ref values name semantic Blocks, epochs distinguish resident instances and Window client
 * IDs distinguish presentations. Command providers receive a read context and produce
 * candidate primitives; the resource lease controls admission and ownership.
 *
 * Glossary
 * Resource — actor’s lease on a resident Document.
 * Epoch — identity of one load.
 * Revision — owner-wide version.
 * Grant — permitted command action family.
 * Binding — filename and token for compare-and-replace storage.
 * Placement — Window, Application or Document occurrence in the shell.
 * Scalar gap — Block-local position between Unicode scalars.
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
  bytes: string;
  token: string;
}
export interface StoredReceipt {
  token: string;
  durability: string;
}
/** read returns the current bytes and opaque token, or absence. replace must
 * compare the expected token (null for creation) before replacing bytes.
 * A lost acknowledgement is uncertain and requires read-back before retry. */
export interface StorageProvider {
  read(key: string): Promise<StoredFile | null | undefined>;
  replace(key: string, expected: string | null, bytes: string): Promise<StoredReceipt>;
}
/** Capture these fields together. Reopening the same filename may start a different epoch
 * even if its file revision is unchanged. */
export interface Version {
  epoch: string;
  revision: number;
}
export interface SavedReceipt extends Receipt {
  durability: string;
}
export type Grant = 'structure' | 'save' | 'history' | 'edit';
/** Captured occurrence input. Directed anchor/head, hit and range boundaries are Block-
 * local scalar gaps; items carries selected sibling IDs in order. */
export interface InvocationInput {
  anchor?: number;
  head?: number;
  hit?: number;
  items?: readonly string[];
  ranges?: readonly { start: number; end: number }[];
}
/** Live read-only target queries available to a command provider during preparation.
 * Retained methods are lease-checked; they supply no mutation authority. */
export interface CommandState extends Pick<Topology, 'parent' | 'targets' | 'type'> {
  readonly root: Ref;
  capabilities(ref: Ref): readonly string[];
  movable(ref: Ref, role: string): boolean;
  length(): number;
  readRange(start: number, end: number): string;
  intersect(start: number, end: number): ReturnType<Editor['intersect']>;

  readonly target: Ref;
  readonly revision: number;
  readonly canUndo: boolean;
  readonly canRedo: boolean;
}
type CommandMetadata = {
  key: string;
  args: AnySchema;
  title?: string;
  targetKind?: 'standoff.text' | 'document' | 'block';
  contextual?: boolean;
  choices?(
    context: CommandState,
    input?: InvocationInput,
  ): readonly { label: string; args: object }[];
  applicable?(context: CommandState, input?: InvocationInput): boolean | string;
};
/** Only a contextual registration receives Document state and invocation input during
 * preparation. All registrations produce a plan for later admission. */
type Preparation<A, P> =
  | { contextual: true; prepare(args: A, state: CommandState, input?: InvocationInput): P }
  | { contextual?: false; prepare(args: A): P };
/** Extensions prepare a primitive under their declared grant. Preparation sees
 * read-only context when contextual is enabled. The host checks arguments,
 * authority, target freshness and registration before admitting the result. */
export type CommandDefinition<A extends object> = CommandMetadata &
  (
    | ({ action: 'edit' } & Preparation<A, Exclude<Command, { kind: 'undo' | 'redo' }>>)
    | ({ action: 'structure' } & Preparation<
        A,
        | (Move & { kind: 'move' })
        | (Assembly & { kind: 'assemble'; focus?: { id: string; gap: number } })
      >)
    | ({ action: 'history' } & Preparation<A, Extract<Command, { kind: 'undo' | 'redo' }>>)
    | ({ action: 'save' } & Preparation<A, { kind: 'save' }>)
  );
export interface CommandDescription {
  targetKind: 'document' | 'standoff.text' | 'block';
  title: string;
  key: string;
  args: AnySchema;
  result: AnySchema;
  action: Grant;
  available: boolean;
}
/** Descriptive contributions belong to their contributor. Modalities choose discovery
 * surfaces; relationships point to other command keys. */
export interface Vocabulary {
  aliases?: readonly string[];
  tags?: readonly string[];
  categories?: readonly string[];
  modalities?: readonly string[];
  relations?: readonly { kind: 'antonym' | 'alternative' | 'prerequisite'; key: string }[];
}
/** Combine exact tag/category/modality or relation filters with a case-insensitive
 * key/title/alias search. */
export interface DiscoveryQuery {
  modality?: string;
  query?: string;
  tag?: string;
  category?: string;
  sharesTags?: string;
  related?: { key: string; kind: 'antonym' | 'alternative' | 'prerequisite' };
}
/** Detached description at discovery time. Status may contain a provider refusal. Choices
 * supply explicit label/argument pairs for overlapping or ambiguous targets. */
export interface DiscoveredCommand
  extends Omit<CommandDescription, 'available'>,
    Required<Omit<Vocabulary, 'modalities'>> {
  status: string;
  contributors: readonly string[];
  choices?: readonly { label: string; args: object }[];
}
/** Each registration returns its withdrawal. Removing a vocabulary contribution
 * changes discovery independently of the underlying command implementation. */
export interface CommandRegistry {
  register<A extends object>(definition: CommandDefinition<A>): () => void;
  contribute(owner: string, key: string, metadata: Vocabulary): () => void;
}
export function commandRegistry(): CommandRegistry;
export function installMoveCommand(commands: CommandRegistry): void;
export function installCommands(commands: CommandRegistry, collective?: boolean): void;
export function commandKey(kind: Command['kind'] | 'move' | 'save'): string;
export function argumentsOf(properties?: Record<string, AnySchema>): AnySchema;
/** One client lease on a resident Document. Sibling leases share writer and
 * history. Keep epoch and revision together for invocation. close expires this
 * client and releases owned subscriptions. The last client of a dirty Document may need
 * an explicit discard decision. Save captures its bytes before asynchronous I/O. */
export interface Resource extends Topology {
  moveChild(parent: Ref, role: string, child: Ref, index: number): Receipt;
  subscribeStructure(
    ref: Ref,
    changed: (event: RelationshipChange) => void,
    failed?: (reason: unknown) => void,
  ): () => void;
  readonly closed: boolean;
  readonly key: string;
  readonly owner: string;
  readonly root: Ref;
  readonly target: Ref;
  readonly first: Ref;
  readonly epoch: string;
  readonly revision: number;
  readonly needsCloseDecision: boolean;
  readonly dirty: boolean;
  readonly stored: boolean;
  readonly oldestUndoableRevision: number | undefined;
  editor(ref: Ref): Editor;
  type(ref: Ref): string;
  targets(ref: Ref, role: string): readonly Ref[];
  /** Resolve the current wire relation for an authored or generated route ID. Retired
   * relationships may be absent. */
  route(id: string):
    | {
        id: string;
        kind: 'owned' | 'reference';
        subject: string;
        object: Ref;
        role: string;
        order: number;
      }
    | undefined;
  /** Query descriptors against this target and captured input. Returned availability can
   * change before invocation. */
  discover(ref: Ref, filters?: DiscoveryQuery, input?: InvocationInput): DiscoveredCommand[];
  describe(ref?: Ref): CommandDescription[];
  /** Admission can refuse with an Error carrying code (including invalid,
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
  work(): Readonly<Work>;
  onClose(dispose: () => void): () => void;
  /** Expire the lease and release its subscriptions. The last client of a dirty owner
   * requires an explicit discard or a successful save. */
  close(options?: { discard?: boolean }): void;
}
export interface OpenOptions {
  seed?: object;
  ref?: Ref;
  signal?: AbortSignal;
  actor?: unknown;
}
/** Acquisitions for an existing key share a resident owner but receive independent leases.
 * A new Document remains dirty until its first manual save. */
export interface Resolver {
  open(key: string, options?: OpenOptions): Promise<Resource>;
  create(key: string, options?: OpenOptions & { text?: string }): Promise<Resource>;
}
export function createResolver(options: {
  storage: StorageProvider;
  registry: Registry;
  commands: CommandRegistry;
  authorize?: (request: { actor: unknown; action: Grant; target: Ref }) => boolean;
}): Resolver;
export function memoryStorage(
  before?: (stage: 'read' | 'flush' | 'replace' | 'ack', key: string) => void | Promise<void>,
): StorageProvider;
/** Workspace placement in CSS pixels with a distinct nonnegative integer stacking order. */
export interface Bounds {
  x: number;
  y: number;
  width: number;
  height: number;
  z: number;
}
/** Detached shell projection. client identifies this placement; application and document
 * identify reusable semantic objects. Surface routes can target selected parts of the
 * Document. */
export interface WindowRecord {
  id: string;
  client: string;
  application: string;
  definition: string;
  document: Ref;
  key?: string;
  bounds: Bounds;
  surfaces: ReadonlyArray<{
    client: string;
    target: Ref;
    via: string;
    parent: string;
    overrides: readonly unknown[];
  }>;
}
/** Own shell membership, placement and file locations. Shell edits advance its own
 * revision. Save writes the shell independently of Documents displayed within it. */
export interface Workspace {
  readonly dirty: boolean;
  readonly windows: WindowRecord[];
  add<H>(session: ApplicationSession<H>): string;
  close(id: string, options?: { discardUnstored?: boolean }): void;
  place(id: string, bounds: Bounds): void;
  raise(id: string): void;
  locate(resource: Resource): void;
  save(): Promise<StoredReceipt>;
}
export function openWorkspace(storage: StorageProvider, key: string): Promise<Workspace>;
export interface ApplicationConfig extends OpenOptions {
  applicationId?: string;
  key: string;
  create?: boolean;
  text?: string;
}
/** One started definition bound to a resource. Each mount has its own release and expires
 * with the resource; closing the session closes the resource lease. */
export interface ApplicationSession<H> {
  readonly id: string;
  readonly definition: string;
  readonly closed: boolean;
  readonly resource: Resource;
  close(options?: { discard?: boolean }): void;
  mount(host: H, target?: Ref): () => void;
}
/** Install named application starters. A starter supplies a live resource and a presenter
 * that returns cleanup for each mounted target. */
export interface Applications<H> {
  register(
    key: string,
    start: (config: ApplicationConfig & { readonly applicationId: string }) => Promise<{
      resource: Resource;
      present: (resource: Resource, target: Ref, host: H) => () => void;
    }>,
  ): void;
  start(key: string, config: ApplicationConfig): Promise<ApplicationSession<H>>;
}
export function applicationRegistry<H>(): Applications<H>;
export function installEditorApplication<H>(
  apps: Applications<H>,
  resolver: Resolver,
  views: {
    mount(resource: Resource, target: Ref, surface: H): () => void;
  },
): void;

export interface WireBlock {
  id: string;
  type: string;
  rev: number;
  data: Record<string, unknown>;
  properties: unknown[];
}
/** Stored relationship identity and authored role spelling. order ranks siblings under the
 * same subject and role. */
export interface WireRelation {
  id: string;
  kind: 'owned' | 'reference';
  role: string;
  subject: string;
  object: Ref;
  order: number;
}
export function newDocument(
  owner?: string,
  text?: string,
): {
  format: 'mutable.chrysalis';
  schema: 1;
  kind: 'document';
  owner: string;
  root: string;
  rev: number;
  blocks: WireBlock[];
  relations: WireRelation[];
  standoff: unknown[];
};
export function makeBlock(id: string, type: string, data?: Record<string, unknown>): WireBlock;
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
  readonly ref: Ref;
  readonly expected: Readonly<Version>;
  discover(filters?: DiscoveryQuery): DiscoveredCommand[];
  invoke(
    key: string,
    args?: object,
    origin?: EditOrigin,
    preparation?: AbortSignal,
  ): Receipt | Promise<SavedReceipt>;
};
