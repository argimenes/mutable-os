/**
 * The Atlas finder and citation popover open targets through the workspace shell.
 * The finder derives excerpts from catalogue text.
 * A popover reads rendered Markdown locally or requests a bounded source excerpt for a cited file.
 *
 * Glossary
 * [Finder](../../metamorphosis/ontology/glossary.md#term-finder) — The search dialog that ranks catalogue documents and resolves matches to navigation targets.
 * [Anchor](../../metamorphosis/ontology/glossary.md#term-document-link-anchor) — A named destination inside a document, such as a heading ID or an explicit reference marker.
 * [Cited source](../../metamorphosis/ontology/glossary.md#term-cited-source) — A repository path linked by a catalogue document, inspected through the local source API.
 */
import React, { useEffect, useRef, useState } from 'react';
import { ArrowDownLeft, ArrowUpRight, Columns2, FileText, Search, X } from 'lucide-react';
import { fetchSource as fetchCitedSource } from './Reader';
import {
  groupFor as getCollectionPresentation,
  sourceLabel as getSourceRepositoryLabel,
  titleOf as resolveTargetTitle,
} from './model';
/**
 * Give the shell one delayed citation preview for all its panes. The waiting
 * link belongs to this mounted hook and the visible target retains its origin
 * pane for beside-navigation. Leaving a link starts a grace period so the
 * pointer can reach the popover. Unmounting releases both pending timeouts.
 */
export function useCitationPreview() {
  // Both delays are inherited interaction policy in milliseconds. A 320 ms
  // dwell suppresses previews during incidental passes. The 230 ms grace
  // lets a reader cross the gap to the popover. No calibration is recorded.
  const [preview, setPreview] = useState(null);
  const showTimer = useRef();
  const hideTimer = useRef();
  const hovered = useRef();

  useEffect(() => () => {
    clearTimeout(showTimer.current);
    clearTimeout(hideTimer.current);
  }, []);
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
      // Fixed-position CSS pixels from the viewport origin. The width allowance
      // is 340 px for the card plus 16 px of edge space; keep at least 8 px at
      // the left. The inherited 258/249 px height allowances estimate room for
      // the content below/above the link, with a 7 px gap below. No measured
      // height or calibration underlies these vertical placement estimates.
      setPreview({
        target,
        pane,
        x: Math.max(8, Math.min(innerWidth - 356, box.left)),
        y: box.bottom + 258 < innerHeight ? box.bottom + 7 : Math.max(8, box.top - 249),
      });
    }, 320);
  }
  /** Keep the current preview open while the pointer is over its own controls. */
  const holdCitationPreview = () => clearTimeout(hideTimer.current);
  return { preview, scheduleCitationPreview, dismissLinkPreview, holdCitationPreview };
}

/**
 * Choose a target and an excerpt inside an already-ranked document.
 * Prefer an explicit anchor, then a title match, then the heading preceding the matching body line.
 */
