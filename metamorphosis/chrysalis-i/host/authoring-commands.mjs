/**
 * Contribute structural and annotation commands for the Interaction Laboratory using only
 * the public application API. Preparation reads the captured Block and selection, builds a
 * reversible primitive plan, then returns it to the command registry for admission.
 * Discovery and preparation never install edits themselves.
 *
 * Glossary
 * Assembly — candidate create/place/retire operations submitted together.
 * Split gap — Block-local scalar boundary dividing a list item’s text.
 * Promotion — outdent a selected run by one list level.
 * Modality — interaction surface that exposes a command.
 */
import { argumentsOf } from '@metamorphosis/chrysalis-i1/application';
import { composite } from '@metamorphosis/chrysalis-i1/topology';

const listType = 'example/list@1';
const itemType = 'example/list-item@1';
const textType = 'core/text@1';
const id = () => crypto.randomUUID();
const indexOfBlock = (refs, ref) => refs.findIndex((r) => r.id === ref.id);
/** Resolve the active text as the first content child of a list item. With a multi-item
 * invocation, require exactly the contiguous sibling IDs captured from that item;
 * otherwise the command is irrelevant. */
function selectedListSiblings(context, input) {
  const item = context.parent(context.target)?.parent;
  if (!item || context.type(item) !== itemType) {
    return;
  }
  if (context.targets(item, 'content')[0]?.id !== context.target.id) {
    return;
  }
  const list = context.parent(item)?.parent;
  if (!list || context.type(list) !== listType) {
    return;
  }
  const members = context.targets(list, 'items');
  const first = indexOfBlock(members, item);
  const count = input?.items?.length ?? 1;
  const selected = members.slice(first, first + count);
  if (
    !count ||
    selected.length !== count ||
    input?.items?.some((id, input) => id !== selected[input].id)
  ) {
    return;
  }
  return { item, list, members, selected: selected, first };
}
/** Find the list’s owning role and sibling index. These identify the insertion point for
 * promoting items or leaving the list. */
function locateListInParent(context, list) {
  const position = context.parent(list);
  if (!position) {
    return;
  }
  const { parent, role } = position;
  return { parent, role, at: indexOfBlock(context.targets(parent, role), list) };
}
function emptyAssembly() {
  return { kind: 'assemble', create: [], place: [], retire: [] };
}
function planBlock(plan, type, props = {}) {
  const block = { id: id(), type, ...props };
  plan.create.push(block);
  return block.id;
}
function planPlacement(plan, child, parent, role, siblingIndex) {
  plan.place.push({ child, parent, role, index: siblingIndex });
}
/** Reuse a trailing list beneath the destination item, or append a new list to the
 * candidate plan. Return the placement cursor after its existing members. */
function destinationSublist(context, plan, parent) {
  const content = context.targets(parent, 'content');
  const list = content.at(-1);
  if (list && context.type(list) === listType) {
    return { id: list.id, at: context.targets(list, 'items').length };
  }
  const isNestedList = planBlock(plan, listType);
  planPlacement(plan, isNestedList, parent.id, 'content', content.length);
  return { id: isNestedList, at: 0 };
}
/** Move the selected sibling run into the preceding sibling’s trailing list in reading
 * order. Applicability guarantees a preceding item. */
function planIndent(context, selectionGroup) {
  const plan = emptyAssembly();
  const destination = destinationSublist(
    context,
    plan,
    selectionGroup.members[selectionGroup.first - 1],
  );
  for (const child of selectionGroup.selected) {
    planPlacement(plan, child.id, destination.id, 'items', destination.at);
    destination.at++;
  }
  return plan;
}
/** Promote the selected run immediately after its enclosing item. Transfer trailing
 * siblings beneath the last promoted item and retire the emptied inner list where
 * required. */
