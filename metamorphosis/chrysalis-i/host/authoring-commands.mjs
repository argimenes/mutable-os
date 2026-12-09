/**
 * Contribute structural and annotation commands for the Interaction Laboratory using only
 * the public application API. Preparation reads the captured Block and selection, builds a
 * reversible primitive plan, then returns it to the command registry for admission.
 * Discovery and preparation never install edits themselves.
 *
 * Glossary
 * [Assembly](../../ontology/glossary.md#term-assembly) — candidate create/place/retire operations submitted together.
 * [Split gap](../../ontology/glossary.md#term-split-gap) — Block-local scalar boundary dividing a list item’s text.
 * [Promotion](../../ontology/glossary.md#term-promotion) — outdent a selected run by one list level.
 * [Modality](../../ontology/glossary.md#term-modality) — interaction surface that exposes a command.
 */
import { argumentsOf } from '@metamorphosis/chrysalis-i1/application';
import { composite } from '@metamorphosis/chrysalis-i1/topology';

const listType = 'example/list@1';
const itemType = 'example/list-item@1';
const textType = 'core/text@1';
const createBlockId = () => crypto.randomUUID();
const findSiblingIndex = (refs, ref) => refs.findIndex((r) => r.id === ref.id);
/**
 * @typedef {object} ListSelection
 * @property {import('../sdk.ts').Ref} item Owning list item of the active text.
 * @property {import('../sdk.ts').Ref} list Enclosing list whose items role supplies the sibling sequence.
 * @property {readonly import('../sdk.ts').Ref[]} siblingsInList Complete existing sequence before the command, in reading order.
 * @property {readonly import('../sdk.ts').Ref[]} selectedSiblings Contiguous existing items included in the captured selection, in reading order.
 * @property {number} firstSiblingIndex Zero-based position of the first selected item in siblingsInList.
 */
/**
 * @typedef {object} SublistPlacementCursor
 * @property {string} listBlockId Owner-local ID of the existing or proposed destination list.
 * @property {number} nextMemberIndex Zero-based position of the next planned insertion; the plan builder advances it after each placement.
 */
/** Resolve the active text as the first content child of a list item. With a multi-item
 * invocation, require exactly the contiguous sibling IDs captured from that item;
 * otherwise the command is irrelevant.
 * @returns {ListSelection | undefined} Matching list selection, or undefined outside this command’s domain. */
function findSelectedListSiblings(context, input) {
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
  const siblingsInList = context.targets(list, 'items');
  const firstSiblingIndex = findSiblingIndex(siblingsInList, item);
  const count = input?.items?.length ?? 1;
  const selectedSiblings = siblingsInList.slice(firstSiblingIndex, firstSiblingIndex + count);
  if (
    !count ||
    selectedSiblings.length !== count ||
    input?.items?.some(
      (selectedId, siblingOffset) => selectedId !== selectedSiblings[siblingOffset].id,
    )
  ) {
    return;
  }
  return { item, list, siblingsInList, selectedSiblings, firstSiblingIndex };
}
/** Find the list’s owning role and sibling index. These identify the insertion point for
 * promoting items or leaving the list. */
function locateListInParent(context, list) {
  const position = context.parent(list);
  if (!position) {
    return;
  }
  const { parent, role } = position;
  return { parent, role, siblingIndex: findSiblingIndex(context.targets(parent, role), list) };
}
/** Create a detached structural candidate. Writers validate it after all planned steps have been collected. */
function createAssemblyPlan() {
  return { kind: 'assemble', create: [], place: [], retire: [] };
}
/** Append a proposed Block to this candidate and return its new owner-local ID for later placements. */
function appendPlannedBlock(plan, type, props = {}) {
  const block = { id: createBlockId(), type, ...props };
  plan.create.push(block);
  return block.id;
}
/** Record a child’s intended parent, role and zero-based destination index for atomic admission. */
function appendPlannedPlacement(plan, child, parent, role, siblingIndex) {
  plan.place.push({ child, parent, role, index: siblingIndex });
}
/** Reuse a trailing list beneath the destination item, or append a new list to the
 * candidate plan.
 * @returns {SublistPlacementCursor} Placement cursor immediately after the destination’s existing items. */
function findOrPlanDestinationSublist(context, plan, parent) {
  const content = context.targets(parent, 'content');
  const list = content.at(-1);
  if (list && context.type(list) === listType) {
    return { listBlockId: list.id, nextMemberIndex: context.targets(list, 'items').length };
  }
  const plannedSublistId = appendPlannedBlock(plan, listType);
  appendPlannedPlacement(plan, plannedSublistId, parent.id, 'content', content.length);
  return { listBlockId: plannedSublistId, nextMemberIndex: 0 };
}
/** Prepare a plan to move the selected siblings into the preceding sibling’s trailing list in reading
 * order. Applicability guarantees a preceding item. */
