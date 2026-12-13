/** CARDex companion for explicit Claim inquiry and drafts. The mounted occurrence
 * owns controls and pending reads. The Cabinet owns committed statements and receipts.
 * Glossary. [Claim](../../ontology/glossary.md#concept-claim) — statement with role-bearing incidences.
 */
import { action, el, input, latestQuery } from './ui.mjs';

/** Build a bounded, explicit Entity picker. Only an admitted result sets the
 * qualified value. The mount owns pending search, and switching rows supersedes it. */
function incidenceRows(lifetime, reader, initial, label) {
  const rows = el('section');
  rows.setAttribute('aria-label', label);
  const read = latestQuery(lifetime);
  const records = [];
  function add(existing) {
    const row = el('div');
    const role = input(label + ' role', existing?.role ?? '');
    const term = input(label + ' Entity', existing?.name ?? '');
    const results = el('div');
    const target = el('small', '', existing?.target?.id ?? 'Choose an Entity');
    const record = { id: existing?.id ?? crypto.randomUUID(), target: existing?.target, role };
    records.push(record);
    const clear = () => {
      record.target = undefined;
      target.textContent = 'Choose an Entity';
      results.replaceChildren();
    };
    term.oninput = clear;
    row.append(role, term, target, action('Find Entity', () => {
      const expression = term.value;
      return read(async signal => {
        try { return await reader.search('entities', { term: expression, limit: 8 }, signal); }
        catch (error) { return { error }; }
      }, page => {
        if (term.value !== expression || !row.isConnected) return;
        results.replaceChildren();
        if (page.error) { results.append(el('p', '', page.error.message)); return; }
        for (const member of page.rows) {
          if (!member.target || member.deleted) continue;
          results.append(action(member.name, () => {
            if (lifetime.aborted || !row.isConnected) return;
            record.target = member.target;
            term.value = member.name;
            target.textContent = member.target.id;
            results.replaceChildren();
          }));
        }
        if (!results.childElementCount) results.append(el('p', '', 'No available Entities'));
      });
    }), action('Remove ' + label, () => {
      const index = records.indexOf(record);
      if (index < 0) return;
      records.splice(index, 1);
      row.remove();
    }), results);
    rows.insertBefore(row, addButton);
  }
  const addButton = action('Add ' + label, () => add());
  rows.append(addButton);
  initial.forEach(add);
  return {
    rows, add,
    values() {
      return records.map(({ id, role, target }) => {
        if (!target) throw Error('Select a qualified Entity for every ' + label.toLowerCase());
        return { id, role: role.value || null, target };
      });
    },
  };
}

/** Mount role inquiry beside the lexical Claim list. Pages reuse the scope and
 * revision returned by the canonical owner. Explicit selection uses exact IDs. */
export function mountClaimInquiry(panel, reader, lifetime, inspect) {
  const read = latestQuery(lifetime);
  const member = incidenceRows(lifetime, reader, [], 'Participant');
  const context = incidenceRows(lifetime, reader, [], 'Qualifier');
  const typename = input('Claim kind filter');
  const results = el('div');
  const status = el('p');
  status.setAttribute('role', 'status');
  let inquiry, page, pending;
  let cursors = [undefined];
  function retire() {
    inquiry = page = undefined;
    results.replaceChildren();
    status.textContent = 'Inquiry inactive';
  }
  lifetime.addEventListener('abort', retire, { once: true });
  function run(intent, cursor) {
    pending = true;
    status.textContent = 'Query pending';
    results.replaceChildren();
    return read(async signal => {
      try {
        const cabinet = intent.cabinet ?? await reader.referenceCabinet(signal);
        return await reader.inquireClaims({ ...intent, cabinet, after: cursor, revision: page?.revision }, signal);
      } catch (error) { return { error }; }
    }, response => {
      pending = false;
      if (response.error) {
        status.textContent = 'Inquiry could not return a current page. ' + response.error.message;
        return;
      }
      page = response;
      status.textContent = 'Cabinet ' + page.cabinet + ' · ' + page.rows.length +
        ' Claims · ' + (page.hasMore ? 'more results available' : 'end of results');
      for (const row of page.rows)
        results.append(action(row.name, () => inspect(row.target)));
    });
  }
  function start() {
    try {
      const predicates = editor => editor.values().map(({ role, target }) => ({ role, entity: target }));
      inquiry = { participants: predicates(member), qualifiers: predicates(context),
        typename: typename.value || undefined, limit: 12 };
      page = undefined;
      cursors = [undefined];
      return run(inquiry);
    } catch (error) {
      status.textContent = error.message;
    }
  }
  panel.append(el('h3', '', 'Claim inquiry'), member.rows, context.rows, typename, action('Run inquiry', start),
    action('Previous inquiry page', () => {
      if (pending || !page || cursors.length < 2) return;
      cursors.pop();
      return run({ ...inquiry, cabinet: page.cabinet }, cursors.at(-1));
    }), action('Next inquiry page', () => {
      if (pending || !page?.nextAfter) return;
      cursors.push(page.nextAfter);
      return run({ ...inquiry, cabinet: page.cabinet }, page.nextAfter);
    }), status, results);
  return {
    selectMember(record, family) {
      const editor = family === 'qualifier' ? context : member;
      editor.add({ target: record.target, name: record.name, role: family === 'qualifier' ? 'type-of' : 'Subject' });
      panel.querySelector('input')?.focus();
    },
  };
}

/** Start an explicit Claim draft in a mounted panel. Ordinary edits never reach
 * the writer. An indeterminate submission retains its immutable request and origin. */
