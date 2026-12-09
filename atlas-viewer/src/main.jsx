/**
 * Own the Atlas browser workspace: one or two panes, one selected tab per pane, route history, finder, delayed previews and reading-board pins.
 * The fetched catalogue is the source of document content; persisted workspace state contains navigation and layout only.
 *
 * Glossary
 * Pane — One independently selected and scrolled set of tabs in the Atlas browser.
 * Route — The file, optional anchor and optional one-based line interval encoded in the browser hash.
 * Board card — A pinned document identified by its repository path, positioned in integer grid cells.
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
import { deepLink, groupFor, groups, loadSaved, save, searchIndex, titleOf, views } from './model';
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
const newPane = (id = 'overview') => ({
  key: crypto.randomUUID(),
  tabs: [
    {
      id,
    },
  ],
  selected: id,
});
const cleanTarget = (t) => ({
  id: t.id,
  anchor: t.anchor || '',
  line: Number(t.line) || 0,
  end: Number(t.end) || 0,
  jump: Date.now(),
});
/**
 * Replace a target with the same file ID or append a tab, then select it.
 * A changed anchor in one document reuses its tab.
 */
function addTab(pane, target) {
  const item = cleanTarget(target);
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
function route() {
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
  const saved = loadSaved('workspace', {});
  const target = route();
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
    panes.push(newPane());
  }
  const active = Math.min(saved.active === 1 ? 1 : 0, panes.length - 1);
  if (target && (saved.url !== location.hash || panes[active].selected !== target.id)) {
    panes[active] = addTab(panes[active], target);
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
  const index = useMemo(() => searchIndex(docs), [docs]);
  const [board, setBoard] = useState(() => loadSaved('board', []));
  useEffect(() => save('board', board), [board]);
  const selection = panes[active].selected;
  const selectedDoc = byId.get(selection);
  /**
   * Cancel a scheduled preview and dismiss the visible popover immediately or after its grace period.
   */
  function dismiss(now = false) {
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
  function open(target, beside = false, origin = active, history = true) {
    if (!target?.id) {
      return;
    }
    dismiss(true);
    setMobile(false);
    if (history && location.hash !== deepLink(target)) {
      window.history.pushState(null, '', deepLink(target));
    }
    setWorkspace((old) => {
      const next = [...old.panes];
      const dest = beside ? (origin === 0 ? 1 : 0) : Math.min(origin, next.length - 1);
      next[dest] = addTab(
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
      deepLink({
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
    dismiss(true);
    if (
      location.hash !==
      deepLink({
        id,
      })
    ) {
      window.history.pushState(
        null,
        '',
        deepLink({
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
            ...newPane(),
            key: pane.key,
          };
    }
    window.history.replaceState(
      null,
      '',
      deepLink({
        id: next[focus].selected,
      }),
    );
    setWorkspace({
      panes: next,
      active: focus,
    });
    dismiss(true);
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
  function closeBeside() {
    const keep = panes[0];
    window.history.replaceState(
      null,
      '',
      deepLink({
        id: keep.selected,
      }),
    );
    setWorkspace({
      panes: [keep],
      active: 0,
    });
    dismiss(true);
  }
  /**
   * Schedule a link popover for this origin pane.
   * Another hovered link or a dismissed preview cancels pending work.
   */
  function refPreview(link, target, pane) {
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
    save('workspace', {
      ...workspace,
      url: location.hash,
    });
    document.title = titleOf(selection, byId) + ' · Architecture Atlas';
  }, [workspace, selection, byId]);
  useEffect(() => {
    const media = matchMedia('(max-width: 800px)');
    /**
     * Follow the narrow-screen media query when choosing the split orientation.
     */
    function change() {
      setVertical(media.matches);
    }
    media.addEventListener('change', change);
    return () => media.removeEventListener('change', change);
  }, []);
  useEffect(() => {
    const key = (e) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setFinder((f) => !f);
      }
      if (e.key === 'Escape') {
        dismiss(true);
        setMobile(false);
      }
    };
    const pop = () =>
      open(
        route() || {
          id: 'overview',
        },
        false,
        active,
        false,
      );
    window.addEventListener('keydown', key);
    window.addEventListener('popstate', pop);
    return () => {
      window.removeEventListener('keydown', key);
      window.removeEventListener('popstate', pop);
    };
  }, [active]);
  useLayoutEffect(() => {
    if (panes.length !== 2) {
      return;
    }
    const direction = vertical ? 'vertical' : 'horizontal';
    const split = Split([...splitHost.current.querySelectorAll(':scope > .pane')], {
      direction,
      sizes: loadSaved('split:' + direction, [50, 50]),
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
      onDragEnd: (sizes) => save('split:' + direction, sizes),
    });
    const gutter = splitHost.current.querySelector('.gutter');
    /**
     * Adjust the splitter in response to arrow keys using its current sizes.
     */
    function key(e) {
      if (!['ArrowLeft', 'ArrowUp', 'ArrowRight', 'ArrowDown'].includes(e.key)) {
        return;
      }
      e.preventDefault();
      const curr = split.getSizes()[0];
      const n = Math.max(
        18,
        Math.min(82, curr + (['ArrowLeft', 'ArrowUp'].includes(e.key) ? -5 : 5)),
      );
      split.setSizes([n, 100 - n]);
      save('split:' + direction, split.getSizes());
    }
    gutter.addEventListener('keydown', key);
    return () => {
      gutter.removeEventListener('keydown', key);
      split.destroy();
    };
  }, [panes.length, vertical]);
  /**
   * Select a built-in view, catalogue document or cited source for this tab.
   * Bind its navigation callbacks to the pane that owns it.
   */
  function content(item, p) {
    const action = (target, beside) => open(target, beside, p);
    if (item.id === 'overview') {
      return <Overview docs={docs} onOpen={action} />;
    }
    if (item.id === 'library' || item.id.startsWith('group:')) {
      return <Library docs={docs} group={item.id.split(':')[1]} onOpen={action} />;
    }
    if (item.id === 'graph') {
      return <GraphView docs={docs} onOpen={action} />;
    }
    if (item.id === 'board') {
      return <Board docs={docs} byId={byId} items={board} setItems={setBoard} onOpen={action} />;
    }
    if (item.id === 'entities') {
      return <Entities byId={byId} onOpen={action} />;
    }
    if (item.id === 'maturity') {
      return <Maturity byId={byId} onOpen={action} />;
    }
    const doc = byId.get(item.id);
    return doc ? (
      <DocumentReader
        pinned={board.some((t) => t.i === doc.id)}
        onPin={() => setBoard((items) => pinDocument(items, doc.id))}
        doc={doc}
        target={item}
        pane={panes[p].key}
        onOpen={action}
        onPreview={(link, t) => refPreview(link, t, p)}
        onHide={dismiss}
      />
    ) : (
      <SourceReader target={item} pane={panes[p].key} onOpen={action} />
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
            open({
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
                open({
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
              const [label, Icon, color] = groupFor(g);
              return (
                <button
                  key={g}
                  className={
                    'nav-item collection-nav ' + (selection === 'group:' + g ? 'active' : '')
                  }
                  onClick={() =>
                    open({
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
                ? groupFor(selectedDoc.collection)[0]
                : views[selection] || titleOf(selection, byId)}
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
                            title={titleOf(tab.id, byId)}
                            onClick={() => selectTab(p, tab.id)}
                          >
                            <Icon size={14} />
                            <span>{titleOf(tab.id, byId)}</span>
                          </button>
                          {(pane.tabs.length > 1 || tab.id !== 'overview') && (
                            <button
                              className="tab-close"
                              title="Close tab"
                              aria-label={'Close ' + titleOf(tab.id, byId)}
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
                        ? closeBeside()
                        : open(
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
                  {content(item, p)}
                </div>
              </section>
            );
          })}
        </div>
      </main>
      {finder && (
        <Finder docs={docs} index={index} onOpen={open} onClose={() => setFinder(false)} />
      )}
      {preview && (
        <Preview
          preview={preview}
          byId={byId}
          onOpen={(t, beside) => open(t, beside, preview.pane)}
          hold={() => clearTimeout(hideTimer.current)}
          onHide={dismiss}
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
