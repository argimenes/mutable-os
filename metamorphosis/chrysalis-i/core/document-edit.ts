/** Internal reversible values shared by Document admission, graph planning and history.
 *
 * Glossary
 * [Content token](../../ontology/glossary.md#term-content-token) — Identity of the content restored by replay.
 * [Publication](../../ontology/glossary.md#term-publication) — Synchronous observation after all touched records agree.
 * [Text splice](../../ontology/glossary.md#term-splice) — Reversible replacement in one Block.
 */
import type { BlockAddress, Delta, EditOrigin, PropertyChange, Splice } from '../sdk.ts';
import type { SemanticPatch } from './standoff.ts';
import type { Channel } from './subscriptions.ts';
import type { TextBuffer } from './text-buffer.ts';
import type { Properties } from './properties.ts';

/** One bound editor’s authority. Retirement disables the view while structural history may still hold its state. */
export interface TextState {
  /** Active membership permits reads and writes. History can restore a retained state.
   * Closed means the final retention claim or owner ended and its dependants were released. */
  lifetime: 'active' | 'retained' | 'closed';
  /** Last installed text or Property revision, or the admitted durable value. Untouched new text has no value. */
  contentRevision?: number;
  /** Owner-field subscriptions made through this editor. Terminal retirement withdraws them with their close hooks. */
  ownerSubscriptions: Set<() => void>;
  /** Exact address for this editor acquisition. An independent acquisition has no owner. */
  ref: BlockAddress;
  /** Authoritative text and coordinate directory for this bound Block. */
  buffer: TextBuffer;
  /** Authoritative live standoff records and their indices for this Block, updated with its text
   * before delivery. */
  properties: Properties;
  /** Block-specific subscribers eligible for text or Property deltas affecting this state. */
  listeners: Channel<Delta<BlockAddress>>;
}
// Only the graph owner constructs these validated, reversible relationship edits.
export interface RelationshipEdit {
  /** Private experimental journal material. Both directions stamp the same identities. */
  readonly checkpointEffects?: {
    /** All nodes receiving relationship revision stamps. */
    blocks: string[];
    /** Activation-changing members whose local marks disappear or return. */
    members: string[];
    /** Changed parent/role order domains. */
    orders: [string,string][];
  };
  /** Install the graph-owned relationship state for the forward history direction. Notification is
   * a later operation. */
  installMembershipChange(): void;
  /** Reinstall the prior memberships and identities when undoing this edit. */
  restorePreviousMembership(): void;
  /** Stamp every touched graph record after installation and before the earliest public callback. */
  establishRelationshipRevision(revision: number): void;
  /** Acquire the replay entry's claims on activation-changing nodes, once on first commit. */
  retainForHistory?(): void;
  /** Release those claims once at eviction, branch abandonment or owner disposal. */
  releaseFromHistory?(): void;
  /** Deliver the installed relationship change at the newly committed owner revision. */
  notifyRelationshipListeners(revision: number): void;
}
/** Block-local component shared by pure semantic edits and structural truncations. */
export interface BlockEdit {
  /** Semantic header IDs whose value or metadata changed for this target. */
  headers?: readonly number[];
  /** Resident Text Block whose buffer or Property indexes will change. */
  state: TextState;
  /** Text replacement in pre-edit coordinates. Absent for edits that only change relationships or
   * Properties. */
  splice?: Splice;
  /** Exclusive atomic surround pair, in actual application order. */
  splices?: readonly [Splice, Splice];
  /** Exceptional creations, retirements or endpoint changes retained for publication and replay. May be empty for ordinary text edits. */
  properties: readonly PropertyChange[];
}
/** One reversible component image of an existing owner. Plan and capture both
 * directions before handing it to the journal. Installation and replay only
 * assign admitted state. Notification waits for a coherent owner revision. */