function planIndent(context, selectionGroup) {
  const plan = createAssemblyPlan();
  const destination = findOrPlanDestinationSublist(
    context,
    plan,
    selectionGroup.siblingsInList[selectionGroup.firstSiblingIndex - 1],
  );
  for (const child of selectionGroup.selectedSiblings) {
    appendPlannedPlacement(
      plan,
      child.id,
      destination.listBlockId,
      'items',
      destination.nextMemberIndex,
    );
    destination.nextMemberIndex++;
  }
  return plan;
}
/** Prepare promotion of the selected siblings immediately after its enclosing item. Transfer trailing
 * siblings beneath the last promoted item and retire the emptied inner list where
 * required. */
function planOutdent(context, selectionGroup) {
  const plan = createAssemblyPlan();
  const enclosing = locateListInParent(context, selectionGroup.list).parent;
  const outer = context.parent(enclosing).parent;
  let at = findSiblingIndex(context.targets(outer, 'items'), enclosing) + 1;
  for (const child of selectionGroup.selectedSiblings) {
    appendPlannedPlacement(plan, child.id, outer.id, 'items', at);
    at++;
  }
  // Siblings following the promoted group must still read after that group
  // and before the next outer sibling. Nest them under its last item.
  const tail = selectionGroup.siblingsInList.slice(
    selectionGroup.firstSiblingIndex + selectionGroup.selectedSiblings.length,
  );
  if (tail.length) {
    const destination = findOrPlanDestinationSublist(
      context,
      plan,
      selectionGroup.selectedSiblings.at(-1),
    );
    for (const child of tail) {
      appendPlannedPlacement(
        plan,
        child.id,
        destination.listBlockId,
        'items',
        destination.nextMemberIndex,
      );
      destination.nextMemberIndex++;
    }
  }
  if (selectionGroup.firstSiblingIndex === 0) {
    plan.retire.push(selectionGroup.list.id);
  }
  return plan;
}
/** Prepare the placement and retirements to exit the last leaf item of a movable outer list. Preserve the editable Text Block
 * identity by placing it after the list. */
