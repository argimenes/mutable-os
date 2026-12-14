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
import { inkBlocks, inkMarks, inkNoteEdges, inkOwnedRoles, inkProperties, inkVideoId, isInkImageLocator } from './ink-repertoire.mts';

export const inkInsert = 'ink/insert-block@1';
export const inkDelete = 'ink/retire-subtree@1';
export const inkAddNote = 'ink/add-edge-note@1';
export const inkCreateTypes = Object.freeze({
  Text: types.text, Container: composite.container, Page: inkBlocks.page, 'Tab row': inkBlocks.tabRow,
  Tab: inkBlocks.tab, Grid: inkBlocks.grid, 'Grid row': inkBlocks.row, 'Grid cell': inkBlocks.cell,
  Image: inkBlocks.image, Surface: inkBlocks.surface, Video: inkBlocks.video,
  'Resource Information': inkBlocks.resource, Table: inkBlocks.table, 'Table row': inkBlocks.tableRow,
  'Table cell': inkBlocks.tableCell, List: inkBlocks.list, 'List item': inkBlocks.listItem,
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
  [inkBlocks.table, inkBlocks.tableRow], [inkBlocks.tableRow, inkBlocks.tableCell],
  [inkBlocks.list, inkBlocks.listItem], [inkBlocks.listItem, inkBlocks.list],
]);
const generic = new Set<string>([types.document, composite.container, inkBlocks.page, inkBlocks.cell,
  inkBlocks.face, inkBlocks.tableCell, inkBlocks.notes]);
const specific = new Set<string>([inkBlocks.tab, inkBlocks.row, inkBlocks.cell, inkBlocks.tableRow, inkBlocks.tableCell]);

/** Give the caller the permitted child choices for this parent type. Registry
 * admission still checks both endpoints against the actual current revision. */
export function inkChildrenAllowed(parent: string, child: string) {
  const required = groups.get(parent);
  return required ? child === required : generic.has(parent) && !specific.has(child);
}

/** Append a staged Block after its new siblings. A new Grid starts with one row
 * and two editable cells. Other compound Blocks have the smallest editable seed. */
function seedBlock(candidate: Candidate, type: string, placement: { parent: string; index: number; role?: string },
  fields: { locator?: string; face?: string; player?: string } = {}) {
  const id = crypto.randomUUID();
  const descriptor = type === inkBlocks.image && fields.locator ? [inkProperties.image, fields.locator]
    : type === inkBlocks.video && fields.locator ? [inkProperties.video, fields.locator]
      : type === inkBlocks.resource && fields.player ? [inkProperties.playerReference, fields.player] : undefined;
  const block: NewBlock = {
    id, type,
    ...(type === types.text || type === inkBlocks.listItem ? { text: '' } : {}),
    ...(fields.face ? { settings: { face: fields.face } } : {}),
    ...(descriptor ? { properties: [{ id: id + '/value', type: descriptor[0], value: descriptor[1] }] } : {}),
  };
  candidate.create.push(block);
  candidate.place.push({ role: 'content', ...placement, child: id });
  if (type === inkBlocks.surface) {
    seedBlock(candidate, inkBlocks.face, { parent: id, index: 0 }, { face: 'front' });
    seedBlock(candidate, inkBlocks.face, { parent: id, index: 1 }, { face: 'back' });
    return;
  }
  const child = (type === inkBlocks.listItem ? undefined : groups.get(type)) ?? (generic.has(type) ? types.text : undefined);
  if (child) {
    seedBlock(candidate, child, { parent: id, index: 0 });
    if (type === inkBlocks.row || type === inkBlocks.tableRow) seedBlock(candidate, child, { parent: id, index: 1 });
  }
}

/** Collect descendants before their parents. Retiring the subtree in one assembly
 * lets the writer refuse external relationships or incompatible Standoff ownership
 * before any member changes. */
function collectRetirements(context: CommandState, root: Ref): string[] {
  const retired: string[] = [];
  function walk(block: Ref) {
    if (context.type(block) === inkBlocks.notes)
      throw Error('Retirement of note edges is held for architectural review');
    if (context.type(block) === inkBlocks.retainedFragments || context.type(block) === inkBlocks.retainedText)
      throw Error('Ghost Text retirement is held for architectural review');
    for (const role of inkOwnedRoles(context.type(block)))
      for (const child of context.targets(block, role)) walk(child);
    retired.push(block.id);
  }
  walk(root);
  return retired;
}

/** Refuse retirement within a linked note before proposing any structural change.
 * Source points store the top-level note's ID as their value. Only a retirement
 * request inside a note edge reads the live note-anchor headers for this Document.
 * Removing an edge or a containing Page still takes the separate subtree guard. */
function requireUnlinkedNote(context: CommandState) {
  let child = context.target;
  for (let position = context.parent(child); position; position = context.parent(child)) {
    if (context.type(position.parent) === inkBlocks.notes) {
      if (context.standoffHeaders(inkMarks.note).some(header => header.value === child.id))
        throw Error('Linked note retirement is held for architectural review. Unlink its source points first.');
      return;
    }
    child = position.parent;
  }
}

/* <site id="ink.author-owned-composition" contributes="assertion:MasqueStockLifecycle"/> */
export function installInkRepertoireCommands(commands: CommandRegistry) {
  commands.register<{ type: string; url?: string; player?: string }>({
    key: inkInsert,
    title: 'Insert Ink Block',
    targetKind: 'block',
    contextual: true,
    action: 'structure',
    args: { ...argumentsOf({ type: { enum: Object.values(inkCreateTypes) }, url: { type: 'string' }, player: { type: 'string' } }),
      required: ['type'] },
    applicable: context => context.movable(context.target, 'content') || 'irrelevant',
    prepare({ type, url, player }, context) {
      const parent = context.target;
      if (!inkChildrenAllowed(context.type(parent), type)) throw Error('This Block cannot own the selected type');
      if (type === inkBlocks.image && !isInkImageLocator(url)) throw Error('Enter an image URL');
      if (type === inkBlocks.video && !inkVideoId(url)) throw Error('Enter a supported YouTube URL');
      if (type === inkBlocks.resource && (!player || context.type({ owner: parent.owner, id: player }) !== inkBlocks.video))
        throw Error('Choose a player in this Document');
      const candidate: Candidate = { create: [], place: [] };
      seedBlock(candidate, type, { parent: parent.id, index: context.targets(parent, 'content').length },
        { locator: url, player });
      return { kind: 'assemble', ...candidate, standoff: [] };
    },
  });
  commands.register<{ role: string }>({
    key: inkAddNote,
    title: 'Create edge note',
    targetKind: 'block',
    contextual: true,
    action: 'structure',
    args: argumentsOf({ role: { enum: inkNoteEdges } }),
    applicable: context => context.type(context.target) === inkBlocks.page || 'irrelevant',
    prepare({ role }, context) {
      const candidate: Candidate = { create: [], place: [] };
      const [edge] = context.targets(context.target, role);
      if (!edge) seedBlock(candidate, inkBlocks.notes, { parent: context.target.id, role, index: 0 });
      else seedBlock(candidate, types.text, { parent: edge.id, index: context.targets(edge, 'content').length });
      return { kind: 'assemble', ...candidate };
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
      /* <site id="ink.retire-unlinked-note" contributes="assertion:ContextMenuIUnlinkedNoteRetirement"/> */
      requireUnlinkedNote(context);
      return { kind: 'assemble', place: [], retire: collectRetirements(context, context.target) };
    },
  });
  commands.contribute('ink/repertoire', inkDelete, { modalities: ['context-menu'] });
}
