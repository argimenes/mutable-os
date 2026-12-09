/**
 * Index views over the current Atlas catalogue.
 * Each view derives navigation targets from the supplied documents or the specification matrix and delegates opening those targets to the shell.
 *
 * Glossary
 * [Specification matrix](../../metamorphosis/ontology/glossary.md#term-specification-matrix) — The authoritative Markdown table of architectural structures and their coverage statuses.
 * [Collection](../../metamorphosis/ontology/glossary.md#term-collection) — A group of documents derived from their directory under metamorphosis.
 * [Neighbour](../../metamorphosis/ontology/glossary.md#term-neighbour) — Another document that cites the focus document, or is cited by it.
 */
import React, { useMemo, useState } from 'react';
import {
  ArrowRight,
  ArrowUpRight,
  BookOpen,
  ChevronRight,
  CircleDot,
  FileText,
  FolderOpen,
  GitFork,
  Network as NetworkIcon,
  Search,
  ScrollText,
} from 'lucide-react';
import Network from './Network';
import { groupFor as getCollectionPresentation, groups, matrixId, statuses } from './model';
function Heading({ section, title, description }) {
  return (
    <header className="page-heading">
      {section && (
        <div className="kicker">
          <span />
          {section}
        </div>
      )}
      <h1>{title}</h1>
      {description && <p>{description}</p>}
    </header>
  );
}
/**
 * Summarize represented collections and diagrams, and open their catalogue targets from the overview.
 */
export function Overview({ docs, onOpen }) {
  const collections = Object.keys(groups).filter(
    (g) => g !== 'workspace' && docs.some((d) => d.collection === g),
  );
  const diagrams = docs.reduce((n, d) => n + d.diagrams, 0);
  const reports = docs
    .filter((d) => d.id.includes('/phase-reports/'))
    .sort((a, b) => b.id.localeCompare(a.id));
  return (
    <div className="view-scroll overview">
      <Heading
        section="PROJECT METAMORPHOSIS"
        title="Workspace overview"
        description="Explore the architecture, trace its evidence and review the evolving specifications."
      />
      <div className="metrics">
        {[
          [FileText, docs.length, 'documents'],
          [FolderOpen, collections.length, 'collections'],
          [GitFork, diagrams, 'diagrams'],
        ].map(([Icon, n, label]) => (
          <span key={label}>
            <Icon size={15} />
            <strong>{n}</strong> {label}
          </span>
        ))}
      </div>
      <div className="overview-pair">
        <section className="map-card">
          <div className="map-heading">
            <div className="map-mark">
              <NetworkIcon size={17} />
            </div>
            <h2>Atlas map</h2>
            <button
              className="map-link"
              onClick={() =>
                onOpen({
                  id: 'graph',
                })
              }
            >
              Explore graph <ArrowUpRight size={14} />
            </button>
          </div>
          <Network docs={docs} compact onPick={onOpen} />
          <div className="map-key">
            <span>
              <i />
              Collection
            </span>
            <span>
              <i />
              Document
            </span>
          </div>
        </section>
        <section className="reports">
          <div className="section-heading">
            <h2>Phase reports</h2>
            <ScrollText size={18} />
          </div>
          <div className="report-list">
            {reports.map((d) => {
              const [phase, subject] = d.title.split(/\s+·\s+/);
              return (
                <button
                  key={d.id}
                  onClick={() =>
                    onOpen({
                      id: d.id,
                    })
                  }
                >
                  <span className="report-icon">
                    <FileText size={16} />
                  </span>
                  <span>
                    <small>{phase.replace(/ report$/i, '')}</small>
                    <strong>{subject || d.title}</strong>
                  </span>
                  <ChevronRight size={14} />
                </button>
              );
            })}
          </div>
        </section>
      </div>
      <div className="section-heading collection-heading">
        <div>
          <h2>Collections</h2>
          <p>Browse the knowledge base by area.</p>
        </div>
        <button
          className="text-action"
          onClick={() =>
            onOpen({
              id: 'library',
            })
          }
        >
          Document library <ArrowRight size={15} />
        </button>
      </div>
      <div className="collections">
        {collections.map((g) => {
          const [label, Icon, color, desc] = getCollectionPresentation(g);
          const n = docs.filter((d) => d.collection === g).length;
          return (
            <button
              className="collection"
              key={g}
              style={{
                '--accent': color,
              }}
              onClick={() =>
                onOpen({
                  id: 'group:' + g,
                })
              }
            >
              <div>
                <span className="collection-icon">
                  <Icon size={19} />
                </span>
                <span className="card-count">
                  {n} {n === 1 ? 'doc' : 'docs'}
                </span>
              </div>
              <h3>{label}</h3>
              <p>{desc}</p>
            </button>
          );
        })}
      </div>
    </div>
  );
}
/**
 * Filter documents by collection and local search text.
 * Preserve their IDs when opening a result.
 */
