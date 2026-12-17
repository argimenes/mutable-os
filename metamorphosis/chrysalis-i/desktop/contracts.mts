/** Public contract between an independently supplied Application and its host. A process
 * can run with no presentation adapter. Providers publish only selected capabilities.
 *
 * Glossary
 * [Application](../../ontology/glossary.md#concept-application) — a provider-defined participant with its own running lifetime.
 * [Window](../../ontology/glossary.md#term-window-pane) — optional mounted surface owned by an instance.
 */
import type { Bounds } from '../application/resource-contracts.mts';
export type { Bounds };
declare const grantIdentity: unique symbol;
/** Opaque authority for one host-admitted instance generation. Services authenticate
 * object identity against their own host before admitting an acquisition. */
export interface ApplicationGrant {
  /** Compile-time brand. The host-local verifier supplies the runtime check. */
  readonly [grantIdentity]: true;
}
declare const commandTargetIdentity: unique symbol;
/** Exact destination for commands. A palette may keep this handle without gaining
 * permission to open resources for the participant it addresses. */
export interface CommandTarget {
  /** Distinct brand for a host-issued command destination. */
  readonly [commandTargetIdentity]: true;
}
export type EndReason = 'close' | 'shutdown' | 'withdraw' | 'source' | 'failed';
/** Optional constraint for a source-aware Window. The presenter keeps its
 * ordinary pointer capture and consults this policy for tentative bounds. */
export type WindowBoundsAdmission = (bounds: Readonly<Bounds>) => boolean;
export interface HostedWindow {
  /** Container for this provider's internal components. */
  body: HTMLElement;
  /** Current bounds in Desktop CSS pixels, including stacking depth. */
  bounds(): Bounds;
  /** Apply a provider's current fit through the same constraint, keeping stacking depth. */
  refit?(bounds: Bounds): void;
  /** Bring this surface to the front. */
  activate(): void;
  /** Remember the provider-selected component for the next explicit physical focus request. */
  preferFocus?(target: HTMLElement): void;
  /** Raise this Window without activating or moving keyboard focus. */
  raise?(): void;
  /** Ask the surface to focus its last component or its shell-owned focus anchor. */
  focusInput?(): void;
  /** Admit physical input once the asynchronous starter has committed. */
  ready?(): void;
  /** Restore Desktop-local stacking depth without emitting physical focus. */
  restoreDepth?(z: number): void;
  /** Detach the surface and its input listeners. The instance can continue headless. */
  close(): void;
}
export interface PresentationRequest {
  /** Host instance requesting this presentation. */
  id: string;
  /** Provider-defined title. */
  title: string;
  /** Optional launcher artwork name. */
  icon?: string;
  /** Preferred or restored Desktop-local bounds. */
  bounds?: Bounds;
  /** Approve or refuse a move, resize or explicit refit for this presentation. */
  admitBounds?: WindowBoundsAdmission;
  /** Report actual keyboard focus entering this surface. */
  focus(): void;
  /** Report physical focus leaving this surface. */
  blur?(): void;
  /** Report user activation without asserting that keyboard focus has moved. */
  activate?(): void;
  /** Ask the instance guard before closing. */
  close(): void;
}
export interface ApplicationCommand {
  /** Scoped action identifier. Several instances can provide the same action. */
  key: string;
  /** Optional normalised physical input such as Mod+s. */
  gesture?: string;
  /** Rechecked immediately before entry. */
  available?(): boolean;
  /** Provider behaviour, subject to the resource's own authority checks. */
  run(): unknown;
}
export interface LaunchInput {
  /** Persisted instance ID; omitted for a fresh instance. */
  id?: string;
  /** Opaque, provider-versioned JSON state. */
  state?: unknown;
  /** Valid Workspace resource route IDs assigned to the instance. */
  routes?: readonly string[];
  /** Host-owned presentation geometry. */
  bounds?: Bounds;
  /** Identity of the instance lending the contextual source. */
  sourceId?: string;
  /** True when an independently retained borrower lost its original publication before capture. */
  sourceExpired?: boolean;
  /** In-memory payload for explicit provider-to-provider launch; never persisted by host. */
  argument?: unknown;
}
export interface OpenRequest {
  /** Media handler category published by the provider. */
  kind: string;
  /** Typed by the resource service handling this category. */
  value: unknown;
}
/** The host supplies the original consumer grant and a jointly revocable scope.
 * A service factory must preserve that scope through retained operations.
 * Already admitted resource leases retain their own authority and lifetime. */
