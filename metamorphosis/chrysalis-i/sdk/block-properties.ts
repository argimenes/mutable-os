/**
 * Describe whole-Block semantics and effective presentation for one visual occurrence.
 * A descriptor has no character coordinates. The Document or Workspace owns the
 * ordered authored values. A resolved result is a disposable read projection.
 *
 * Glossary
 * [Block](../../ontology/glossary.md#concept-block) — the entity a Property describes.
 * [Capability](../../ontology/glossary.md#term-capability) — a provider-declared eligibility for an operation.
 * [Occurrence](../../ontology/glossary.md#term-occurrence) — one presentation of a Block in a visual parent.
 */
import type { BlockReference, BlockAddress } from './records.ts';
import type { JsonValue } from './standoff.ts';

export type BlockPropertyScope = 'entity' | 'occurrence';
export type BlockPropertyDamage = 'style' | 'geometry' | 'overlay';

/** A type and its JSON value, used by the host or a provider to supply a presentation default. */
export interface BlockPropertyValue {
  /** Stable provider key with namespace and positive major version. */
  readonly type: string;
  /** Type-specific, serializable semantic value. Built-in sizes are in CSS pixels. */
  readonly value: JsonValue;
}

/** Ordered, durable descriptor owned by the source Block or one Workspace placement. */
export interface BlockPropertyDescriptor extends BlockPropertyValue {
  /** Opaque instance identity local to the owning Block or placement, preserved on replacement. */
  readonly id: string;
}

/** Register one whole-Block meaning. A group holds at most one authored descriptor per scope.
 * Extensions needing independent effects choose distinct groups. The HTML registry owns
 * any mounted effects, which makes the definition usable in a headless storage reader. */
export interface BlockPropertyType {
  /** Versioned type key stored in each authored descriptor. */
  readonly key: string;
  /** Exclusive effective slot, shared by types whose descriptors mutually replace each other. */
  readonly group: string;
  /** Supported multiplicity. Omitting it selects onePerGroup. Each independently composed
   * meaning uses its own group until a provider supplies a qualified many-member composition. */
  readonly multiplicity?: 'onePerGroup';
  /** Alternative capabilities offered by an eligible Block. An empty array admits no target. */
  readonly appliesTo: readonly string[];
  /** Owners allowed to author this type. */
  readonly scopes: readonly BlockPropertyScope[];
  /** Whether this effective slot can pass from the visual parent to a capable child. */
  readonly inherit: boolean;
  /** Pure, deterministic schema over deeply frozen JSON. False or a throw refuses the value. */
  readonly validateValue: (value: JsonValue) => boolean;
  /** Lowest-priority default for eligible Blocks. Absence leaves host presentation untouched. */
  readonly defaultValue?: JsonValue;
  /** Lower-priority defaults implied by this entity meaning, such as heading metrics.
   * The provider must be pure and deterministic for a given validated value and installed
   * type version. Every target must be installed for entity use and accept the emitted JSON.
   * Known slots whose capabilities do not apply are omitted. Outputs are terminal and
   * ordered. Only entity descriptors derive defaults. A later interpretation failure
   * suppresses this provider's entire implied list and preserves its direct meaning. */
  readonly intrinsic?: (value: JsonValue) => readonly BlockPropertyValue[];
  /** Presentation work warranted when the effective value changes. Absence declares no geometry work. */
  readonly invalidates?: readonly BlockPropertyDamage[];
}

export interface BlockPropertyProvenance {
  /** Cascade layer at the inspected occurrence. Inheritance retains the originating owner below. */
  readonly layer: 'default' | 'inherited' | 'intrinsic' | 'entity' | 'occurrence';
  /** For a local default, identify the registration or consuming host that supplied it. */
  readonly defaultSource?: 'registered' | 'host';
  /** Authored descriptor type that implied an intrinsic value, preserved through further inheritance. */
  readonly intrinsicOf?: string;
  /** Block where the originating descriptor or locally applied default supplied the value. */
  readonly block?: BlockAddress;
  /** Opaque authored descriptor or placement override that contributed this value. */
  readonly property?: string;
  /** Original occurrence identity for an overriding presentation source, including inherited overrides. */
  readonly occurrence?: string;
}

export interface ResolvedBlockProperty extends BlockPropertyValue {
  /** Exclusive semantic slot used to index and compare the resolved value. */
  readonly group: string;
  /** Winning source, observable even if its value equals the previous winner. */
  readonly provenance: BlockPropertyProvenance;
}

/** Inputs for resolving one live or detached occurrence. No parent traversal is implicit. */
export interface BlockPropertyResolutionInput {
  /** Actual entity address, including a null owner on an independent root. */
  readonly target: BlockAddress;
  /** Installed type of the source Block, used to check its offered capabilities. */
  readonly blockType: string;
  /** Descriptors authored on this Block in persisted order. */
  readonly entity: readonly BlockPropertyDescriptor[];
  /** Effective values from the actual visual parent or a saved-edition context. */
  readonly inherited?: readonly ResolvedBlockProperty[];
  /** Host defaults override a provider's registered default within the lowest layer. */
  readonly defaults?: readonly BlockPropertyValue[];
  /** Optional read-side diagnostic when an admitted entity's intrinsic interpretation fails.
   * Its own direct descriptor and other providers continue to resolve. The callback belongs
   * to the reader. An exception from it is contained. */
  readonly onIntrinsicFailure?: (type: string, error: unknown) => void;
  /** Optional values owned by this presentation alone. */
  readonly occurrence?: {
    /** Identity within the caller's presentation resource. */
    readonly id: string;
    /** Authored Workspace or ephemeral caller values, already combined by the presenting host. */
    readonly properties: readonly BlockPropertyDescriptor[];
  };
}

/** A contributing placement may be backed by a Workspace record or by temporary UI state.
 * The host supplies the current descriptor list and signals only changes to this placement. */
export interface BlockPresentationContext {
  /** Optional occurrence diagnostic for a failed intrinsic or effect. The provider must
   * release partially acquired effects before throwing. The view preserves other slots.
   * An exception from this diagnostic is contained. */
  readonly onProviderFailure?: (type: string, error: unknown) => void;
  /** Host defaults applied where applicable to this root and visual descendants. */
  readonly defaults?: readonly BlockPropertyValue[];
  /** Identifies the placement target within this mount. Descendants can inherit eligible results. */
  readonly occurrence?: {
    /** Stable identity of this placement for provenance inspection. */
    readonly id: string;
    /** Target when a Document view wraps the placement. Omission selects the mounted root. */
    readonly target?: BlockReference;
    /** Read the current overrides without touching the source Block. */
    properties(): readonly BlockPropertyDescriptor[];
    /** Register an override-change callback and return its release. */
    subscribe?(changed: () => void): () => void;
  };
}

