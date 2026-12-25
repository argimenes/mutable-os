/** Read one admitted Entity through Pivot's own scoped reader. Each fold
 * owns at most one bounded page, one detail and one current reply interest.
 * Glossary. [Claim](../../../ontology/glossary.md#concept-claim) identifies a
 * statement independently of wording. A [Text gap](../../../ontology/glossary.md#term-text-gap)
 * here is a zero-based scalar boundary in the named Block, end exclusive. */
import { action, el, input } from '../ui.mjs';
import type { KnowledgeReader, KnowledgeTarget, KnowledgeParticipant, CardexSummary } from '../knowledge-contracts.mts';
import type { SourceOffer } from './source-navigation.mts';

interface PivotReads {
  /** Participant's read-only borrow. */ reader: KnowledgeReader;
  /** Original qualified Entity. */ target: KnowledgeTarget;
  /** Shortest of publication, activation and local session lifetimes. */ signal: AbortSignal;
  /** Recheck the native binding before delivery. */ current(): boolean;
  /** Optional Application handler, never a route to a peer Flint pane. */
  inspectEntity?(target: KnowledgeTarget): Promise<void>;
  /** Explicit route action only. */ follow(offer: SourceOffer): Promise<void>;
}

function sameRecord(a: KnowledgeTarget | undefined, b: KnowledgeTarget) {
  return a && a.cabinet === b.cabinet && a.namespace === b.namespace && a.family === b.family && a.id === b.id;
}
function incidence(family: string, party: KnowledgeParticipant | NonNullable<CardexSummary['roles']>[number]) {
  const role = party.role === 'AccordingTo' ? 'According to' : party.role || 'Unlabelled';
  return family + ' · ' + role + ' · ' + (party.name || party.target.id) +
    (party.status === 'resolved' ? '' : ' (' + party.status + ')');
}

/** Build one session without loading any perspective. Local controls stay mounted
 * across folding so draft text cannot accidentally become the applied filter. */
