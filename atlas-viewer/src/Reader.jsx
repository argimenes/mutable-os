/**
 * Render one workspace pane as catalogue Markdown or cited source.
 * Reading position belongs to the pane and document together.
 * Diagram rendering, source reads and syntax colouring can finish after navigation, so their results are scoped to the effect that requested them.
 *
 * Glossary
 * [Pane](../../metamorphosis/ontology/glossary.md#term-atlas-pane) — One independently selected and scrolled set of tabs in the Atlas browser.
 * [Anchor](../../metamorphosis/ontology/glossary.md#term-document-link-anchor) — A named destination inside a document, such as a heading ID or an explicit reference marker.
 * [Cited source](../../metamorphosis/ontology/glossary.md#term-cited-source) — A repository path linked by a catalogue document, inspected through the local source API.
 * [Route](../../metamorphosis/ontology/glossary.md#term-route) — The file, optional anchor and optional one-based line interval encoded in the browser hash.
 */
import React, { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { AlignLeft, ArrowUpRight, Braces, FileCode2, ListTree, Pin } from 'lucide-react';
import {
  basename,
  deepLink as encodeTargetHash,
  groupFor as getCollectionPresentation,
  loadSaved as readBrowserPreference,
  save as persistBrowserPreference,
  sourceLabel as getSourceRepositoryLabel,
  targetOf as readCitationTarget,
} from './model';
let mermaidLoadPromise;
let diagramSequence = 0;
/**
 * Load the bundled diagram renderer once per page.
 * Reset the shared promise after a script-load failure so another document can retry.
 */
function loadOrReuseMermaidRenderer() {
  if (!mermaidLoadPromise) {
    mermaidLoadPromise = new Promise((resolve, reject) => {
      const tag = document.createElement('script');
      tag.src = '/mermaid.min.js';
      tag.onload = () => {
        window.mermaid.initialize({
          startOnLoad: false,
          securityLevel: 'strict',
          theme: 'neutral',
          fontFamily: 'DM Sans Variable, sans-serif',
          suppressErrorRendering: true,
        });
        resolve(window.mermaid);
      };
      tag.onerror = () => {
        mermaidLoadPromise = null;
        reject(Error('Diagram renderer unavailable.'));
      };
      document.head.append(tag);
    });
  }
  return mermaidLoadPromise;
}
/**
 * Look up an escaped document heading, explicit Atlas anchor or one-based source line within this pane.
 */
function findPaneAnchor(root, anchor) {
  if (!anchor) {
    return;
  }
  return root.querySelector(
    '[data-anchor="' + CSS.escape(anchor) + '"],[id="' + CSS.escape(anchor) + '"]',
  );
}
/**
 * Read a cited path through the server’s source policy.
 * An optional one-based preview line requests a bounded excerpt.
 * Forward the caller’s cancellation signal.
 */
async function fetchCitedSource(repositoryPath, signal, previewLineNumber) {
  const response = await fetch(
    '/api/source?file=' +
      encodeURIComponent(repositoryPath) +
      (previewLineNumber ? '&previewLine=' + previewLineNumber : ''),
    {
      signal,
    },
  );
  const body = await response.json();
  if (!response.ok) {
    throw Error(body.error || 'Source unavailable.');
  }
  return body;
}
/**
 * Restore an explicit link or a saved location when content is ready.
 * Return a callback for layout shifts caused by diagrams.
 * User input ends automatic repositioning for the current target.
 */
function useReadingPosition(ref, target, pane, ready) {
  const restore = useRef(() => {});
  useLayoutEffect(() => {
    const node = ref.current;
    if (!node || !ready) {
      return;
    }
    const key = 'reading:' + pane + ':' + target.id;
    const initial = readBrowserPreference(key, {
      top: 0,
    });
    let userMoved = false;
    let timer;
    /**
     * Translate the target’s viewport position into pane scroll pixels.
     * Preserve a saved heading offset or leave a small margin for an explicit citation jump.
     */
    function restoreScrollPosition() {
      if (userMoved) {
        return;
      }
      const explicit = target.line ? 'L' + target.line : target.anchor;
      const dest = findPaneAnchor(node, explicit || initial.anchor);
      if (dest) {
        const top =
          node.scrollTop + dest.getBoundingClientRect().top - node.getBoundingClientRect().top;
        node.scrollTop = Math.max(0, top + (explicit ? -22 : initial.offset || 0));
      } else {
        node.scrollTop = initial.top || 0;
      }
    }
    /**
     * Record scrollTop and the nearest preceding heading so a restored document can tolerate shifts in content above that heading.
     */
    function saveScrollPosition() {
      const top = node.getBoundingClientRect().top;
      let marker;
      for (const h of node.querySelectorAll('h1[id],h2[id],h3[id],h4[id]')) {
        if (h.getBoundingClientRect().top > top + 5) {
          break;
        }
        marker = h;
      }
      persistBrowserPreference(key, {
        top: node.scrollTop,
        anchor: marker?.id,
        offset: marker ? top - marker.getBoundingClientRect().top : 0,
      });
    }
    /**
     * Coalesce successive browser scroll events into one reading-position write after the scroll settles.
     */
    function schedulePositionSave() {
      clearTimeout(timer);
      timer = setTimeout(saveScrollPosition, 120);
    }
    /**
     * Stop layout-driven restoration as soon as the reader interacts with the pane.
     */
    function endAutomaticRestore() {
      userMoved = true;
    }
    restore.current = restoreScrollPosition;
    restoreScrollPosition();
    node.addEventListener('scroll', schedulePositionSave);
    window.addEventListener('pagehide', saveScrollPosition);
    const events = ['wheel', 'touchstart', 'pointerdown', 'keydown'];
    events.forEach((e) =>
      node.addEventListener(e, endAutomaticRestore, {
        passive: true,
      }),
    );
    return () => {
      clearTimeout(timer);
      if (node.isConnected) {
        saveScrollPosition();
      }
      node.removeEventListener('scroll', schedulePositionSave);
      window.removeEventListener('pagehide', saveScrollPosition);
      events.forEach((e) => node.removeEventListener(e, endAutomaticRestore));
      restore.current = () => {};
    };
  }, [target.id, target.jump, pane, ready]);
  return restore;
}
/**
 * Install catalogue HTML and enhance its local trial links and Mermaid fences.
 * Keep the original diagram source visible on render failure.
 */
export function DocumentReader({ doc, target, pane, onOpen, onPreview, onHide, pinned, onPin }) {
  const scroll = useRef(null);
  const article = useRef(null);
  const restore = useReadingPosition(scroll, target, pane, true);
  useEffect(() => {
    // Only reviewed local trials have an executable build.
    const trials = new Map([
      ['atlas-viewer/prototypes/chrysalis.html', '/prototypes/chrysalis.html'],
      ['metamorphosis/chrysalis-i/html/i1.html', '/prototypes/i1.html'],
      ['metamorphosis/chrysalis-i/html/i1-solid.html', '/prototypes/i1-solid.html'],
    ]);
    for (const link of article.current.querySelectorAll('a[data-file]')) {
      const href = trials.get(link.dataset.file);
      if (!href) {
        continue;
      }
      link.removeAttribute('data-file');
      link.href = href;
      link.target = '_blank';
      link.rel = 'noopener noreferrer';
    }
    let live = true;
    const figures = Array.from(article.current.querySelectorAll('figure.diagram'));
    if (!figures.length) {
      return;
    }
    /** Render the current document’s Mermaid fences in order. Each awaited load or render can outlive this pane, so check the effect’s lifetime again before publishing SVG or restoring scroll. */
    const renderMountedDiagrams = async () => {
      for (const figure of figures) {
        if (!live) {
          return;
        }
        const details = figure.querySelector('details');
        const output = figure.querySelector('.diagram-output');
        try {
          const mermaid = await loadOrReuseMermaidRenderer();
          if (!live) {
            return;
          }
          diagramSequence++;
          const { svg } = await mermaid.render(
            'atlasDiagram' + diagramSequence,
            details.querySelector('code').textContent,
          );
          if (!live) {
            return;
          }
          output.innerHTML = svg;
          details.open = false;
        } catch (error) {
          if (live) {
            output.textContent = 'Diagram unavailable · ' + error.message;
            details.open = true;
          }
        }
        if (live) {
          restore.current();
        }
      }
    };
    renderMountedDiagrams();
    return () => {
      live = false;
    };
  }, [doc, restore]);
  /**
   * Open an ordinary citation within this pane, preview on hover or focus, and allow Alt+Enter to open beside it.
   * Leave modified browser clicks to the browser.
   */
  function handleCitationInteraction(e) {
    const link = e.target.closest?.('a[data-file]');
    if (!link) {
      return;
    }
    if (e.type === 'keydown') {
      if (e.altKey && e.key === 'Enter') {
        e.preventDefault();
        onHide(true);
        onOpen(readCitationTarget(link), true);
      }
      return;
    }
    if (e.type === 'click') {
      if (e.ctrlKey || e.metaKey || e.shiftKey || e.altKey) {
        return;
      }
      e.preventDefault();
      onHide(true);
      onOpen(readCitationTarget(link));
    } else {
      onPreview(link, readCitationTarget(link));
    }
  }
  const meta = Object.entries(doc.metadata);
  // Memoise the raw markup so local toolbar updates preserve rendered diagrams.
  const markup = React.useMemo(
    () => ({
      __html: doc.html,
    }),
    [doc],
  );
  return (
    <>
      <div className="reader-tools">
        <span>
          <AlignLeft size={14} />
          {getCollectionPresentation(doc.collection)[0]}
        </span>
        <button
          className="pin-action"
          title={pinned ? 'Pinned to reading board' : 'Pin to reading board'}
          aria-label={pinned ? 'Pinned to reading board' : 'Pin to reading board'}
          disabled={pinned}
          onClick={onPin}
        >
          <Pin size={13} />
          {pinned ? 'Pinned' : 'Pin'}
        </button>
        <label className="outline">
          <ListTree size={14} />
          <select
            aria-label="Document outline"
            value=""
            onChange={(e) => {
              if (e.target.value) {
                onOpen({
                  id: doc.id,
                  anchor: e.target.value,
                });
              }
            }}
          >
            <option value="">Outline</option>
            {doc.headings.map((h) => (
              <option key={h.anchor} value={h.anchor}>
                {'　'.repeat(Math.max(0, h.level - 2)) + h.label}
              </option>
            ))}
          </select>
        </label>
      </div>
      <div className="reading-scroll" ref={scroll} tabIndex="0">
        {(meta.length > 0 || doc.model.length > 0 || doc.warning) && (
          <div className="metadata">
            {doc.model.map((m) => (
              <span key={m}>{m}</span>
            ))}
            {meta.map(([key, v]) => (
              <span key={key}>
                <b>{key}</b> {typeof v === 'object' ? JSON.stringify(v) : String(v)}
              </span>
            ))}
            {doc.warning}
          </div>
        )}
        <article
          className="markdown"
          ref={article}
          dangerouslySetInnerHTML={markup}
          onClick={handleCitationInteraction}
          onKeyDown={handleCitationInteraction}
          onMouseOver={handleCitationInteraction}
          onFocus={handleCitationInteraction}
          onMouseOut={(e) => {
            if (e.target.closest('a[data-file]') !== e.relatedTarget?.closest?.('a[data-file]')) {
              onHide();
            }
          }}
          onBlur={() => onHide()}
        />
      </div>
    </>
  );
}
/**
 * Read one cited source or directory.
 * A new path aborts the prior read; syntax colouring is optional and limited by source length in UTF-16 units.
 */
export function SourceReader({ target, pane, onOpen }) {
  const [state, setState] = useState({});
  const [go, setGo] = useState('');
  const scroll = useRef(null);
  useEffect(() => {
    const abort = new AbortController();
    setState({});
    fetchCitedSource(target.id, abort.signal)
      .then((result) =>
        setState({
          result,
        }),
      )
      .catch((e) => {
        if (!abort.signal.aborted) {
          setState({
            error: e.message,
          });
        }
      });
    return () => abort.abort();
  }, [target.id]);
  useReadingPosition(scroll, target, pane, !!state.result);
  const lines = React.useMemo(() => state.result?.text?.split(/\r?\n/) || [], [state.result]);
  const [highlight, setHighlight] = useState();
  useEffect(() => {
    let active = true;
    setHighlight(null);
    // Cap optional colouring work by UTF-16 input length. Plain rendering stays available above this policy limit.
    if (state.result?.text && state.result.text.length < 350000) {
      import('./highlight')
        .then(({ highlightLines: highlightSourceByLine }) => {
          const result = highlightSourceByLine(target.id, state.result.text);
          if (active) {
            setHighlight(result);
          }
        })
        .catch(() => {});
    }
    return () => {
      active = false;
    };
  }, [state.result, target.id]);
  return (
    <>
      <div className="reader-tools">
        <span>
          <FileCode2 size={15} />
          {getSourceRepositoryLabel(target.id)} / Source
        </span>
        {lines.length > 0 && (
          <form
            onSubmit={(e) => {
              e.preventDefault();
              const line = Math.max(1, Math.min(lines.length, Number(go) || 1));
              onOpen({
                id: target.id,
                line,
              });
              setGo('');
            }}
          >
            <input
              aria-label="Go to source line"
              placeholder="Go to line…"
              type="number"
              min="1"
              max={lines.length}
              value={go}
              onChange={(e) => setGo(e.target.value)}
            />
          </form>
        )}
      </div>
      <div className="reading-scroll code-scroll" ref={scroll} tabIndex="0">
        <div className="source-heading">
          <Braces size={22} />
          <h2>{basename(target.id)}</h2>
          <code>{target.id}</code>
        </div>
        {state.error ? (
          <p className="empty">{state.error}</p>
        ) : !state.result ? (
          <p className="empty">Loading source…</p>
        ) : state.result.files ? (
          <div className="listing">
            {state.result.files.length === 0 && <p>No inspectable text files in this directory.</p>}
            {state.result.files.map((id) => (
              <button
                key={id}
                onClick={() =>
                  onOpen({
                    id,
                  })
                }
              >
                {basename(id)}
                <ArrowUpRight size={13} />
              </button>
            ))}
          </div>
        ) : (
          <pre className="source-code">
            {lines.map((line, i) => (
              <div
                key={i}
                data-anchor={'L' + (i + 1)}
                className={
                  target.line > 0 && target.line <= i + 1 && i + 1 <= (target.end || target.line)
                    ? 'selected-line'
                    : ''
                }
              >
                <a
                  href={encodeTargetHash({
                    id: target.id,
                    line: i + 1,
                  })}
                  onClick={(e) => {
                    e.preventDefault();
                    onOpen({
                      id: target.id,
                      line: i + 1,
                    });
                  }}
                >
                  {i + 1}
                </a>
                {highlight ? (
                  <code
                    dangerouslySetInnerHTML={{
                      __html: highlight[i] || ' ',
                    }}
                  />
                ) : (
                  <code>{line || ' '}</code>
                )}
              </div>
            ))}
          </pre>
        )}
      </div>
    </>
  );
}

// Retain the established module names used by external consumers.
export { fetchCitedSource as fetchSource };
