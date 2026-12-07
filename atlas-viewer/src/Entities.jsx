import React, { useMemo, useState } from 'react';
import {
  ArrowRight,
  ArrowUpRight,
  BookOpen,
  ChevronRight,
  GitBranch,
} from 'lucide-react';
import { targetOf } from './model';

const passports = 'metamorphosis/ontology/entity-catalogue.md';
const runtime = 'metamorphosis/ontology/runtime-passports.md';
const relations = 'metamorphosis/ontology/runtime-relationships.md';
function interpret(byId) {
  const page = (id) =>
    new DOMParser().parseFromString(byId.get(id)?.html || '', 'text/html');
  const entities = new Map();
  for (const h of page(passports).querySelectorAll('h3')) {
    const match = h.textContent.match(/^(\w+) · (.+)$/);
    if (!match) continue;
    const [, name, title] = match;
    const paragraphs = [];
    for (
      let n = h.nextElementSibling;
      n && !n.matches('h2,h3');
      n = n.nextElementSibling
    )
      if (n.matches('p')) paragraphs.push(n);
    const i = paragraphs.findIndex((p) => /^L\d/.test(p.textContent));
    const line = paragraphs[i]?.textContent || '';
    const links = Array.from(
      paragraphs[i]?.querySelectorAll('a[data-file]') || []
    );
    const sections = {};
    for (const field of ['Parent', 'Constituents', 'Related']) {
      const segment =
        line.split(' · ').find((s) => s.startsWith(field + ' ')) || '';
      sections[field] = links
        .filter(
          (a) =>
            a.dataset.file === passports &&
            segment.split(/[^\w]+/).includes(a.textContent)
        )
        .map((a) => a.textContent);
    }
    entities.set(name, {
      name,
      title,
      location: line.split(' · ')[0],
      body: paragraphs[i + 1]?.textContent || '',
      sections,
      target: { id: passports, anchor: name.toLowerCase() },
    });
  }
  for (const row of page(runtime).querySelectorAll('tbody tr')) {
    const id = row.querySelector('[data-anchor]')?.dataset.anchor;
    if (!id) continue;
    const name = id.toUpperCase(),
      target = { id: runtime, anchor: id };
    if (entities.has(name)) {
      entities.get(name).runtime = target;
      continue;
    }
    const [first, second] = row.cells,
      label = first.textContent.split(' · ')[1] || name;
    entities.set(name, {
      name,
      title: label,
      body: second?.textContent,
      sections: {},
      target,
    });
  }
  const edges = Array.from(page(relations).querySelectorAll('tbody tr')).map(
    (row) => ({
      title: row.cells[0].textContent,
      definition: row.cells[1].textContent,
      target: {
        id: relations,
        anchor: row.querySelector('[data-anchor]')?.dataset.anchor,
      },
      witnesses: Array.from(
        row.querySelectorAll('td:last-child a[data-file]')
      ).map((a) => ({ label: a.textContent, target: targetOf(a) })),
    })
  );
  return { entities, edges };
}
export default function Entities({ byId, onOpen }) {
  const { entities, edges } = useMemo(() => interpret(byId), [byId]);
  const [key, setKey] = useState('OS');
  const entity = entities.get(key) || entities.values().next().value;
  if (!entity)
    return (
      <div className="empty">
        Entity passports unavailable in this checkout.
      </div>
    );
  const related = edges.filter((e) =>
    e.title.match(/[A-Z][A-Z0-9]+/g)?.includes(entity.name)
  );
  return (
    <div className="view-scroll">
      <header className="page-heading">
        <div className="kicker">
          <span />
          Ontology
        </div>
        <h1>Entity hierarchy</h1>
        <p>
          Follow a constituent from its parent to its relationships and source
          witnesses.
        </p>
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
        <small>
          {[entity.location, entity.name].filter(Boolean).join(' · ')}
        </small>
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
            <button
              className="text-action"
              onClick={() => onOpen(entity.runtime)}
            >
              Runtime definition <ArrowUpRight size={14} />
            </button>
          )}
        </div>
      </section>
      <div className="section-heading">
        <h2>Named runtime relationships</h2>
        <button
          className="text-action"
          onClick={() => onOpen({ id: relations })}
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
