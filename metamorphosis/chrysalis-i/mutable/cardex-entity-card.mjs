/** Library-card presentation owned by one selected CARDex Entity.
 * The caller retains one small navigation state while visiting a connected
 * record or draft. Source observations are bounded and owned by this mount.
 * Neither tab selection nor source rendering carries mutation authority.
 *
 * Glossary
 * [Entity](../../ontology/glossary.md#concept-entity) — qualified record.
 * [Occurrence](../../ontology/glossary.md#term-occurrence) — mounted view lifetime.
 * [Viewport](../../ontology/glossary.md#term-viewport) — visible scrolled pane.
 */
import { action, el } from './ui.mjs';

/** Capture the selected record's view-local state. Scroll values are CSS
 * pixels from the owning Window body's top, cursors belong to their reader. */
export function newEntityCardState(target) {
  return { target, tab: 'overview', sourcePage: 0, sectionPages: {},
    membership: { mode: 'latest', cursors: [undefined] }, scroll: {}, focus: {} };
}

export function sameEntityCardTarget(state, target) {
  const previous = state?.target;
  return previous && target && previous.cabinet === target.cabinet &&
    previous.namespace === target.namespace && previous.family === target.family &&
    previous.id === target.id;
}

/** Reuse the desktop's existing titlebar as the masthead. The display name
 * already belongs to the selected composition root; withdraw it when that
 * read lifetime ends. Embedders without the stock Window remain supported. */
export function presentLibraryCardMasthead(panel, cabinetLabel, lifetime) {
  const titlebar = panel.parentElement?.querySelector(':scope > .titlebar');
  if (!titlebar) return;
  const title = titlebar.querySelector('strong');
  if (title?.textContent === 'Cardex') title.textContent = 'CARDex';
  if (!cabinetLabel) return;
  const label = el('span', 'cardex-cabinet-label', cabinetLabel);
  label.title = cabinetLabel;
  const close = titlebar.querySelector('.close');
  titlebar.insertBefore(label, close);
  lifetime.addEventListener('abort', () => label.remove(), { once: true });
}

/** Present a saved source page using only its existing admitted rows. The
 * Documents view deduplicates by exact Document identity and source format
 * within that page. Coverage and counts never claim wider completeness. */
function renderSourcePage(host, page, tab, index, navigate, refresh, follow) {
  const title = tab === 'mentions' ? 'Saved mentions' : 'Documents represented on this page';
  host.replaceChildren(el('h4', '', title));
  if (page.coverage !== 'current') host.append(el('p', '', 'Saved mention coverage is ' + page.coverage + '.'));
  if (page.coverage === 'current' && !page.rows.length)
    host.append(el('p', '', tab === 'mentions' ? 'No indexed saved mentions.' : 'No represented Documents on this page.'));
  if (tab === 'mentions') {
    const list = el('ul', 'cardex-source-list');
    for (const row of page.rows) {
      const sourceName = row.title && row.title !== row.path ? row.title + ' (' + row.path + ')' : row.path;
      const range = row.coordinate ? ' [' + row.startGap + ', ' + row.endGap + ')' :
        row.kind === 'native' ? ' · exact range coverage unavailable' : '';
      const item = el('li');
      item.append(el('strong', '', sourceName), el('small', '', [
        row.blocks.join(', ') + range, row.kind === 'historical' ? 'Codex' : 'Native',
      ].filter(Boolean).join(' · ')));
      if (follow) item.append(action('Locate mention', () => follow(row, true)),
        action('Open document', () => follow(row, false)));
      list.append(item);
    }
    if (page.rows.length) host.append(list);
  } else {
    const documents = new Map();
    for (const row of page.rows) {
      const key = JSON.stringify([row.document, row.kind]);
      let document = documents.get(key);
      if (!document) documents.set(key, document = { row, count: 0 });
      document.count++;
    }
    const list = el('ul', 'cardex-source-list');
    for (const { row, count } of documents.values()) {
      const item = el('li');
      item.append(follow ? action(row.title || row.path, () => follow(row, false), 'cardex-source-link')
        : el('strong', '', row.title ?? row.path),
        el('small', '', [row.title && row.title !== row.path ? row.path : '',
          row.kind === 'historical' ? 'Codex' : 'Native', count + ' mention(s) on this page'].filter(Boolean).join(' · ')));
      list.append(item);
    }
    if (documents.size) host.append(list);
  }
  const controls = el('div', 'pager');
  if (index > 0) controls.append(action('First page', () => navigate(0)));
  controls.append(action('Refresh', refresh));
  if (page.next !== null) controls.append(action(tab === 'mentions' ? 'More saved mentions' : 'More represented Documents', () => navigate(page.next)));
  host.append(controls);
}

