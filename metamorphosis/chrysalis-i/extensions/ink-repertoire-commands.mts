/** Prepare edits for the stock Ink composition panel. The native Document writer
 * owns admission, history, and publication of every structural change.
 *
 * Glossary
 * [Assembly](../../ontology/glossary.md#term-assembly) — one staged ownership change.
 * [Block](../../ontology/glossary.md#concept-block) — authored content and its durable identity.
 */
import { argumentsOf } from '../application/commands.mts';
import type { CommandRegistry, CommandState } from '../application/command-contracts.mts';
import type { Assembly, Ref } from '../sdk.ts';
import { types } from './foundation.ts';
import { composite } from './topology.ts';
import { inkBlocks, inkProperties, isInkImageLocator } from './ink-repertoire.mts';

export const inkInsert = 'ink/insert-block@1';
export const inkDelete = 'ink/retire-subtree@1';
export const inkCreateTypes = Object.freeze({
  Text: types.text, Container: composite.container, Page: inkBlocks.page, 'Tab row': inkBlocks.tabRow,
  Tab: inkBlocks.tab, Grid: inkBlocks.grid, 'Grid row': inkBlocks.row, 'Grid cell': inkBlocks.cell,
  Image: inkBlocks.image,
});

type NewBlock = NonNullable<Assembly['create']>[number];
interface Candidate {
  /** New local Blocks in parent-before-child construction order. */
  create: NewBlock[];
  /** Candidate placements in the writer's staged sibling order. */
  place: Assembly['place'][number][];
}
const groups = new Map<string, string>([
  [inkBlocks.tabRow, inkBlocks.tab], [inkBlocks.tab, inkBlocks.page],
  [inkBlocks.grid, inkBlocks.row], [inkBlocks.row, inkBlocks.cell],
]);
const generic = new Set<string>([types.document, composite.container, inkBlocks.page, inkBlocks.cell]);
const specific = new Set<string>([inkBlocks.tab, inkBlocks.row, inkBlocks.cell]);

/** Give the caller the permitted child choices for this parent type. Registry
 * admission still checks both endpoints against the actual current revision. */
export function inkChildrenAllowed(parent: string, child: string) {
  const required = groups.get(parent);
  return required ? child === required : generic.has(parent) && !specific.has(child);
}

/** Append a staged Block after its new siblings. A new Grid starts with one row
 * and two editable cells. Other compound Blocks have the smallest editable seed. */
function seedBlock(candidate: Candidate, type: string, parent: string, index: number, url?: string) {
  const id = crypto.randomUUID();
  const block: NewBlock = type === types.text ? { id, type, text: '' }
    : type === inkBlocks.image && url
      ? { id, type, properties: [{ id: id + '/source', type: inkProperties.image, value: url }] }
      : { id, type };
  candidate.create.push(block);
  candidate.place.push({ child: id, parent, role: 'content', index });
  const child = groups.get(type) ?? (generic.has(type) ? types.text : undefined);
  if (child) {
    seedBlock(candidate, child, id, 0);
    if (type === inkBlocks.row) seedBlock(candidate, child, id, 1);
  }
}

/** Collect descendants before their parents. Retiring the subtree in one assembly
 * lets the writer refuse external relationships or incompatible Standoff ownership
 * before any member changes. */
function collectRetirements(context: CommandState, root: Ref): string[] {
  const retired: string[] = [];
  function walk(block: Ref) {
    for (const child of context.targets(block, 'content')) walk(child);
    retired.push(block.id);
  }
  walk(root);
  return retired;
}

/* <site id="ink.author-owned-composition" contributes="assertion:MasqueStockLifecycle"/> */
export function installInkRepertoireCommands(commands: CommandRegistry) {
  commands.register<{ type: string; url?: string }>({
    key: inkInsert,
    title: 'Insert Ink Block',
    targetKind: 'block',
    contextual: true,
    action: 'structure',
    args: { ...argumentsOf({ type: { enum: Object.values(inkCreateTypes) }, url: { type: 'string' } }),
      required: ['type'] },
    applicable: context => context.movable(context.target, 'content') || 'irrelevant',
    prepare({ type, url }, context) {
      const parent = context.target;
      if (!inkChildrenAllowed(context.type(parent), type)) throw Error('This Block cannot own the selected type');
      if (type === inkBlocks.image && !isInkImageLocator(url)) throw Error('Enter an image URL');
      const candidate: Candidate = { create: [], place: [] };
      seedBlock(candidate, type, parent.id, context.targets(parent, 'content').length, url);
      return { kind: 'assemble', ...candidate, standoff: [] };
    },
  });
  commands.register({
    key: inkDelete,
    title: 'Delete Ink Block',
    targetKind: 'block',
    contextual: true,
    action: 'structure',
    args: argumentsOf(),
    applicable(context) {
      const position = context.parent(context.target);
      return (position && context.movable(position.parent, position.role)) || 'irrelevant';
    },
    prepare(_, context) {
      return { kind: 'assemble', place: [], retire: collectRetirements(context, context.target) };
    },
  });
}
