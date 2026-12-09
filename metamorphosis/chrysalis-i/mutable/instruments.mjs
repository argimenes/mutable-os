/** LER, Scry and the overview consume occurrence capabilities and a knowledge reader.
 * Each mount returns its own cancellation boundary. UI events request changes through
 * the leased Document. Record administration is a separate application.
 *
 * Glossary
 * [Occurrence](../../ontology/glossary.md#term-occurrence) — source pane owning input and previews.
 * [Text gap](../../ontology/glossary.md#term-text-gap) — scalar position inside a specific Block.
 */
import {
  captureInvocation,
  lookupRegistry,
  inputGateway,
} from '@metamorphosis/chrysalis-i1/application';
import { mountAnnotationMinimap } from '@metamorphosis/chrysalis-i1/instruments/minimap';
import { action, el, input, latestQuery, report } from './ui.mjs';
import { observeMentions, entityTypes } from './mentions.mjs';
import { editionProperties } from '../media/vocabulary.mjs';
/** Resolve current positions only on expansion/navigation. One enrichment request handles
 * the distinct referenced identifiers. Changes to unrelated knowledge do no work here. */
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
  let snippetReleases = [];
  const index = observeMentions(view, refresh);
  function refresh() {
    lookup(
      (s) => knowledge.resolve(index.groups.keys(), s),
      (values) => {
        names = values;
        paint();
      },
    );
  }
  function paint() {
    view.ink.request(owner);
    for (const release of snippetReleases) release();
    snippetReleases = [];
    const openBlocks = new Map();
    list.replaceChildren();
    let rows = [...index.groups].map(([id, props]) => ({
      id,
      props,
      name: names.get(id)?.name ?? id,
      count: [...props.values()].reduce((n, s) => n + s.length, 0),
    }));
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
      group.onpointerenter = () => view.ink.request(owner, r.props.keys());
      group.onpointerleave = () => view.ink.request(owner);
      toggle.onfocus = group.onpointerenter;
      toggle.onblur = group.onpointerleave;
      if (expanded.has(r.id)) {
        const record = names.get(r.id);
        group.append(
          el(
            'small',
            '',
            [
              record?.type,
              record?.description,
              record?.aliases?.join(', '),
              record?.deleted ? 'Deleted in this session' : '',
            ]
              .filter(Boolean)
              .join(' · ') || 'Unresolved or untyped in this fixture',
          ),
        );
        const hits = [...r.props.values()]
          .flat()
          .map((id) => view.lease.semantics.segment(id))
          .filter(Boolean);
        hits.sort(
          (a, b) =>
            view.order.get(a.segment.block) - view.order.get(b.segment.block) ||
            (a.segment.anchor.start ?? a.segment.anchor.at) -
              (b.segment.anchor.start ?? b.segment.anchor.at),
        );
        for (const hit of hits) {
          const { segment } = hit,
            s = view.surfaces.get(segment.block);
          if (!s) continue;
          const a = segment.anchor;
          const label = a.kind === 'range' ? s.editor.readRange(a.start, a.end) : 'Point';
          const mention = action(
            label || 'Mention',
            () => {
              const h = view.lease.semantics.segment(segment.id);
              if (h) view.navigate(h.segment.block, h.segment.anchor, h.header.id);
            },
            'mention',
          );
          group.append(mention);
          const snippets = openBlocks.get(s) ?? new Map();
          snippets.set(segment.id, mention);
          openBlocks.set(s, snippets);
        }
      }
      list.append(group);
    }
    for (const [surface, buttons] of openBlocks)
      snippetReleases.push(
        surface.editor.subscribe((delta) => {
          const splice = delta.splice;
          if (!splice) return;
          const affected = new Set(
            delta.properties.flatMap((change) => (change.after ? [change.after.segment] : [])),
          );
          for (const hit of view.lease.semantics.query(surface.editor.target.id, {
            kind: 'at',
            at: splice.at,
          }))
            affected.add(hit.segment.id);
          if (splice.insertedScalars)
            for (const mark of surface.editor.intersect(
              splice.at,
              splice.at + splice.insertedScalars,
            ))
              affected.add(mark.segment);
          for (const id of affected) {
            const button = buttons.get(id);
            if (!button) continue;
            const anchor = view.lease.semantics.segment(id)?.segment.anchor;
            if (anchor?.kind === 'range') {
              const text = surface.editor.readRange(anchor.start, anchor.end);
              if (button.textContent !== text) button.textContent = text;
            }
          }
        }),
      );
  }
  filter.oninput = paint;
  sort.onchange = paint;
  const stop = knowledge.observe((e) => {
    if (e.kind === 'entities' && index.groups.has(e.id)) refresh();
  });
  signal.addEventListener(
    'abort',
    () => {
      stop();
      index.close();
      for (const release of snippetReleases) release();
      view.ink.request(owner);
    },
    { once: true },
  );
  refresh();
}
/** Literal source search returns half-open scalar boundaries; DOM offsets never enter a command. */
export function findPassages(surfaces, term) {
  if (!term) return [];
  const hits = [];
  for (const [block, s] of surfaces) {
    const text = s.editor.read();
    let from = 0;
    while (true) {
      const at = text.indexOf(term, from);
      if (at < 0) break;
      const end = at + term.length;
      hits.push({ block, start: s.editor.scalarAt(at), end: s.editor.scalarAt(end) });
      from = end;
    }
  }
  return hits;
}
/** Keep a captured occurrence and revision while the query receives input. One native
 * multi-segment Property makes collective linking reversible in one Undo. */