export interface ServiceBorrow {
  /** Original calling Application generation, suitable for authority admission. */
  readonly grant: ApplicationGrant;
  /** Expires with consumer, provider readiness or an explicitly narrower caller lifetime. */
  readonly signal: AbortSignal;
  /** Stage an authority lifetime for this acquisition. Host admission records
   * it only after the factory opens a usable port under all applicable scopes. */
  readonly stageAuthorityLifetime?: (lifetime: AbortSignal) => void;
}
/** A registration supplies either a checked SDK factory or a native adapter
 * explicitly admitted by that host's composition. */
export type ServiceCapabilityFactory = (borrow: ServiceBorrow) => unknown;

/** Composition admission for one native authority boundary. The identity
 * check uses the exact callable, definition and capability. Documentation and
 * behavioural qualification establish the adapter's own eligibility contract. */
export interface AuthorityManagedService {
  /** Installed definition authorised to use this adapter. */
  readonly definition: string;
  /** The single capability admitted through this boundary. */
  readonly capability: string;
  /** Name of the executing authority and its documented ownership contract. */
  readonly authority: string;
  /** Exact factory whose native resource identities must be preserved. */
  readonly factory: ServiceCapabilityFactory;
}

/** Availability of a declared capability in this host. A failed starter leaves
 * a registration available for explicit retry and reports its failure separately. */
export type ServiceStatus = 'unregistered' | 'registered' | 'starting' | 'ready' | 'blocked';

export interface ApplicationContext {
  /** Stable identity independent of presenters and resources. */
  readonly id: string;
  /** Unforgeable grant tied to this running generation and its admitted restoration routes. */
  readonly grant: ApplicationGrant;
  /** Explicitly choose this Application as contextual publisher. */
  selectContext(): void;
  /** Expires before provider cleanup, also on failed initialisation. */
  readonly signal: AbortSignal;
  /** Borrowed operations must honour this signal at admission and publication. Source replacement expires it before instance cleanup. */
  readonly sourceSignal: AbortSignal;
  /** Allocate or raise this instance's optional primary surface. */
  window(bounds?: Bounds, admitBounds?: WindowBoundsAdmission): HostedWindow;
  /** Take ownership of synchronous cleanup immediately, including during startup. */
  own(release: () => void): void;
  /** Register an action for this instance's command scope. */
  bind(command: ApplicationCommand): void;
  /** Execute this instance's action after checking availability. */
  execute(key: string): Promise<unknown>;
  /** Publish a new source generation, expiring borrowers of the previous one. */
  publish(capabilities: ReadonlyMap<string, unknown> | undefined): void;
  /** Borrow a named port from the captured source, or the current source for an independent inspector. */
  capability(key: string): unknown;
  /** Borrow one ready, declared Service capability independently of focus. Use
   * an optional signal to expire just this acquisition before the Application. */
  /* <site id="sdk.borrow-resident-capability" declares="concept:ServiceCapabilityAcquisition"/> */
  service(key: string, lifetime?: AbortSignal): unknown;
  /** Request another registered definition. */
  launch(key: string, input?: LaunchInput): Promise<string>;
  /** List detached launcher and handler metadata. Executable starters are private to registration. */
  discover(): readonly ApplicationDescription[];
  /** Offer a resource to an installed handler. */
  open(request: OpenRequest): Promise<void>;
  /** Request closure with the instance's own guard. */
  close(): Promise<boolean>;
}
export interface ApplicationInstance {
  /** Exact factories supplied by a resident definition after successful startup. */
  services?: ReadonlyMap<string, ServiceCapabilityFactory>;
  /** Capture JSON state only on an explicit persistence or withdrawal boundary. */
  capture?(): unknown;
  /** Retain ownership of any canonical Workspace routes even if a member is offline. */
  routes?(): readonly string[];
  /** Cheap synchronous unload protection. */
  dirty?(): boolean;
  /** Identify the discard decision for a host lifecycle operation. The host supplies
   * the same closing instance identities as canClose. Include changes to the work
   * at risk, including loss of a surviving writer while a guard awaits. Omission
   * remains available to callers taking a provider-local revision. */
  closeRevision?(closing?: ReadonlySet<string>): string | number;
  /** Return false to veto prior to retirement. The set contains all retiring instances. The host supplies its existing retirement reason so a provider can distinguish loss of membership from suspension. Older direct callers can omit it. */
  canClose?(closing: ReadonlySet<string>, reason?: Extract<EndReason, 'close' | 'shutdown' | 'withdraw'>): boolean | Promise<boolean>;
  /** Receive resource offers accepted by this definition. */
  open?(request: OpenRequest): void | Promise<void>;
  /** Release intrinsic state after abort. Group shutdown preserves Workspace routes. */
  dispose?(reason: EndReason): void;
}
/** Metadata used by launchers, contextual instrument controls and file handlers. */
export type ApplicationDescription = Readonly<
  Pick<ApplicationDefinition, 'key' | 'title' | 'icon' | 'launcher' | 'requires' | 'handles' | 'resident' | 'presentation' | 'singleton'>