export function Library({ docs, group, onOpen }) {
  const [filter, setFilter] = useState('');
  const items = docs.filter(
    (d) =>
      (!group || d.collection === group) &&
      (!filter || (d.title + ' ' + d.id).toLowerCase().includes(filter.toLowerCase())),
  );
  const [title, , , desc] = group
    ? getCollectionPresentation(group)
    : ['Document library', null, null, 'Browse the full collection of architectural documents.'];
  return (
    <div className="view-scroll">
      <Heading section="DOCUMENT LIBRARY" title={title} description={desc} />
      <label className="filter">
        <Search size={16} />
        <input
          aria-label="Filter document list"
          placeholder="Filter documents…"
          value={filter}
          onChange={(e) => setFilter(e.target.value)}
        />
      </label>
      <small className="results-count">
        {items.length} {items.length === 1 ? 'document' : 'documents'}
      </small>
      <div className="listing">
        {items.map((d) => (
          <button
            key={d.id}
            onClick={() =>
              onOpen({
                id: d.id,
              })
            }
          >
            <FileText size={17} />
            <span>
              <strong>{d.title}</strong>
              <small>{d.id.replace('metamorphosis/', '')}</small>
            </span>
            <ArrowUpRight size={15} />
          </button>
        ))}
      </div>
      {!items.length && <p className="empty">No matching documents.</p>}
    </div>
  );
}
/**
 * Keep the selected node separate from the focus document that defines the displayed one-hop neighbourhood.
 */
export function GraphView({ docs, onOpen }) {
  const [focus, setFocus] = useState('');
  const [selectedNodeId, setSelectedNodeId] = useState('');
  const selected = docs.find((d) => d.id === selectedNodeId);
  const neighbourhood = focus
    ? docs.filter(
        (d) =>
          d.id !== focus &&
          (d.links.includes(focus) || docs.find((f) => f.id === focus)?.links.includes(d.id)),
      )
    : [];
  return (
    <div className="view-scroll graph-view">
      <Heading
        section="EXPLORATION"
        title="Relationship graph"
        description="Explore collection membership and citations between documents."
      />
      <label className="select-field">
        Graph focus
        <select
          value={focus}
          onChange={(e) => {
            setFocus(e.target.value);
            setSelectedNodeId('');
          }}
        >
          <option value="">All collections</option>
          {docs.map((d) => (
            <option key={d.id} value={d.id}>
              {d.title}
            </option>
          ))}
        </select>
      </label>
      <section className="graph-stage">
        <Network
          docs={docs}
          focus={focus}
          onPick={({ id }) => {
            if (id.startsWith('group:')) {
              onOpen({
                id,
              });
            } else {
              setSelectedNodeId(id);
            }
          }}
        />
      </section>
      {selected && (
        <div className="graph-inspect">
          <strong>{selected.title}</strong>
          <button className="text-action" onClick={() => setFocus(selected.id)}>
            Focus graph <CircleDot size={14} />
          </button>
          <button
            className="text-action"
            onClick={() =>
              onOpen({
                id: selected.id,
              })
            }
          >
            Read <ArrowUpRight size={14} />
          </button>
        </div>
      )}
      {focus && (
        <>
          <div className="section-heading">
            <h2>Linked documents</h2>
            <span>{neighbourhood.length}</span>
          </div>
          <div className="listing">
            {neighbourhood.map((d) => {
              const pointsBack = d.links.includes(focus);
              const pointsOut = docs.find((f) => f.id === focus)?.links.includes(d.id);
              return (
                <button
                  key={d.id}
                  onClick={() => {
                    setFocus(d.id);
                    setSelectedNodeId(d.id);
                  }}
                >
                  <GitFork size={16} />
                  <span>
                    <strong>{d.title}</strong>
                    <small>
                      {pointsBack && pointsOut
                        ? 'Reciprocal citation'
                        : pointsBack
                          ? 'Cites this document'
                          : 'Cited by this document'}
                    </small>
                  </span>
                  <ChevronRight size={14} />
                </button>
              );
            })}
          </div>
        </>
      )}
    </div>
  );
}
/**
 * Project the Structure table in the specification matrix into filterable rows.
 * Each linked cell retains its original citation target.
 */
