/** Stock CARDex views for stored Inquiry. They borrow scoped ports and publish
 * detached results through the existing latest-query scheduler.
 *
 * Glossary
 * [Occurrence](../../ontology/glossary.md#term-occurrence) — independently retired mounted presentation.
 * [Revision](../../ontology/glossary.md#term-revision) — definition version or recorded Knowledge basis.
 */
import { cabinetKnowledgeTarget } from '@metamorphosis/chrysalis-i1/knowledge/identity';
import { action, el, input, latestQuery } from './ui.mjs';

function labelField(label, field) {
  const container = el('label', '', label + ' ');
  container.append(field);
  return container;
}

function age(timestamp) {
  const seconds = Math.max(0, Math.floor((Date.now() - Date.parse(timestamp)) / 1000));
  if (seconds < 60) return seconds + 's ago';
  const minutes = Math.floor(seconds / 60);
  if (minutes < 60) return minutes + 'm ago';
  const hours = Math.floor(minutes / 60);
  return hours < 24 ? hours + 'h ago' : Math.floor(hours / 24) + 'd ago';
}

function describeExecution(row) {
  return (row.historical ? 'Historical · ' : '') + row.freshness + ' · evaluated ' + age(row.evaluatedAt) +
    ' · Knowledge basis ' + (row.knowledgeBasis ?? 'unknown') + ' · definition revision ' + row.definitionRevision;
}

/** Read one latest UI intent. Keep errors in the owning panel, including
 * refusals when its Actor interval retires. */
function scheduleInquiryRead(lifetime, status) {
  const schedule = latestQuery(lifetime);
  return (load, show) => schedule(async signal => {
    try { return { data: await load(signal) }; }
    catch (error) { return { message: error.message }; }
  }, reply => {
    if ('message' in reply) status.textContent = reply.message;
    else show(reply.data);
  });
}

function listPage(parent, title, buttons, paging) {
  parent.replaceChildren(el('h4', '', title), ...buttons);
  if (paging.back) parent.append(action('Previous ' + paging.label + ' page', paging.back));
  if (paging.next) parent.append(action('Next ' + paging.label + ' page', paging.next));
}

/** Mount saved Query browsing and explicit edits. Only named commands write.
 * Pending refresh leaves the selected result visible. Changing selection or
 * retiring the view prevents acknowledgements from replacing current detail. */