>;
export interface ApplicationDefinition {
  /** Stable provider identifier. */
  key: string;
  /** Human-readable Application name. */
  title: string;
  /** Optional bundled surface/launcher image. */
  icon?: string;
  /** False hides the launcher shortcut while retaining discovery. */
  launcher?: boolean;
  /** Offer this shortcut to the universal input gateway. */
  launchGesture?: string;
  /** A headless definition cannot request a surface or take presentation focus.
   * Ordinary definitions default to optional. Earlier resident definitions
   * default to headless. */
  presentation?: 'headless' | 'optional';
  /** Reuse one running instance when explicitly launching again. Existing
   * resident declarations default to true and may explicitly allow more. */
  singleton?: boolean;
  /** False for transient dialogs and captured interactions. */
  persistent?: boolean;
  /** Residence lasts across Workspace retirement. Activation, presentation
   * and instance multiplicity are separate policies. */
  resident?: {
    /** Boot is the compatibility default. Explicit activation is a normal
     * Application launch controlled by composition or an authorised caller. */
    activation?: 'boot' | 'explicit';
    /** Capability keys supplied by a ready generation. Empty for a participant
     * that needs runtime residence without offering a port. */
    provides: readonly string[];
    /** Required capabilities must be acquired during startup. Readiness pins
     * the provider generation and all admitted required acquisition scopes. */
    requires?: readonly string[];
    /** Optional capabilities can be absent throughout the generation. */
    optional?: readonly string[];
  };
  /** Accept contextual selection on activation even before the first resource opens. */
  suppliesContext?: boolean;
  /** Pin this instance to a source generation exporting every listed port. */
  requires?: readonly string[];
  /** Resource categories for which this provider accepts offers. */
  handles?: readonly string[];
  /** Construct provider state using only this instance's granted host capabilities. */
  start(
    context: ApplicationContext,
    input: LaunchInput,
  ): ApplicationInstance | Promise<ApplicationInstance>;
}
export interface SavedInstance extends Omit<LaunchInput, 'argument'> {
  /** Stable persisted instance ID. */
  id: string;
  /** Provider that owns interpretation of the opaque state. */
  definition: string;
}
export interface Arrangement {
  /** Host wire profile version, separate from provider state versions. */
  schema: 2;
  /** Live or dormant participants. */
  instances: SavedInstance[];
  /** Last activated Application, independent of physical input and selected publisher. Older profiles restore the focused participant here. */
  active?: string;
  /** Last focused instance, which may borrow another source. */
  focused?: string;
  /** Last logical source publisher, retained independently of keyboard focus. */
  sourceId?: string;
}
export interface HostOptions {
  /** Composition-only admission of specific native resource adapters. An
   * extension's own registration does not grant this exception. */
  authorityManagedServices?: readonly AuthorityManagedService[];
  /** Composition releases canonical memberships after close guards accept. Only restored
   * route IDs may identify historical memberships lacking a stored instance owner. */
  abandonRoutes?(
    owner: {
      /** Persisted participant identity used to verify the referenced records. */ id: string;
      /** Provider admitted for this identity. */ definition: string;
      /** Present for a running generation. Allows retirement of routes it created after startup. */ grant?: ApplicationGrant;
    },
    restoredRoutes: readonly string[],
  ): void;
  /** Optional browser adapter. Headless participants never need this port. */
  present?(request: PresentationRequest): HostedWindow;
  /** Report contained asynchronous cleanup and input errors. */
  report?(reason: unknown): void;
  /** Notify launcher on provider registration changes. */
  changed?(): void;
}