export interface OwnerComponentEdit {
  /** Local target for descriptor installation in either history direction. */
  readonly blockId?: string;
  /** Install previously prepared forward state and stamp the affected component. */
  install(revision: number): void;
  /** Restore the admitted prior image under the new replay revision. */
  restore(revision: number): void;
  /** Notify this component's subscribers after all owner state agrees. */
  publish(revision: number): void;
  /** UTF-16 serialized payload units retained by this entry across both directions. */
  readonly retainedUnits: number;
}
/** Pure relationship edits have no arbitrary Block context. A mixed edit names the actual truncated Block. */
export type Edit = {
  /** Additional semantic targets installed before any publication. Only the primary target may splice text. */
  readonly participants?: readonly BlockEdit[];
  /** Header and membership images installed under the same revision as endpoint changes. */
  readonly semantics?: SemanticPatch;
} & (
  | {
      /** The affected editor and its accepted local mutations. */
      readonly text: BlockEdit;
      /** Text components can combine with topology and Standoff changes. */
      readonly component?: undefined;
      /** Present when structural assembly truncates this Block in the same revision. */
      readonly relationship?: RelationshipEdit;
    }
  | {
      /** A topology-only edit has no text target or Block delivery. */
      readonly text?: undefined;
      /** Validated graph changes retained for forward and reverse replay. */
      readonly relationship: RelationshipEdit;
      /** Topology-only operation. */
      readonly component?: undefined;
    }
  | {
      /** A whole-component operation has neither a text splice nor a relationship edit. */
      readonly text?: undefined;
      /** Component installation leaves ownership topology intact. */
      readonly relationship?: undefined;
      /** Validated forward and prior images plus a local publication. */
      readonly component: OwnerComponentEdit;
    }
);
/** History keeps content tokens on either side of the edit and optional occurrence-specific selection history. */
export type Entry = Edit & {
  /** Serialized UTF-16 charge for retained semantic header payloads and whole-component images. */
  semanticUnits: number;
  /** UTF-16 units of changed text retained by this entry. */
  retainedUnits: number;
  /** Count of retained Block-local segment changes and header damage IDs across all participating Blocks. */
  retainedChanges: number;
  /** Content token restored by undoing this entry, used to compare with the acknowledged save
   * checkpoint. */
  before: number;
  /** Content token restored by redo. Adjacent coalesced typing updates this token to its latest
   * content state. */
  after: number;
  /** Optional host routing, selection and focus metadata retained for replay in the originating
   * occurrence. */
  origin?: EditOrigin;
};
/** Construct the inverse for undo. Exchange text payloads, Property images and relationship actions without changing the original entry.
 *
 * Pseudocode
 * Exchange each recorded action with its inverse and keep the original entry for redo.
 * Example: if a split moved a mark to the right Block, undo removes it there, restores
 *   its saved left extent and returns the right Block’s membership to the pre-split state.
 * Reverse the recorded catalogue images so related changes unwind in the opposite order.
 */
export function invertEditForUndo(edit: Edit): Edit {
  if (edit.component) {
    const { install, restore, publish, retainedUnits } = edit.component;
    return { component: { blockId:edit.component.blockId, install: restore, restore: install, publish, retainedUnits } };
  }
  const original = edit.relationship;
  const relationship = original && {
    checkpointEffects: original.checkpointEffects,
    installMembershipChange: original.restorePreviousMembership,
    restorePreviousMembership: original.installMembershipChange,
    establishRelationshipRevision: original.establishRelationshipRevision,
    notifyRelationshipListeners: original.notifyRelationshipListeners,
  };
  if (!edit.text) return { relationship: relationship! };
  const invertSplice = (splice: Splice): Splice => ({
    ...splice,
    removed: splice.inserted,
    inserted: splice.removed,
    removedScalars: splice.insertedScalars,
    insertedScalars: splice.removedScalars,
  });
  const invertBlock = ({ state, splice, splices, properties, headers }: BlockEdit): BlockEdit => ({
    state,
    headers,
    splice: splice && invertSplice(splice),
    ...(splices && { splices: [invertSplice(splices[1]), invertSplice(splices[0])] as const }),
    properties: properties.map((change): PropertyChange => {
      if (change.kind === 'created') {
        return { kind: 'retired', before: change.after };
      }
      if (change.kind === 'retired') {
        return { kind: 'created', after: change.before };
      }
      return { ...change, before: change.after, after: change.before };
    }),
  });
  const reverseImages = <T>(images: readonly { before?: T; after?: T }[]) =>
    [...images].reverse().map(({ before, after }) => ({ before: after, after: before }));
  return {
    relationship,
    text: invertBlock(edit.text),
    participants: edit.participants?.map(invertBlock),
    semantics: edit.semantics && {
      headers: reverseImages(edit.semantics.headers),
      bindings: reverseImages(edit.semantics.bindings),
    },
  };
}
