/** Resolve active Blocks, inspect topology and cross authority boundaries explicitly for mutation.
 *
 * Glossary
 * [Ref](../../ontology/glossary.md#term-ref) — Identifies one Block by its owner and local ID.
 * [History checkpoint](../../ontology/glossary.md#term-checkpoint) — Content identity captured for explicit save acknowledgement.
 * [Bounded-work check](../../ontology/glossary.md#term-bounded-work) — Measures operation costs as unrelated data increases.
 */
import type { BlockAddress, Assembly, BlockReference, Move, RelationshipChange } from './records.ts';
import type { DocumentAuthority, EditOrigin, Editor, History, Receipt } from './editing.ts';
import type { Diagnostics, RuntimeWork } from './diagnostics.ts';
import type { BlockAdoptionPlacement, BlockAdoptionReceipt, BlockAdoptionVersions, IndependentBlock } from './independent-block.ts';

/** Inspect the live composition through a read port. Navigation and renderers can depend on these four queries without receiving edit, history or lifetime authority. */
export interface Topology<A extends BlockAddress = BlockReference> {
  /** Resolve an active Block reference to its registered type key. */
  type(ref: A): string;
  /** Get an ordered snapshot of the active relationship targets under this Block and role. */
  targets(ref: A, role: string): readonly A[];
  /** Find the owning Block and role of an active child. A root has no parent. */
  parent(ref: A): { readonly parent: A; readonly role: string } | undefined;
  /** Read the cloned, frozen provider settings for an active Block reference. */
  settings(ref: A): Readonly<Record<string, unknown>>;
}
/** Read immutable authored values and observe only committed changes on the requested Block. */
export interface BlockPropertyReader {
  /** Host feature flag for Block Property authoring and presentation in this residency. */
  readonly blockPropertiesEnabled: boolean;
  /** Direct authored descriptors in source order. Inheritance is evaluated by the presentation reader. */
  blockProperties(
    ref: BlockReference,
  ): readonly import('./block-properties.ts').BlockPropertyDescriptor[];
  /** Subscribe to this Block's coherent owner revision on a descriptor edit or replay. */
  subscribeBlockProperties(
    ref: BlockReference,
    changed: (revision: number) => void,
    failed?: (reason: unknown) => void,
    closed?: () => void,
  ): () => void;
}
/** Access admitted Blocks and their shared Document writers. The creator owns disposal. Views can borrow narrower topology or editor ports for their own lifetimes. */
export interface Runtime extends Topology, BlockPropertyReader {
  /** Admit an authored descriptor edit under the Document revision guard. The optional
   * final check lets the actor lease verify its grant after extension validation. */
  changeBlockProperty(
    ref: BlockReference,
    command: import('./records.ts').BlockPropertyCommand,
    revision: number,
    admit?: () => void,
  ): Receipt;
  /** Last owner revision installing direct descriptors on this Block during its residency. */
  blockPropertyRevision(ref: BlockReference): number | undefined;
  /** Validate the candidate under the owner root and revision. The optional admission
   * callback can refuse before installation. Success produces one history operation and
   * coherent publication. */
  assemble(
    root: BlockReference,
    plan: Assembly,
    revision: number,
    origin?: EditOrigin,
    admit?: () => void,
  ): Receipt;
  /** Admit an independent individual into this Document's writer in one commit. A final
   * receiving admission check may refuse before source authority is retired. A caller already
   * needs this trusted runtime port and the independent handle. Refused preparation leaves both live. */
  adoptIndependentBlock(
    root: BlockReference,
    block: IndependentBlock,
    placement: BlockAdoptionPlacement,
    versions: BlockAdoptionVersions,
    admit?: () => void,
  ): BlockAdoptionReceipt;
  /** Return the available edit revision for the referenced text or absence. File capture uses
   * it for runtime-created Blocks. */
  editorRevision(ref: BlockReference): number | undefined;
  /** Enumerate all current Blocks of an owner for cold operations such as saving. */
  members(owner: string): readonly BlockReference[];
  /** Get the last recorded relationship revision for this Block. Undefined if no revision was recorded. */
  relationshipRevision(ref: BlockReference): number | undefined;
  /** Reposition an owned child at its final sibling index under this root. The owner revision
   * must match and both roles must permit movement. */
  move(root: BlockReference, args: Move, revision: number): Receipt;
  /** Subscribe to post-install changes affecting this parent. Return the release callback for this listener. */
  subscribeStructure(
    parent: BlockReference,
    changed: (event: RelationshipChange) => void,
    failed?: (reason: unknown) => void,
    /** Terminal channel closure or permanent retirement. Explicit withdrawal is silent. */
    closed?: () => void,
  ): () => void;
  /** Resolve an active Block of any type to the authority retained for this Document residency. Unknown or inactive references fail. */
  documentAuthority(ref: BlockReference): DocumentAuthority;
  /** Get the shared Document history for the owner identified by this reference. */
  history(ref: BlockReference): History;
  /** Resolve one active Block and return its text editor when present. A structural Block returns undefined. Missing, retired and closed targets reject the lookup. */
  editorIfAvailable(ref: BlockReference): Editor | undefined;
  /** Get the text port for an active text-bearing Block. Structural Blocks cannot supply this port. */
  editor(ref: BlockReference): Editor;
  /** Close resident writers and release graph state. Disposal during admission or publication
   * is rejected. */
  dispose(): void;
  /** Copy the runtime work counters so later operations do not change this measurement. */
  work(): Readonly<RuntimeWork>;
  /** Copy the runtime’s detailed counters and live gauges for a qualification measurement. */
  diagnostics(): Readonly<Diagnostics>;
}

/** Starting revision, saved state and retention policy shared by owners in a newly admitted graph. */
export interface RuntimeAdmissionBaseline {
  /** Enable whole-Block descriptor admission, authoring and presentation. Default true. */
  readonly blockProperties?: boolean;
  /** Enable I5 Standoff authoring and enriched graph admission. Defaults to true. */
  readonly semanticAuthoring?: boolean;
  /** Initial owner publication number. A restored revision must be a nonnegative safe integer. Omission starts at zero. */
  readonly revision?: number;
  /** True when initial content requires an explicit Save. Omission marks the admitted baseline as saved. */
  readonly unsaved?: boolean;
  /** Maximum number of undo entries, a positive safe integer. Finite histories also enforce retained payload budgets. Omission selects unbounded history. */
  readonly historyLimit?: number;
}
