/**
 * Provide independently registered list, item and excerpt Blocks plus the wire Document
 * used in the topology and interaction journeys. The fixture deliberately nests different
 * navigation domains so entry, exit and structural changes exercise normal SDK contracts.
 *
 * Glossary
 * [Laboratory](../../ontology/glossary.md#term-laboratory) — sample wire Document composed of independent providers.
 * [Excerpt](../../ontology/glossary.md#term-excerpt) — one-child citation Block.
 * [Owned role](../../ontology/glossary.md#term-owned-role) — ordered children whose parent is the declaring Block.
 * [Membership](../../ontology/glossary.md#term-ownership-membership) — matching object end accepted by a child.
 */
import {
  composite,
  membership as createContentMembershipRoles,
  owned as createOwnershipRole,
  sequence as createSequenceNavigationPolicy,
} from '@metamorphosis/chrysalis-i1/topology';
import {
  newDocument,
  makeBlock,
  relation as createWireRelation,
} from '@metamorphosis/chrysalis-i1/application';

const excerpt = 'example/excerpt@1';
const list = 'example/list@1';
const item = 'example/list-item@1';
// Independent provider: this Block uses its own presentation and a single entry role.
/** Register bilateral membership constraints and presentation providers. The authoring
 * switch controls the two mutable list roles. */
export function installLabBlocks(registry, views, authoring = true) {
  registry.install({
    blocks: [
      {
        key: list,
        capabilities: ['document.content', 'example.list'],
        roles: [
          ...createContentMembershipRoles(),
          createOwnershipRole('items', 'example.list-item', 'subject'),
        ],
        navigation: { ...createSequenceNavigationPolicy('items'), verticalTraversal: 'sequential' },
        movableRoles: authoring ? ['items'] : [],
      },
      {
        key: item,
        capabilities: ['example.list-item', 'composition.host'],
        roles: [
          createOwnershipRole('items', 'example.list', 'object'),
          createOwnershipRole('content', 'document.content', 'subject'),
        ],
        navigation: createSequenceNavigationPolicy('content'),
        movableRoles: authoring ? ['content'] : [],
      },
      {
        key: excerpt,
        capabilities: ['document.content', 'composition.host'],
        roles: [
          ...createContentMembershipRoles(),
          { ...createOwnershipRole('content', 'document.content', 'subject'), min: 1, max: 1 },
        ],
        navigation: { enter: (ctx) => ctx.children('content'), step: () => 'delegate' },
      },
    ],
  });
  for (const [key, role, children] of [
    [list, 'list', 'items'],
    [item, 'listitem', 'content'],
  ]) {
    views.register(key, (port) => {
      const group = port.host.ownerDocument.createElement('div');
      group.setAttribute('role', role);
      group.className = 'lab-' + role;
      port.host.append(group);
      port.children(children, group);
    });
  }
  views.register(excerpt, (port) => {
    const quote = document.createElement('blockquote');
    const caption = document.createElement('cite');
    caption.textContent = String(port.settings().source);
    port.host.append(quote);
    quote.append(caption);
    const body = document.createElement('div');
    quote.append(body);
    port.children('content', body);
  });
}
/** Construct a fresh file with stable Block IDs under the supplied owner. Each parent/role
 * group gets its own ordered relation sequence. */
export function laboratory(owner = crypto.randomUUID()) {
  const file = newDocument(owner);
  file.blocks.length = 1;
  file.relations.length = 0;
  const nextOrderByRole = new Map();
  /** Append the child and its owned edge together in the fixture. Sibling order is local to
   * the parent/role pair. */
  function appendOwnedBlock(parent, id, type, data = {}, role = 'content') {
    file.blocks.push(makeBlock(id, type, data));
    const group = parent + '/' + role;
    const order = nextOrderByRole.get(group) ?? 0;
    nextOrderByRole.set(group, order + 1);
    file.relations.push(createWireRelation('owns-' + id, 'owned', role, parent, owner, id, order));
    return id;
  }
  function appendTextBlock(parent, id, value, role) {
    appendOwnedBlock(parent, id, 'core/text@1', { text: value }, role);
  }
  const sequence = appendOwnedBlock(file.root, 'sequence', composite.container, {
    label: 'Reading sequence',
  });
  appendTextBlock(sequence, 'opening', 'At the river mouth');
  const quote = appendOwnedBlock(sequence, 'quote', excerpt, {
    source: 'Field notebook · independent Excerpt Block',
  });
  appendTextBlock(quote, 'excerpt-text', 'The tide turns at dusk.');
  const tabs = appendOwnedBlock(file.root, 'tabs', composite.tabs, {
    label: 'Field notes',
    labels: ['Passage', 'Grid', 'Margins'],
  });
  appendTextBlock(tabs, 'tab-intro', 'Press Right Arrow at the end to enter the survey grid.');
  const grid = appendOwnedBlock(tabs, 'grid', composite.grid, { label: 'Survey grid', columns: 2 });
  appendTextBlock(grid, 'north-west', 'Northwest');
  const nested = appendOwnedBlock(grid, 'north-east', composite.container, {
    label: 'Eastern bank',
  });
  appendTextBlock(nested, 'upper', 'Upper bank');
  appendTextBlock(nested, 'lower', 'Lower bank');
  appendTextBlock(grid, 'south-west', 'Southwest');
  appendTextBlock(grid, 'south-east', 'Southeast');
  const margin = appendOwnedBlock(tabs, 'margins', composite.margin, { label: 'Margin domains' });
  const notes = appendOwnedBlock(
    margin,
    'notes',
    composite.container,
    { label: 'Pencil notes' },
    'left',
  );
  appendTextBlock(notes, 'note-a', 'Low tide');
  appendTextBlock(notes, 'note-b', 'Reeds visible');
  appendTextBlock(margin, 'central-a', 'Main passage', 'center');
  appendTextBlock(margin, 'central-b', 'Continuation', 'center');
  appendTextBlock(margin, 'right-a', 'First gloss', 'right');
  appendTextBlock(margin, 'right-b', 'Second gloss', 'right');
  function appendListItem(parent, id, value) {
    appendOwnedBlock(parent, id, item, {}, 'items');
    appendTextBlock(id, id + '-text', value);
    return id;
  }
  appendTextBlock(file.root, 'list-before', 'Survey itinerary');
  const itinerary = appendOwnedBlock(file.root, 'itinerary', list);
  const bank = appendListItem(itinerary, 'bank', 'Riverbank');
  const features = appendOwnedBlock(bank, 'features', list);
  const reeds = appendListItem(features, 'reeds', 'Reed bed');
  const samples = appendOwnedBlock(reeds, 'samples', list);
  appendListItem(samples, 'stem', 'Stem sample');
  appendListItem(features, 'silt', 'Silt deposit');
  appendListItem(itinerary, 'estuary', 'Estuary');
  appendTextBlock(file.root, 'list-after', 'End of itinerary');
  const glosses = appendOwnedBlock(margin, 'gloss-list', list, {}, 'right');
  const gloss = appendListItem(glosses, 'gloss', 'Marginal observations');
  appendListItem(appendOwnedBlock(gloss, 'gloss-details', list), 'shell', 'Shell fragments');
  return file;
}