function planListExit(context, selectionGroup) {
  const plan = createAssemblyPlan();
  const outer = locateListInParent(context, selectionGroup.list);
  appendPlannedPlacement(
    plan,
    context.target.id,
    outer.parent.id,
    outer.role,
    outer.siblingIndex + 1,
  );
  plan.retire.push(selectionGroup.item.id);
  if (selectionGroup.siblingsInList.length === 1) {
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
    selectionGroup.firstSiblingIndex === selectionGroup.siblingsInList.length - 1 &&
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
  const plan = createAssemblyPlan();
  const item = appendPlannedBlock(plan, itemType);
  const text = appendPlannedBlock(plan, textType, {
    text: context.readRange(gap, context.length()),
  });
  appendPlannedPlacement(
    plan,
    item,
    selectionGroup.list.id,
    'items',
    selectionGroup.firstSiblingIndex + 1,
  );
  appendPlannedPlacement(plan, text, item, 'content', 0);
  plan.truncate = { block: context.target.id, at: gap, toNewBlock: text };
  plan.focus = { id: text, gap: 0 };
  return plan;
}
const hasCollapsedSelection = (input) =>
  input?.anchor === input?.head && Number.isSafeInteger(input?.head);
/** Tell command discovery whether splitting this list item can preserve its
 * anchored content. Inspect only the suffix of the selected Block. An empty
 * item that promotes or exits keeps its Text Block and all its local points. */
function canSplitListItem(context, selectionGroup, input) {
  const end = context.length();
  if (!hasCollapsedSelection(input) || input.head < 0 || input.head > end ||
      selectionGroup.selectedSiblings.length !== 1) return 'Choose one caret position in a list item';
  if (end === 0) {
    if (isNestedList(context, selectionGroup)) return canPromote(context, selectionGroup);
    if (canExitList(context, selectionGroup)) return true;
  }
  const cut = input.head;
  const needsAnotherOwner = ({ header, segment }) =>
    header.owner.kind === 'block' && !(segment.anchor.kind === 'point' &&
      segment.anchor.at === cut && segment.anchor.affinity === 'before');
  const suffix = context.queryStandoff({ kind: 'intersect', start: cut, end });
  if (suffix.some(needsAnotherOwner) ||
      context.queryStandoff({ kind: 'at', at: end }).some(needsAnotherOwner)) {
    return 'A Block-owned annotation must stay in its original Block';
  }
  return true;
}
/** Install definitions and descriptive contributions together. Return a reverse-order
 * withdrawal for the installed provider vocabulary and commands. */
export function installAuthoring(commands) {
  const cleanups = [];
  /** Register the plan builder and its argument contract. Fields with a declared default
   * can be omitted by slash/menu consumers. Track withdrawal for provider shutdown. */
  function registerTextCommand({ key, title, action, applicable, prepare, fields = {}, choices }) {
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
    registerTextCommand({
      key,
      title,
      action: 'structure',
      applicable: (context, input) => {
        const selectionGroup = findSelectedListSiblings(context, input);
        return selectionGroup ? allowed(context, selectionGroup, input) : 'irrelevant';
      },
      prepare: (_, context, input) => build(context, findSelectedListSiblings(context, input), input),
    });
    contributeVocabulary(key, ['hierarchy'], ['List editing'], [key.split('/')[1].split('@')[0]]);
  };
  registerListCommand(
    'list/indent@1',
    'Indent items',
    (_, selectionGroup) => selectionGroup.firstSiblingIndex > 0 || 'Requires a preceding sibling',
    planIndent,
  );
  registerListCommand('list/outdent@1', 'Outdent items', canPromote, planOutdent);
  registerListCommand(
    'list/split@1',
    'Split item',
    canSplitListItem,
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
  registerTextCommand({
    key: 'block/grid@1',
    title: 'Insert Grid',
    action: 'structure',
    applicable: (context) => {
      const position = context.parent(context.target);
      return (position && context.movable(position.parent, position.role)) || 'irrelevant';
    },
    /** Create a Grid after the active Block and seed one empty Text Block per column. This
     * authoring UI offers one to eight columns and defaults to two, within the broader schema
     * range for loaded grids. */
    prepare: ({ columns = 2 }, context) => {
      const plan = createAssemblyPlan();
      const position = context.parent(context.target);
      const grid = appendPlannedBlock(plan, composite.grid, { settings: { columns } });
      appendPlannedPlacement(
        plan,
        grid,
        position.parent.id,
        position.role,
        findSiblingIndex(context.targets(position.parent, position.role), context.target) + 1,
      );
      for (let columnIndex = 0; columnIndex < columns; columnIndex++) {
        appendPlannedPlacement(
          plan,
          appendPlannedBlock(plan, textType, { text: '' }),
          grid,
          'content',
          columnIndex,
        );
      }
      return plan;
    },
    fields: { columns: { type: 'integer', minimum: 1, maximum: 8, default: 2 } },
  });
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
        const plan = createAssemblyPlan();
        appendPlannedPlacement(
          plan,
          appendPlannedBlock(plan, textType, { text: '' }),
          context.target.id,
          'content',
          context.targets(context.target, 'content').length,
        );
        return plan;
      },
    }),
  );
  contributeVocabulary('block/append-text@1', ['composition'], ['Structure'], ['append'], ['menu']);
  registerTextCommand({
    key: 'grid/mark-cell@1',
    title: 'Mark cell text',
    action: 'edit',
    applicable: (context) => {
      const parent = context.parent(context.target)?.parent;
      return parent && context.type(parent) === composite.grid
        ? context.length() > 0 || 'Cell is empty'
        : 'irrelevant';
    },
    prepare: (_, context) => ({ kind: 'annotate', type: 'trial/blue@1', start: 0, end: context.length() }),
  });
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
  registerTextCommand({
    key: 'text/delete@1',
    title: 'Delete selected text',
    action: 'edit',
    applicable: (context, input) => selected(context, input) || 'irrelevant',
    prepare: (_, context, input) => ({
      kind: 'replace',
      start: Math.min(input.anchor, input.head),
      end: Math.max(input.anchor, input.head),
      text: '',
    }),
  });
  contributeVocabulary('text/delete@1', ['selection'], ['Text editing'], ['delete']);
  /** Resolve each authored identity once, including coincident points at EOF. A
   * discontinuous Property can contribute several matching segments to the same hit. */
  function findPropertiesAtHit(context, input) {
    if (!Number.isSafeInteger(input?.hit) || input.hit < 0 || input.hit > context.length()) return [];
    const byProperty = new Map();
    for (const { header } of context.queryStandoff({ kind: 'at', at: input.hit })) {
      byProperty.set(header.id, header);
    }
    return [...byProperty.values()];
  }
  registerTextCommand({
    key: 'annotation/retire@1',
    title: 'Remove annotation',
    action: 'edit',
    applicable: (context, input) => findPropertiesAtHit(context, input).length > 0 || 'irrelevant',
    prepare: ({ id }, context, input) => {
      if (!findPropertiesAtHit(context, input).some((property) => property.id === id)) {
        throw Error('Choose an annotation at the invocation point');
      }
      return { kind: 'standoff', command: { kind: 'removeProperty', property: id } };
    },
    fields: { id: { type: 'integer', minimum: 1 } },
    choices: (context, input) =>
      findPropertiesAtHit(context, input).map((property) => ({
        label: property.type + ' #' + property.id,
        args: { id: property.id },
      })),
  });
  contributeVocabulary('annotation/retire@1', ['annotation'], ['Annotations'], ['delete']);
  registerTextCommand({
    key: 'annotation/collect@1',
    title: 'Mark matching passages',
    action: 'edit',
    applicable: (_, input) => input?.ranges?.length > 0 || 'irrelevant',
    prepare: ({ type }, _, input) => ({ kind: 'annotateMany', type, ranges: input.ranges }),
    fields: { type: { enum: ['trial/red@1', 'trial/blue@1'] } },
  });
  contributeVocabulary(
    'annotation/collect@1',
    ['annotation'],
    ['Annotations'],
    ['mark matches'],
    ['tool', 'tool-menu'],
  );
  return () => cleanups.reverse().forEach((off) => off());
}
