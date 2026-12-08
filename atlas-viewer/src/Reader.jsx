import React, { useEffect, useLayoutEffect, useRef, useState } from 'react';
import {
  AlignLeft,
  ArrowUpRight,
  Braces,
  FileCode2,
  ListTree,
  Pin,
} from 'lucide-react';
import {
  basename,
  deepLink,
  groupFor,
  loadSaved,
  save,
  sourceLabel,
  targetOf,
} from './model';

let mermaidReady,
  sequence = 0;
function getMermaid() {
  if (!mermaidReady)
    mermaidReady = new Promise((resolve, reject) => {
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
        mermaidReady = null;
        reject(Error('Diagram renderer unavailable.'));
      };
      document.head.append(tag);
    });
  return mermaidReady;
}
function findAnchor(root, anchor) {
  if (!anchor) return;
  return root.querySelector(
    '[data-anchor="' +
      CSS.escape(anchor) +
      '"],[id="' +
      CSS.escape(anchor) +
      '"]'
  );
}
export async function fetchSource(id, signal, previewLine) {
  const response = await fetch(
    '/api/source?file=' +
      encodeURIComponent(id) +
      (previewLine ? '&previewLine=' + previewLine : ''),
    { signal }
  );
  const body = await response.json();
  if (!response.ok) throw Error(body.error || 'Source unavailable.');
  return body;
}
function useReadingPosition(ref, target, pane, ready) {
  const restore = useRef(() => {});
  useLayoutEffect(() => {
    const node = ref.current;
    if (!node || !ready) return;
    const key = 'reading:' + pane + ':' + target.id;
    const initial = loadSaved(key, { top: 0 });
    let userMoved = false,
      timer;
    function position() {
      if (userMoved) return;
      const explicit = target.line ? 'L' + target.line : target.anchor;
      const dest = findAnchor(node, explicit || initial.anchor);
      if (dest) {
        const top =
          node.scrollTop +
          dest.getBoundingClientRect().top -
          node.getBoundingClientRect().top;
        node.scrollTop = Math.max(
          0,
          top + (explicit ? -22 : initial.offset || 0)
        );
      } else node.scrollTop = initial.top || 0;
    }
    function capture() {
      const top = node.getBoundingClientRect().top;
      let marker;
      for (const h of node.querySelectorAll('h1[id],h2[id],h3[id],h4[id]')) {
        if (h.getBoundingClientRect().top > top + 5) break;
        marker = h;
      }
      save(key, {
        top: node.scrollTop,
        anchor: marker?.id,
        offset: marker ? top - marker.getBoundingClientRect().top : 0,
      });
    }
    function scrolled() {
      clearTimeout(timer);
      timer = setTimeout(capture, 120);
    }
    function manual() {
      userMoved = true;
    }
    restore.current = position;
    position();
    node.addEventListener('scroll', scrolled);
    window.addEventListener('pagehide', capture);
    const events = ['wheel', 'touchstart', 'pointerdown', 'keydown'];
    events.forEach((e) => node.addEventListener(e, manual, { passive: true }));
    return () => {
      clearTimeout(timer);
      if (node.isConnected) capture();
      node.removeEventListener('scroll', scrolled);
      window.removeEventListener('pagehide', capture);
      events.forEach((e) => node.removeEventListener(e, manual));
      restore.current = () => {};
    };
  }, [target.id, target.jump, pane, ready]);
  return restore;
}
export function DocumentReader({
  doc,
  target,
  pane,
  onOpen,
  onPreview,
  onHide,
  pinned,
  onPin,
}) {
  const scroll = useRef(null),
    article = useRef(null);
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
      if (!href) continue;
      link.removeAttribute('data-file');
      link.href = href;
      link.target = '_blank';
      link.rel = 'noopener noreferrer';
    }
    let live = true;
    const figures = Array.from(
      article.current.querySelectorAll('figure.diagram')
    );
    if (!figures.length) return;
    const run = async () => {
      for (const figure of figures) {
        if (!live) return;
        const details = figure.querySelector('details'),
          output = figure.querySelector('.diagram-output');
        try {
          const mermaid = await getMermaid();
          if (!live) return;
          const { svg } = await mermaid.render(
            'atlasDiagram' + ++sequence,
            details.querySelector('code').textContent
          );
          if (!live) return;
          output.innerHTML = svg;
          details.open = false;
        } catch (error) {
          if (live) {
            output.textContent = 'Diagram unavailable · ' + error.message;
            details.open = true;
          }
        }
        if (live) restore.current();
      }
    };
    run();
    return () => {
      live = false;
    };
  }, [doc, restore]);
  function linkEvent(e) {
    const link = e.target.closest?.('a[data-file]');
    if (!link) return;
    if (e.type === 'keydown') {
      if (e.altKey && e.key === 'Enter') {
        e.preventDefault();
        onHide(true);
        onOpen(targetOf(link), true);
      }
      return;
    }
    if (e.type === 'click') {
      if (e.ctrlKey || e.metaKey || e.shiftKey || e.altKey) return;
      e.preventDefault();
      onHide(true);
      onOpen(targetOf(link));
    } else onPreview(link, targetOf(link));
  }
  const meta = Object.entries(doc.metadata);
  // Memoise the raw markup so local toolbar updates preserve rendered diagrams.
  const markup = React.useMemo(() => ({ __html: doc.html }), [doc]);
  return (
    <>
      <div className="reader-tools">
        <span>
          <AlignLeft size={14} />
          {groupFor(doc.collection)[0]}
        </span>
        <button
          className="pin-action"
          title={pinned ? 'Pinned to reading board' : 'Pin to reading board'}
          aria-label={
            pinned ? 'Pinned to reading board' : 'Pin to reading board'
          }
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
              if (e.target.value)
                onOpen({ id: doc.id, anchor: e.target.value });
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
                <b>{key}</b>{' '}
                {typeof v === 'object' ? JSON.stringify(v) : String(v)}
              </span>
            ))}
            {doc.warning}
          </div>
        )}
        <article
          className="markdown"
          ref={article}
          dangerouslySetInnerHTML={markup}
          onClick={linkEvent}
          onKeyDown={linkEvent}
          onMouseOver={linkEvent}
          onFocus={linkEvent}
          onMouseOut={(e) => {
            if (
              e.target.closest('a[data-file]') !==
              e.relatedTarget?.closest?.('a[data-file]')
            )
              onHide();
          }}
          onBlur={() => onHide()}
        />
      </div>
    </>
  );
}
export function SourceReader({ target, pane, onOpen }) {
  const [state, setState] = useState({}),
    [go, setGo] = useState('');
  const scroll = useRef(null);
  useEffect(() => {
    const abort = new AbortController();
    setState({});
    fetchSource(target.id, abort.signal)
      .then((result) => setState({ result }))
      .catch((e) => {
        if (!abort.signal.aborted) setState({ error: e.message });
      });
    return () => abort.abort();
  }, [target.id]);
  useReadingPosition(scroll, target, pane, !!state.result);
  const lines = React.useMemo(
    () => state.result?.text?.split(/\r?\n/) || [],
    [state.result]
  );
  const [highlight, setHighlight] = useState();
  useEffect(() => {
    let active = true;
    setHighlight(null);
    if (state.result?.text && state.result.text.length < 350000)
      import('./highlight')
        .then((m) => {
          const result = m.highlightLines(target.id, state.result.text);
          if (active) setHighlight(result);
        })
        .catch(() => {});
    return () => {
      active = false;
    };
  }, [state.result, target.id]);
  return (
    <>
      <div className="reader-tools">
        <span>
          <FileCode2 size={15} />
          {sourceLabel(target.id)} / Source
        </span>
        {lines.length > 0 && (
          <form
            onSubmit={(e) => {
              e.preventDefault();
              const line = Math.max(1, Math.min(lines.length, Number(go) || 1));
              onOpen({ id: target.id, line });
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
            {state.result.files.length === 0 && (
              <p>No inspectable text files in this directory.</p>
            )}
            {state.result.files.map((id) => (
              <button key={id} onClick={() => onOpen({ id })}>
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
                  target.line > 0 &&
                  target.line <= i + 1 &&
                  i + 1 <= (target.end || target.line)
                    ? 'selected-line'
                    : ''
                }
              >
                <a
                  href={deepLink({ id: target.id, line: i + 1 })}
                  onClick={(e) => {
                    e.preventDefault();
                    onOpen({ id: target.id, line: i + 1 });
                  }}
                >
                  {i + 1}
                </a>
                {highlight ? (
                  <code
                    dangerouslySetInnerHTML={{ __html: highlight[i] || ' ' }}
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