/* <site id="pivot.read-perspectives" contributes="assertion:SavedEntityCorpusDiscovery assertion:DemandAndEffectiveOutcomeEconomy"/> */
export function createPivotPerspectives(access: PivotReads) {
  const { reader, target, signal, current } = access;
  const heading = el('strong', 'pivot-name', 'Reading Entity…');
  heading.title = target.id;
  const here = el('p', 'pivot-here');
  let ready = false;
  let visible = true;
  let headingRequest: AbortController | undefined;

  /** Keep each replacement's controller as its serial. Changing a detail
   * never withdraws the underlying settled page or its sibling. */
  function perspective(name: string, read: (cursor: string | number | undefined, scope: AbortSignal) => Promise<void>) {
    const body = el('section', 'pivot-body');
    const page = el('div', 'pivot-page');
    const detail = el('div', 'pivot-detail');
    const toggle = action(name, () => body.hidden ? expand() : fold());
    body.id = 'pivot-' + crypto.randomUUID();
    toggle.setAttribute('aria-controls', body.id);
    toggle.title = name === 'Mentions' ? 'Here · saved sources on demand' : name;
    body.setAttribute('aria-label', name);
    page.setAttribute('aria-live', 'polite');
    body.append(page, detail);
    let interest: AbortController | undefined;
    let inspection: AbortController | undefined;
    // A settled detail outlives its request. Its buttons expire on dismissal.
    let detailLifetime: AbortController | undefined;
    let returnTo: HTMLElement | undefined;
    let pending = false;
    let position: string | number | undefined;

    function clearDetail() {
      detailLifetime?.abort();
      detailLifetime = undefined;
      inspection = undefined;
      detail.replaceChildren();
      returnTo = undefined;
    }
    function invalidate(message: string) {
      interest?.abort();
      clearDetail();
      pending = false;
      position = undefined;
      page.replaceChildren();
      if (!body.hidden) page.append(el('p', '', message), action('Refresh', () => load()));
    }
    function fold() {
      body.hidden = true;
      toggle.setAttribute('aria-expanded', 'false');
      invalidate('');
    }
    function expand() {
      body.hidden = false;
      toggle.setAttribute('aria-expanded', 'true');
      void load();
    }
    async function load(cursor?: string | number) {
      if (!ready || !visible || body.hidden || !current()) return;
      invalidate('');
      position = cursor;
      interest = new AbortController();
      const scope = AbortSignal.any([signal, interest.signal]);
      pending = true;
      page.textContent = 'Reading…';
      try { await read(cursor, scope); }
      catch (error) {
        if (!scope.aborted && current()) page.replaceChildren(el('p', '', String(error)), action('Retry', () => load(cursor)));
      } finally { if (!scope.aborted) pending = false; }
    }
    function controls(next?: string | number | null) {
      const bar = el('div', 'pivot-pages');
      if (position !== undefined) bar.append(action('First', () => load()));
      bar.append(action('Refresh', () => load(name === 'Provenance' ? undefined : position)));
      if (next != null) bar.append(action('More', () => load(next)));
      page.append(bar);
    }
    async function inspect(render: (scope: AbortSignal) => Promise<HTMLElement>) {
      if (!interest || !current() || !visible) return;
      clearDetail();
      returnTo = document.activeElement instanceof HTMLElement ? document.activeElement : undefined;
      detailLifetime = inspection = new AbortController();
      const scope = AbortSignal.any([signal, interest.signal, inspection.signal]);
      detail.textContent = 'Inspecting…';
      try {
        const content = await render(scope);
        if (scope.aborted || !current()) return;
        detail.replaceChildren(action('Close detail', dismissDetail), content);
        detail.scrollIntoView({ block: 'nearest' });
      } catch (error) {
        if (!scope.aborted && current()) detail.textContent = String(error);
      } finally { if (!scope.aborted) inspection = undefined; }
    }
    function dismissDetail() {
      const row = returnTo;
      clearDetail();
      if (row?.isConnected) row.focus();
    }
    fold();
    toggle.disabled = true;
    return { body, page, toggle, fold, load, inspect, controls, invalidate,
      escape() {
        if (detail.hasChildNodes()) { dismissDetail(); return true; }
        else if (!body.hidden) fold();
        else return false;
        toggle.focus({ preventScroll: true });
        return true;
      },
      suspend() {
        if (pending) invalidate('Reading interrupted.');
        else if (inspection) { clearDetail(); detail.textContent = 'Inspection interrupted. Choose the row again.'; }
      },
    };
  }

  const mentions = perspective('Mentions', async (cursor, scope) => {
    const result = await reader.inspect?.('entities', target, scope, undefined, Number(cursor ?? 0));
    if (scope.aborted || !current()) return;
    const saved = result?.savedSources;
    if (!saved || result?.status !== 'resolved' || !sameRecord(result.record?.target, target))
      throw Error('Saved membership unavailable for this Entity.');
    const { page } = mentions;
    page.replaceChildren(el('strong', '', 'Saved · ' + saved.coverage + ' · ' + saved.rows.length + ' on this page'));
    for (const row of saved.rows) {
      const item = el('article');
      const follow = (locate: boolean) => access.follow({ row, target, locate, signal: scope });
      item.append(el('b', '', row.title || row.path),
        el('small', '', row.coordinate ? row.blocks.join(', ') + ' · [' + row.startGap + ', ' + row.endGap + ')' :
          'Document only · no unique saved range'),
        action('Inspect saved Mention', () => mentions.inspect(async () => el('p', '',
          [target.cabinet, row.kind, row.document, row.path, row.property, row.blocks.join(', '),
            row.coordinate ? '[' + row.startGap + ', ' + row.endGap + ')' : 'No unique saved range'].join(' · ')))),
        action('Locate mention', () => follow(true)), action('Open document', () => follow(false)));
      page.append(item);
    }
    mentions.controls(saved.next);
  });
  mentions.body.prepend(here);

  const family = el('select');
  family.setAttribute('aria-label', 'Role family');
  family.append(new Option('Participant', 'participant'), new Option('Qualifier', 'qualifier'));
  const role = input('Exact role');
  let applied: { family: 'participant' | 'qualifier'; role: string } | undefined;

  /** Inspect only the chosen qualified Claim at the observed revision. */
  async function claimDetail(row: CardexSummary, scope: AbortSignal) {
    if (!row.target) throw Error('Claim identity unavailable.');
    const result = await reader.inspect?.('claims', row.target, scope);
    const record = result?.record;
    if (!record || result?.status !== 'resolved' || !sameRecord(record.target, row.target) || record.revision !== row.revision)
      throw Error('Claim changed or unavailable. Refresh this page.');
    const article = el('article');
    article.append(el('b', '', record.expression || record.name), el('small', '', record.id));
    for (const party of record.participants ?? []) article.append(el('p', '', incidence('Participant', party)));
    for (const party of record.qualifiers ?? []) article.append(el('p', '', incidence('Qualifier', party)));
    for (const [label, values] of [['Attribution', record.attribution], ['Evidence', record.evidence]])
      if (values) article.append(el('p', '', label + ' · ' + JSON.stringify(values)));
    if (result.complete === false) article.append('Incomplete inspection');
    return article;
  }
  const claims = perspective('Claims', async (cursor, scope) => {
    if (!reader.cardexRead) throw Error('Connected Claims unavailable.');
    const after = typeof cursor === 'string' ? cursor : undefined;
    const result = await reader.cardexRead(applied
      ? { kind: 'claims', roles: [{ ...applied, entity: target }], after }
      : { kind: 'connected', family: 'claims', entity: target, after }, scope);
    if (scope.aborted || !current()) return;
    const rows = result.rows.filter(row => row.type !== 'Trait');
    const label = applied ? applied.family + ' · ' + applied.role : 'Any role';
    claims.toggle.title = label;
    const { page } = claims;
    page.replaceChildren(el('strong', '', label + ' · ' + rows.length + ' on this page' +
      (rows.length < result.rows.length ? ' · Traits omitted' : '') + (result.complete ? '' : ' · partial')));
    for (const row of rows) {
      const item = el('article');
      item.dataset.claim = row.id;
      const inspect = action(row.name, () => claims.inspect(scope => claimDetail(row, scope)));
      inspect.title = row.id;
      item.append(inspect, el('small', '', row.id.slice(0, 8)));
      for (const party of row.roles ?? []) item.append(el('div', '', incidence(party.family, party)));
      if (row.moreContext) item.append('More roles in detail');
      page.append(item);
    }
    claims.controls(result.next);
  });
  const filter = el('form');
  const apply = el('button', '', 'Apply');
  role.required = true;
  filter.append(family, role, apply, action('Any role', () => { applied = undefined; return claims.load(); }));
  filter.onsubmit = event => {
    event.preventDefault();
    if (!role.value.trim()) return;
    applied = { family: family.value === 'participant' ? 'participant' : 'qualifier', role: role.value };
    void claims.load();
  };
  claims.body.prepend(filter);

  /** Verify the observed binary record and its ordered, qualified endpoints
   * in one inspection. Joined names alone cannot prove endpoint eligibility. */
  async function inspectRelationship(row: CardexSummary, scope: AbortSignal) {
    if (!row.target) throw Error('Relationship identity unavailable.');
    const result = await reader.inspect?.('relationships', row.target, scope);
    const record = result?.record;
    const [source, destination] = record?.endpoints ?? [];
    const matches = (party: KnowledgeParticipant, role: string, id: unknown) =>
      party?.role === role && party.target.id === id && sameRecord(party.target, { ...target, id: party.target.id });
    if (result?.status !== 'resolved' || !record || !sameRecord(record.target, row.target) ||
        record.revision !== row.revision || record.type !== row.type || record.endpoints?.length !== 2 ||
        !matches(source, 'source', row.source) || !matches(destination, 'target', row.destination))
      throw Error('Relationship changed or unavailable. Refresh this page.');
    return { record, source, destination };
  }

  /** Render one exact record. The destination independently admits its
   * Entity. A change while the detail is open must not redirect the action. */
  async function relationDetail(row: CardexSummary, scope: AbortSignal) {
    const { record, source, destination } = await inspectRelationship(row, scope);
    const article = el('article');
    article.append(el('b', '', record.name), el('small', '', record.id));
    for (const endpoint of [source, destination]) {
      article.append(el('p', '', (endpoint.role === 'source' ? 'Source' : 'Target') + ' · ' +
        (endpoint.name || endpoint.target.id) + ' · ' + endpoint.status), el('small', '', endpoint.target.id));
    }
    for (const [label, value] of [['Attributes', record.attributes], ['Attribution', record.attribution]])
      if (value != null) article.append(el('p', '', label + ' · ' + JSON.stringify(value)));
    if (row.direction !== 'both') {
      const other = row.direction === 'out' ? destination : source;
      const open = access.inspectEntity;
      if (other.status === 'resolved' && open) {
        article.append(action('Inspect in CARDex', async () => {
          const fresh = await inspectRelationship(row, scope);
          const endpoint = row.direction === 'out' ? fresh.destination : fresh.source;
          if (scope.aborted || !current() || !visible) return;
          if (endpoint.status !== 'resolved' || !sameRecord(endpoint.target, other.target))
            throw Error('The other Entity is no longer available.');
          await open(endpoint.target);
        }));
      } else article.append(el('small', '', 'Other Entity inspection unavailable.'));
    }
    return article;
  }

  const relations = perspective('Relations', async (cursor, scope) => {
    if (!reader.cardexRead) throw Error('Connected Relationships unavailable.');
    const after = typeof cursor === 'string' ? cursor : undefined;
    const result = await reader.cardexRead({ kind: 'connected', family: 'relationships', entity: target, after }, scope);
    if (scope.aborted || !current()) return;
    const { page } = relations;
    page.replaceChildren(el('strong', '', result.rows.length + ' on this page' + (result.complete ? '' : ' · partial')));
    for (const row of result.rows) {
      const from = row.source === target.id, to = row.destination === target.id;
      const direction = from && to ? 'both' : from ? 'out' : to ? 'in' : undefined;
      if (!direction || direction !== row.direction || typeof row.source !== 'string' || !row.destination ||
          !row.target || row.target.id !== row.id || row.target.family !== 'relationships' ||
          row.target.cabinet !== target.cabinet || row.revision == null || !row.type)
        throw Error('Invalid Relationship observation. Refresh this page.');
      const item = el('article');
      item.dataset.relationship = row.id;
      const label = direction === 'both' ? 'Both · self' : direction === 'out' ? 'Outgoing' : 'Incoming';
      const inspect = action((row.sourceName || row.source) + ' → ' + row.type + ' → ' +
        (row.targetName || row.destination), () => relations.inspect(signal => relationDetail(row, signal)));
      inspect.title = 'Inspect Relationship · ' + row.id;
      item.append(el('b', '', label), inspect);
      page.append(item);
    }
    relations.controls(result.next);
  });

  const provenance = perspective('Provenance', async (cursor, scope) => {
    if (!reader.savedDocuments) throw Error('Saved Document search unavailable.');
    const result = await reader.savedDocuments(target, typeof cursor === 'string' ? cursor : undefined, scope);
    if (scope.aborted || !current()) return;
    const { page } = provenance;
    page.replaceChildren(el('strong', '', 'Saved Documents · ' + result.coverage + ' · ' + result.rows.length + ' on this page'));
    for (const row of result.rows) {
      if (row.cabinet !== target.cabinet) throw Error('Source Cabinet changed.');
      const item = el('article');
      item.dataset.document = row.document;
      item.append(el('b', '', row.title || row.path), el('small', '', row.kind + ' · ' + row.path),
        el('small', '', row.document),
        action('Open document', () => access.follow({ row, target, signal: scope, locate: false })));
      page.append(item);
    }
    provenance.controls(result.next);
  });

  const views = [mentions, claims, relations, provenance];
  const retry = action('Refresh Entity', resolveEntity);
  retry.hidden = true;
  function withdraw(message: string) {
    headingRequest?.abort();
    ready = false;
    heading.textContent = message;
    retry.hidden = false;
    for (const view of views) { view.toggle.disabled = true; view.fold(); }
  }
  async function resolveEntity() {
    if (!current()) return;
    headingRequest = new AbortController();
    const scope = AbortSignal.any([signal, headingRequest.signal]);
    retry.hidden = true;
    try {
      const result = await reader.inspect?.('entities', target, scope);
      if (scope.aborted || !current()) return;
      if (!result || result.status !== 'resolved' || !sameRecord(result.record?.target, target))
        return withdraw('Entity · ' + (result?.status ?? 'unavailable'));
      heading.textContent = result.record!.name;
      ready = true;
      for (const view of views) view.toggle.disabled = false;
    } catch (error) { if (!scope.aborted) withdraw(String(error)); }
  }
  reader.observe(event => {
    if (event.kind === 'entities' && event.id === target.id) withdraw('Entity changed');
    else {
      if (event.kind === 'claims' || event.kind === 'entities') claims.invalidate('Claim or party changed.');
      if (event.kind === 'relationships' || event.kind === 'entities') relations.invalidate('Relationship or endpoint changed.');
    }
  }, signal);
  void resolveEntity();
  return { here, heading, retry, views,
    visibility(shown: boolean) {
      visible = shown;
      if (!shown) for (const view of views) view.suspend();
    },
  };
}