function planOutdent(context, selectionGroup) {
  const plan = emptyAssembly();
  const enclosing = locateListInParent(context, selectionGroup.list).parent;
  const outer = context.parent(enclosing).parent;
  let at = indexOfBlock(context.targets(outer, 'items'), enclosing) + 1;
  for (const child of selectionGroup.selected) {
    planPlacement(plan, child.id, outer.id, 'items', at);
    at++;
  }
  // Siblings following the promoted group must still read after that group
  // and before the next outer sibling. Nest them under its last item.
  const tail = selectionGroup.members.slice(selectionGroup.first + selectionGroup.selected.length);
  if (tail.length) {
    const destination = destinationSublist(context, plan, selectionGroup.selected.at(-1));
    for (const child of tail) {
      planPlacement(plan, child.id, destination.id, 'items', destination.at);
      destination.at++;
    }
  }
  if (selectionGroup.first === 0) {
    plan.retire.push(selectionGroup.list.id);
  }
  return plan;
}
/** Unwrap the last leaf item of a movable outer list. Preserve the editable Text Block
 * identity by placing it after the list. */
function planListExit(context, selectionGroup) {
  const plan = emptyAssembly();
  const outer = locateListInParent(context, selectionGroup.list);
  planPlacement(plan, context.target.id, outer.parent.id, outer.role, outer.at + 1);
  plan.retire.push(selectionGroup.item.id);
  if (selectionGroup.members.length === 1) {
    plan.retire.push(selectionGroup.list.id);
  }
  return plan;
}
/** Unwrapping preserves reading order only for a final simple item in a movable outer role.
 * Leave nested lists to the promotion path. */
function canExitList(context, selectionGroup) {
  const outer = locateListInParent(context, selectionGroup.list);
  return (
    outer &&
    context.type(outer.parent) !== itemType &&
    context.movable(outer.parent, outer.role) &&
    selectionGroup.first === selectionGroup.members.length - 1 &&
    context.targets(selectionGroup.item, 'content').length === 1
  );
}
function isNestedList(context, selectionGroup) {
  return context.type(locateListInParent(context, selectionGroup.list).parent) === itemType;
}
/** Protect reading order on promotion. A nested list can be promoted only when the parent
 * has no content following it. */
function canPromote(context, selectionGroup) {
  const parent = context.parent(selectionGroup.list).parent;
  if (context.type(parent) !== itemType) {
    return 'Already at the outer level';
  }
  return (
    context.targets(parent, 'content').at(-1)?.id === selectionGroup.list.id ||
    'Later parent content would change reading order'
  );
}
/** At an admitted scalar gap, move the suffix into a new sibling item and truncate the
 * original in one assembly. Empty items instead promote or exit when allowed. */
function planSplit(context, selectionGroup, gap) {
  if (context.length() === 0) {
    if (isNestedList(context, selectionGroup)) {
      return planOutdent(context, selectionGroup);
    }
    if (canExitList(context, selectionGroup)) {
      return planListExit(context, selectionGroup);
    }
  }
  const plan = emptyAssembly();
  const item = planBlock(plan, itemType);
  const text = planBlock(plan, textType, { text: context.readRange(gap, context.length()) });
  planPlacement(plan, item, selectionGroup.list.id, 'items', selectionGroup.first + 1);
  planPlacement(plan, text, item, 'content', 0);
  plan.truncate = { block: context.target.id, at: gap };
  plan.focus = { id: text, gap: 0 };
  return plan;
}
const hasCollapsedSelection = (input) =>
  input?.anchor === input?.head && Number.isSafeInteger(input?.head);
/** Install definitions and descriptive contributions together. Return a reverse-order
 * withdrawal for the installed provider vocabulary and commands. */
