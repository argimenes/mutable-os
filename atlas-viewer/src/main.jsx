/**
 * Own the Atlas browser workspace: one or two panes, one selected tab per pane, route history, finder, delayed previews and reading-board pins.
 * The fetched catalogue is the source of document content; persisted workspace state contains navigation and layout only.
 *
 * Glossary
 * [Pane](../../metamorphosis/ontology/glossary.md#term-atlas-pane) — One independently selected and scrolled set of tabs in the Atlas browser.
 * [Route](../../metamorphosis/ontology/glossary.md#term-route) — The file, optional anchor and optional one-based line interval encoded in the browser hash.
 * [Board card](../../metamorphosis/ontology/glossary.md#term-board-card) — A pinned document identified by its repository path, positioned in integer grid cells.
 */
import React, { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { createRoot } from 'react-dom/client';
import Split from 'split.js';
import {
  ChevronRight,
  Columns2,
  FileCode2,
  FileText,
  FolderOpen,
  Grid2X2,
  Layers3,
  LayoutDashboard,
  LibraryBig,
  ListTree,
  Menu,
  Network,
  Orbit,
  PanelLeftClose,
  Plus,
  RotateCw,
  Search,
  TableProperties,
  X,
} from 'lucide-react';
import { DocumentReader, SourceReader } from './Reader';
import Entities from './Entities';
import Board, { pinDocument } from './Board';
import { Finder, Preview } from './Overlays';
import { GraphView, Library, Maturity, Overview } from './Views';
import {
  deepLink as encodeTargetHash,
  groupFor as getCollectionPresentation,
  groups,
  loadSaved as readBrowserPreference,
  save as persistBrowserPreference,
  searchIndex as createCatalogueSearchIndex,
  titleOf as resolveTargetTitle,
  views,
} from './model';
import '@fontsource-variable/dm-sans/wght.css';
import '@fontsource/instrument-serif/latin-400.css';
import './style.css';
const nav = [
  ['overview', Grid2X2],
  ['library', LibraryBig],
  ['graph', Network],
  ['entities', ListTree],
  ['maturity', TableProperties],
  ['board', LayoutDashboard],
];
const viewIcons = Object.fromEntries(nav);
const createReadingPane = (id = 'overview') => ({
  /** Stable browser-local pane identity that survives tab changes. */
  key: crypto.randomUUID(),
  /** Ordered saved targets for this pane; a newly created pane starts with one. */
  tabs: [
    {
      id,
    },
  ],
  /** Target id of the tab currently visible within this pane. */
  selected: id,
});
const normaliseNavigationTarget = (target) => ({
  /** File, collection or built-in view identifier. */
  id: target.id,
  /** Heading fragment without the hash, or empty when absent. */
  anchor: target.anchor || '',
  /** One-based first source line, with zero denoting no line target. */
  line: Number(target.line) || 0,
  /** Inclusive one-based final source line, or zero when omitted. */
  end: Number(target.end) || 0,
  /** Epoch milliseconds used to trigger navigation again when reopening the same target. */
  jump: Date.now(),
});
/**
 * Replace a target with the same file ID or append a tab, then select it.
 * A changed anchor in one document reuses its tab.
 */
function selectOrAppendTab(pane, target) {
  const item = normaliseNavigationTarget(target);
  const tabs = pane.tabs.some((t) => t.id === item.id)
    ? pane.tabs.map((t) => (t.id === item.id ? item : t))
    : [...pane.tabs, item];
  return {
    ...pane,
    tabs,
    selected: item.id,
  };
}
/**
 * Decode the browser hash into a navigation target.
 * A missing file parameter leaves the shell on its saved or default route.
 */
function readLocationTarget() {
  const params = new URLSearchParams(location.hash.slice(1));
  return params.get('file')
    ? {
        id: params.get('file'),
        anchor: params.get('anchor'),
        line: params.get('line'),
        end: params.get('end'),
      }
    : null;
}
/**
 * Rebuild at most two panes from browser-local state and reconcile them with the current hash before first render.
 */
function restoreWorkspace() {
  const saved = readBrowserPreference('workspace', {});
  const target = readLocationTarget();
  const panes = (Array.isArray(saved.panes) ? saved.panes : [])
    .slice(0, 2)
    .filter(
      (p) =>
        p?.tabs?.length &&
        p.tabs.every((t) => typeof t.id === 'string') &&
        p.tabs.some((t) => t.id === p.selected),
    )
    .map((p, i) => ({
      ...p,
      key: p.key || 'pane' + i,
      tabs: p.tabs.map((t) => ({
        id: t.id,
      })),
    }));
  if (!panes.length) {
    panes.push(createReadingPane());
  }
  const active = Math.min(saved.active === 1 ? 1 : 0, panes.length - 1);
  if (target && (saved.url !== location.hash || panes[active].selected !== target.id)) {
    panes[active] = selectOrAppendTab(panes[active], target);
  }
  return {
    panes,
    active,
  };
}
/**
 * Route catalogue targets among panes and maintain their tab sets.
 * Effects own browser history, splitter geometry, local settings and transient preview timers.
 */
function Shell({ docs, onReload }) {
  const [workspace, setWorkspace] = useState(restoreWorkspace);
  const { panes, active } = workspace;
  const [finder, setFinder] = useState(false);
  const [mobile, setMobile] = useState(false);
  const [preview, setPreview] = useState(null);
  const [vertical, setVertical] = useState(() => matchMedia('(max-width: 800px)').matches);
  const splitHost = useRef(null);
  const showTimer = useRef();
  const hideTimer = useRef();
  const hovered = useRef();
  const byId = useMemo(() => new Map(docs.map((d) => [d.id, d])), [docs]);
  const index = useMemo(() => createCatalogueSearchIndex(docs), [docs]);
  const [board, setBoard] = useState(() => readBrowserPreference('board', []));
  useEffect(() => persistBrowserPreference('board', board), [board]);
  const selection = panes[active].selected;
  const selectedDoc = byId.get(selection);
  /**
   * Cancel a scheduled preview and dismiss the visible popover immediately or after its grace period.
   */
  function dismissLinkPreview(now = false) {
    clearTimeout(showTimer.current);
    clearTimeout(hideTimer.current);
    hovered.current = null;
    if (now) {
      setPreview(null);
    } else {
      hideTimer.current = setTimeout(() => setPreview(null), 230);
    }
  }
  /**
   * Resolve the destination pane from the originating pane and beside flag.
   * Update route history when requested, then select or create the tab.
   */
  function openTargetInPane(
    target,
    beside = false,
    originPaneIndex = active,
    recordHistoryEntry = true,
  ) {
    if (!target?.id) {
      return;
    }
    dismissLinkPreview(true);
    setMobile(false);
    if (recordHistoryEntry && location.hash !== encodeTargetHash(target)) {
      window.history.pushState(null, '', encodeTargetHash(target));
    }
    setWorkspace((old) => {
      const next = [...old.panes];
      const dest = beside
        ? originPaneIndex === 0
          ? 1
          : 0
        : Math.min(originPaneIndex, next.length - 1);
      next[dest] = selectOrAppendTab(
        next[dest] || {
          key: crypto.randomUUID(),
          tabs: [],
        },
        target,
      );
      return {
        panes: next,
        active: dest,
      };
    });
  }
  /**
   * Activate an existing pane and replace the hash with its selected target without adding a history entry.
   */
  function focusPane(p) {
    if (p === active) {
      return;
    }
    window.history.replaceState(
      null,
      '',
      encodeTargetHash({
        id: panes[p].selected,
      }),
    );
    setWorkspace((old) => ({
      ...old,
      active: p,
    }));
  }
  /**
   * Select an existing file within one pane, activate that pane and synchronize its browser route.
   */
  function selectTab(p, id) {
    dismissLinkPreview(true);
    if (
      location.hash !==
      encodeTargetHash({
        id,
      })
    ) {
      window.history.pushState(
        null,
        '',
        encodeTargetHash({
          id,
        }),
      );
    }
    setWorkspace((old) => ({
      active: p,
      panes: old.panes.map((pane, n) =>
        n === p
          ? {
              ...pane,
              selected: id,
              tabs: pane.tabs.map((t) =>
                t.id === id
                  ? {
                      id,
                    }
                  : t,
              ),
            }
          : pane,
      ),
    }));
  }
  /**
   * Close one tab and choose a surviving selection.
   * Preserve a usable primary pane when its last tab closes.
   */
  function closeTab(p, id) {
    const next = [...panes];
    const pane = next[p];
    const closingTabIndex = pane.tabs.findIndex((t) => t.id === id);
    const tabs = pane.tabs.filter((t) => t.id !== id);
    let focus = active;
    if (!tabs.length && next.length > 1) {
      next.splice(p, 1);
      focus = 0;
    } else {
      next[p] = tabs.length
        ? {
            ...pane,
            tabs,
            selected:
              pane.selected === id
                ? tabs[Math.min(closingTabIndex, tabs.length - 1)].id
                : pane.selected,
          }
        : {
            ...createReadingPane(),
            key: pane.key,
          };
    }
    window.history.replaceState(
      null,
      '',
      encodeTargetHash({
        id: next[focus].selected,
      }),
    );
    setWorkspace({
      panes: next,
      active: focus,
    });
    dismissLinkPreview(true);
  }
  useLayoutEffect(() => {
    for (const tab of splitHost.current.querySelectorAll('[role="tab"][aria-selected="true"]')) {
      tab.scrollIntoView({
        block: 'nearest',
        inline: 'nearest',
      });
    }
  }, [panes]);
  /**
   * Keep the primary pane and restore its route when comparison ends.
   */
  function closeComparisonPane() {
    const keep = panes[0];
    window.history.replaceState(
      null,
      '',
      encodeTargetHash({
        id: keep.selected,
      }),
    );
    setWorkspace({
      panes: [keep],
      active: 0,
    });
    dismissLinkPreview(true);
  }
  /**
   * Schedule a link popover for this origin pane.
   * Another hovered link or a dismissed preview cancels pending work.
   */
  function scheduleCitationPreview(link, target, pane) {
    clearTimeout(hideTimer.current);
    if (hovered.current === link) {
      return;
    }
    clearTimeout(showTimer.current);
    hovered.current = link;
    showTimer.current = setTimeout(() => {
      const box = link.getBoundingClientRect();
      setPreview({
        target,
        pane,
        x: Math.max(8, Math.min(innerWidth - 356, box.left)),
        y: box.bottom + 258 < innerHeight ? box.bottom + 7 : Math.max(8, box.top - 249),
      });
    }, 320);
  }
  useEffect(() => {
    persistBrowserPreference('workspace', {
      ...workspace,
      url: location.hash,
    });
    document.title = resolveTargetTitle(selection, byId) + ' · Architecture Atlas';
  }, [workspace, selection, byId]);
  useEffect(() => {
    const media = matchMedia('(max-width: 800px)');
    /**
     * Follow the narrow-screen media query when choosing the split orientation.
     */
    function applyMediaOrientation() {
      setVertical(media.matches);
    }
    media.addEventListener('change', applyMediaOrientation);
    return () => media.removeEventListener('change', applyMediaOrientation);
  }, []);
  useEffect(() => {
    const handleFinderAndDismissKeys = (e) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setFinder((f) => !f);
      }
      if (e.key === 'Escape') {
        dismissLinkPreview(true);
        setMobile(false);
      }
    };
    const restoreRouteFromHistory = () =>
      openTargetInPane(
        readLocationTarget() || {
          id: 'overview',
        },
        false,
        active,
        false,
      );
    window.addEventListener('keydown', handleFinderAndDismissKeys);
    window.addEventListener('popstate', restoreRouteFromHistory);
    return () => {
      window.removeEventListener('keydown', handleFinderAndDismissKeys);
      window.removeEventListener('popstate', restoreRouteFromHistory);
    };
  }, [active]);
  useLayoutEffect(() => {
    if (panes.length !== 2) {
      return;
    }
    const direction = vertical ? 'vertical' : 'horizontal';
    const split = Split([...splitHost.current.querySelectorAll(':scope > .pane')], {
      direction,
      sizes: readBrowserPreference('split:' + direction, [50, 50]),
      minSize: vertical ? 130 : 210,
      gutterSize: 7,
      gutter: () => {
        const el = document.createElement('div');
        el.className = 'gutter';
        el.tabIndex = 0;
        el.setAttribute('role', 'separator');
        el.setAttribute('aria-label', 'Resize reading panes');
        el.setAttribute('aria-orientation', vertical ? 'horizontal' : 'vertical');
        return el;
      },
      onDragEnd: (sizes) => persistBrowserPreference('split:' + direction, sizes),
    });
    const gutter = splitHost.current.querySelector('.gutter');
    /**
     * Adjust the splitter in response to arrow keys using its current sizes.
     */
    function resizeSplitWithArrowKey(e) {
      if (!['ArrowLeft', 'ArrowUp', 'ArrowRight', 'ArrowDown'].includes(e.key)) {
        return;
      }
      e.preventDefault();
      const currentPrimaryPercent = split.getSizes()[0];
      const nextPrimaryPercent = Math.max(
        18,
        Math.min(82, currentPrimaryPercent + (['ArrowLeft', 'ArrowUp'].includes(e.key) ? -5 : 5)),
      );
      split.setSizes([nextPrimaryPercent, 100 - nextPrimaryPercent]);
      persistBrowserPreference('split:' + direction, split.getSizes());
    }
    gutter.addEventListener('keydown', resizeSplitWithArrowKey);
    return () => {
      gutter.removeEventListener('keydown', resizeSplitWithArrowKey);
      split.destroy();
    };
  }, [panes.length, vertical]);
  /**
   * Select a built-in view, catalogue document or cited source for this tab.
   * Bind its navigation callbacks to the pane that owns it.
   */
  function renderPaneTarget(item, p) {
    const openFromThisPane = (target, beside) => openTargetInPane(target, beside, p);
    if (item.id === 'overview') {
      return <Overview docs={docs} onOpen={openFromThisPane} />;
    }
    if (item.id === 'library' || item.id.startsWith('group:')) {
      return <Library docs={docs} group={item.id.split(':')[1]} onOpen={openFromThisPane} />;
    }
    if (item.id === 'graph') {
      return <GraphView docs={docs} onOpen={openFromThisPane} />;
    }
    if (item.id === 'board') {
      return (
        <Board
          docs={docs}
          byId={byId}
          items={board}
          setItems={setBoard}
          onOpen={openFromThisPane}
        />
      );
    }
    if (item.id === 'entities') {
      return <Entities byId={byId} onOpen={openFromThisPane} />;
    }
    if (item.id === 'maturity') {
      return <Maturity byId={byId} onOpen={openFromThisPane} />;
    }
    const doc = byId.get(item.id);
    return doc ? (
      <DocumentReader
        pinned={board.some((t) => t.i === doc.id)}
        onPin={() => setBoard((items) => pinDocument(items, doc.id))}
        doc={doc}
        target={item}
        pane={panes[p].key}
        onOpen={openFromThisPane}
        onPreview={(link, t) => scheduleCitationPreview(link, t, p)}
        onHide={dismissLinkPreview}
      />
    ) : (
      <SourceReader target={item} pane={panes[p].key} onOpen={openFromThisPane} />
    );
  }
  return (
    <div className="app">
      {mobile && (
        <button className="scrim" aria-label="Close navigation" onClick={() => setMobile(false)} />
      )}
      <aside className={'sidebar ' + (mobile ? 'shown' : '')}>
        <button
          className="brand"
          onClick={() =>
            openTargetInPane({
              id: 'overview',
            })
          }
        >
          <span className="brand-symbol">
            <Orbit size={24} />
          </span>
          <span>
            Architecture Atlas<small>Metamorphosis</small>
          </span>
        </button>
        <nav>
          <div className="nav-label">Workspace</div>
          {nav.map(([id, Icon]) => (
            <button
              key={id}
              className={'nav-item ' + (selection === id ? 'active' : '')}
              onClick={() =>
                openTargetInPane({
                  id,
                })
              }
            >
              <Icon size={17} />
              {views[id]}
            </button>
          ))}
          <div className="nav-label second">Collections</div>
          {Object.keys(groups)
            .filter((g) => g !== 'workspace' && docs.some((d) => d.collection === g))
            .map((g) => {
              const [label, Icon, color] = getCollectionPresentation(g);
              return (
                <button
                  key={g}
                  className={
                    'nav-item collection-nav ' + (selection === 'group:' + g ? 'active' : '')
                  }
                  onClick={() =>
                    openTargetInPane({
                      id: 'group:' + g,
                    })
                  }
                >
                  <Icon
                    size={16}
                    style={{
                      color,
                    }}
                  />
                  {label}
                </button>
              );
            })}
        </nav>
        <div className="local">
          <span className="local-icon">
            <Layers3 size={17} />
          </span>
          <span>
            <strong>Local workspace</strong>
            <small>
              <i />
              Connected
            </small>
          </span>
          <button
            title="Reload Atlas from disk"
            aria-label="Reload Atlas from disk"
            onClick={onReload}
          >
            <RotateCw size={14} />
          </button>
        </div>
      </aside>
      <main>
        <header className="topbar">
          <button
            className="mobile-menu"
            aria-label="Open navigation"
            onClick={() => setMobile(true)}
          >
            <Menu size={20} />
          </button>
          <div className="breadcrumb">
            <Layers3 size={15} />
            <span>Metamorphosis</span>
            <ChevronRight size={13} />
            <strong>
              {selectedDoc
                ? getCollectionPresentation(selectedDoc.collection)[0]
                : views[selection] || resolveTargetTitle(selection, byId)}
            </strong>
          </div>
          <button className="search-launch" onClick={() => setFinder(true)}>
            <Search size={15} /> <span>Search atlas…</span>
            <kbd>{/Mac/i.test(navigator.platform) ? '⌘' : 'Ctrl'} K</kbd>
          </button>
        </header>
        <div className={'panes ' + (vertical ? 'vertical' : '')} ref={splitHost}>
          {panes.map((pane, p) => {
            const item = pane.tabs.find((t) => t.id === pane.selected);
            return (
              <section
                key={pane.key}
                aria-label={'Reading pane ' + (p + 1)}
                className={'pane ' + (p === active ? 'focused' : '')}
                onFocusCapture={() => focusPane(p)}
                onPointerDown={() => focusPane(p)}
              >
                <div className="tabbar">
                  <div className="tabs" role="tablist">
                    {pane.tabs.map((tab) => {
                      const Icon =
                        viewIcons[tab.id] ||
                        (byId.has(tab.id)
                          ? FileText
                          : tab.id.startsWith('group:')
                            ? FolderOpen
                            : FileCode2);
                      return (
                        <div
                          className={'tab ' + (pane.selected === tab.id ? 'selected' : '')}
                          key={tab.id}
                        >
                          <button
                            role="tab"
                            aria-selected={pane.selected === tab.id}
                            title={resolveTargetTitle(tab.id, byId)}
                            onClick={() => selectTab(p, tab.id)}
                          >
                            <Icon size={14} />
                            <span>{resolveTargetTitle(tab.id, byId)}</span>
                          </button>
                          {(pane.tabs.length > 1 || tab.id !== 'overview') && (
                            <button
                              className="tab-close"
                              title="Close tab"
                              aria-label={'Close ' + resolveTargetTitle(tab.id, byId)}
                              onClick={() => closeTab(p, tab.id)}
                            >
                              <X size={12} />
                            </button>
                          )}
                        </div>
                      );
                    })}
                  </div>
                  <button
                    className="tab-add"
                    title="Find a document"
                    aria-label="Find a document"
                    onClick={() => setFinder(true)}
                  >
                    <Plus size={15} />
                  </button>
                  <button
                    className="split-action"
                    title={p === 1 ? 'Close second pane' : 'Open current view beside'}
                    aria-label={p === 1 ? 'Close second pane' : 'Open current view beside'}
                    onClick={() =>
                      p === 1
                        ? closeComparisonPane()
                        : openTargetInPane(
                            {
                              id: item.id,
                            },
                            true,
                            p,
                          )
                    }
                  >
                    {p === 1 ? <PanelLeftClose size={16} /> : <Columns2 size={16} />}
                  </button>
                </div>
                <div key={item.id} className="pane-body">
                  {renderPaneTarget(item, p)}
                </div>
              </section>
            );
          })}
        </div>
      </main>
      {finder && (
        <Finder
          docs={docs}
          index={index}
          onOpen={openTargetInPane}
          onClose={() => setFinder(false)}
        />
      )}
      {preview && (
        <Preview
          preview={preview}
          byId={byId}
          onOpen={(t, beside) => openTargetInPane(t, beside, preview.pane)}
          hold={() => clearTimeout(hideTimer.current)}
          onHide={dismissLinkPreview}
        />
      )}
    </div>
  );
}
/**
 * Fetch the catalogue for initial mount and explicit reload.
 * Route errors to the reload screen and supply the currently loaded documents to the shell.
 */
function App() {
  const [docs, setDocs] = useState();
  const [error, setError] = useState('');
  const refresh = useCallback(async () => {
    try {
      const res = await fetch('/api/atlas');
      if (!res.ok) {
        throw Error('Unable to read the Atlas.');
      }
      setDocs((await res.json()).docs);
      setError('');
    } catch (e) {
      setError(e.message);
    }
  }, []);
  useEffect(() => {
    refresh();
  }, [refresh]);
  if (error) {
    return (
      <div className="boot">
        <Orbit />
        <h1>Workspace unavailable</h1>
        <p>{error}</p>
        <button onClick={refresh}>Try again</button>
      </div>
    );
  }
  return docs ? (
    <Shell docs={docs} onReload={refresh} />
  ) : (
    <div className="boot">
      <Orbit />
      <p>Opening the Atlas…</p>
    </div>
  );
}
createRoot(document.getElementById('root')).render(<App />);
