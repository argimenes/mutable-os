/** Tabbed administration for the session knowledge service. The application knows
 * neither Flint nor a database. Source identifiers survive all edits and deletion.
 *
 * Glossary
 * [Provider](../../ontology/glossary.md#term-provider) — source of the current knowledge records.
 */
import { action, el, input, latestQuery } from './ui.mjs';
/** Open the session catalogue. Only the Document tab asks its caller for a fresh summary.
 * @param {HTMLElement} panel @param {import('./knowledge-contracts.mts').KnowledgeService} service
 * @param {AbortSignal} signal
 * @param {()=>ReturnType<import('@metamorphosis/chrysalis-i1/edition').DocumentSummarySource['inspect']>|undefined} inspectDocument */
export function mountCardex(panel, service, signal, inspectDocument) {
  const tabs = el('nav', 'card-tabs'),
    tools = el('div', 'card-tools'),
    term = input('Search records'),
    filter = el('select'),
    sort = el('select'),
    rows = el('div', 'records'),
    pager = el('div', 'pager'),
    detail = el('div', 'record-form');
  for (const s of ['Active', 'Deleted']) filter.add(new Option(s));
  for (const s of ['name', 'type', 'id']) sort.add(new Option(s));
  let kind = 'entities',
    offset = 0;
  const size = 12,
    lookup = latestQuery(signal);
  function edit(record = {}) {
    detail.replaceChildren(el('h3', '', record.id ? 'Record details' : 'New record'));
    const fields = new Map();
    for (const key of [
      'name',
      ...(kind === 'entities'
        ? ['type', 'aliases', 'description']
        : kind === 'relationships'
          ? ['subject', 'object']
          : ['type', 'qualifiers']),
    ]) {
      const value =
        key === 'qualifiers'
          ? JSON.stringify(record[key] ?? [])
          : key === 'aliases'
            ? (record.aliases ?? []).join(', ')
            : (record[key] ?? '');
      const field = input(key, value);
      fields.set(key, field);
      const label = el('label', '', key);
      label.append(field);
      detail.append(label);
    }
    if (record.id) detail.append(el('small', '', record.id));
    detail.append(
      action('Apply changes', () => {
        const patch = Object.fromEntries([...fields].map(([k, v]) => [k, v.value.trim()]));
        if (patch.aliases !== undefined)
          patch.aliases = patch.aliases
            .split(',')
            .map((s) => s.trim())
            .filter(Boolean);
        if (patch.qualifiers !== undefined) patch.qualifiers = JSON.parse(patch.qualifiers);
        service.write(kind, { ...patch, id: record.id });
        detail.replaceChildren();
      }),
    );
    if (record.id)
      detail.append(
        action(record.deleted ? 'Restore record' : 'Soft delete', () => {
          service.write(kind, { id: record.id, deleted: !record.deleted });
          detail.replaceChildren();
        }),
      );
  }
  function refresh() {
    const inspecting = kind === 'document';
    tools.hidden = inspecting;
    pager.hidden = inspecting;
    if (inspecting) {
      lookup(
        async () => inspectDocument?.(),
        (data) => {
          rows.replaceChildren(el('h3', '', data?.title ?? 'No open Document'));
          for (const r of data?.rows ?? [])
            rows.append(el('p', '', r.id + ' · ' + r.count + ' local mentions'));
        },
      );
      return;
    }

    lookup(
      (s) =>
        service.reader.search(
          kind,
          {
            term: term.value,
            deleted: filter.selectedIndex === 1,
            sort: sort.value,
            offset,
            limit: size,
          },
          s,
        ),
      (result) => {
        rows.replaceChildren();
        for (const r of result.rows) {
          const b = action(r.name, () => edit(r), 'record-row');
          b.append(el('small', '', r.type ?? (r.temporary ? 'Session record' : '')));
          rows.append(b);
        }
        pager.replaceChildren(
          action('Previous', () => {
            offset = Math.max(0, offset - size);
            refresh();
          }),
          el(
            'small',
            '',
            result.total
              ? String(offset + 1) + '–' + (offset + result.rows.length) + ' of ' + result.total
              : '0 records',
          ),
          action('Next', () => {
            if (offset + size < result.total) {
              offset += size;
              refresh();
            }
          }),
        );
      },
    );
  }
  for (const name of ['entities', 'relationships', 'claims', 'document'])
    tabs.append(
      action(name[0].toUpperCase() + name.slice(1), () => {
        kind = name;
        offset = 0;
        term.value = '';
        filter.selectedIndex = 0;
        detail.replaceChildren();
        refresh();
      }),
    );
  tools.append(
    term,
    filter,
    sort,
    action('New record', () => edit()),
  );
  panel.append(
    el('small', 'session-note', 'Session-only knowledge · bounded historical fixture'),
    tabs,
    tools,
    rows,
    pager,
    detail,
  );
  filter.onchange =
    sort.onchange =
    term.oninput =
      () => {
        offset = 0;
        refresh();
      };
  /* <site id="cardex.observe-record" observes="concept:KnowledgeRecordCommitted" contributes="assertion:KnowledgeObserverEligibility"/> */
  const stop = service.reader.observe((e) => {
    if (e.kind === kind) refresh();
  }, signal);
  // Structural reader providers can still require explicit withdrawal.
  signal.addEventListener('abort', stop, { once: true });
  refresh();
}