function describeSearchHit(doc, query) {
  const normalizedQuery = query.trim().toLowerCase();
  const words = normalizedQuery.split(/\s+/);
  if (!normalizedQuery) {
    return {
      doc,
    };
  }
  const lines = doc.text.split('\n');
  // An anchor ID can name a table row with no visible text. Search markup first,
  // then use body text only if the document has no explicit anchor match.
  let matchedLine = -1;
  if (/^[a-z][\w.-]*$/.test(normalizedQuery)) {
    matchedLine = lines.findIndex((line) =>
      line.toLowerCase().includes('id="' + normalizedQuery + '"'),
    );
  }
  let anchor;
  if (matchedLine >= 0) {
    anchor = normalizedQuery;
  } else {
    matchedLine = lines.findIndex(
      (line) => !line.startsWith('#') && words.every((word) => line.toLowerCase().includes(word)),
    );
    const titleMatches = words.every((word) => doc.title.toLowerCase().includes(word));
    const precedingHeading = doc.headings.filter((heading) => heading.line <= matchedLine).at(-1);
    anchor = titleMatches ? '' : precedingHeading?.anchor;
  }
  const extractPlainExcerpt = (line) =>
    (line || '')
      .replace(/\[([^\]]+)\]\([^)]+\)/g, '$1')
      .replace(/<a [^>]+><\/a>|[*|#]/g, '')
      .trim();
  let excerpt = extractPlainExcerpt(lines[matchedLine]);
  if (!excerpt && matchedLine >= 0) {
    excerpt = extractPlainExcerpt(lines.slice(matchedLine + 1).find((l) => l.trim()));
  }
  // The popover reserves a short prefix before the first match within its 155-unit excerpt.
  const firstMatch = excerpt.toLowerCase().indexOf(words[0]);
  const excerptStart = Math.max(0, firstMatch - 60);
  return {
    doc,
    anchor,
    excerpt: (firstMatch > 65 ? '…' : '') + excerpt.slice(excerptStart, excerptStart + 155),
  };
}
/**
 * Present ranked matches for the current query and open the highlighted result.
 * Cursor and scroll state belong to this dialog instance.
 */
export function Finder({ docs, index, onOpen, onClose }) {
  const dialog = useRef(null);
  const list = useRef(null);
  const [query, setQuery] = useState('');
  const [cursor, setCursor] = useState(0);
  const byId = React.useMemo(() => new Map(docs.map((d) => [d.id, d])), [docs]);
  const results = React.useMemo(
    () =>
      query.trim()
        ? index
            .search(query)
            .slice(0, 60)
            .map((r) => describeSearchHit(byId.get(r.id), query))
        : docs
            .filter((d) => d.id.includes('phase-reports/'))
            .reverse()
            .map((doc) => ({
              doc,
            })),
    [query, byId, docs, index],
  );
  useEffect(() => {
    dialog.current.showModal();
  }, []);
  useEffect(() => {
    list.current?.children[cursor]?.scrollIntoView({
      block: 'nearest',
    });
  }, [cursor]);
  /**
   * Close the search dialog and route to the hit’s document and optional heading.
   */
  function openFinderHit(hit) {
    if (hit) {
      onClose();
      onOpen({
        id: hit.doc.id,
        anchor: hit.anchor,
      });
    }
  }
  return (
    <dialog
      className="finder"
      ref={dialog}
      onCancel={onClose}
      onClick={(e) => {
        if (e.target === dialog.current) {
          onClose();
        }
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
                  Math.max(0, Math.min(results.length - 1, i + (e.key === 'ArrowDown' ? 1 : -1))),
                );
              }
              if (e.key === 'Enter') {
                openFinderHit(results[cursor]);
              }
            }}
          />
          <button aria-label="Close search" onClick={onClose}>
            <X size={16} />
          </button>
        </div>
        <small className="finder-label">{query ? 'Search results' : 'Phase reports'}</small>
        <div ref={list} className="finder-list">
          {results.map((hit, i) => {
            const { doc: d, excerpt: sample } = hit;
            return (
              <button
                key={d.id}
                className={i === cursor ? 'current' : ''}
                onClick={() => openFinderHit(hit)}
              >
                <FileText size={16} />
                <span>
                  <small>{getCollectionPresentation(d.collection)[0]}</small>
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
/**
 * Read a Markdown excerpt anchored to the cited block, or fetch source lines for a source target.
 * Abort the in-flight request when the displayed reference changes.
 */
export function Preview({ preview, byId, onOpen, hold, onHide }) {
  const [content, setContent] = useState('');
  const { id, anchor, line } = preview.target;
  const doc = byId.get(id);
  useEffect(() => {
    const abort = new AbortController();
    setContent('');
    if (doc) {
      const page = new DOMParser().parseFromString(doc.html, 'text/html');
      const at = anchor
        ? page.querySelector(
            '[data-anchor="' + CSS.escape(anchor) + '"],[id="' + CSS.escape(anchor) + '"]',
          )
        : null;
      const matchedLine = at?.closest('tr,li');
      const block = matchedLine || at?.closest('p,h1,h2,h3,h4') || at;
      const excerpt =
        matchedLine?.textContent ||
        [block?.textContent, block?.nextElementSibling?.textContent].filter(Boolean).join(' ') ||
        doc.summary;
      setContent(excerpt.trim().slice(0, 420));
    } else {
      fetchCitedSource(id, abort.signal, line || 1)
        .then((result) =>
          setContent(
            result.text !== undefined
              ? result.text
              : String(result.files?.length || 0) + ' source files',
          ),
        )
        .catch((e) => {
          if (!abort.signal.aborted) {
            setContent(e.message);
          }
        });
    }
    return () => abort.abort();
  }, [doc, id, anchor, line]);
  return (
    <aside
      aria-label="Reference preview"
      className="preview"
      style={{
        left: preview.x,
        top: preview.y,
      }}
      onMouseEnter={hold}
      onMouseLeave={() => onHide()}
      onFocus={hold}
      onBlur={(e) => {
        if (!e.currentTarget.contains(e.relatedTarget)) {
          onHide();
        }
      }}
    >
      <small>
        {doc ? getCollectionPresentation(doc.collection)[0] : getSourceRepositoryLabel(id)}
        {line ? ' · Line ' + line : ''}
      </small>
      <h3>{resolveTargetTitle(id, byId)}</h3>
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
