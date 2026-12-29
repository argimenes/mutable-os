/** Review-host controls. Native providers own content, selection and history.
 * Glossary. [Order](../../../ontology/glossary.md#term-order) is local to the
 * parent's content role. [Occurrence](../../../ontology/glossary.md#term-occurrence)
 * lasts until the host releases a view or the graph retires its authority. */
import { createIndependentGraph, createRegistry } from '../../index.ts';
import { createViews } from '../../html.ts';
import { foundationBatch, types } from '../../extensions/foundation.ts';
import { installFoundationViews } from '../../extensions/foundation-html.ts';
import { composite, installTopology } from '../../extensions/topology.ts';
import { installContainerView } from '../../extensions/container-html.ts';

const registry = createRegistry(),
  base = foundationBatch();
registry.install({ ...base, blocks: base.blocks.filter((block) => block.key === types.text) });
installTopology(registry, ['container']);
const views = createViews();
installFoundationViews(views, registry);
installContainerView(views);
const container = (id) => ({ id, type: composite.container, settings: { label: 'Container ' + id } });
const text = (id, text = '') => ({ id, type: types.text, text });
const edge = (from, to) => ({ from, to, role: 'content' });
const composition = createIndependentGraph(registry, {
  root: 'K',
  blocks: [text('C', 'Nested text'), text('A'), container('N'), text('B'), container('K')],
  edges: [edge('K', 'A'), edge('K', 'B'), edge('K', 'N'), edge('N', 'C')],
});
const separate = createIndependentGraph(registry, { root: 'K', blocks: [container('K')], edges: [] });
const graph = composition.borrow(),
  other = separate.borrow();
const node = (id) => document.getElementById(id);
const chosen = node('chosen'),
  destination = node('destination');
const children = (g, parent) => g.targets(parent, 'content');
const isContainer = (ref) => graph.type(ref) === composite.container;
let releaseMain,
  releaseChild,
  serial = 0,
  disposed = false;
const members = new Map(),
  subscriptions = new Map();
// Populate choices when topology changes. Selection visits only the
// existing destination options, without enumerating graph members.
const containers = new Map();
const selected = () => members.get(chosen.value);
const dispatch = (command) => graph.dispatch(command, graph.revision);

function action(id, perform) {
  node(id).onclick = () => {
    node('notice').textContent = '';
    try {
      perform();
    } catch (error) {
      node('notice').textContent = error.message;
    }
  };
}
function updateHistory() {
  node('back').disabled = !graph.canUndo;
  node('next').disabled = !graph.canRedo;
}
function updateActions() {
  const ref = selected(),
    parent = graph.parent(ref)?.parent;
  const peers = parent ? children(graph, parent) : [];
  const index = peers.indexOf(ref);
  node('earlier').disabled = index <= 0;
  node('later').disabled = index < 0 || index === peers.length - 1;
  node('remove').disabled = node('open').disabled = !parent;
  destination.replaceChildren();
  for (const [candidate, position] of containers) {
    if (candidate === parent) continue;
    const range = containers.get(ref);
    if (range && range.first <= position.first && position.first < range.end) continue;
    destination.add(new Option(candidate.id, candidate.id));
  }
  node('move').disabled = !parent || !destination.value;
}

/** Refresh the small review picker only at structural publication. Ordinary
 * typing updates history availability without walking the graph. */
function refreshPicker() {
  const previous = selected();
  members.clear();
  containers.clear();
  chosen.replaceChildren();
  function visit(ref) {
    members.set(ref.id, ref);
    const structural = isContainer(ref);
    chosen.add(new Option((structural ? 'Container ' : 'Text ') + ref.id, ref.id));
    if (!structural) return;
    if (!subscriptions.has(ref))
      subscriptions.set(
        ref,
        graph.subscribeStructure(ref, (event) => {
          if (event.phase !== 'release') refreshPicker();
        }),
      );
    const range = { first: containers.size, end: 0 };
    containers.set(ref, range);
    for (const child of children(graph, ref)) visit(child);
    range.end = containers.size;
  }
  visit(graph.root);
  for (const [ref, stop] of subscriptions) {
    if (members.get(ref.id) !== ref) {
      stop();
      subscriptions.delete(ref);
    }
  }
  chosen.value = previous && members.has(previous.id) ? previous.id : 'K';
  updateActions();
}

