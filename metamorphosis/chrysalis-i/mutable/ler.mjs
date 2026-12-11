/** LER owns grouping presentation and its temporary semantic interactions.
 * The edition owns mention membership, selection, emphasis and Document writes.
 *
 * Glossary
 * [Segment](../../ontology/glossary.md#term-segment) — addressed local mention extent.
 * [Occurrence](../../ontology/glossary.md#term-occurrence) — publisher of selection and input privileges.
 */
import { entityReferenceFromKey, entityReferenceKey, isCabinetKnowledgeTarget } from '@metamorphosis/chrysalis-i1/knowledge/identity';
import { action, el, input, latestQuery, report } from './ui.mjs';
import { armSemanticBrush, linkCapturedSelection } from './semantic-authoring.mjs';

const diagnostics = {
  resolved: 'Resolved', unresolved: 'Unresolved reference', missing: 'Unresolved reference',
  unqualified: 'Historical reference has no Cabinet qualification', ambiguous: 'Ambiguous reference',
  unavailable: 'Target unavailable', retired: 'Retired Entity',
};

export const lerStylesheet = Object.freeze({
  id: 'instruments/ler@1', scope: 'component',
  rules: `
    .mention-tools, .mention-heading { display:flex; align-items:center; gap:.35rem; }
    .mention-tools input { flex:1; min-width:0; }
    .mention-heading .group-title { flex:1; min-width:0; overflow-wrap:anywhere; }
    .mention-actions { display:flex; flex-shrink:0; gap:.1rem; }
    .mention-actions button { text-align:center; min-width:1.7rem; padding:.2rem; }
    .mention-actions button[aria-pressed="true"] { background:var(--focus); color:var(--paper); }
    .mention-diagnostic { display:block; padding:.15rem .35rem; opacity:.8; overflow-wrap:anywhere; }
    .brush-status:not(:empty) { padding:.4rem; border-left:2px solid var(--focus); }
  `,
});

/** Show local groups and borrow only the capabilities installed in this LER.
 * Selection availability updates only existing controls. Typing never triggers
 * Knowledge resolution unless the author's actual mention membership changes. */
