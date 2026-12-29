/** Install provider declarations, describe installed Block typologies and nominate navigable children.
 *
 * Glossary
 * [Registry](../../ontology/glossary.md#term-registry) — Installed definitions against which instances are admitted.
 * [Typology](../../ontology/glossary.md#term-typology) — Classification that declares a Block type's capabilities and roles.
 * [Ref](../../ontology/glossary.md#term-ref) — Identifies one Block by its owner and local ID.
 * [Role](../../ontology/glossary.md#term-role) — A named, constrained relationship endpoint.
 * [Loom](../../ontology/glossary.md#term-loom) — Local entry for producing live Blocks from JSON.
 */
import type { BlockPropertyType } from './block-properties.ts';
import type { BlockReference, BlockAddress } from './records.ts';
import type { JsonValue, StandoffAnchor } from './standoff.ts';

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
export interface NavigationContext<A extends BlockAddress = BlockReference> {
  /** Nearest domain's policy for an Up/Down step, including this domain. */
  readonly verticalTraversal?: VerticalTraversal;
  /** Block whose navigation policy is deciding which child to enter or leave. */
  readonly domain: A;
  /** Block where this navigation request began. */
  readonly origin: A;
  /** Root of the mounted presentation within which a destination must remain reachable. */
  readonly scope: A;
  /** Read the domain’s current children in traversal order for the supplied role. */
  children(role: string): readonly A[];
  /** Optional occurrence index for sequential travel. Starting after the supplied child,
   * yields candidates only as far as the first permitted destination requires. */
  following?(
    role: string,
    child: A,
    advance: boolean,
  ): Iterable<A> | undefined;
  /** Frozen authored configuration exposed to this policy by the domain. */
  readonly settings: Readonly<Record<string, unknown>>;
}
/** An ordered list nominates immediate children to enter. stop claims a boundary; delegate
 * asks an enclosing policy. */
export type NavigationStep<A extends BlockAddress = BlockReference> = Iterable<A> | 'stop' | 'delegate';
/** A provider decides how to enter a composition or leave one of its children. The navigator resolves each nominated child inside the mounted focus scope. */
export interface NavigationPolicy {
  /** How nested ordered sequences handle Up/Down at native line boundaries. Inherits when omitted. */
  readonly verticalTraversal?: VerticalTraversal;
  /** Nominate direct children to enter in priority order, using logical traversal direction. */
  enter<A extends BlockAddress>(context: NavigationContext<A>, advance: boolean): readonly A[];
  /** Given the child being left and its role, decide whether to ascend, stop or enter another
   * child. */
  step<A extends BlockAddress>(
    context: NavigationContext<A>,
    child: A,
    role: string,
    intent: NavigationIntent,
  ): NavigationStep<A>;
}
/** Provider-owned data for a fresh independent Block of an already selected typology. */
export interface IndependentCreationSeed {
  /** Initial editable text when this typology exposes native text. */
  readonly text?: string;
  /** Authored settings passed to ordinary admission, including any provider defaults. */
  readonly settings?: Readonly<Record<string, JsonValue>>;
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
  /** Decide whether this Block can use its detached, deeply frozen JSON settings on
   * creation or restoration. Return true for the same settings under the same provider
   * version. False or an exception refuses admission. Editable text has a separate
   * representation and never enters this callback. Editing and history do not call it. */
  readonly validateData?: (settings: Readonly<Record<string, unknown>>) => boolean;
  /** Prepare the complete text and settings for fresh independent creation through Loom.
   * The input is detached, deeply frozen JSON. Return seed data or throw to refuse.
   * Loom supplies identity and runs native admission after this call. */
  readonly prepareIndependentCreation?: (seed: IndependentCreationSeed) => IndependentCreationSeed;
  /** Endpoint constraints used to validate owned and reference relationships for this Block type. */
  readonly roles: readonly Role[];
}

