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
import { resolveAuthoringEntity } from './semantic-authoring.mjs';
import { action, el, input, mountKnowledgeAvailability, report } from './ui.mjs';
export { mountLER } from './ler.mjs';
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
    literalTerm = initial,
    latestEntityTerm,
    cursor = 0,
    target,
    candidate;
  // Counts candidate choices and clearances within this Scry mount. An
  // A→B→A sequence supersedes a confirmation captured before either gesture.
  let candidateGeneration = 0;
  function selectAuthoringCandidate(record) {
    target = record;
    candidateGeneration++;
  }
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
    const key = candidate || v.startsWith('@') ? 'entities' : v.startsWith('/') ? 'actions' : 'passages';
    const term = v.replace(/^[*@/]/, '');
    if (key === 'entities' && term !== latestEntityTerm) {
      latestEntityTerm = term;
      selectAuthoringCandidate(undefined);
      if (!candidate) preview();
    }
    /* <site id="scry.retain-literal-term" contributes="assertion:ScryQuerySelectionIndependence"/> */
    if (key === 'passages') literalTerm = v.replace(/^\*/, '');
    // Pending replacement leaves the current selection in place. Clear stale
    // choices so a second gesture cannot act on a superseded result list.
    choices = [];
    paint();
    lookup.search(
      key,
      term,
      (data, lifetime) => {
        if (key === 'entities')
          choices = data.map((r) => ({
            name: r.name,
            choose() {
              lifetime.throwIfAborted();
              if (candidate) {
                candidate.signal.throwIfAborted();
                if (r.deleted || !r.target) throw Error('Choose an available Cabinet Entity');
                candidate.choose(r);
                dismiss();
                return;
              }
              selectAuthoringCandidate(r);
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
                selected = source.find(literalTerm);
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
  /** Confirm the captured passages with the exact chosen Entity. A changed
   * candidate or passage set during the provider check supersedes this gesture. */
  /* <site id="scry.confirm-selected-entity" contributes="assertion:FaithfulReferenceAuthorship"/> */
  async function bind() {
    if (candidate) throw Error('This Scry request is choosing a candidate');
    if (!target || !selected.length) throw Error('Select passages and an entity');
    const chosen = target;
    const confirmed = selected;
    const generation = candidateGeneration;
    const resolved = await resolveAuthoringEntity(knowledge, chosen, signal);
    if (candidate || candidateGeneration !== generation || selected !== confirmed)
      throw Error('The selected Entity or passages changed. Confirm the current selection.');
    if (!source.link) throw Error('This source permits passage inspection only');
    source.link(resolved, confirmed);
    source.restore();
    dismiss();
  }
  panel.append(
    query,
    el('small', '', '* text · @ entity · / actions'),
    results,
    action('Select all matches', () => {
      selected = source.find(literalTerm);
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
  mountKnowledgeAvailability(panel, knowledge, signal);
  // Explicit offers may reuse a resident Scry. They share its lookup registry,
  // and never acquire its passage writer or commit an interpretation.
  function chooseCandidate(request) {
    request.signal.throwIfAborted();
    candidate = request;
    selectAuthoringCandidate(undefined);
    for (const button of panel.querySelectorAll(':scope > button'))
      if (button.textContent !== 'Check Knowledge availability') button.hidden = true;
    query.value = '@';
    status.textContent = 'Choose a candidate for ' + request.label;
    query.focus();
    search();
  }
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
  return { query, chooseCandidate };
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
