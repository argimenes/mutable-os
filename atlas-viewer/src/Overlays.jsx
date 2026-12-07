import React, { useEffect, useRef, useState } from 'react';
import {
  ArrowDownLeft,
  ArrowUpRight,
  Columns2,
  FileText,
  Search,
  X,
} from 'lucide-react';
import { fetchSource } from './Reader';
import { groupFor, sourceLabel, titleOf } from './model';

function searchHit(doc, query) {
  const q = query.trim().toLowerCase(),
    words = q.split(/\s+/);
  if (!q) return { doc };
  const lines = doc.text.split('\n');
  const exact =
    /^[a-z][\w.-]*$/.test(q) &&
    lines.findIndex((l) => l.toLowerCase().includes('id="' + q + '"'));
  const row =
    typeof exact === 'number' && exact >= 0
      ? exact
      : lines.findIndex(
          (l) =>
            !l.startsWith('#') &&
            words.every((w) => l.toLowerCase().includes(w))
        );
  const heading = doc.headings.filter((h) => h.line <= row).at(-1);
  const anchor =
    typeof exact === 'number' && exact >= 0
      ? q
      : words.every((w) => doc.title.toLowerCase().includes(w))
        ? ''
        : heading?.anchor;
  const clean = (line) =>
    (line || '')
      .replace(/\[([^\]]+)\]\([^)]+\)/g, '$1')
      .replace(/<a [^>]+><\/a>|[*|#]/g, '')
      .trim();
  let excerpt = clean(lines[row]);
  if (!excerpt && row >= 0)
    excerpt = clean(lines.slice(row + 1).find((l) => l.trim()));
  const first = excerpt.toLowerCase().indexOf(words[0]);
  return {
    doc,
    anchor,
    excerpt:
      (first > 65 ? '…' : '') +
      excerpt.slice(Math.max(0, first - 60), Math.max(0, first - 60) + 155),
  };
}

export function Finder({ docs, index, onOpen, onClose }) {
  const dialog = useRef(null),
    list = useRef(null);
  const [query, setQuery] = useState(''),
    [cursor, setCursor] = useState(0);
  const byId = React.useMemo(() => new Map(docs.map((d) => [d.id, d])), [docs]);
  const results = React.useMemo(
    () =>
      query.trim()
        ? index
            .search(query)
            .slice(0, 60)
            .map((r) => searchHit(byId.get(r.id), query))
        : docs
            .filter((d) => d.id.includes('phase-reports/'))
            .reverse()
            .map((doc) => ({ doc })),
    [query, byId, docs, index]
  );
  useEffect(() => {
    dialog.current.showModal();
  }, []);
  useEffect(() => {
    list.current?.children[cursor]?.scrollIntoView({ block: 'nearest' });
  }, [cursor]);
  function choose(hit) {
    if (hit) {
      onClose();
      onOpen({ id: hit.doc.id, anchor: hit.anchor });
    }
  }
  return (
    <dialog
      className="finder"
      ref={dialog}
      onCancel={onClose}
      onClick={(e) => {
        if (e.target === dialog.current) onClose();
      }}
      aria-label="Search the atlas"
    >
      <div className="finder-inner">
        <div className="finder-input">
          <Search size={20} />
          <input
            autoFocus
            placeholder="Search the atlas…"
            aria-label="Search titles and document text"
            value={query}
            onChange={(e) => {
              setQuery(e.target.value);
              setCursor(0);
            }}
            onKeyDown={(e) => {
              if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
                e.preventDefault();
                setCursor((i) =>
                  Math.max(
                    0,
                    Math.min(
                      results.length - 1,
                      i + (e.key === 'ArrowDown' ? 1 : -1)
                    )
                  )
                );
              }
              if (e.key === 'Enter') choose(results[cursor]);
            }}
          />
          <button aria-label="Close search" onClick={onClose}>
            <X size={16} />
          </button>
        </div>
        <small className="finder-label">
          {query ? 'Search results' : 'Phase reports'}
        </small>
        <div ref={list} className="finder-list">
          {results.map((hit, i) => {
            const { doc: d, excerpt: sample } = hit;
            return (
              <button
                key={d.id}
                className={i === cursor ? 'current' : ''}
                onClick={() => choose(hit)}
              >
                <FileText size={16} />
                <span>
                  <small>{groupFor(d.collection)[0]}</small>
                  <strong>{d.title}</strong>
                  {sample && <p>{sample}</p>}
                </span>
                <ArrowDownLeft size={14} />
              </button>
            );
          })}
          {!results.length && <p className="empty">No matching documents.</p>}
        </div>
      </div>
    </dialog>
  );
}
export function Preview({ preview, byId, onOpen, hold, onHide }) {
  const [content, setContent] = useState('');
  const { id, anchor, line } = preview.target,
    doc = byId.get(id);
  useEffect(() => {
    const abort = new AbortController();
    setContent('');
    if (doc) {
      const page = new DOMParser().parseFromString(doc.html, 'text/html');
      const at = anchor
        ? page.querySelector(
            '[data-anchor="' +
              CSS.escape(anchor) +
              '"],[id="' +
              CSS.escape(anchor) +
              '"]'
          )
        : null;
      const row = at?.closest('tr,li');
      const block = row || at?.closest('p,h1,h2,h3,h4') || at;
      const excerpt =
        row?.textContent ||
        [block?.textContent, block?.nextElementSibling?.textContent]
          .filter(Boolean)
          .join(' ') ||
        doc.summary;
      setContent(excerpt.trim().slice(0, 420));
    } else
      fetchSource(id, abort.signal, line || 1)
        .then((result) =>
          setContent(
            result.text !== undefined
              ? result.text
              : String(result.files?.length || 0) + ' source files'
          )
        )
        .catch((e) => {
          if (!abort.signal.aborted) setContent(e.message);
        });
    return () => abort.abort();
  }, [doc, id, anchor, line]);
  return (
    <aside
      aria-label="Reference preview"
      className="preview"
      style={{ left: preview.x, top: preview.y }}
      onMouseEnter={hold}
      onMouseLeave={() => onHide()}
      onFocus={hold}
      onBlur={(e) => {
        if (!e.currentTarget.contains(e.relatedTarget)) onHide();
      }}
    >
      <small>
        {doc ? groupFor(doc.collection)[0] : sourceLabel(id)}
        {line ? ' · Line ' + line : ''}
      </small>
      <h3>{titleOf(id, byId)}</h3>
      {doc ? <p>{content}</p> : <pre>{content || 'Loading…'}</pre>}
      <footer>
        <button onClick={() => onOpen(preview.target)}>
          Open <ArrowUpRight size={13} />
        </button>
        <button onClick={() => onOpen(preview.target, true)}>
          Open beside <Columns2 size={13} />
        </button>
      </footer>
    </aside>
  );
}
