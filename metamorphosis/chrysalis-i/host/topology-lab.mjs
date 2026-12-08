import { composite, membership, owned, sequence } from '@metamorphosis/chrysalis-i1/topology';
import { newDocument, makeBlock, relation } from '@metamorphosis/chrysalis-i1/application';

const excerpt = 'example/excerpt@1';
const list = 'example/list@1';
const item = 'example/list-item@1';
// Independent provider: this Block uses its own presentation and a single entry role.
export function installLabBlocks(registry, views, authoring = true) {
  registry.install({
    blocks: [
      {
        key: list,
        capabilities: ['document.content', 'example.list'],
        roles: [...membership(), owned('items', 'example.list-item', 'subject')],
        navigation: { ...sequence('items'), verticalTraversal: 'sequential' },
        movableRoles: authoring ? ['items'] : [],
      },
      {
        key: item,
        capabilities: ['example.list-item', 'composition.host'],
        roles: [
          owned('items', 'example.list', 'object'),
          owned('content', 'document.content', 'subject'),
        ],
        navigation: sequence('content'),
        movableRoles: authoring ? ['content'] : [],
      },
      {
        key: excerpt,
        capabilities: ['document.content', 'composition.host'],
        roles: [
          ...membership(),
          { ...owned('content', 'document.content', 'subject'), min: 1, max: 1 },
        ],
        navigation: { enter: (ctx) => ctx.children('content'), step: () => 'delegate' },
      },
    ],
  });
  for (const [key, role, children] of [
    [list, 'list', 'items'],
    [item, 'listitem', 'content'],
  ]) {
    views.register(key, (p) => {
      const group = p.host.ownerDocument.createElement('div');
      group.setAttribute('role', role);
      group.className = 'lab-' + role;
      p.host.append(group);
      p.children(children, group);
    });
  }
  views.register(excerpt, (p) => {
    const quote = document.createElement('blockquote');
    const caption = document.createElement('cite');
    caption.textContent = String(p.settings().source);
    p.host.append(quote);
    quote.append(caption);
    const body = document.createElement('div');
    quote.append(body);
    p.children('content', body);
  });
}
export function laboratory(owner = crypto.randomUUID()) {
  const file = newDocument(owner);
  file.blocks.length = 1;
  file.relations.length = 0;
  const counts = new Map();
  function put(parent, id, type, data = {}, role = 'content') {
    file.blocks.push(makeBlock(id, type, data));
    const group = parent + '/' + role,
      order = counts.get(group) ?? 0;
    counts.set(group, order + 1);
    file.relations.push(relation('owns-' + id, 'owned', role, parent, owner, id, order));
    return id;
  }
  function text(parent, id, value, role) {
    put(parent, id, 'core/text@1', { text: value }, role);
  }
  const sequence = put('doc', 'sequence', composite.container, { label: 'Reading sequence' });
  text(sequence, 'opening', 'At the river mouth');
  const quote = put(sequence, 'quote', excerpt, {
    source: 'Field notebook · independent Excerpt Block',
  });
  text(quote, 'excerpt-text', 'The tide turns at dusk.');
  const tabs = put('doc', 'tabs', composite.tabs, {
    label: 'Field notes',
    labels: ['Passage', 'Grid', 'Margins'],
  });
  text(tabs, 'tab-intro', 'Press Right Arrow at the end to enter the survey grid.');
  const grid = put(tabs, 'grid', composite.grid, { label: 'Survey grid', columns: 2 });
  text(grid, 'north-west', 'Northwest');
  const nested = put(grid, 'north-east', composite.container, { label: 'Eastern bank' });
  text(nested, 'upper', 'Upper bank');
  text(nested, 'lower', 'Lower bank');
  text(grid, 'south-west', 'Southwest');
  text(grid, 'south-east', 'Southeast');
  const margin = put(tabs, 'margins', composite.margin, { label: 'Margin domains' });
  const notes = put(margin, 'notes', composite.container, { label: 'Pencil notes' }, 'left');
  text(notes, 'note-a', 'Low tide');
  text(notes, 'note-b', 'Reeds visible');
  text(margin, 'central-a', 'Main passage', 'center');
  text(margin, 'central-b', 'Continuation', 'center');
  text(margin, 'right-a', 'First gloss', 'right');
  text(margin, 'right-b', 'Second gloss', 'right');
  function listItem(parent, id, value) {
    put(parent, id, item, {}, 'items');
    text(id, id + '-text', value);
    return id;
  }
  text('doc', 'list-before', 'Survey itinerary');
  const itinerary = put('doc', 'itinerary', list);
  const bank = listItem(itinerary, 'bank', 'Riverbank');
  const features = put(bank, 'features', list);
  const reeds = listItem(features, 'reeds', 'Reed bed');
  const samples = put(reeds, 'samples', list);
  listItem(samples, 'stem', 'Stem sample');
  listItem(features, 'silt', 'Silt deposit');
  listItem(itinerary, 'estuary', 'Estuary');
  text('doc', 'list-after', 'End of itinerary');
  const glosses = put(margin, 'gloss-list', list, {}, 'right');
  const gloss = listItem(glosses, 'gloss', 'Marginal observations');
  listItem(put(gloss, 'gloss-details', list), 'shell', 'Shell fragments');
  return file;
}
