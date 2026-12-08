import { argumentsOf } from '@metamorphosis/chrysalis-i1/application';
import { composite } from '@metamorphosis/chrysalis-i1/topology';

const listType = 'example/list@1',
  itemType = 'example/list-item@1',
  textType = 'core/text@1';
const id = () => crypto.randomUUID();
const index = (refs, ref) => refs.findIndex((r) => r.id === ref.id);
function siblings(ctx, input) {
  const item = ctx.parent(ctx.target)?.parent;
  if (!item || ctx.type(item) !== itemType) return;
  if (ctx.targets(item, 'content')[0]?.id !== ctx.target.id) return;
  const list = ctx.parent(item)?.parent;
  if (!list || ctx.type(list) !== listType) return;
  const members = ctx.targets(list, 'items'),
    first = index(members, item);
  const count = input?.items?.length ?? 1;
  const selected = members.slice(first, first + count);
  if (!count || selected.length !== count || input?.items?.some((id, i) => id !== selected[i].id))
    return;
  return { item, list, members, selected, first };
}
function level(ctx, list) {
  const position = ctx.parent(list);
  if (!position) return;
  const { parent, role } = position;
  return { parent, role, at: index(ctx.targets(parent, role), list) };
}
function assembly() {
  return { kind: 'assemble', create: [], place: [], retire: [] };
}
function add(plan, type, props = {}) {
  const block = { id: id(), type, ...props };
  plan.create.push(block);
  return block.id;
}
function place(plan, child, parent, role, index) {
  plan.place.push({ child, parent, role, index });
}
function sublist(ctx, plan, parent) {
  const content = ctx.targets(parent, 'content');
  const list = content.at(-1);
  if (list && ctx.type(list) === listType)
    return { id: list.id, at: ctx.targets(list, 'items').length };
  const nested = add(plan, listType);
  place(plan, nested, parent.id, 'content', content.length);
  return { id: nested, at: 0 };
}
function indent(ctx, group) {
  const plan = assembly(),
    dest = sublist(ctx, plan, group.members[group.first - 1]);
  for (const child of group.selected) place(plan, child.id, dest.id, 'items', dest.at++);
  return plan;
}
function outdent(ctx, group) {
  const plan = assembly(),
    enclosing = level(ctx, group.list).parent;
  const outer = ctx.parent(enclosing).parent;
  let at = index(ctx.targets(outer, 'items'), enclosing) + 1;
  for (const child of group.selected) place(plan, child.id, outer.id, 'items', at++);
  // Siblings following the promoted group must still read after that group
  // and before the next outer sibling. Nest them under its last item.
  const tail = group.members.slice(group.first + group.selected.length);
  if (tail.length) {
    const dest = sublist(ctx, plan, group.selected.at(-1));
    for (const child of tail) place(plan, child.id, dest.id, 'items', dest.at++);
  }
  if (group.first === 0) plan.retire.push(group.list.id);
  return plan;
}
function exit(ctx, group) {
  const plan = assembly(),
    outer = level(ctx, group.list);
  place(plan, ctx.target.id, outer.parent.id, outer.role, outer.at + 1);
  plan.retire.push(group.item.id);
  if (group.members.length === 1) plan.retire.push(group.list.id);
  return plan;
}
function exitAllowed(ctx, group) {
  const outer = level(ctx, group.list);
  return (
    outer &&
    ctx.type(outer.parent) !== itemType &&
    ctx.movable(outer.parent, outer.role) &&
    group.first === group.members.length - 1 &&
    ctx.targets(group.item, 'content').length === 1
  );
}
function nested(ctx, group) {
  return ctx.type(level(ctx, group.list).parent) === itemType;
}
function promotion(ctx, group) {
  const parent = ctx.parent(group.list).parent;
  if (ctx.type(parent) !== itemType) return 'Already at the outer level';
  return (
    ctx.targets(parent, 'content').at(-1)?.id === group.list.id ||
    'Later parent content would change reading order'
  );
}
function split(ctx, group, gap) {
  if (ctx.length() === 0) {
    if (nested(ctx, group)) return outdent(ctx, group);
    if (exitAllowed(ctx, group)) return exit(ctx, group);
  }
  const plan = assembly(),
    item = add(plan, itemType);
  const text = add(plan, textType, { text: ctx.readRange(gap, ctx.length()) });
  place(plan, item, group.list.id, 'items', group.first + 1);
  place(plan, text, item, 'content', 0);
  plan.truncate = { block: ctx.target.id, at: gap };
  plan.focus = { id: text, gap: 0 };
  return plan;
}
const collapsed = (input) => input?.anchor === input?.head && Number.isSafeInteger(input?.head);
export function installAuthoring(commands) {
  const cleanups = [];
  function define(key, title, action, applicable, prepare, fields = {}, choices) {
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
  function expose(key, tags, categories, aliases, modalities = ['menu', 'slash']) {
    cleanups.push(
      commands.contribute('interaction-lab', key, {
        tags,
        categories,
        aliases,
        modalities: key.startsWith('list/') ? [...modalities, 'keyboard'] : modalities,
      }),
    );
  }
  const structural = (key, title, allowed, build) => {
    define(
      key,
      title,
      'structure',
      (ctx, input) => {
        const group = siblings(ctx, input);
        return group ? allowed(ctx, group, input) : 'irrelevant';
      },
      (_, ctx, input) => build(ctx, siblings(ctx, input), input),
    );
    expose(key, ['hierarchy'], ['List editing'], [key.split('/')[1].split('@')[0]]);
  };
  structural(
    'list/indent@1',
    'Indent items',
    (_, g) => g.first > 0 || 'Requires a preceding sibling',
    indent,
  );
  structural('list/outdent@1', 'Outdent items', promotion, outdent);
  structural(
    'list/split@1',
    'Split item',
    (c, g, i) =>
      (collapsed(i) &&
        i.head <= c.length() &&
        i.head >= 0 &&
        g.selected.length === 1 &&
        (c.length() > 0 || !nested(c, g) || promotion(c, g) === true) &&
        !c.intersect(i.head, c.length()).length) ||
      'Choose an unannotated split point',
    (c, g, i) => split(c, g, i.head),
  );
  structural(
    'list/boundary@1',
    'Promote at item start',
    (c, g, i) =>
      (collapsed(i) && i.head === 0 && (promotion(c, g) === true || exitAllowed(c, g))) ||
      'Requires a promotable item start',
    (c, g) => (nested(c, g) ? outdent(c, g) : exit(c, g)),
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
  define(
    'block/grid@1',
    'Insert Grid',
    'structure',
    (ctx) => {
      const pos = ctx.parent(ctx.target);
      return (pos && ctx.movable(pos.parent, pos.role)) || 'irrelevant';
    },
    ({ columns = 2 }, ctx) => {
      const plan = assembly(),
        pos = ctx.parent(ctx.target);
      const grid = add(plan, composite.grid, { settings: { columns } });
      place(
        plan,
        grid,
        pos.parent.id,
        pos.role,
        index(ctx.targets(pos.parent, pos.role), ctx.target) + 1,
      );
      for (let i = 0; i < columns; i++)
        place(plan, add(plan, textType, { text: '' }), grid, 'content', i);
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
      applicable: (ctx) =>
        (ctx.capabilities(ctx.target).includes('composition.host') &&
          ctx.movable(ctx.target, 'content')) ||
        'irrelevant',
      prepare: (_, ctx) => {
        const plan = assembly();
        place(
          plan,
          add(plan, textType, { text: '' }),
          ctx.target.id,
          'content',
          ctx.targets(ctx.target, 'content').length,
        );
        return plan;
      },
    }),
  );
  expose('block/append-text@1', ['composition'], ['Structure'], ['append'], ['menu']);
  define(
    'grid/mark-cell@1',
    'Mark cell text',
    'edit',
    (ctx) => {
      const parent = ctx.parent(ctx.target)?.parent;
      return parent && ctx.type(parent) === composite.grid
        ? ctx.length() > 0 || 'Cell is empty'
        : 'irrelevant';
    },
    (_, ctx) => ({ kind: 'annotate', type: 'trial/blue@1', start: 0, end: ctx.length() }),
  );
  expose('grid/mark-cell@1', ['annotation'], ['Grid'], ['mark cell'], ['menu']);
  expose('core/save@1', ['persistence'], ['Persistence'], ['save'], ['menu']);
  expose('core/undo@1', ['history'], ['History'], ['undo'], ['menu']);
  expose('core/redo@1', ['history'], ['History'], ['redo'], ['menu']);
  expose('block/grid@1', ['composition'], ['Structure'], ['grid']);
  const selected = (ctx, i) =>
    i &&
    i.anchor !== i.head &&
    Math.min(i.anchor, i.head) >= 0 &&
    Math.max(i.anchor, i.head) <= ctx.length();
  define(
    'text/delete@1',
    'Delete selected text',
    'edit',
    (c, i) => selected(c, i) || 'irrelevant',
    (_, c, i) => ({
      kind: 'replace',
      start: Math.min(i.anchor, i.head),
      end: Math.max(i.anchor, i.head),
      text: '',
    }),
  );
  expose('text/delete@1', ['selection'], ['Text editing'], ['delete']);
  const hitMarks = (c, i) =>
    Number.isSafeInteger(i?.hit) && i.hit < c.length() ? c.intersect(i.hit, i.hit + 1) : [];
  define(
    'annotation/retire@1',
    'Remove annotation',
    'edit',
    (c, i) => hitMarks(c, i).length > 0 || 'irrelevant',
    ({ id }, c, i) => {
      if (!hitMarks(c, i).some((m) => m.id === id))
        throw Error('Choose an annotation at the invocation point');
      return { kind: 'remove', id };
    },
    { id: { type: 'integer', minimum: 1 } },
    (c, i) =>
      hitMarks(c, i).map((m) => ({
        label: m.type + ' #' + m.id,
        args: { id: m.id },
      })),
  );
  expose('annotation/retire@1', ['annotation'], ['Annotations'], ['delete']);
  define(
    'annotation/collect@1',
    'Mark matching passages',
    'edit',
    (_, i) => i?.ranges?.length > 0 || 'irrelevant',
    ({ type }, _, i) => ({ kind: 'annotateMany', type, ranges: i.ranges }),
    { type: { enum: ['trial/red@1', 'trial/blue@1'] } },
  );
  expose(
    'annotation/collect@1',
    ['annotation'],
    ['Annotations'],
    ['mark matches'],
    ['tool', 'tool-menu'],
  );
  return () => cleanups.reverse().forEach((off) => off());
}