export function mountScry(panel, view, knowledge, signal, dismiss) {
  const source = view.activeSurface ?? view.surfaces.values().next().value;
  if (!source) throw Error('Select a text passage');
  const captured = source.selection() ?? { anchor: 0, head: 0 },
    invocation = captureInvocation(view.lease, source.editor.target, captured, signal),
    rev = invocation.expected.revision;
  let restoredRevision = rev;
  const start = Math.min(captured.anchor, captured.head),
    end = Math.max(captured.anchor, captured.head);
  const initial = source.editor.readRange(start, end),
    query = input('Scry command', initial ? '*' + initial : '*'),
    status = el('small'),
    results = el('div', 'query-results');
  const providers = lookupRegistry();
  providers.register(
    'entities',
    async (q, s) => (await knowledge.search('entities', { term: q }, s)).rows,
  );
  providers.register('passages', async (q) => findPassages(view.surfaces, q));
  providers.register('actions', async (q) =>
    ['Expand to all matching passages', 'Find entity', 'Link passages'].filter((name) =>
      name.toLowerCase().includes(q.toLowerCase()),
    ),
  );
  const lookup = providers.session(signal);
  let selected = start < end ? [{ block: source.editor.target.id, start, end }] : [],
    previews = [],
    choices = [],
    cursor = 0,
    target;
  const clear = () => {
    for (const release of previews) release();
    previews = [];
  };
  function preview() {
    clear();
    const blocks = new Map();
    for (const hit of selected) {
      const ranges = blocks.get(hit.block) ?? [];
      ranges.push(hit);
      blocks.set(hit.block, ranges);
    }
    for (const [id, ranges] of blocks) previews.push(view.surfaces.get(id).preview(ranges));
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
            name:
              '¶ ' +
              (view.order.get(h.block) + 1) +
              ' · ' +
              view.surfaces.get(h.block).editor.readRange(h.start, h.end),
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
                selected = findPassages(view.surfaces, initial);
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
    const resolved = (await knowledge.resolve([target.id], signal)).get(target.id);
    if (!resolved || resolved.deleted) throw Error('Entity is unavailable. Choose another target.');
    if (target.temporary && !view.demo)
      throw Error('Session-only targets can be linked only in a demonstration Document.');
    if (view.lease.revision !== rev)
      throw Error('Source changed. Reinvoke Scry to capture fresh ranges.');
    view.lease.semantics.dispatch(
      {
        kind: 'createProperty',
        owner: { kind: 'document' },
        type: editionProperties.entityReference,
        value: target.id,
        segments: selected.map(({ block, start, end }) => ({
          block,
          anchor: { kind: 'range', start, end },
        })),
      },
      rev,
    );
    restoredRevision = view.lease.revision;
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
    action('Link passages', bind),
    status,
  );
  query.oninput = search;
  const keys = inputGateway();
  keys.bind('Escape', () => {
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
  const stop = knowledge.observe(() => {
    if (query.value.startsWith('@')) search();
  });
  signal.addEventListener(
    'abort',
    () => {
      stop();
      clear();
      if (!source.signal.aborted && view.lease.revision === restoredRevision)
        source.restore(captured.anchor, captured.head);
    },
    { once: true },
  );
  query.focus();
  preview();
  search();
}
/** Draw one coarse row per mounted Text Block. ResizeObserver supplies sizes. Scroll
 * changes only the viewport indicator; text geometry stays with the native occurrence. */
export function mountMinimap(panel, view, signal) {
  const map = el('div', 'minimap'),
    indicator = el('div', 'viewport-indicator');
  panel.append(map);
  map.append(indicator);
  const rows = new Map(),
    frame = view.environment.scope(window, report),
    viewportKey = {},
    paintKey = {};
  // The map and source can overlap on a small Desktop. Change only the source
  // scroller. Browser scrollIntoView would also move the surrounding Desktop.
  function updateViewport() {
    frame.enqueue('measure', viewportKey, () => {
      const e = view.scroll,
        full = Math.max(1, e.scrollHeight),
        top = (100 * e.scrollTop) / full,
        height = Math.min(100, (100 * e.clientHeight) / full);
      frame.enqueue('paint', paintKey, () => {
        indicator.style.top = top + '%';
        indicator.style.height = height + '%';
      });
    });
  }
  const resize = new ResizeObserver((entries) => {
    for (const e of entries) {
      const row = rows.get(e.target);
      if (row) row.style.flexGrow = String(Math.max(1, e.contentRect.height));
    }
    updateViewport();
  });
  for (const [id, s] of view.surfaces) {
    const row = el('button', 'map-row');
    row.type = 'button';
    row.setAttribute('aria-label', 'Go to paragraph ' + (view.order.get(id) + 1));
    const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
    svg.setAttribute('preserveAspectRatio', 'none');
    row.append(svg);
    const presentation = view.presentations.get(id);
    if (presentation) {
      const diagram = mountAnnotationMinimap(presentation, svg);
      signal.addEventListener('abort', diagram.dispose, { once: true });
    }
    rows.set(s.element, row);
    map.append(row);
    resize.observe(s.element);
    row.onclick = () => {
      const source = view.scroll,
        box = s.element.getBoundingClientRect();
      source.scrollTop +=
        box.top - source.getBoundingClientRect().top - (source.clientHeight - box.height) / 2;
      updateViewport();
    };
  }
  resize.observe(view.scroll);
  view.scroll.addEventListener('scroll', updateViewport, { signal, passive: true });
  updateViewport();
  signal.addEventListener(
    'abort',
    () => {
      resize.disconnect();
      frame.dispose();
    },
    { once: true },
  );
}
