/** Transient Document Entity List. Own only keyed controls and label requests.
 * The invoking Edition retains live membership, navigation and input ownership.
 * Glossary
 * [Property](../../ontology/glossary.md#term-property) counts once per row.
 * [Segment](../../ontology/glossary.md#term-segment) is a navigable location.
 */
import { entityReferenceFromKey, entityReferenceKey } from '../media/knowledge-reference.mjs';
import { editionPorts } from '../extensions/edition-ports.mts';
import { instrumentPanel } from './providers/instruments.mts';
import { action, el, observeKnowledgeCommits } from './ui.mjs';

/** Flint discovery supplies the launcher. Reuse the same Edition's open
 * Window even when another Document has an independent list. */
export function entityListDefinition(graphRead) {
  return {
    key: 'mutable/entity-list@1',
    title: 'Entity List',
    icon: 'browse',
    persistent: false,
    requires: [editionPorts.mentions.key],
    start(context) {
      const source = editionPorts.mentions.read(context);
      const signal = context.sourceSignal;
      if (!source) throw Error('No Document source');
      const rows = new Map();
      let state = { selected: [], locations: 0, ordinal: 0, message: 'No Entities selected' };
      const reader = source.concertina?.(signal, renderStatus, () => {
        context.window();
      });
      if (source.concertina && !reader) {
        queueMicrotask(() => context.close());
        return {};
      }
      const panel = instrumentPanel(context, 398);
      panel.classList.add('entity-list');
      panel.tabIndex = -1;
      const sort = el('select');
      sort.setAttribute('aria-label', 'Sort Entities');
      sort.add(new Option('Frequency'));
      sort.add(new Option('Name'));
      const status = el('div', 'entity-location');
      status.setAttribute('role', 'status');
      const list = el('div', 'entity-rows');
      const previous = action('Previous occurrence', () => reader.step(-1));
      const next = action('Next occurrence', () => reader.step(1));
      const full = action('Full view', () => reader.full());
      /** Keep focus in this Window when the action just used becomes disabled. */
      function focusEnabledControl(control) {
        if (panel.contains(control) && (control.disabled || control.hidden))
          (full.disabled ? sort : full).focus({ preventScroll: true });
      }
      const controls = el('div', 'entity-controls');
      const preference = el('label');
      const hide = el('input');
      hide.type = 'checkbox';
      hide.checked = true;
      hide.onchange = () => reader.setHideUnmatchedPages(hide.checked);
      preference.append(hide, 'Hide unmatched Pages');
      const retry = action('Retry', () => reader.retry());
      controls.append(sort, full, previous, next, retry, preference);
      const heading = el('small', '', 'Mentions in Document');
      heading.title = 'One per live Property. A Mention may have several locations on this Page.';
      panel.append(controls, status, heading, list);
      context.window().preferFocus?.(sort);
      panel.addEventListener(
        'keydown',
        (event) => {
          if (event.key !== 'Escape' || event.isComposing) return;
          event.preventDefault();
          event.stopPropagation();
          if (state.selected.length) reader.full();
          else void context.close();
        },
        { signal },
      );

      /** Toggle only changed keys. Location updates never walk the Document
       * list or rebuild controls. A checked outside-only row still has Full view. */
      let checked = new Set();
      function renderStatus(result) {
        if (signal.aborted) return;
        state = result;
        const selected = new Set(result.selected);
        for (const key of new Set([...checked, ...selected]))
          if (selected.has(key) !== checked.has(key))
            rows.get(key)?.toggle.setAttribute('aria-pressed', String(selected.has(key)));
        checked = selected;
        const control = document.activeElement;
        preference.hidden = !result.hasPages;
        hide.checked = result.hideUnmatched ?? true;
        retry.hidden = !result.deferred;
        if (full.disabled !== !selected.size) full.disabled = !selected.size;
        if (full.hidden !== !selected.size) full.hidden = !selected.size;
        if (next.hidden !== !result.locations) previous.hidden = next.hidden = !result.locations;
        focusEnabledControl(control);
        const active = rows.get(result.current?.key);
        const summary = selected.size ? selected.size + ' selected · ' : '';
        const text = summary + (active ? 'Document · ' + active.name + ' · ' : '') + result.message;
        if (status.textContent !== text) status.textContent = text;
      }
      renderStatus(state);
      const compare = (left, right) =>
        (sort.value === 'Frequency' ? right.count - left.count : 0) ||
        left.name.localeCompare(right.name) ||
        left.key.localeCompare(right.key);
      const controlsByElement = new WeakMap();
      /** LER's neighbour test and binary insertion, with Property cardinality.
       * Keep keyboard focus on the exact same control across movement. */
      function position(row) {
        const group = row.group;
        if (
          group.parentElement === list &&
          (!group.previousElementSibling ||
            compare(controlsByElement.get(group.previousElementSibling), row) <= 0) &&
          (!group.nextElementSibling || compare(row, controlsByElement.get(group.nextElementSibling)) <= 0)
        )
          return;
        const focused = group.contains(document.activeElement);
        group.remove();
        let low = 0,
          high = list.children.length;
        while (low < high) {
          const mid = (low + high) >>> 1;
          if (compare(controlsByElement.get(list.children[mid]), row) < 0) low = mid + 1;
          else high = mid;
        }
        list.insertBefore(group, list.children[low] ?? null);
        if (focused) row.toggle.focus({ preventScroll: true });
      }
      sort.onchange = () => {
        for (const row of [...rows.values()].sort(compare)) list.append(row.group);
      };
      let groups, cabinet, knowledge;
      // Pending rows carry their own request generation so a removed row
      // cannot acquire the answer to an earlier instance with the same name.
      const pending = new Map();
      function requestName(row) {
        if (!knowledge || signal.aborted) return;
        if (!pending.size) queueMicrotask(resolveNames);
        pending.set(row, ++row.request);
      }
      async function resolveNames() {
        const batch = [...pending];
        pending.clear();
        if (signal.aborted || !batch.length) return;
        let results;
        try {
          results = await knowledge.resolveReferences(
            batch.map(([row]) => row.target),
            signal,
            { evidence: 'observed' },
          );
        } catch {
          results = [];
        }
        if (signal.aborted) return;
        for (const [i, [row, generation]] of batch.entries()) {
          if (rows.get(row.key) !== row || generation !== row.request) continue;
          const result = results[i];
          const record = result?.record;
          const resolved =
            result?.status === 'resolved' &&
            !record?.deleted &&
            entityReferenceKey(record?.target) === row.key;
          row.name = resolved ? record.name : row.identifier;
          row.label.textContent = row.name;
          row.detail.textContent = resolved ? row.identifier : (result?.status ?? 'Unavailable');
          position(row);
          if (state.current?.key === row.key) renderStatus(state);
        }
      }
      function createRow(key) {
        const target = entityReferenceFromKey(key);
        const identifier =
          typeof target === 'string' ? target : target.id + ' · ' + (target.cabinet ?? target.namespace);
        const group = el('div', 'entity-row');
        const label = el('strong', '', identifier);
        const count = el('span', 'entity-count');
        const detail = el('small', '', 'Unresolved');
        const handle = reader?.row(key);
        const toggle = action('Concertina', () => reader?.toggle(handle));
        toggle.disabled = !handle;
        toggle.setAttribute('aria-pressed', 'false');
        toggle.setAttribute('aria-label', 'Toggle occurrences of ' + identifier + ' in this Document');
        group.append(label, count, toggle, detail);
        const row = {
          group,
          target,
          key,
          identifier,
          label,
          name: identifier,
          detail,
          toggle,
          badge: count,
          request: 0,
        };
        rows.set(key, row);
        controlsByElement.set(group, row);
        const emphasis = Symbol('Entity List inspection');
        row.inspect = () => {
          if (signal.aborted) return;
          const active = group.matches(':hover') || group.contains(document.activeElement);
          // A live Map iterator cannot cross the scoped capability membrane.
          const properties = groups.get(key);
          source.emphasise(emphasis, active && properties ? [...properties.keys()] : undefined);
        };
        row.clear = () => source.emphasise(emphasis);
        group.onpointerenter = group.onpointerleave = group.onfocusin = row.inspect;
        group.onfocusout = () => queueMicrotask(row.inspect);
        requestName(row);
        return row;
      }
      function updateRows(keys) {
        if (signal.aborted) return;
        for (const key of keys) {
          const group = groups.get(key);
          const old = rows.get(key);
          if (!group) {
            old?.clear();
            old?.group.remove();
            rows.delete(key);
            pending.delete(old);
            continue;
          }
          const row = old ?? createRow(key);
          if (row.count !== group.size) {
            row.count = group.size;
            row.badge.textContent = String(row.count);
            position(row);
          }
          row.inspect();
        }
        if (!rows.size) list.setAttribute('data-empty', 'No Entity references');
        else list.removeAttribute('data-empty');
      }
      /** Use the publishing interpretation if the optional reader is missing.
       * A failed label lookup never vetoes a live row or grants a new identity. */
      async function connect() {
        try {
          knowledge = context.service(graphRead, signal);
          cabinet = await knowledge?.referenceCabinet?.(signal);
          if (signal.aborted) return;
          groups = source.observe(updateRows, signal, cabinet);
        } catch {
          if (signal.aborted) return;
          knowledge = undefined;
          groups = source.observe(updateRows, signal);
        }
        updateRows(groups.keys());
        renderStatus(state);
        if (document.activeElement === sort) list.querySelector('button')?.focus({ preventScroll: true });
        knowledge?.lifetime?.addEventListener(
          'abort',
          () => {
            if (signal.aborted) return;
            for (const row of rows.values()) {
              row.request++;
              row.name = row.identifier;
              row.label.textContent = row.identifier;
              row.detail.textContent = 'Unavailable';
              position(row);
            }
            renderStatus(state);
          },
          { signal, once: true },
        );
        if (knowledge)
          observeKnowledgeCommits(
            knowledge,
            (event) => {
              if (event.kind !== 'entities') return;
              const row = rows.get(entityReferenceKey(event.target ?? event.id, cabinet));
              if (row) requestName(row);
            },
            signal,
          );
      }
      signal.addEventListener(
        'abort',
        () => {
          pending.clear();
          rows.clear();
          panel.replaceChildren('Document source unavailable');
        },
        { once: true },
      );
      void connect().catch((error) => {
        if (!signal.aborted) status.textContent = error.message;
      });
      return {};
    },
  };
}
