/**
 * Derive independently addressable presentation context while building a saved edition.
 * Retrieval borrows no live editor, relationship walker or Document authority.
 *
 * Glossary
 * [Block](../../ontology/glossary.md#concept-block) — one owner-qualified saved entity.
 * [Wire record](../../ontology/glossary.md#term-wire-record) — source of direct authored descriptors.
 * [Placement](../../ontology/glossary.md#term-placement) — occurrence-specific configuration which a reader supplies locally.
 */
import {
  admitBlockProperties,
  resolveBlockProperties,
  selectInheritableBlockProperties,
} from '../index.ts';
import type { BlockPropertyDescriptor, Registry, ResolvedBlockProperty } from '../sdk.ts';
import type { DocumentFile, WireBlock } from './wire.mts';
import { registeredWireBlockProperties } from './block-property-codec.mts';

/** Two distinct inputs to the ordinary resolver for one saved Block. Both come from the
 * descriptor's immutable edition. The owning Block and Property remain in ancestor provenance. */
export interface SavedBlockPropertyContext {
  /** Registered descriptors authored on this Block, in the source array's order. */
  blockProperties: readonly BlockPropertyDescriptor[];
  /** Applicable parent-chain contributions, independent of the child's own direct overrides. */
  inheritedBlockProperties: readonly ResolvedBlockProperty[];
}

/** Resolve each admitted Block once in owned-parent order, including structural ancestors.
 * The profile has already checked that every Block reaches the root exactly once. Save only
 * parent winners eligible to cross a relationship. A later source edition rebuilds the context
 * with its own text and revision before the host switches reader namespaces. */
export function deriveSavedBlockPropertyContexts(registry: Registry, file: DocumentFile) {
  const byId = new Map(file.blocks.map((block) => [block.id, block]));
  const children = new Map<string, string[]>();
  for (const edge of file.relations) {
    if (edge.kind !== 'owned') continue;
    const siblings = children.get(edge.subject);
    if (siblings) siblings.push(edge.object.id);
    else children.set(edge.subject, [edge.object.id]);
  }
  const contexts = new Map<string, SavedBlockPropertyContext>();
  const queue: {
    /** Source Block reached through the saved ownership graph. */
    id: string;
    /** Applicable authored ancestor contributions available at this edge. */
    inherited: readonly ResolvedBlockProperty[];
  }[] = [
    { id: file.root, inherited: [] },
  ];
  for (let index = 0; index < queue.length; index++) {
    const { id, inherited } = queue[index];
    const block = byId.get(id)!;
    const descendants = children.get(id);
    const { context, outgoing } = resolveSavedBlockPropertyContext(registry, {
      owner: file.owner, block, inherited, hasChildren: !!descendants,
    });
    contexts.set(id, context);
    for (const child of descendants ?? []) queue.push({ id: child, inherited: outgoing });
  }
  return contexts;
}

/** Resolve one admitted Block's direct descriptors and its authored contribution to
 * eligible children. This operation has no resource lifetime or ambient defaults
 * from a mounted occurrence. The persistent builder can compare its input first. */
export function resolveSavedBlockPropertyContext(registry: Registry, input: {
  /** File owner qualifying any provenance produced by this Block. */
  owner: string;
  /** Complete saved wire record for the Block being evaluated. */
  block: WireBlock;
  /** Authored winners that its parent may contribute. */
  inherited: readonly ResolvedBlockProperty[];
  /** Whether a caller requires outgoing applied contributions. */
  hasChildren: boolean;
}) {
  const { owner, block, inherited, hasChildren } = input;
  const blockProperties = admitBlockProperties(
    registry, registry.block(block.type).capabilities, 'entity',
    registeredWireBlockProperties(registry, block.properties),
  );
  const context = { blockProperties, inheritedBlockProperties: inherited };
  const outgoing = hasChildren ? selectInheritableBlockProperties(registry, resolveBlockProperties(registry, {
    target: { owner, id: block.id }, blockType: block.type, entity: blockProperties, inherited,
  })) : [];
  return { context, outgoing };
}
