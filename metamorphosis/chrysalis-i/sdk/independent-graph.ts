/** Capabilities for an in-memory native component. Only its creator owns disposal.
 * Glossary. [Block](../../ontology/glossary.md#concept-block) identifies an individual.
 * [Placement](../../ontology/glossary.md#term-placement) uses the zero-based slot
 * after removing the moving child. A [Revision](../../ontology/glossary.md#term-revision)
 * belongs to exactly one graph's lifetime. */
import type { IndependentBlockRecord } from './independent-block.ts';
import type { IndependentBlockReference as Address, RelationshipChange } from './records.ts';
import type { Editor, Receipt } from './editing.ts';
import type { StandoffAuthority } from './standoff.ts';
import type { RuntimeWork } from './diagnostics.ts';

/** Local creation data. No restored clocks, ownership or wire metadata. */
export type CompositionSeed = Omit<IndependentBlockRecord, 'owner'>;
export interface IndependentComposition {
  /** Explicit parentless member ID. */
  root: string;
  /** Unique native seeds in arbitrary enumeration order. */
  blocks: readonly CompositionSeed[];
  /** Owned edges in authored order within each parent and role. */
  edges: readonly { from: string; role: string; to: string }[];
}
export type CompositionCommand =
  /** Admit one new individual into this active parent's content sequence. */
  | { kind: 'insert'; block: CompositionSeed; parent: Address; index: number }
  /** Relocate the actual active child, including between two containers. */
  | { kind: 'move'; child: Address; parent: Address; index: number }
  /** Explicitly retire one attached leaf, retaining its inverse. */
  | { kind: 'remove'; child: Address }
  /** Step the actual shared journal, regardless of the current view root. */
  | { kind: 'undo' | 'redo' };

/** Read access plus the composition-wide operations available to this borrower.
 * Addresses are actual issued objects. Copies and expired activations are invalid. */
export interface CompositionBorrow {
  /** Stable compositional root, independent of the chosen presentation. */
  readonly root: Address;
  /** Observation alone never issues mutation authority. */
  readonly readOnly: boolean;
  /** Current writer revision, initially zero. */
  readonly revision: number;
  /** A prior effect is available to this author. */
  readonly canUndo: boolean;
  /** An undone effect remains available to this author. */
  readonly canRedo: boolean;
  /** Inspect one live node without enumerating its siblings. */
  type(ref: Address): string;
  settings(ref: Address): Readonly<Record<string, unknown>>;
  blockProperties(ref: Address): NonNullable<CompositionSeed['properties']>;
  /** Resolve current active addresses in the declared role's order. */
  targets(ref: Address, role: string): readonly Address[];
  parent(ref: Address): { parent: Address; role: string } | undefined;
  /** Borrow a native Text editor for this activation only. */
  editor(ref: Address): Editor<Address>;
  /** Resolve a native Block-owned mark segment within this graph. */
  segment: StandoffAuthority<null>['segment'];
  /** Install one supported structural or history operation at the expected revision. */
  dispatch(command: CompositionCommand, revision: number): Receipt;
  /** Subscribe locally to a node's role changes or to writer revision publication. */
  subscribeStructure(
    ref: Address,
    receive: (event: RelationshipChange) => void,
    fail?: (error: unknown) => void,
  ): () => void;
  subscribe(receive: () => void, fail?: (error: unknown) => void): () => void;
  /** Observe member retirement, graph disposal or borrower revocation without Text polling. */
  onClose(ref: Address, close: () => void): () => void;
}

export interface IndependentGraph {
  /** Borrow the graph as its ordinary author or as an observer until revoked. */
  borrow(options?: { readOnly?: boolean; signal?: AbortSignal }): CompositionBorrow;
  /** Cumulative native work since admission. No inventory is materialised. */
  work(): RuntimeWork;
  /** Seal every borrow and release the graph's one writer. */
  dispose(): void;
}