export function mountClaimDraft(panel, { reader, writer, inspection, recovery, lifetime, finished, changed, passage, captureEvidence }) {
  const draftScope = new AbortController();
  const signal = AbortSignal.any([lifetime, draftScope.signal]);
  const record = inspection?.record;
  const kind = input('Claim kind', record?.type ?? '');
  const expression = input('Claim expression', record?.expression ?? passage?.initial ?? '');
  let changedExpression = !!passage;
  expression.oninput = () => { changedExpression = true; };
  const withIdentity = rows => (rows ?? []).map(row => ({ ...row, id: row.incidence?.guid, role: row.role }));
  const members = incidenceRows(signal, reader, withIdentity(record?.participants), 'Participant');
  const qualifiers = incidenceRows(signal, reader, withIdentity(record?.qualifiers), 'Qualifier');
  const status = el('p');
  status.setAttribute('role', 'status');
  const evidence = el('section');
  evidence.setAttribute('aria-label', 'Optional Claim evidence');
  const evidenceChanges = new Map();
  /** Capture a separate saved passage for the intended evidence row. Draft
   * operations remain local until the same explicit Claim command commits. */
  function captureEvidenceEdit(old) {
    if (!captureEvidence) return;
    try {
      const passage = captureEvidence();
      const id = old?.guid ?? crypto.randomUUID();
      evidenceChanges.set(id, { op: old ? 'update' : 'add', id, expected: old?.revision ?? null, passage });
      renderEvidence();
    } catch (error) { status.textContent = error.message; }
  }
  function renderEvidence() {
    evidence.replaceChildren(el('h4', '', 'Optional evidence'));
    for (const old of record?.evidence ?? []) {
      const patch = evidenceChanges.get(old.guid);
      const row = el('div', '', (old.excerpt ?? old.resourceGuid) +
        (patch?.op === 'remove' ? ' · marked for withdrawal' : patch ? ' · replacement captured' : ''));
      if (Number.isSafeInteger(old.revision)) {
        if (captureEvidence) row.append(action('Replace evidence with saved passage', () => captureEvidenceEdit(old)));
        row.append(action('Withdraw evidence', () => {
          evidenceChanges.set(old.guid, { op: 'remove', id: old.guid, expected: old.revision });
          renderEvidence();
        }));
        if (patch) row.append(action('Keep original evidence', () => {
          evidenceChanges.delete(old.guid); renderEvidence();
        }));
      }
      evidence.append(row);
    }
    for (const patch of evidenceChanges.values())
      if (patch.op === 'add') {
        const row = el('div', '', patch.passage.quote);
        row.append(action('Discard captured evidence', () => {
          evidenceChanges.delete(patch.id); renderEvidence();
        }));
        evidence.append(row);
      }
    if (captureEvidence) evidence.append(action('Attach saved passage as evidence', () => captureEvidenceEdit()));
  }
  renderEvidence();
  let pending;
  let busy = false;
  let belongsToDraft = false;
  let cabinet;
  function controls(enabled) {
    commit.disabled = !enabled;
    cancel.disabled = !enabled || !!pending;
    fields.disabled = !enabled || !!pending;
    commit.textContent = pending && enabled ? 'Retry unchanged Claim commit' : 'Commit Claim';
    abandon.hidden = !pending || !enabled;
  }
  async function submit() {
    if (busy || signal.aborted || !cabinet) return;
    busy = true;
    changed();
    controls(false);
    try {
      if (!pending) {
        const change = {
          cabinet, id: record?.id ?? crypto.randomUUID(), operationId: crypto.randomUUID(),
          expected: record?.revision ?? null, kind: kind.value || null,
          expression: changedExpression ? expression.value : (record?.expression ?? null),
          participants: members.values(), qualifiers: qualifiers.values(),
          ...(evidenceChanges.size && { evidenceEdits: [...evidenceChanges.values()] }),
        };
        pending = { change, origin: writer.captureOrigin() };
        belongsToDraft = true;
        recovery.set(cabinet, pending);
      }
      status.textContent = 'Commit pending';
      const result = await writer.commitClaim(pending.change, pending.origin);
      recovery.delete(cabinet);
      pending = undefined;
      if (!signal.aborted) {
        draftScope.abort();
        finished(result, belongsToDraft);
      }
    } catch (error) {
      if (error.code === 'uncertain') {
        status.textContent = 'Outcome unconfirmed. Retry submits the same unchanged operation.';
      } else {
        recovery.delete(cabinet);
        pending = undefined;
        status.textContent = /revision changed/i.test(error.message)
          ? 'Draft is stale. Reopen the current Claim.' : error.message;
      }
    } finally {
      busy = false;
      changed();
      if (!signal.aborted) controls(true);
    }
  }
  const commit = action('Commit Claim', submit);
  const cancel = action('Cancel Claim draft', () => {
    if (busy || pending) return;
    draftScope.abort();
    finished();
  });
  const abandon = action('Abandon Claim retry', () => {
    if (busy || !pending || !globalThis.confirm('Abandon recovery? This Claim may already have committed.')) return;
    recovery.delete(cabinet);
    pending = undefined;
    draftScope.abort();
    finished();
  });
  const fields = el('fieldset');
  fields.append(kind, expression, members.rows, qualifiers.rows, evidence);
  panel.replaceChildren(el('h3', '', record ? 'Edit Claim' : 'New Claim'), fields,
    commit, cancel, abandon, status);
  controls(false);
  writer.identify().then(id => {
    if (signal.aborted) return;
    cabinet = id;
    pending = recovery.get(id);
    if (pending) {
      status.textContent = 'Recover an unconfirmed operation before starting another Claim draft.';
      changed();
    }
    controls(true);
  }).catch(error => { if (!signal.aborted) status.textContent = error.message; });
  return { canLeave: () => !busy && !pending, close: () => draftScope.abort() };
}