/** A detached endpoint declaration using the same relationship counts as Role. */
export interface BlockTypologyRole extends Omit<Role, 'max'> {
  /** Maximum number of matching relationships. Null represents the installed rule's unbounded maximum. */
  readonly max: number | null;
}

/** Machine-readable compatibility metadata for one installed Block type. */
export interface BlockTypologyDescription {
  /** Exact versioned registry key stored in Block records. */
  readonly key: string;
  /** Registered capability labels in declaration order. */
  readonly capabilities: readonly string[];
  /** Registered relationship endpoints in declaration order. */
  readonly roles: readonly BlockTypologyRole[];
}

/** Read a new frozen metadata snapshot of installed Block types in code-unit key order.
 * Composition can lend this function on its own to tools preparing a graph. */
export type BlockTypologyReader = () => readonly BlockTypologyDescription[];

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
  /** Admitted anchorage shapes. Omission permits both nonempty ranges and
   * intentional points. The registry freezes a checked copy of this list. */
  readonly anchorKinds?: readonly StandoffAnchor['kind'][];
  /** Deterministic schema predicate for the detached, recursively immutable
   * JSON value. False or an exception refuses creation, value replacement or
   * reconstruction. The legacy annotate primitive supplies the value true.
   * Endpoint maintenance and replay reuse admitted images. */
  readonly validateValue?: (value: JsonValue) => boolean;
  /** Disposition of a range fully consumed by a nonempty replacement. The default
   * keeps its identities and covers all inserted text. */
  readonly replaced?: 'coverReplacement' | 'retireSegment';
  /** Disposition of a range fully consumed by pure deletion. Removal is the
   * default. Explicit conversion preserves its segment identity at the cut. */
  readonly deleted?: 'removeSegment' | 'pointBefore' | 'pointAfter';
  /** Owner admission rule when the requested edit would retire the last
   * segment. The default retires the header in the same transaction. */
  readonly finalSegment?: 'retireProperty' | 'refuseRemoval';
}
/** Offer a set of type definitions for atomic installation into one registry. All three families share the namespace of versioned type keys. */
export interface RegistrationBatch {
  /** Whole-Block semantic types installed atomically alongside other provider families. */
  readonly blockProperties?: readonly BlockPropertyType[];
  /** Block types proposed together for installation. Omit when contributing only annotation types. */
  blocks?: readonly BlockType[];
  /** Annotation types proposed together for installation. Omit when contributing only Block types. */
  annotations?: readonly AnnotationType[];
}
/** Install the complete batch before admitting its instances. Failed admission
 * leaves previously installed definitions available. Lookups reject unknown keys. */
export interface Registry {
  /** Validate all three type families and publish the entire batch together. Invalid or duplicate definitions fail before publication. */
  install(batch: RegistrationBatch): void;
  /** Describe installed types without constructing Blocks or lending any registration or execution right. */
  readonly describeBlockTypes: BlockTypologyReader;
  /** Get the installed Block definition for the exact key. An unknown key raises an error. */
  block(key: string): BlockType;
  /** Look up an available whole-Block meaning. Missing support is explicit to opaque-data readers. */
  blockProperty(key: string): BlockPropertyType | undefined;
  /** Return default-bearing types applicable to these capabilities in code-unit key order. */
  blockPropertyDefaults(capabilities: readonly string[]): readonly BlockPropertyType[];
  /** Get the installed annotation definition for the exact key. An unknown key raises an error. */
  annotation(key: string): AnnotationType;
}

/** The live lookup surface for an installed vocabulary. Only composition holds Registry.install. */
export type InstalledVocabulary = Pick<Registry, 'block' | 'blockProperty' | 'blockPropertyDefaults' | 'annotation'>;

/** Compatibility spelling for RegistrationBatch. */
export type Batch = RegistrationBatch;

/** Compatibility spelling for NavigationStep. */
export type Step = NavigationStep;
