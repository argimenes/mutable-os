/** Tabbed administration for supplied Knowledge capabilities. The application knows
 * neither Flint nor a database. Source identifiers survive all edits and deletion.
 *
 * Glossary
 * [Provider](../../ontology/glossary.md#term-provider) — source of the current knowledge records.
 */
import { action, el, input, latestQuery } from './ui.mjs';
/** Open the supplied catalogue. Only the Document tab asks its caller for a fresh summary.
 * @param {HTMLElement} panel @param {import('./knowledge-contracts.mts').KnowledgeService | import('./knowledge-contracts.mts').PersistentKnowledgeService} service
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
  const persistent = service.mode === 'persistent';
  const notice = el('p');
  notice.setAttribute('role', 'status');
  // A visible form owns its exact record image and any uncertain operation.
  // A new form invalidates all outstanding asynchronous detail updates.
  let form;
  async function inspectRecord(id) {
    const pending = {};
    form = pending;
    detail.replaceChildren();
    try {
      const record = (await service.reader.resolve([id], signal)).get(id);
      if (signal.aborted || form !== pending) return;
      if (!record) throw Error('Entity unavailable');
      edit(record);
    } catch (error) {
      if (!signal.aborted && form === pending) notice.textContent = error.message;
    }
  }
  function edit(record = {}) {
    notice.textContent = '';
    const editing = { id: record.id, dirty: false, busy: false, uncertain: undefined };
    form = editing;
    detail.replaceChildren(el('h3', '', record.id ? 'Record details' : 'New record'));
    const fields = new Map();
    for (const key of [
      'name',
      ...(kind === 'entities'
        ? (persistent ? ['type', 'description'] : ['type', 'aliases', 'description'])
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
      if (record[key + 'Protected']) field.disabled = true;
      field.oninput = () => { editing.dirty = true; };
      fields.set(key, field);
      const label = el('label', '', key);
      label.append(field);
      detail.append(label);
    }
    if (record.id) detail.append(el('small', '', record.id));
    detail.append(
      action('Apply changes', async () => {
        if (signal.aborted || editing.busy || form !== editing) return;
        const patch = Object.fromEntries([...fields].map(([k, v]) => [k, v.value.trim()]));
        if (patch.aliases !== undefined)
          patch.aliases = patch.aliases
            .split(',')
            .map((s) => s.trim())
            .filter(Boolean);
        if (patch.qualifiers !== undefined) patch.qualifiers = JSON.parse(patch.qualifiers);
        if (!persistent) {
          service.write(kind, { ...patch, id: record.id });
          detail.replaceChildren();
          return;
        }
        for (const [key, field] of fields) {
          if (field.disabled || (record.id && patch[key] === (record[key] ?? ''))) delete patch[key];
        }
        if (!Object.keys(patch).length) return;
        const payload = JSON.stringify(patch);
        if (editing.uncertain && editing.uncertain.payload !== payload) {
          notice.textContent = 'Restore the submitted values to retry the unconfirmed operation.';
          return;
        }
        const attempt = editing.uncertain ?? {
          id: record.id ?? crypto.randomUUID(), operationId: crypto.randomUUID(), payload,
        };
        editing.busy = true;
        try {
          const installed = await service.write('entities', { ...patch, id: attempt.id }, {
            expected: record.id ? record.revision : null, operationId: attempt.operationId,
          });
          if (signal.aborted || form !== editing) return;
          edit(installed);
          notice.textContent = 'Entity saved';
        } catch (error) {
          if (signal.aborted || form !== editing) return;
          if (error.code === 'uncertain') editing.uncertain = attempt;
          notice.textContent = error.message;
        } finally {
          editing.busy = false;
        }
      }),
    );
    if (record.id && !persistent)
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
      async (s) => {
        try { return await service.reader.search(
          kind,
          {
            term: term.value,
            deleted: filter.selectedIndex === 1,
            sort: sort.value,
            offset,
            limit: size,
          },
          s,
        ); } catch (error) {
          if (!persistent) throw error;
          if (!s.aborted && !signal.aborted) notice.textContent = error.message;
        }
      },
      (result) => {
        if (!result) return;
        rows.replaceChildren();
        for (const r of result.rows) {
          const b = action(r.name, () => persistent ? inspectRecord(r.id) : edit(r), 'record-row');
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
  for (const name of (persistent ? ['entities', 'document'] : ['entities', 'relationships', 'claims', 'document']))
    tabs.append(
      action(name[0].toUpperCase() + name.slice(1), () => {
        kind = name;
        offset = 0;
        term.value = '';
        filter.selectedIndex = 0;
        form = undefined;
        detail.replaceChildren();
        refresh();
      }),
    );
  tools.append(
    term,
    ...(persistent ? [] : [filter]),
    sort,
    action('New record', () => edit()),
  );
  panel.append(
    el('small', 'session-note', persistent ? 'Cabinet Knowledge' : 'Session-only knowledge · bounded historical fixture'),
    tabs,
    tools,
    rows,
    pager,
    detail,
    notice,
  );
  filter.onchange =
    sort.onchange =
    term.oninput =
      () => {
        offset = 0;
        refresh();
      };
  /* <site id="cardex.observe-record" consumes="concept:ObserveKnowledgeCommit" contributes="assertion:KnowledgeObserverEligibility"/> */
  const stop = service.reader.observe((e) => {
    if (e.kind !== kind) return;
    refresh();
    if (persistent && form?.id === e.id && !form.busy && !form.uncertain) {
      if (form.dirty) notice.textContent = 'Entity changed. Reopen it before applying edits.';
      else return inspectRecord(e.id);
    }
  }, signal);
  // Structural reader providers can still require explicit withdrawal.
  signal.addEventListener('abort', stop, { once: true });
  refresh();
}
