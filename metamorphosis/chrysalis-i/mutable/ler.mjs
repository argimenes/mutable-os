/** LER owns grouping presentation and its temporary semantic interactions.
 * The edition owns mention membership, selection, emphasis and Document writes.
 *
 * Glossary
 * [Segment](../../ontology/glossary.md#term-segment) — addressed local mention extent.
 * [Occurrence](../../ontology/glossary.md#term-occurrence) — publisher of selection and input privileges.
 */
import { entityReferenceFromKey, entityReferenceKey, isCabinetKnowledgeTarget } from '@metamorphosis/chrysalis-i1/knowledge/identity';
import { action, el, input, mountKnowledgeAvailability, report } from './ui.mjs';
import { mountReferenceInterpretations } from './reference-interpretation-ui.mjs';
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
  const refreshAvailability = mountKnowledgeAvailability(panel, knowledge, signal);

  // The mounted list owns one row per live reference key. Resolved records and
  // excerpt registrations survive changes to that group's mention membership.
  const rows = new Map();
  const pending = new Map();
  let expanded;
  let brush;
  let canLink = false;
  let scheduled = false;
  const owner = Symbol('LER emphasis');
  const groups = view.observe(updateMembership, signal);
  const historical = mountReferenceInterpretations(panel, view, knowledge, signal, {
    ...options,
    changed(lexicals) {
      for (const lexical of lexicals) {
        const row = rows.get(entityReferenceKey(lexical));
        if (row) {
          applyResolution(row, row.lookup);
          if (expanded === row.key) historical.addPropertyEvidence(row.evidence, row.properties);
          positionRow(row);
        }
      }
    },
  });

  /** Apply a publisher's bounded set of dirty membership keys. A new key is
   * resolved once. Existing rows update their own count and expanded excerpts. */
  /* <site id="ler.resolve-local-membership" contributes="assertion:MentionMembershipIndependence assertion:IncrementalMentionPresentation"/> */
  function updateMembership(keys) {
    for (const key of keys) {
      const properties = groups.get(key);
      const previous = rows.get(key);
      if (!properties) {
        if (previous) {
          closeExcerpts(previous);
          previous.group.remove();
          rows.delete(key);
          pending.delete(previous);
          if (expanded === key) expanded = undefined;
        }
        continue;
      }
      const row = previous ?? createRow(key);
      row.properties = properties;
      row.count = [...properties.values()].reduce((total, segments) => total + segments.length, 0);
      updateTitle(row);
      if (typeof row.target === 'string' && previous) applyResolution(row, row.lookup);
      if (expanded === key) refreshExcerpts(row);
      positionRow(row);
      if (!previous) queueResolution(row);
    }
  }

  /** Batch unresolved keys arriving in the same turn. Per-row identity and the
   * requested version reject a late response after removal or invalidation. */
  function queueResolution(row) {
    pending.set(row, ++row.request);
    if (scheduled) return;
    scheduled = true;
    queueMicrotask(resolvePendingRows);
  }
  async function resolvePendingRows() {
    scheduled = false;
    const batch = [...pending];
    pending.clear();
    if (signal.aborted || !batch.length) return;
    const targets = batch.map(([row]) => row.target);
    let results;
    try {
      if (knowledgeLifetime?.aborted) throw Error('Knowledge retired');
      if (knowledge.resolveReferences) results = await knowledge.resolveReferences(targets, signal);
      else {
        const legacy = await knowledge.resolve(targets.filter(target => typeof target === 'string'), signal);
        results = targets.map(target => {
          const record = legacy.get(target);
          return { record, status: record ? 'resolved' : 'unavailable' };
        });
      }
    } catch {
      results = targets.map(() => ({ status: 'unavailable' }));
    }
    if (signal.aborted) return;
    for (const [index, [row, request]] of batch.entries()) {
      if (rows.get(row.key) !== row || row.request !== request) continue;
      applyResolution(row, results[index]);
      positionRow(row);
    }
  }

  function actionLifetime() {
    const applicable = authoringLifetime?.();
    return applicable ? AbortSignal.any([signal, applicable]) : signal;
  }

  /** Display brush state in both the persistent message and the selected row.
   * Focus transfers leave the borrowed frame armed for its original source. */
  function showBrushState() {
    brushStatus.textContent = brush ? 'Painting references to ' + brush.name + ' · Enter to apply · Esc to finish' : '';
    for (const row of rows.values()) {
      row.brush?.setAttribute('aria-pressed', String(brush?.key === row.key));
      if (row.brush) row.brush.disabled = !row.linkable && brush?.key !== row.key;
    }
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

  /** Connect one durable mounted row to its live membership. Controls capture
   * the row, so later requests always use its last qualified record. */
  function createRow(key) {
    const target = entityReferenceFromKey(key);
    const group = el('section', 'mention-group');
    group.dataset.reference = key;
    const heading = el('div', 'mention-heading');
    const row = { key, target, group, name: typeof target === 'string' ? target : target.id,
      count: 0, request: 0, linkable: false, properties: undefined, record: undefined };
    row.toggle = action('', () => {
      const previous = rows.get(expanded);
      if (previous) closeExcerpts(previous);
      expanded = previous === row ? undefined : key;
      if (expanded) refreshExcerpts(row);
    }, 'group-title');
    row.toggle.setAttribute('aria-expanded', 'false');
    heading.append(row.toggle);
    const actions = el('div', 'mention-actions');
    if (passages?.observeSelection && isCabinetKnowledgeTarget(target, 'entities')) {
      row.link = iconButton('🔗︎', 'Link selection to ' + row.name, () => {
        const lifetime = actionLifetime();
        return linkCapturedSelection(knowledge, passages.capture(lifetime), row.record, lifetime, false);
      });
      row.link.disabled = true;
      actions.append(row.link);
      if (passages.borrowInput) {
        row.brush = iconButton('🖌︎', 'Semantic Brush for ' + row.name, () => toggleBrush(key, row.record));
        row.brush.disabled = true;
        row.brush.setAttribute('aria-pressed', 'false');
        actions.append(row.brush);
      }
    }
    if (inspect) {
      row.inspect = iconButton('⌕', 'Inspect ' + row.name + ' in CARDex', () => {
        const destination = row.record?.target ?? row.target;
        if (isCabinetKnowledgeTarget(destination, 'entities')) return inspect(destination);
      });
      row.inspect.hidden = !isCabinetKnowledgeTarget(target, 'entities');
      actions.append(row.inspect);
    }
    heading.append(actions);
    row.diagnostic = el('small', 'mention-diagnostic', 'Resolving reference');
    row.detail = el('div');
    row.description = el('small', 'mention-diagnostic');
    row.identifier = el('small', 'mention-diagnostic', typeof target === 'string' ? target : target.id + ' · ' + target.cabinet);
    row.snippets = el('div');
    row.evidence = el('div');
    row.detail.append(row.description, row.identifier, row.snippets, row.evidence);
    row.detail.hidden = true;
    // Subscription state is confined to this expanded row. Sets may change
    // while a Block subscription is active, so membership retains its observer.
    row.blocks = new Map();
    group.append(heading, row.diagnostic, row.detail);
    const emphasise = () => { if (!signal.aborted) view.emphasise(owner, row.properties.keys()); };
    const clear = () => { if (!signal.aborted) view.emphasise(owner); };
    group.onpointerenter = emphasise;
    group.onpointerleave = clear;
    group.onfocusin = emphasise;
    group.onfocusout = event => { if (!group.contains(event.relatedTarget)) clear(); };
    rows.set(key, row);
    return row;
  }

  function updateTitle(row) {
    const text = row.name + ' · ' + row.count;
    if (row.toggle.textContent !== text) row.toggle.textContent = text;
  }

  function applyResolution(row, result = {}) {
    row.lookup = result;
    const interpretation = typeof row.target === 'string' ? historical.summarise(row.properties) : undefined;
    const { record, status } = interpretation ?? result;
    row.record = record;
    row.name = record?.name ?? (typeof row.target === 'string' ? row.target : row.target.id);
    row.linkable = status === 'resolved' && !record?.deleted && entityReferenceKey(record?.target) === row.key;
    updateTitle(row);
    row.diagnostic.textContent = diagnostics[status] ?? 'Resolving reference';
    row.description.textContent = [record?.type, record?.description, record?.aliases?.join(', ')].filter(Boolean).join(' · ');
    row.description.hidden = !row.description.textContent;
    for (const [button, name] of [
      [row.link, 'Link selection to ' + row.name], [row.brush, 'Semantic Brush for ' + row.name],
      [row.inspect, 'Inspect ' + row.name + ' in CARDex'],
    ]) if (button) {
      button.title = name;
      button.setAttribute('aria-label', name);
    }
    if (row.link) row.link.disabled = !canLink || !row.linkable;
    if (row.brush) row.brush.disabled = !row.linkable && brush?.key !== row.key;
    if (row.inspect && typeof row.target === 'string')
      row.inspect.hidden = !isCabinetKnowledgeTarget(record?.target, 'entities');
  }

  /** Keep an expanded row's Segment buttons and one subscription per Block.
   * Only a newly represented Block starts listening. Removed Blocks release. */
  function refreshExcerpts(row) {
    row.toggle.setAttribute('aria-expanded', 'true');
    row.detail.hidden = false;
    if (typeof row.target === 'string') historical.addPropertyEvidence(row.evidence, row.properties);
    const mentions = view.rows([...row.properties.values()].flat());
    const existing = new Map();
    for (const entry of row.blocks.values()) {
      for (const [id, button] of entry.buttons) existing.set(id, button);
      entry.buttons.clear();
      entry.ids.clear();
    }
    let next = row.snippets.firstChild;
    for (const mention of mentions) {
      let entry = row.blocks.get(mention.block);
      if (!entry) {
        entry = { ids: new Set(), buttons: new Map(), lifetime: new AbortController() };
        const { ids, buttons, lifetime } = entry;
        row.blocks.set(mention.block, entry);
        view.excerpts(mention.block, ids, (id, text) => {
          const button = buttons.get(id);
          if (button && button.textContent !== text) button.textContent = text;
        }, lifetime.signal);
      }
      const button = existing.get(mention.id) ??
        action(mention.text || 'Mention', () => view.navigate(mention.id), 'mention');
      existing.delete(mention.id);
      entry.ids.add(mention.id);
      entry.buttons.set(mention.id, button);
      if (button !== next) row.snippets.insertBefore(button, next);
      next = button.nextSibling;
    }
    for (const button of existing.values()) button.remove();
    for (const [block, entry] of row.blocks) if (!entry.ids.size) {
      entry.lifetime.abort();
      row.blocks.delete(block);
    }
  }

  function closeExcerpts(row) {
    row.toggle.setAttribute('aria-expanded', 'false');
    row.detail.hidden = true;
    for (const entry of row.blocks.values()) entry.lifetime.abort();
    row.blocks.clear();
    row.snippets.replaceChildren();
  }

  const fromNode = node => rows.get(node.dataset.reference);
  const compare = (left, right) => (sort.value === 'Frequency' ? right.count - left.count : 0) ||
    left.name.localeCompare(right.name) || left.key.localeCompare(right.key);

  /** Move only the affected row if its neighbours no longer bracket it.
   * Binary search uses the live ordered DOM, excluding this row while moving. */
  function positionRow(row) {
    const { group } = row;
    group.hidden = !(row.name + ' ' + row.key).toLowerCase().includes(filter.value.toLowerCase());
    if (group.parentNode === list &&
      (!group.previousElementSibling || compare(fromNode(group.previousElementSibling), row) <= 0) &&
      (!group.nextElementSibling || compare(row, fromNode(group.nextElementSibling)) <= 0)) return;
    const focused = group.contains(document.activeElement) ? document.activeElement : undefined;
    group.remove();
    let low = 0, high = list.children.length;
    while (low < high) {
      const mid = low + Math.floor((high - low) / 2);
      if (compare(fromNode(list.children[mid]), row) < 0) low = mid + 1;
      else high = mid;
    }
    list.insertBefore(group, list.children.item(low));
    focused?.focus({ preventScroll: true });
  }

  passages?.observeSelection?.(ready => {
    canLink = ready;
    for (const row of rows.values()) if (row.linkable && row.link) row.link.disabled = !ready;
  }, signal);
  filter.oninput = () => {
    const query = filter.value.toLowerCase();
    for (const row of rows.values()) row.group.hidden = !(row.name + ' ' + row.key).toLowerCase().includes(query);
  };
  sort.onchange = () => {
    const focused = list.contains(document.activeElement) ? document.activeElement : undefined;
    for (const row of [...rows.values()].sort(compare)) list.append(row.group);
    focused?.focus({ preventScroll: true });
  };
  /* <site id="ler.observe-entity" consumes="concept:ObserveKnowledgeCommit" contributes="assertion:KnowledgeObserverEligibility"/> */
  const stop = knowledge.observe(event => {
    const row = rows.get(entityReferenceKey(event.target ?? event.id));
    if (event.kind === 'entities' && row) queueResolution(row);
  }, signal);
  knowledgeLifetime?.addEventListener('abort', () => {
    for (const row of rows.values()) queueResolution(row);
  }, { signal, once: true });
  signal.addEventListener('abort', () => {
    stop();
    for (const row of rows.values()) closeExcerpts(row);
    brush?.close();
  }, { once: true });
  updateMembership(groups.keys());
  if ([...rows.values()].some(row => typeof row.target === 'string')) {
    historical.refresh();
    if (knowledge.historicalReferences && view.savedReferenceSource?.())
      panel.append(action('Refresh historical evidence', () => { historical.refresh(); return refreshAvailability?.(); }));
  }
}