export function installAuthoring(commands) {
  const cleanups = [];
  /** Register the plan builder and its argument contract. Fields with a declared default
   * can be omitted by slash/menu consumers. Track withdrawal for provider shutdown. */
  function registerCommand(key, title, action, applicable, prepare, fields = {}, choices) {
    cleanups.push(
      commands.register({
        key,
        title,
        action,
        targetKind: 'standoff.text',
        contextual: true,
        applicable,
        prepare,
        choices,
        args: {
          ...argumentsOf(fields),
          required: Object.keys(fields).filter((name) => fields[name].default === undefined),
        },
      }),
    );
  }
  function contributeVocabulary(key, tags, categories, aliases, modalities = ['menu', 'slash']) {
    cleanups.push(
      commands.contribute('interaction-lab', key, {
        tags,
        categories,
        aliases,
        modalities: key.startsWith('list/') ? [...modalities, 'keyboard'] : modalities,
      }),
    );
  }
  /** Run discovery and plan building against a freshly resolved contiguous sibling run. Command
   * descriptors also receive list-specific keyboard exposure. */
  const registerListCommand = (key, title, allowed, build) => {
    registerCommand(
      key,
      title,
      'structure',
      (context, input) => {
        const selectionGroup = selectedListSiblings(context, input);
        return selectionGroup ? allowed(context, selectionGroup, input) : 'irrelevant';
      },
      (_, context, input) => build(context, selectedListSiblings(context, input), input),
    );
    contributeVocabulary(key, ['hierarchy'], ['List editing'], [key.split('/')[1].split('@')[0]]);
  };
  registerListCommand(
    'list/indent@1',
    'Indent items',
    (_, selectionGroup) => selectionGroup.first > 0 || 'Requires a preceding sibling',
    planIndent,
  );
  registerListCommand('list/outdent@1', 'Outdent items', canPromote, planOutdent);
  registerListCommand(
    'list/split@1',
    'Split item',
    (context, selectionGroup, input) =>
      (hasCollapsedSelection(input) &&
        input.head <= context.length() &&
        input.head >= 0 &&
        selectionGroup.selected.length === 1 &&
        (context.length() > 0 ||
          !isNestedList(context, selectionGroup) ||
          canPromote(context, selectionGroup) === true) &&
        !context.intersect(input.head, context.length()).length) ||
      'Choose an unannotated split point',
    (context, selectionGroup, input) => planSplit(context, selectionGroup, input.head),
  );
  registerListCommand(
    'list/boundary@1',
    'Promote at item start',
    (context, selectionGroup, input) =>
      (hasCollapsedSelection(input) &&
        input.head === 0 &&
        (canPromote(context, selectionGroup) === true || canExitList(context, selectionGroup))) ||
      'Requires a promotable item start',
    (context, selectionGroup) =>
      isNestedList(context, selectionGroup)
        ? planOutdent(context, selectionGroup)
        : planListExit(context, selectionGroup),
  );
  cleanups.push(
    commands.contribute('outliner', 'list/indent@1', {
      aliases: ['nest'],
      tags: ['structure'],
      relations: [{ kind: 'antonym', key: 'list/outdent@1' }],
    }),
  );
  cleanups.push(
    commands.contribute('outliner', 'list/outdent@1', {
      aliases: ['promote'],
      relations: [{ kind: 'antonym', key: 'list/indent@1' }],
    }),
  );
  registerCommand(
    'block/grid@1',
    'Insert Grid',
    'structure',
    (context) => {
      const position = context.parent(context.target);
      return (position && context.movable(position.parent, position.role)) || 'irrelevant';
    },
    /** Create a Grid after the active Block and seed one empty Text Block per column. This
     * authoring UI offers one to eight columns and defaults to two, within the broader schema
     * range for loaded grids. */
    ({ columns = 2 }, context) => {
      const plan = emptyAssembly();
      const position = context.parent(context.target);
      const grid = planBlock(plan, composite.grid, { settings: { columns } });
      planPlacement(
        plan,
        grid,
        position.parent.id,
        position.role,
        indexOfBlock(context.targets(position.parent, position.role), context.target) + 1,
      );
      for (let columnIndex = 0; columnIndex < columns; columnIndex++) {
        planPlacement(plan, planBlock(plan, textType, { text: '' }), grid, 'content', columnIndex);
      }
      return plan;
    },
    { columns: { type: 'integer', minimum: 1, maximum: 8, default: 2 } },
  );
  cleanups.push(
    commands.register({
      key: 'block/append-text@1',
      title: 'Append Text Block',
      args: argumentsOf(),
      action: 'structure',
      targetKind: 'block',
      contextual: true,
      applicable: (context) =>
        (context.capabilities(context.target).includes('composition.host') &&
          context.movable(context.target, 'content')) ||
        'irrelevant',
      prepare: (_, context) => {
        const plan = emptyAssembly();
        planPlacement(
          plan,
          planBlock(plan, textType, { text: '' }),
          context.target.id,
          'content',
          context.targets(context.target, 'content').length,
        );
        return plan;
      },
    }),
  );
  contributeVocabulary('block/append-text@1', ['composition'], ['Structure'], ['append'], ['menu']);
  registerCommand(
    'grid/mark-cell@1',
    'Mark cell text',
    'edit',
    (context) => {
      const parent = context.parent(context.target)?.parent;
      return parent && context.type(parent) === composite.grid
        ? context.length() > 0 || 'Cell is empty'
        : 'irrelevant';
    },
    (_, context) => ({ kind: 'annotate', type: 'trial/blue@1', start: 0, end: context.length() }),
  );
  contributeVocabulary('grid/mark-cell@1', ['annotation'], ['Grid'], ['mark cell'], ['menu']);
  contributeVocabulary('core/save@1', ['persistence'], ['Persistence'], ['save'], ['menu']);
  contributeVocabulary('core/undo@1', ['history'], ['History'], ['undo'], ['menu']);
  contributeVocabulary('core/redo@1', ['history'], ['History'], ['redo'], ['menu']);
  contributeVocabulary('block/grid@1', ['composition'], ['Structure'], ['grid']);
  const selected = (context, input) =>
    input &&
    input.anchor !== input.head &&
    Math.min(input.anchor, input.head) >= 0 &&
    Math.max(input.anchor, input.head) <= context.length();
  registerCommand(
    'text/delete@1',
    'Delete selected text',
    'edit',
    (context, input) => selected(context, input) || 'irrelevant',
    (_, context, input) => ({
      kind: 'replace',
      start: Math.min(input.anchor, input.head),
      end: Math.max(input.anchor, input.head),
      text: '',
    }),
  );
  contributeVocabulary('text/delete@1', ['selection'], ['Text editing'], ['delete']);
  const marksAtHit = (context, input) =>
    Number.isSafeInteger(input?.hit) && input.hit < context.length()
      ? context.intersect(input.hit, input.hit + 1)
      : [];
  registerCommand(
    'annotation/retire@1',
    'Remove annotation',
    'edit',
    (context, input) => marksAtHit(context, input).length > 0 || 'irrelevant',
    ({ id }, context, input) => {
      if (!marksAtHit(context, input).some((m) => m.id === id)) {
        throw Error('Choose an annotation at the invocation point');
      }
      return { kind: 'remove', id };
    },
    { id: { type: 'integer', minimum: 1 } },
    (context, input) =>
      marksAtHit(context, input).map((m) => ({
        label: m.type + ' #' + m.id,
        args: { id: m.id },
      })),
  );
  contributeVocabulary('annotation/retire@1', ['annotation'], ['Annotations'], ['delete']);
  registerCommand(
    'annotation/collect@1',
    'Mark matching passages',
    'edit',
    (_, input) => input?.ranges?.length > 0 || 'irrelevant',
    ({ type }, _, input) => ({ kind: 'annotateMany', type, ranges: input.ranges }),
    { type: { enum: ['trial/red@1', 'trial/blue@1'] } },
  );
  contributeVocabulary(
    'annotation/collect@1',
    ['annotation'],
    ['Annotations'],
    ['mark matches'],
    ['tool', 'tool-menu'],
  );
  return () => cleanups.reverse().forEach((off) => off());
}
