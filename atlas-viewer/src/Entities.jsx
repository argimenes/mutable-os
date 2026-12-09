/**
 * Read the Atlas entity hierarchy from rendered passport headings, catalogue links and relationship table rows.
 * Parsed records retain document targets so readers can inspect the authoritative Markdown for any displayed entity.
 *
 * Glossary
 * [Passport](../../metamorphosis/ontology/glossary.md#term-passport) — An Atlas catalogue entry describing one named entity or runtime structure.
 * [Anchor](../../metamorphosis/ontology/glossary.md#term-document-link-anchor) — A named destination inside a document, such as a heading ID or an explicit reference marker.
 */
import React, { useMemo, useState } from 'react';
import { ArrowRight, ArrowUpRight, BookOpen, ChevronRight, GitBranch } from 'lucide-react';
import { targetOf as readCitationTarget } from './model';
const entityCatalogueId = 'metamorphosis/ontology/entity-catalogue.md';
const runtimePassportsId = 'metamorphosis/ontology/runtime-passports.md';
const relationshipsId = 'metamorphosis/ontology/runtime-relationships.md';
/**
 * Build an entity map and relationship list from three catalogue documents.
 * Join runtime rows on uppercase passport IDs.
 * Unmatched runtime rows remain navigable in their own right.
 */
function readPassportHierarchy(byId) {
  const parsePassportPage = (id) =>
    new DOMParser().parseFromString(byId.get(id)?.html || '', 'text/html');
  const entities = new Map();
  for (const h of parsePassportPage(entityCatalogueId).querySelectorAll('h3')) {
    const match = h.textContent.match(/^(\w+) · (.+)$/);
    if (!match) {
      continue;
    }
    const [, name, title] = match;
    const paragraphs = [];
    for (let n = h.nextElementSibling; n && !n.matches('h2,h3'); n = n.nextElementSibling) {
      if (n.matches('p')) {
        paragraphs.push(n);
      }
    }
    const i = paragraphs.findIndex((p) => /^L\d/.test(p.textContent));
    const line = paragraphs[i]?.textContent || '';
    const links = Array.from(paragraphs[i]?.querySelectorAll('a[data-file]') || []);
    const sections = {};
    for (const field of ['Parent', 'Constituents', 'Related']) {
      const segment = line.split(' · ').find((s) => s.startsWith(field + ' ')) || '';
      sections[field] = links
        .filter(
          (a) =>
            a.dataset.file === entityCatalogueId && segment.split(/[^\w]+/).includes(a.textContent),
        )
        .map((a) => a.textContent);
    }
    entities.set(name, {
      name,
      title,
      location: line.split(' · ')[0],
      body: paragraphs[i + 1]?.textContent || '',
      sections,
      target: {
        id: entityCatalogueId,
        anchor: name.toLowerCase(),
      },
    });
  }
  for (const row of parsePassportPage(runtimePassportsId).querySelectorAll('tbody tr')) {
    const id = row.querySelector('[data-anchor]')?.dataset.anchor;
    if (!id) {
      continue;
    }
    const name = id.toUpperCase();
    const target = {
      id: runtimePassportsId,
      anchor: id,
    };
    if (entities.has(name)) {
      entities.get(name).runtime = target;
      continue;
    }
    const [first, second] = row.cells;
    const label = first.textContent.split(' · ')[1] || name;
    entities.set(name, {
      name,
      title: label,
      body: second?.textContent,
      sections: {},
      target,
    });
  }
  const edges = Array.from(parsePassportPage(relationshipsId).querySelectorAll('tbody tr')).map(
    (row) => ({
      title: row.cells[0].textContent,
      definition: row.cells[1].textContent,
      target: {
        id: relationshipsId,
        anchor: row.querySelector('[data-anchor]')?.dataset.anchor,
      },
      witnesses: Array.from(row.querySelectorAll('td:last-child a[data-file]')).map((a) => ({
        label: a.textContent,
        target: readCitationTarget(a),
      })),
    }),
  );
  return {
    entities,
    edges,
  };
}
/**
 * Display the selected passport, hierarchy and matching relationship rows.
 * A missing passport falls back to the first known entity.
 */
export default function Entities({ byId, onOpen }) {
  const { entities, edges } = useMemo(() => readPassportHierarchy(byId), [byId]);
  const [key, setKey] = useState('OS');
  const entity = entities.get(key) || entities.values().next().value;
  if (!entity) {
    return <div className="empty">Entity passports unavailable in this checkout.</div>;
  }
  const related = edges.filter((e) => e.title.match(/[A-Z][A-Z0-9]+/g)?.includes(entity.name));
  return (
    <div className="view-scroll">
      <header className="page-heading">
        <div className="kicker">
          <span />
          Ontology
        </div>
        <h1>Entity hierarchy</h1>
        <p>Follow a constituent from its parent to its relationships and source witnesses.</p>
      </header>
      <label className="select-field">
        Entity
        <select value={entity.name} onChange={(e) => setKey(e.target.value)}>
          {[...entities.values()].map((e) => (
            <option key={e.name} value={e.name}>
              {e.name} · {e.title}
            </option>
          ))}
        </select>
      </label>
      <section className="entity-detail">
        <small>{[entity.location, entity.name].filter(Boolean).join(' · ')}</small>
        <h2>{entity.title}</h2>
        <p>{entity.body}</p>
        {Object.entries(entity.sections)
          .filter(([, values]) => values.length)
          .map(([field, values]) => (
            <div className="entity-links" key={field}>
              <strong>{field}</strong>
              {values.map((v) => (
                <button key={v} onClick={() => setKey(v)}>
                  {v}
                  <ChevronRight size={13} />
                </button>
              ))}
            </div>
          ))}
        <div className="entity-actions">
          <button className="text-action" onClick={() => onOpen(entity.target)}>
            <BookOpen size={14} /> Read passport
          </button>
          {entity.runtime && (
            <button className="text-action" onClick={() => onOpen(entity.runtime)}>
              Runtime definition <ArrowUpRight size={14} />
            </button>
          )}
        </div>
      </section>
      <div className="section-heading">
        <h2>Named runtime relationships</h2>
        <button
          className="text-action"
          onClick={() =>
            onOpen({
              id: relationshipsId,
            })
          }
        >
          Catalogue <ArrowRight size={14} />
        </button>
      </div>
      {related.length ? (
        related.map((edge) => (
          <section key={edge.title} className="entity-edge">
            <button className="text-action" onClick={() => onOpen(edge.target)}>
              <GitBranch size={15} />
              {edge.title}
            </button>
            <p>{edge.definition}</p>
            <div className="entity-links">
              {edge.witnesses.map((w) => (
                <button key={w.label} onClick={() => onOpen(w.target)}>
                  {w.label}
                  <ArrowUpRight size={12} />
                </button>
              ))}
            </div>
          </section>
        ))
      ) : (
        <p className="empty">
          No named relationship in the runtime catalogue identifies this entity.
        </p>
      )}
    </div>
  );
}
