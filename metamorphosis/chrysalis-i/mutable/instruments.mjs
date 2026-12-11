/** LER, Scry and the overview consume occurrence capabilities and a knowledge reader.
 * Each mount returns its own cancellation boundary. UI events request changes through
 * the leased Document. Record administration is a separate application.
 *
 * Glossary
 * [Occurrence](../../ontology/glossary.md#term-occurrence) — source pane owning input and previews.
 * [Text gap](../../ontology/glossary.md#term-text-gap) — scalar position inside a specific Block.
 */
import { lookupRegistry, inputGateway } from '@metamorphosis/chrysalis-i1/application';
import { mountAnnotationMinimap } from '@metamorphosis/chrysalis-i1/instruments/minimap';
import { entityReferenceFromKey, entityReferenceKey } from '@metamorphosis/chrysalis-i1/knowledge/identity';
import { action, el, input, latestQuery, report } from './ui.mjs';
/** Resolve current positions only on expansion/navigation. One enrichment request handles
 * the distinct referenced identifiers. Changes to unrelated knowledge do no work here.
 * @param {HTMLElement} panel @param {import('@metamorphosis/chrysalis-i1/edition').MentionSource} view
 * @param {import('./knowledge-contracts.mts').KnowledgeReader} knowledge @param {AbortSignal} signal */
export function mountLER(panel, view, knowledge, signal) {
  const filter = input('Filter entities'),
    sort = el('select'),
    list = el('div', 'group-list');
  for (const v of ['Frequency', 'Name']) sort.add(new Option(v));
  const resonance = el('input');
  resonance.type = 'checkbox';
  resonance.checked = view.resonance;
  resonance.onchange = () => {
    view.resonance = resonance.checked;
  };
  const label = el('label', '', ' Same-entity Resonance');
  label.prepend(resonance);
  panel.append(filter, sort, label, list);
  const expanded = new Set(),
    owner = Symbol('LER'),
    lookup = latestQuery(signal);
  let names = new Map();
  // Only expanded rows own snippet subscriptions. A pure shift never changes the displayed text.
  let excerpts = new AbortController();
  const groups = view.observe(refresh, signal);
  function refresh() {
    lookup(
      async (s) => {
        const keys = [...groups.keys()];
        const targets = keys.map(entityReferenceFromKey);
        try {
          if (knowledge.resolveReferences) {
            const results = await knowledge.resolveReferences(targets, s);
            return new Map(keys.map((key, index) => [key, results[index]]));
          }
          const legacy = await knowledge.resolve(targets.filter(target => typeof target === 'string'), s);
          return new Map(keys.map((key, index) => {
            const record = legacy.get(targets[index]);
            return [key, { record, status: record ? 'resolved' : 'unavailable' }];
          }));
        } catch {
          s.throwIfAborted();
          // Membership belongs to the occurrence and remains inspectable
          // even when the independent Knowledge provider cannot respond.
          return new Map(keys.map(key => [key, { status: 'unavailable' }]));
        }
      },
      (values) => {
        names = values;
        paint();
      },
    );
  }
  function paint() {
    view.emphasise(owner);
    excerpts.abort();
    excerpts = new AbortController();
    const openBlocks = new Map();
    list.replaceChildren();
    let rows = [...groups].map(([id, props]) => {
      const target = entityReferenceFromKey(id);
      return {
        id, props, target,
        name: names.get(id)?.record?.name ?? (typeof target === 'string' ? target : target.id),
        count: [...props.values()].reduce((n, segments) => n + segments.length, 0),
      };
    });
    rows = rows
      .filter((r) => (r.name + ' ' + r.id).toLowerCase().includes(filter.value.toLowerCase()))
      .sort(
        (a, b) =>
          (sort.value === 'Frequency' ? b.count - a.count : 0) || a.name.localeCompare(b.name),
      );
    for (const r of rows) {
      const group = el('section', 'mention-group'),
        toggle = action(
          r.name + ' · ' + r.count,
          () => {
            expanded.has(r.id) ? expanded.delete(r.id) : expanded.add(r.id);
            paint();
          },
          'group-title',
        );
      group.append(toggle);
      toggle.setAttribute('aria-expanded', expanded.has(r.id));
      group.onpointerenter = () => view.emphasise(owner, r.props.keys());
      group.onpointerleave = () => view.emphasise(owner);
      toggle.onfocus = group.onpointerenter;
      toggle.onblur = group.onpointerleave;
      if (expanded.has(r.id)) {
        const { record, status } = names.get(r.id) ?? {};
        group.append(
          el(
            'small',
            '',
            [
              record?.type,
              record?.description,
              record?.aliases?.join(', '),
              status === 'retired' || record?.deleted ? 'Retired' : '',
            ]
              .filter(Boolean)
              .join(' · ') || (status === 'unqualified' ? 'Historical reference has no Cabinet qualification' : 'Target unavailable'),
          ),
        );
        if (typeof r.target !== 'string') group.append(el('small', '', r.target.cabinet));
        for (const row of view.rows([...r.props.values()].flat())) {
          const mention = action(row.text || 'Mention', () => view.navigate(row.id), 'mention');
          group.append(mention);
          const snippets = openBlocks.get(row.block) ?? new Map();
          snippets.set(row.id, mention);
          openBlocks.set(row.block, snippets);
        }
      }
      list.append(group);
    }
    for (const [block, buttons] of openBlocks)
      view.excerpts(
        block,
        new Set(buttons.keys()),
        (id, text) => {
          const button = buttons.get(id);
          if (button && button.textContent !== text) button.textContent = text;
        },
        excerpts.signal,
      );
  }
  filter.oninput = paint;
  sort.onchange = paint;
  /* <site id="ler.observe-entity" consumes="concept:ObserveKnowledgeCommit" contributes="assertion:KnowledgeObserverEligibility"/> */
  const stop = knowledge.observe((e) => {
    if (e.kind === 'entities' && groups.has(entityReferenceKey(e.target ?? e.id))) refresh();
  }, signal);
  signal.addEventListener(
    'abort',
    () => {
      stop();
      excerpts.abort();
      // The source releases this borrower’s emphasis when its scope expires.
    },
    { once: true },
  );
  refresh();
}
/** Keep a captured occurrence and revision while the query receives input. One native
 * multi-segment Property makes collective linking reversible in one Undo.
 * @param {HTMLElement} panel @param {import('@metamorphosis/chrysalis-i1/edition').PassageSource} view
 * @param {import('./knowledge-contracts.mts').KnowledgeReader} knowledge @param {AbortSignal} signal
 * @param {()=>unknown} dismiss */