function selectMember(id) {
  if (!members.has(id) || chosen.value === id) return;
  chosen.value = id;
  updateActions();
}
function insert(structural) {
  const ref = selected();
  const inside = isContainer(ref);
  const parent = inside ? ref : graph.parent(ref).parent;
  const list = children(graph, parent);
  const id = serial++ === 0 ? 'X' : 'X' + serial;
  dispatch({
    kind: 'insert',
    block: structural ? container(id) : text(id),
    parent,
    index: inside ? list.length : list.indexOf(ref) + 1,
  });
  selectMember(id);
  node('primary')
    .querySelector('[data-block="' + id + '"] .flow')
    ?.focus();
}
function shift(offset) {
  const child = selected(),
    parent = graph.parent(child).parent;
  dispatch({ kind: 'move', child, parent, index: children(graph, parent).indexOf(child) + offset });
}
function closeChild() {
  releaseChild?.();
  releaseChild = undefined;
  node('detail').hidden = true;
}
function toggleMain() {
  if (releaseMain) {
    releaseMain();
    releaseMain = undefined;
  } else releaseMain = views.mountComposition(graph, graph.root, node('primary'));
  node('toggle').textContent = releaseMain ? 'Close view' : 'Reopen';
  node('actions').hidden = !releaseMain;
}

chosen.onchange = updateActions;
for (const event of ['focusin', 'click'])
  node('primary').addEventListener(event, (e) => {
    const block = e.target.closest('[data-block]');
    if (block) selectMember(block.dataset.block);
  });
action('toggle', toggleMain);
action('open', () => {
  closeChild();
  const ref = selected();
  node('detail').hidden = false;
  node('caption').textContent = 'Child ' + ref.id;
  const release = views.mountComposition(graph, ref, node('child'));
  const forget = graph.onClose(ref, closeChild);
  releaseChild = () => {
    forget();
    release();
  };
});
action('close', closeChild);
action('back', () => dispatch({ kind: 'undo' }));
action('next', () => dispatch({ kind: 'redo' }));
action('add', () => insert(false));
action('nest', () => insert(true));
action('earlier', () => shift(-1));
action('later', () => shift(1));
action('move', () => {
  const parent = members.get(destination.value);
  dispatch({ kind: 'move', child: selected(), parent, index: children(graph, parent).length });
});
action('remove', () => {
  const child = selected();
  if (children(graph, child).length) throw Error('Move or remove the children first.');
  const marks = isContainer(child) ? 0 : graph.editor(child).marks().length;
  if (confirm('Remove ' + child.id + ' and its contents (' + marks + ' marks)? Undo restores it.'))
    dispatch({ kind: 'remove', child });
});
action('dispose', () => {
  if (!confirm('Discard the composition and its history?')) return;
  composition.dispose();
  disposed = true;
  members.clear();
  containers.clear();
  subscriptions.clear();
  node('toggle').disabled = node('dispose').disabled = true;
  node('actions').hidden = true;
  node('notice').textContent = 'Disposed. The separate graph remains editable.';
});
action('another', () => {
  const index = children(other, other.root).length;
  other.dispatch(
    { kind: 'insert', parent: other.root, index, block: text(index ? 'T' + index : 'A') },
    other.revision,
  );
  node('control').querySelectorAll('.flow')[index].focus();
});
refreshPicker();
graph.subscribe(updateHistory);
updateHistory();
views.mountComposition(composition.borrow({ readOnly: true }), graph.root, node('observer'), false);
views.mountComposition(other, other.root, node('control'), false);
toggleMain();

// Readbacks are enabled only for the automated journey. No port or writer escapes.
if (location.search === '?observe')
  window.inspectGraph = () => {
    const a = members.get('A');
    return {
      revision: disposed ? null : graph.revision,
      other: other.revision,
      order: disposed ? [] : children(graph, graph.root).map((r) => r.id),
      marks: a ? graph.editor(a).marks() : [],
      owner: graph.root.owner,
    };
  };
window.addEventListener('pagehide', (event) => {
  if (!event.persisted) {
    composition.dispose();
    separate.dispose();
  }
});