/** Mount the selected Entity's identity and mutually exclusive tab panel.
 * Panel interests retire on tab change. A pending source page belongs to the
 * source pair, so switching between Mentions and Documents shares the read.
 * A settled page is retained only within that pair's current observation.
 * Returning from another record retains the page number and reacquires it. */
export function mountLibraryEntityCard(host, {
  record, reader, lifetime, followSource, state, scrollHost, back, edit, mountOverview, mountQueries,
}) {
  const scope = new AbortController();
  const signal = AbortSignal.any([lifetime, scope.signal]);
  const identity = el('div', 'cardex-identity');
  const toolbar = el('div', 'cardex-identity-toolbar');
  const backButton = action('Back to Entities', back, 'cardex-back');
  backButton.setAttribute('aria-label', 'Back to Entities');
  backButton.dataset.cardexFocus = 'catalogue';
  toolbar.append(backButton);
  if (edit) {
    const editButton = action('Edit Entity', edit, 'cardex-primary');
    editButton.dataset.cardexFocus = 'edit-entity';
    toolbar.append(editButton);
  }
  const metadata = el('div', 'cardex-identity-fields');
  function identityField(label, value, className = '') {
    const field = el('div', 'cardex-identity-field ' + className);
    field.append(el('span', '', label + ':'), el('strong', '', value || '—'));
    return field;
  }
  metadata.append(identityField('Type', record.type), identityField('Aliases', record.aliases?.join(', ')),
    identityField('Description', record.description, 'cardex-description'));
  identity.append(toolbar, el('h2', 'cardex-entity-name', record.name), metadata);
  const tabBar = el('div', 'cardex-entity-tabs');
  tabBar.setAttribute('role', 'tablist');
  tabBar.setAttribute('aria-label', 'Selected Entity views');
  const tabPanel = el('section', 'cardex-entity-tab-panel');
  tabPanel.setAttribute('role', 'tabpanel');
  tabPanel.tabIndex = 0;
  tabPanel.id = 'cardex-entity-panel-' + crypto.randomUUID();
  host.replaceChildren(identity, tabBar, tabPanel);

  const views = [['overview', 'Overview'], ['mentions', 'Mentions'], ['documents', 'Documents']];
  if (mountQueries) views.push(['queries', 'Queries']);
  const buttons = new Map();
  let active;
  let tabScope;
  let overview;
  let sourcePage;
  let sourceRequest;
  // Keep a settled page's action lifetime until it is replaced. A refresh
  // can supersede an opening negotiation even within the same tab.
  let displayedPage;
  let sourceIndex = state.sourcePage;
  signal.addEventListener('abort', () => tabScope?.abort(), { once: true });

  function isSource(tab) {
    return tab === 'mentions' || tab === 'documents';
  }

  function capturePosition() {
    if (!active) return;
    state.scroll[active] = scrollHost.scrollTop;
    const focus = host.ownerDocument.activeElement;
    if (host.contains(focus) && focus.dataset.cardexFocus) state.focus[active] = focus.dataset.cardexFocus;
  }

  /** Restore only the still-current panel after its bounded initial read settles. */
  function restorePosition(tab, restoreFocus = false) {
    requestAnimationFrame(() => {
      if (signal.aborted || active !== tab) return;
      scrollHost.scrollTop = state.scroll[tab] ?? 0;
      if (restoreFocus && state.focus[tab]) {
        const control = [...host.querySelectorAll('[data-cardex-focus]')]
          .find(node => node.dataset.cardexFocus === state.focus[tab]);
        control?.focus({ preventScroll: true });
      }
    });
  }

  function showSourcePage() {
    if (!isSource(active) || signal.aborted) return;
    if (!sourcePage) {
      tabPanel.replaceChildren(el('p', '', 'Loading saved source page…'));
      return;
    }
    const interest = AbortSignal.any([signal, tabScope.signal, displayedPage.signal]);
    renderSourcePage(tabPanel, sourcePage, active, sourceIndex, loadSourcePage, () => loadSourcePage(sourceIndex),
      followSource && ((row, locate) => followSource({ row, locate, target: record.target,
        signal: interest })));
  }

  /** Load one existing saved-source page through the exact Entity reader.
   * If a newer page or unrelated tab supersedes it, the old answer cannot
   * publish. The owner page number is retained only on successful delivery. */
  async function loadSourcePage(index) {
    displayedPage?.abort();
    sourceRequest?.abort();
    const request = new AbortController();
    sourceRequest = request;
    sourcePage = undefined;
    showSourcePage();
    try {
      const result = await reader.inspect('entities', record.target,
        AbortSignal.any([signal, request.signal]), undefined, index);
      if (request.signal.aborted || signal.aborted || !isSource(active)) return;
      if (!sameEntityCardTarget({ target: record.target }, result.record?.target) || !result.savedSources)
        throw Error('Saved source coverage unavailable for this Entity.');
      displayedPage = request;
      sourcePage = result.savedSources;
      sourceIndex = state.sourcePage = index;
      showSourcePage();
      restorePosition(active);
    } catch (error) {
      if (request.signal.aborted || signal.aborted || !isSource(active)) return;
      tabPanel.replaceChildren(el('p', '', 'Unavailable · ' + error.message),
        action('Retry saved sources', () => loadSourcePage(index)));
    } finally {
      if (sourceRequest === request) sourceRequest = undefined;
    }
  }

  function selectTab(tab, initial = false) {
    if (!buttons.has(tab) || signal.aborted || active === tab) return;
    capturePosition();
    if (isSource(active) && !isSource(tab)) {
      sourceRequest?.abort();
      sourceRequest = sourcePage = undefined;
    }
    tabScope?.abort();
    overview?.close();
    overview = undefined;
    tabScope = new AbortController();
    const tabLifetime = AbortSignal.any([signal, tabScope.signal]);
    active = state.tab = tab;
    for (const [key, button] of buttons) {
      button.setAttribute('aria-selected', String(key === tab));
      button.tabIndex = key === tab ? 0 : -1;
    }
    tabPanel.setAttribute('aria-labelledby', buttons.get(tab).id);
    tabPanel.replaceChildren();
    if (tab === 'overview') {
      overview = mountOverview(tabPanel, tabLifetime, state.sectionPages);
      overview.ready.then(() => restorePosition(tab, initial));
    } else if (isSource(tab)) {
      showSourcePage();
      if (!sourcePage && !sourceRequest) void loadSourcePage(sourceIndex);
      else if (sourcePage) restorePosition(tab, initial);
    } else {
      mountQueries(tabPanel, tabScope, state.membership, () => restorePosition(tab, initial));
    }
  }

  for (const [key, label] of views) {
    const button = action(label, () => selectTab(key));
    button.setAttribute('role', 'tab');
    button.setAttribute('aria-controls', tabPanel.id);
    button.id = tabPanel.id + '-' + key;
    button.dataset.cardexFocus = 'tab-' + key;
    button.addEventListener('keydown', event => {
      const index = views.findIndex(view => view[0] === key);
      const navigation = { ArrowLeft: index + views.length - 1, ArrowRight: index + 1, Home: 0, End: views.length - 1 };
      if (!Object.hasOwn(navigation, event.key)) return;
      event.preventDefault();
      const next = buttons.get(views[navigation[event.key] % views.length][0]);
      for (const other of buttons.values()) other.tabIndex = other === next ? 0 : -1;
      next.focus();
    });
    buttons.set(key, button);
    tabBar.append(button);
  }
  selectTab(buttons.has(state.tab) ? state.tab : 'overview', true);
  return {
    close() {
      capturePosition();
      tabScope?.abort();
      scope.abort();
      sourceRequest?.abort();
      overview?.close();
    },
    refresh(family) {
      // Hidden sections incur no reads. The next Overview activation always
      // reacquires its bounded current pages from their existing owner.
      if (overview) overview.refresh(family);
    },
  };
}