export function mountScry(panel, view, knowledge, signal, dismiss) {
  const source = view.capture(signal),
    initial = source.initial,
    query = input('Scry command', initial ? '*' + initial : '*'),
    status = el('small'),
    results = el('div', 'query-results');
  const providers = lookupRegistry();
  providers.register(
    'entities',
    async (q, s) => (await knowledge.search('entities', { term: q }, s)).rows,
  );
  providers.register('passages', async (q) => source.find(q));
  providers.register('actions', async (q) =>
    [
      'Expand to all matching passages',
      'Find entity',
      ...(source.link ? ['Link passages'] : []),
    ].filter((name) => name.toLowerCase().includes(q.toLowerCase())),
  );
  const lookup = providers.session(signal);
  let selected = source.selection ? [source.selection] : [],
    clear = () => {},
    choices = [],
    cursor = 0,
    target;
  function preview() {
    clear();
    clear = source.preview(selected);
    status.textContent = selected.length + ' passage(s)' + (target ? ' · ' + target.name : '');
  }
  function paint() {
    results.replaceChildren();
    choices.forEach((r, i) => {
      const b = action(r.name, () => r.choose(), i === cursor ? 'current' : '');
      results.append(b);
    });
  }
  function search() {
    const v = query.value;
    const key = v.startsWith('@') ? 'entities' : v.startsWith('/') ? 'actions' : 'passages';
    lookup.search(
      key,
      v.replace(/^[*@/]/, ''),
      (data, lifetime) => {
        if (key === 'entities')
          choices = data.map((r) => ({
            name: r.name,
            choose() {
              lifetime.throwIfAborted();
              target = r;
              preview();
            },
          }));
        if (key === 'passages')
          choices = data.map((h) => ({
            hit: h,
            name: source.label(h),
            choose() {
              lifetime.throwIfAborted();
              selected = [h];
              preview();
            },
          }));
        if (key === 'actions')
          choices = data.map((name) => ({
            name,
            choose() {
              lifetime.throwIfAborted();
              if (name === 'Find entity') {
                query.value = '@';
                search();
              } else if (name === 'Link passages') return bind();
              else {
                selected = source.find(initial);
                preview();
              }
            },
          }));
        cursor = 0;
        paint();
      },
      report,
    );
  }
  async function bind() {
    if (!target || !selected.length) throw Error('Select passages and an entity');
    const resolved = target.target && knowledge.resolveReferences
      ? (await knowledge.resolveReferences([target.target], signal))[0]?.record
      : (await knowledge.resolve([target.id], signal)).get(target.id);
    if (!resolved || resolved.deleted) throw Error('Entity is unavailable. Choose another target.');
    if ((target.target || resolved.target) && (!resolved.target ||
        entityReferenceKey(target.target) !== entityReferenceKey(resolved.target) ||
        entityReferenceKey(target.target) === undefined))
      throw Error('The selected Cabinet Knowledge target is unavailable. Choose it again.');
    if (target.cabinet && !target.target) throw Error('The selected target lacks durable qualification.');
    signal.throwIfAborted();
    if (!source.link) throw Error('This source permits passage inspection only');
    source.link(resolved, selected);
    source.restore();
    dismiss();
  }
  panel.append(
    query,
    el('small', '', '* text · @ entity · / actions'),
    results,
    action('Select all matches', () => {
      selected = choices.flatMap((r) => (r.hit ? [r.hit] : []));
      preview();
    }),
    action('Find entity', () => {
      query.value = '@';
      query.focus();
      search();
    }),
    ...(source.link ? [action('Link passages', bind)] : []),
    status,
  );
  query.oninput = search;
  const keys = inputGateway();
  keys.bind('Escape', () => {
    source.restore();
    dismiss();
    return 'consume';
  });
  for (const direction of ['ArrowDown', 'ArrowUp'])
    keys.bind(direction, () => {
      cursor = Math.max(
        0,
        Math.min(choices.length - 1, cursor + (direction === 'ArrowDown' ? 1 : -1)),
      );
      paint();
      results.children[cursor]?.scrollIntoView({ block: 'nearest' });
      return 'consume';
    });
  keys.bind('Enter', () => {
    Promise.resolve()
      .then(() => choices[cursor]?.choose())
      .catch(report);
    return 'consume';
  });
  query.onkeydown = (e) => {
    if (!e.isComposing && keys.route({ gesture: e.key }, source) === 'consume') e.preventDefault();
  };
  /* <site id="scry.observe-record" consumes="concept:ObserveKnowledgeCommit" contributes="assertion:KnowledgeObserverEligibility"/> */
  const stop = knowledge.observe(() => {
    if (query.value.startsWith('@')) search();
  }, signal);
  signal.addEventListener(
    'abort',
    () => {
      stop();
      // Preview reservations belong to the publishing occurrence and expire with its scope.
    },
    { once: true },
  );
  preview();
  search();
  return query;
}
/** Draw one coarse row per mounted Text Block. ResizeObserver supplies sizes. Scroll
 * changes only the viewport indicator; text geometry stays with the native occurrence.
 * @param {HTMLElement} panel @param {import('@metamorphosis/chrysalis-i1/edition').OverviewSource} view
 * @param {AbortSignal} signal */
export function mountMinimap(panel, view, signal) {
  const map = el('div', 'minimap'),
    indicator = el('div', 'viewport-indicator');
  panel.append(map);
  map.append(indicator);
  const rows = new Map();
  for (const [ordinal, id] of view.blocks().entries()) {
    const row = el('button', 'map-row');
    row.type = 'button';
    row.setAttribute('aria-label', 'Go to paragraph ' + (ordinal + 1));
    const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
    svg.setAttribute('preserveAspectRatio', 'none');
    row.append(svg);
    const geometry = view.geometry(id);
    if (geometry) {
      mountAnnotationMinimap(geometry, svg);
      // The publishing geometry port owns the frame and releases it at source expiry.
    }
    rows.set(id, row);
    map.append(row);
    row.onclick = () => view.navigate(id);
  }
  view.observe(
    {
      block(id, height) {
        const row = rows.get(id);
        if (row) row.style.flexGrow = String(Math.max(1, height));
      },
      viewport(top, height) {
        indicator.style.top = 100 * top + '%';
        indicator.style.height = 100 * height + '%';
      },
    },
    signal,
  );
}