export function mountSavedQueries(host, { reader, writer, lifetime, openEntity, start }) {
  const status = el('p');
  status.setAttribute('role', 'status');
  const screen = el('section');
  host.append(el('h3', '', 'Saved Queries'), status, screen);
  const browse = scheduleInquiryRead(lifetime, status);
  let turn = 0;
  let writing = false;
  lifetime.addEventListener('abort', () => {
    screen.replaceChildren();
    status.textContent = 'Reopen Saved Queries for the current Cabinet and Profile.';
  }, { once: true });

  function showList(cursors = [undefined]) {
    retireDetail?.abort();
    ++turn;
    status.textContent = '';
    return browse(signal => reader.read({ kind: 'list', after: cursors.at(-1) }, signal), page => {
      listPage(screen, page.rows.length ? 'Recorded questions' : 'No saved Queries in this scope.',
        page.rows.map(row => action(row.name, () => openQuery(row.id))),
        { label: 'Query list', next: page.next && (() => showList([...cursors, page.next])),
          back: cursors.length > 1 && (() => showList(cursors.slice(0, -1))) });
    });
  }

  function openQuery(id, executionId, acknowledgement = '') {
    retireDetail?.abort();
    ++turn;
    status.textContent = acknowledgement;
    return browse(async signal => {
      const detail = await reader.read({ kind: 'inspect', id, executionId }, signal);
      return detail;
    }, detail => {
      if (!detail) { screen.replaceChildren(); status.textContent = 'Query unavailable in this scope.'; return; }
      showQueryDetail(detail);
    });
  }

  /** Show one detached definition and its selected immutable result. Member
   * and history requests have independent publication inside this detail. */
  function showQueryDetail({ query, execution, cabinet }) {
    const version = turn;
    const view = el('div');
    const local = new AbortController();
    // Each rendered detail retires its outstanding reads when replaced.
    retireDetail?.abort();
    retireDetail = local;
    const detailLife = AbortSignal.any([lifetime, local.signal]);
    const readMembers = scheduleInquiryRead(detailLife, status);
    const readHistory = scheduleInquiryRead(detailLife, status);
    const members = el('section'), history = el('section');
    members.setAttribute('aria-label', 'Recorded Entity results');
    history.setAttribute('aria-label', 'Execution history');
    const title = el('h4', '', query.name);
    view.append(action('All saved Queries', () => { local.abort(); return showList(); }), title,
      el('p', '', 'First issued ' + age(query.firstIssuedAt) + ' · latest issuance ' + age(query.lastIssuedAt)),
      el('p', '', (query.definition.term || 'All Entities') + ' · ' + (query.definition.status === 'all' ? 'All' : query.definition.deleted || query.definition.status === 'deleted' ? 'Deleted' : 'Active')));
    if (writer) {
      const name = input('Query name');
      name.value = query.name;
      const term = input('Query search text');
      term.value = query.definition.term;
      const deleted = el('select');
      deleted.setAttribute('aria-label', 'Query Entity status');
      deleted.add(new Option('Active', 'false'));
      deleted.add(new Option('Deleted', 'true'));
      deleted.add(new Option('All', 'all'));
      deleted.value = query.definition.status === 'all' ? 'all' : String(query.definition.deleted || query.definition.status === 'deleted');
      const controls = el('fieldset');
      controls.append(labelField('Query name', name), action('Rename Query', () => write({
        kind: 'rename', name: name.value, expectedName: query.name,
      })), labelField('Query search text', term), labelField('Query Entity status', deleted),
      action('Apply definition', () => write({
        kind: 'revise', revision: query.definitionRevision,
        definition: deleted.value === 'all' ? { profile: 'native-entity-search@2', term: term.value, status: 'all' } :
          { profile: 'native-entity-search@1', term: term.value, deleted: deleted.value === 'true' },
      })), action('Run / Refresh Query', () => write({ kind: 'run', revision: query.definitionRevision })));
      view.append(controls);
    }
    view.append(el('p', '', execution ? describeExecution(execution) : 'Unexecuted · no successful result'),
      members, history);
    screen.replaceChildren(view);
    if (execution) void showMembers();
    void showHistory();

    async function write(patch) {
      if (writing || detailLife.aborted) return;
      writing = true;
      status.textContent = 'Awaiting the Query writer.';
      try {
        const result = await writer.write({ ...patch, id: query.id, operationId: crypto.randomUUID() }, writer.captureOrigin());
        if (version !== turn || detailLife.aborted) return;
        const notice = result.status === 'unrecorded' ? 'Search history not recorded · ' + result.message :
          result.status === 'recorded' ? 'Query execution recorded.' : 'Query updated.';
        await openQuery(query.id, result.status === 'recorded' ? result.executionId : execution?.id, notice);
      } catch (error) {
        if (version === turn && !detailLife.aborted) status.textContent = error.message;
      } finally { writing = false; }
    }
    function showMembers(cursors = [undefined]) {
      return readMembers(signal => reader.read({ kind: 'members', executionId: execution.id, after: cursors.at(-1) }, signal), page => {
        if (!page) { members.replaceChildren(el('p', '', 'Recorded membership unavailable.')); return; }
        listPage(members, String(page.total) + ' recorded Entities', page.rows.map(row => {
          const label = (row.name ?? row.id) + ' · ' + row.id;
          return row.status === 'missing' ? el('p', '', label + ' · missing') :
            action(label + (row.status === 'retired' ? ' · retired' : ''), () => openEntity(cabinetKnowledgeTarget(cabinet, 'entities', row.id)));
        }), { label: 'result', next: page.next && (() => showMembers([...cursors, page.next])),
          back: cursors.length > 1 && (() => showMembers(cursors.slice(0, -1))) });
      });
    }
    function showHistory(cursors = [undefined]) {
      return readHistory(signal => reader.read({ kind: 'history', id: query.id, before: cursors.at(-1) }, signal), page => {
        if (!page) return;
        listPage(history, 'Execution history', page.rows.map(row =>
          action(row.evaluatedAt + ' · ' + describeExecution(row), () => openQuery(query.id, row.id))),
        { label: 'history', next: page.next && (() => showHistory([...cursors, page.next])),
          back: cursors.length > 1 && (() => showHistory(cursors.slice(0, -1))) });
      });
    }
  }

  // The selected detail owns its two detached read schedules.
  let retireDetail;
  if (start) void openQuery(start.id, start.executionId);
  else void showList();
}

/** Read reciprocal membership only when the Entity inspector is asked for
 * it. The exact target remains fixed until this inspector retires. */
export function mountQueryMembership(host, { reader, lifetime, target, openQuery, panelState, settled }) {
  // The native Entity Queries tab is already an explicit demand. Legacy
  // consumers retain the disclosure and its original lazy entry point.
  const section = el(panelState ? 'section' : 'details'), status = el('p'), results = el('div'), mode = el('select');
  mode.setAttribute('aria-label', 'Recorded membership scope');
  mode.add(new Option('Latest for current definition', 'latest'));
  mode.add(new Option('Historical', 'historical'));
  mode.value = panelState?.mode ?? 'latest';
  status.setAttribute('role', 'status');
  section.append(el(panelState ? 'h4' : 'summary', '', 'Recorded Query membership'), labelField('Show', mode), status, results);
  host.append(section);
  const browse = scheduleInquiryRead(lifetime, status);
  lifetime.addEventListener('abort', () => section.remove(), { once: true });
  if (panelState) void show(panelState.cursors);
  else section.ontoggle = () => { if (section.open) void show(); };
  mode.onchange = () => {
    if (panelState) { panelState.mode = mode.value; panelState.cursors = [undefined]; }
    return show();
  };
  function show(cursors = [undefined]) {
    if (lifetime.aborted) return;
    const selectedMode = mode.value;
    return browse(signal => reader.read({
      kind: 'inverse', target, mode: selectedMode, after: cursors.at(-1),
    }, signal), page => {
      if (page.cabinet !== target.cabinet) { status.textContent = 'Recorded membership unavailable in this Cabinet.'; return; }
      if (panelState) { panelState.mode = selectedMode; panelState.cursors = cursors; }
      listPage(results, page.rows.length ? 'Queries containing this Entity' : 'No recorded membership in this scope.',
        page.rows.map(row => action(row.name + ' · ' + describeExecution(row),
          () => openQuery({ id: row.queryId, executionId: row.executionId }))),
        { label: 'membership', next: page.next && (() => show([...cursors, page.next])),
          back: cursors.length > 1 && (() => show(cursors.slice(0, -1))) });
      settled?.();
    });
  }
}
