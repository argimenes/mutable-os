import type { Command, EditOrigin, Editor, Receipt, Ref, Registry, Work } from '../sdk.ts';
import type { AnySchema } from 'ajv';

export interface StoredFile {
  bytes: string;
  token: string;
}
export interface StoredReceipt {
  token: string;
  durability: string;
}
export interface StorageProvider {
  read(key: string): Promise<StoredFile | null | undefined>;
  replace(key: string, expected: string | null, bytes: string): Promise<StoredReceipt>;
}
export interface Version {
  epoch: string;
  revision: number;
}
export interface SavedReceipt extends Receipt {
  durability: string;
}
export type Grant = 'save' | 'history' | 'edit';
export interface CommandState {
  readonly target: Ref;
  readonly revision: number;
  readonly canUndo: boolean;
  readonly canRedo: boolean;
}
type CommandMetadata = {
  key: string;
  args: AnySchema;
  applicable?(context: CommandState): boolean;
};
export type CommandDefinition<A extends object> = CommandMetadata &
  (
    | { action: 'edit'; prepare(args: A): Exclude<Command, { kind: 'undo' | 'redo' }> }
    | { action: 'history'; prepare(args: A): Extract<Command, { kind: 'undo' | 'redo' }> }
    | { action: 'save'; prepare(args: A): { kind: 'save' } }
  );
export interface CommandDescription {
  targetKind: 'document' | 'standoff.text';
  key: string;
  args: AnySchema;
  result: AnySchema;
  action: Grant;
  available: boolean;
}
export interface CommandRegistry {
  register<A extends object>(definition: CommandDefinition<A>): void;
}
export function commandRegistry(): CommandRegistry;
export function installCommands(commands: CommandRegistry): void;
export function commandKey(kind: Command['kind'] | 'save'): string;
export function argumentsOf(properties?: Record<string, AnySchema>): AnySchema;
export interface Resource {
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
  describe(ref?: Ref): CommandDescription[];
  dispatch(
    ref: Ref,
    key: string,
    args: object,
    expected: Version,
    origin?: EditOrigin,
  ): Receipt | Promise<SavedReceipt>;
  save(): Promise<SavedReceipt>;
  work(): Readonly<Work>;
  onClose(dispose: () => void): () => void;
  close(options?: { discard?: boolean }): void;
}
export interface OpenOptions {
  ref?: Ref;
  signal?: AbortSignal;
  actor?: unknown;
}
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
export interface Bounds {
  x: number;
  y: number;
  width: number;
  height: number;
  z: number;
}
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
export interface ApplicationSession<H> {
  readonly id: string;
  readonly definition: string;
  readonly closed: boolean;
  readonly resource: Resource;
  close(options?: { discard?: boolean }): void;
  mount(host: H, target?: Ref): () => void;
}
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
