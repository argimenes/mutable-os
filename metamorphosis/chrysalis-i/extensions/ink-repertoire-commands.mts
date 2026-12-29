/** Prepare edits for the stock Ink composition panel. The native Document writer
 * owns admission, history, and publication of every structural change.
 *
 * Glossary
 * [Assembly](../../ontology/glossary.md#term-assembly) — one staged ownership change.
 * [Block](../../ontology/glossary.md#concept-block) — authored content and its durable identity.
 */
import { withLocalIntent } from '../core/local-references.ts';
import { argumentsOf } from '../application/commands.mts';
import type { CommandRegistry, CommandState } from '../application/command-contracts.mts';
import type { Assembly, Ref } from '../sdk.ts';
import { types } from './foundation.ts';
import { composite } from './topology.ts';
import { inkBlocks, inkNoteEdges, inkOwnedRoles, inkProperties, inkVideoId, isInkImageLocator } from './ink-repertoire.mts';

export const inkInsert = 'ink/insert-block@1';
export const inkDelete = 'ink/retire-subtree@1';
export const inkComposeGrid = 'ink/compose-grid@1';
export const inkComposeTabs = 'ink/compose-tabs@1';
/** Maximum authored rows, columns or tabs per interactive composition. Bounds submitted work. */
export const inkComposerLimit = 8;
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

/** Stage an empty Ink Block and its placement without default descendants. The
 * composer supplies all children and the Document admits the plan atomically. */
function stageInkComposerBlock(plan: Candidate, type: string, parent: string, index: number) {
  const block = { id: crypto.randomUUID(), type };
  plan.create.push(block);
  plan.place.push({ parent, child: block.id, role: 'content', index });
  return block;
}

/** Prepare native Grid and Tab assemblies limited to the addressed container. */
/* <site id="ink.prepare-contextual-composers" contributes="assertion:ContextualDraftIndependence"/> */
function installInkComposers(commands: CommandRegistry) {
  const dimension = { type: 'integer', minimum: 1, maximum: inkComposerLimit };
  const target = (context: CommandState, type: string) =>
    (context.movable(context.target, 'content') && inkChildrenAllowed(context.type(context.target), type)) || 'irrelevant';
  commands.register<{ rows: number; columns: number }>({
    key: inkComposeGrid, title: 'Insert Ink Grid', targetKind: 'block', contextual: true, action: 'structure',
    args: { ...argumentsOf({ rows: dimension, columns: dimension }), required: ['rows', 'columns'] },
    applicable: context => target(context, inkBlocks.grid),
    prepare({ rows, columns }, context) {
      if (target(context, inkBlocks.grid) !== true) throw Error('This Block cannot own an Ink Grid');
      const plan: Candidate = { create: [], place: [] };
      const grid = stageInkComposerBlock(plan, inkBlocks.grid, context.target.id, context.targets(context.target, 'content').length);
      for (let row = 0; row < rows; row++) {
        const group = stageInkComposerBlock(plan, inkBlocks.row, grid.id, row);
        for (let column = 0; column < columns; column++) seedBlock(plan, inkBlocks.cell, { parent: group.id, index: column });
      }
      return { kind: 'assemble', ...plan };
    },
  });
  commands.register<{ labels: string[] }>({
    key: inkComposeTabs, title: 'Insert labelled Ink Tabs', targetKind: 'block', contextual: true, action: 'structure',
    args: { ...argumentsOf({ labels: { type: 'array', minItems: 1, maxItems: inkComposerLimit,
      items: { type: 'string', minLength: 1, maxLength: 120 } } }), required: ['labels'] },
    applicable: context => target(context, inkBlocks.tabRow),
    prepare({ labels }, context) {
      if (target(context, inkBlocks.tabRow) !== true) throw Error('This Block cannot own an Ink Tab Row');
      const plan: Candidate = { create: [], place: [] };
      const row = stageInkComposerBlock(plan, inkBlocks.tabRow, context.target.id, context.targets(context.target, 'content').length);
      const names: Record<string, string> = {};
      labels.forEach((label, index) => {
        if (!label.trim()) throw Error('Enter a label for each Tab');
        const tab = stageInkComposerBlock(plan, inkBlocks.tab, row.id, index);
        names[tab.id] = label.trim();
        seedBlock(plan, inkBlocks.page, { parent: tab.id, index: 0 });
      });
      plan.create[0] = { ...row, properties: [{ id: row.id + '/labels', type: inkProperties.tabRow,
        value: { names, initial: Object.keys(names)[0] } }] };
      return { kind: 'assemble', ...plan, standoff: [] };
    },
  });
}

/* <site id="ink.author-owned-composition" contributes="assertion:MasqueStockLifecycle"/> */
// An independently installed container can opt into just the ordinary
// Text insertion path. Rich Ink groups keep their existing restrictions.
export function installInkRepertoireCommands(commands: CommandRegistry, textParents: readonly string[] = []) {
  installInkComposers(commands);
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
      const parentType = context.type(parent);
      if (!inkChildrenAllowed(parentType, type) && !(type === types.text && textParents.includes(parentType)))
        throw Error('This Block cannot own the selected type');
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
      // The current Assembly cannot unlink a surviving source point and retire its
      // target together. Do not expose retirement of note content through this command.
      let parent = context.parent(context.target);
      while (parent) {
        if (context.type(parent.parent) === inkBlocks.notes)
          throw Error('Retirement of note content is held for architectural review');
        parent = context.parent(parent.parent);
      }
      const retire=collectRetirements(context,context.target);
      const position=context.parent(context.target)!;
      // The stock root needs one content member. Only deletion of its sole
      // ordinary text child earns a new, independently identified empty one.
      if(position.role==='content' && context.type(position.parent)===types.document &&
          context.type(context.target)===types.text && context.targets(position.parent,'content').length===1){
        const id=crypto.randomUUID();
        return withLocalIntent({kind:'assemble' as const,retire,
          create:[{id,type:types.text,text:''}],
          place:[{child:id,parent:position.parent.id,role:'content',index:0}]},{kind:'source'});
      }
      return withLocalIntent({kind:'assemble' as const,place:[],retire},{kind:'source'});
    },
  });
  commands.contribute('ink', inkDelete, { modalities: ['context-menu'] });
}