export function Maturity({ byId, onOpen }) {
  const [status, setStatus] = useState('');
  const doc = byId.get(matrixId);
  const table = doc?.tables.find((t) => t[0]?.some((c) => c.text === 'Structure'));
  if (!table) {
    return (
      <div className="view-scroll">
        <Heading
          title="Specification maturity"
          description="Coverage table unavailable in this checkout."
        />
      </div>
    );
  }
  const [headers, ...rows] = table;
  return (
    <div className="view-scroll">
      <Heading
        section="ARCHITECTURAL REVIEW"
        title="Specification maturity"
        description="Review the recorded coverage of each domain across nine architectural dimensions."
      />
      <div className="maturity-tools">
        <label className="select-field">
          Status
          <select value={status} onChange={(e) => setStatus(e.target.value)}>
            <option value="">All statuses</option>
            {Object.entries(statuses).map(([k, v]) => (
              <option value={k} key={k}>
                {v}
              </option>
            ))}
          </select>
        </label>
        <button
          className="text-action"
          onClick={() =>
            onOpen({
              id: matrixId,
            })
          }
        >
          Read source matrix <ArrowUpRight size={14} />
        </button>
      </div>
      <div className="maturity-table">
        <table>
          <thead>
            <tr>
              {headers.map((h, i) => (
                <th key={i}>{i ? h.text : 'Domain'}</th>
              ))}
            </tr>
          </thead>
          <tbody>
            {rows
              .filter((row) => !status || row.slice(1).some((c) => c.text === status))
              .map((row) => (
                <tr key={row[0].text}>
                  <th>
                    <button disabled={!row[0].target} onClick={() => onOpen(row[0].target)}>
                      {row[0].text}
                    </button>
                  </th>
                  {row.slice(1).map((c, i) => (
                    <td key={i} className={status && c.text !== status ? 'muted' : ''}>
                      <abbr
                        title={statuses[c.text]}
                        className={'status s-' + c.text.replace('/', '')}
                      >
                        {c.text}
                      </abbr>
                    </td>
                  ))}
                </tr>
              ))}
          </tbody>
        </table>
      </div>
      {status && !rows.some((row) => row.slice(1).some((c) => c.text === status)) && (
        <p className="empty">No cells carry this status in the source matrix.</p>
      )}
      <div className="status-legend">
        {Object.entries(statuses).map(([k, v]) => (
          <span key={k}>
            <b className={'status s-' + k.replace('/', '')}>{k}</b>
            {v}
          </span>
        ))}
      </div>
      <button
        className="ledger-link"
        onClick={() =>
          onOpen({
            id: 'metamorphosis/progress/entity-coverage.md',
          })
        }
      >
        <BookOpen size={18} /> Read the constituent maturity ledger <ArrowRight size={16} />
      </button>
    </div>
  );
}