export function mountLER(panel, view, knowledge, signal, options = {}) {
  const { passages, inspect, authoringLifetime, knowledgeLifetime } = options;
  const filter = input('Filter entities');
  const sort = el('select');
  sort.setAttribute('aria-label', 'Sort local mentions');
  for (const label of ['Frequency', 'Name']) sort.add(new Option(label));
  const tools = el('div', 'mention-tools');
  tools.append(filter, sort);
  const resonance = el('input');
  resonance.type = 'checkbox';
  resonance.checked = view.resonance;
  resonance.onchange = () => { view.resonance = resonance.checked; };
  const label = el('label', '', ' Same-entity Resonance');
  label.prepend(resonance);
  const brushStatus = el('p', 'brush-status');
  brushStatus.setAttribute('role', 'status');
  const list = el('div', 'group-list');
  list.setAttribute('aria-label', 'Local mentions in this Document');
  panel.append(tools, label, brushStatus, list);

  let expanded;
  let names = new Map();
  let brush;
  let canLink = false;
  let linkButtons = [];
  let brushButtons = new Map();
  let excerpts = new AbortController();
  const owner = Symbol('LER emphasis');
  const lookup = latestQuery(signal);
  const groups = view.observe(refresh, signal);

  /** Resolve membership keys independently of the occurrence. Paint the local
   * inventory even if the provider is unavailable or returns no record. */
  /* <site id="ler.resolve-local-membership" contributes="assertion:MentionMembershipIndependence"/> */
  function refresh() {
    lookup(async scope => {
      const keys = [...groups.keys()];
      const targets = keys.map(entityReferenceFromKey);
      try {
        if (knowledgeLifetime?.aborted) throw Error('Knowledge retired');
        if (knowledge.resolveReferences) {
          const results = await knowledge.resolveReferences(targets, scope);
          return new Map(keys.map((key, index) => [key, results[index]]));
        }
        const legacy = await knowledge.resolve(targets.filter(target => typeof target === 'string'), scope);
        return new Map(keys.map((key, index) => {
          const record = legacy.get(targets[index]);
          return [key, { record, status: record ? 'resolved' : 'unavailable' }];
        }));
      } catch {
        scope.throwIfAborted();
        return new Map(keys.map(key => [key, { status: 'unavailable' }]));
      }
    }, values => {
      names = values;
      paint();
    });
  }

  function actionLifetime() {
    const applicable = authoringLifetime?.();
    return applicable ? AbortSignal.any([signal, applicable]) : signal;
  }

  /** Display brush state in both the persistent message and the selected row.
   * Focus transfers leave the borrowed frame armed for its original source. */
  function showBrushState() {
    brushStatus.textContent = brush ? 'Painting references to ' + brush.name + ' · Enter to apply · Esc to finish' : '';
    for (const [key, button] of brushButtons) button.setAttribute('aria-pressed', String(brush?.key === key));
  }
  function toggleBrush(key, record) {
    if (brush?.key === key) { brush.close(); return; }
    brush?.close();
    const lifetime = actionLifetime();
    const captured = passages.capture(lifetime);
    if (!captured.link) return;
    const current = { key, name: record.name, close: undefined };
    current.close = armSemanticBrush(passages, knowledge, record, lifetime, () => {
      if (brush === current) { brush = undefined; showBrushState(); }
    }, report);
    brush = current;
    showBrushState();
    captured.restore();
  }
  function iconButton(symbol, accessibleName, handler) {
    const button = action(symbol, handler);
    button.title = accessibleName;
    button.setAttribute('aria-label', accessibleName);
    return button;
  }

  function paint() {
    const focused = list.contains(document.activeElement) ? document.activeElement : undefined;
    const groupKey = focused?.closest('.mention-group')?.dataset.reference;
    view.emphasise(owner);
    excerpts.abort();
    excerpts = new AbortController();
    linkButtons = [];
    brushButtons = new Map();
    const openBlocks = new Map();
    const fragment = document.createDocumentFragment();
    let replacement;
    const query = filter.value.toLowerCase();
    const rows = [...groups].map(([key, props]) => {
      const target = entityReferenceFromKey(key);
      const { record, status } = names.get(key) ?? {};
      return { key, props, target, record, status,
        name: record?.name ?? (typeof target === 'string' ? target : target.id),
        count: [...props.values()].reduce((n, segments) => n + segments.length, 0) };
    }).filter(row => (row.name + ' ' + row.key).toLowerCase().includes(query))
      .sort((a, b) => (sort.value === 'Frequency' ? b.count - a.count : 0) || a.name.localeCompare(b.name));

    for (const row of rows) {
      const { key, props, target, record, status, name, count } = row;
      const group = el('section', 'mention-group');
      group.dataset.reference = key;
      const heading = el('div', 'mention-heading');
      const toggle = action(name + ' · ' + count, () => {
        expanded = expanded === key ? undefined : key;
        paint();
      }, 'group-title');
      toggle.setAttribute('aria-expanded', String(expanded === key));
      heading.append(toggle);
      const actions = el('div', 'mention-actions');
      const qualified = isCabinetKnowledgeTarget(target, 'entities');
      const linkable = qualified && status === 'resolved' && !record?.deleted &&
        entityReferenceKey(record?.target) === key;
      if (passages?.observeSelection && qualified) {
        const link = iconButton('🔗︎', 'Link selection to ' + name, () => {
          const lifetime = actionLifetime();
          return linkCapturedSelection(knowledge, passages.capture(lifetime), record, lifetime, false);
        });
        link.disabled = !canLink || !linkable;
        if (linkable) linkButtons.push(link);
        actions.append(link);
        if (passages.borrowInput) {
          const paint = iconButton('🖌︎', 'Semantic Brush for ' + name, () => toggleBrush(key, record));
          paint.disabled = !linkable && brush?.key !== key;
          brushButtons.set(key, paint);
          actions.append(paint);
        }
      }
      if (inspect && qualified)
        actions.append(iconButton('⌕', 'Inspect ' + name + ' in CARDex', () => inspect(target)));
      heading.append(actions);
      group.append(heading, el('small', 'mention-diagnostic', diagnostics[status] ?? 'Resolving reference'));
      const emphasise = () => { if (!signal.aborted) view.emphasise(owner, props.keys()); };
      const clear = () => { if (!signal.aborted) view.emphasise(owner); };
      group.onpointerenter = emphasise;
      group.onpointerleave = clear;
      group.onfocusin = emphasise;
      group.onfocusout = event => { if (!group.contains(event.relatedTarget)) clear(); };
      if (expanded === key) {
        const description = [record?.type, record?.description, record?.aliases?.join(', ')].filter(Boolean).join(' · ');
        if (description) group.append(el('small', 'mention-diagnostic', description));
        group.append(el('small', 'mention-diagnostic', qualified ? target.id + ' · ' + target.cabinet : String(target)));
        for (const mention of view.rows([...props.values()].flat())) {
          const button = action(mention.text || 'Mention', () => view.navigate(mention.id), 'mention');
          group.append(button);
          const snippets = openBlocks.get(mention.block) ?? new Map();
          snippets.set(mention.id, button);
          openBlocks.set(mention.block, snippets);
        }
      }
      if (groupKey === key)
        replacement = [...group.querySelectorAll('button')].find(button =>
          button.getAttribute('aria-label') === focused.getAttribute('aria-label') && button.className === focused.className) ?? toggle;
      fragment.append(group);
    }
    list.replaceChildren(fragment);
    if (replacement && !replacement.disabled) replacement.focus({ preventScroll: true });
    showBrushState();
    for (const [block, buttons] of openBlocks)
      view.excerpts(block, new Set(buttons.keys()), (id, text) => {
        const button = buttons.get(id);
        if (button && button.textContent !== text) button.textContent = text;
      }, excerpts.signal);
  }

  passages?.observeSelection?.(ready => {
    canLink = ready;
    for (const button of linkButtons) button.disabled = !ready;
  }, signal);
  filter.oninput = paint;
  sort.onchange = paint;
  /* <site id="ler.observe-entity" consumes="concept:ObserveKnowledgeCommit" contributes="assertion:KnowledgeObserverEligibility"/> */
  const stop = knowledge.observe(event => {
    if (event.kind === 'entities' && groups.has(entityReferenceKey(event.target ?? event.id))) refresh();
  }, signal);
  knowledgeLifetime?.addEventListener('abort', refresh, { signal, once: true });
  signal.addEventListener('abort', () => {
    stop();
    excerpts.abort();
    brush?.close();
  }, { once: true });
  refresh();
}
