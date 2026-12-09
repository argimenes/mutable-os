/**
 * Build the Atlas collection overview and focused citation neighbourhood as Cytoscape elements.
 * All positions are presentation state.
 * Focused graphs restore dragged positions by document ID, while edges always come from the current catalogue.
 *
 * Glossary
 * Collection — A group of documents derived from their directory under metamorphosis.
 * Neighbour — Another document that cites the focus document, or is cited by it.
 */
import React, { useEffect, useRef, useState } from 'react';
import cytoscape from 'cytoscape';
import { Maximize, Plus, Minus } from 'lucide-react';
import { groupFor, loadSaved, save } from './model';
/**
 * Place collection branches at fixed overview positions and their documents on short rings.
 * Include at most one real citation per directed collection pair to keep the overview readable.
 */
function collectionOverviewElements(docs) {
  const collectionByDocument = new Map();
  const nodes = [];
  const edges = [];
  const add = (id, label, role, x, y, ink, action) =>
    nodes.push({
      data: {
        id,
        label,
        role,
        ink,
        action,
      },
      position: {
        x,
        y,
      },
    });
  const root = 'root';
  add(root, 'Metamorphosis', 'root', 320, 130, '#e7f4d7', {
    id: 'metamorphosis/README.md',
  });
  const collectionPositions = {
    atlas: [166, 46],
    specifications: [433, 44],
    ontology: [526, 124],
    archaeology: [160, 177],
    constitution: [289, 29],
    decisions: [465, 213],
    progress: [321, 213],
    verification: [66, 110],
    workspace: [297, 109],
  };
  for (const [group, point] of Object.entries(collectionPositions)) {
    const files = docs.filter((d) => d.collection === group);
    if (!files.length || group === 'workspace') {
      continue;
    }
    const [x, y] = point;
    const [label] = groupFor(group);
    add(group, label === 'Architecture Atlas' ? 'Atlas' : label, 'branch', x, y, '#b8d9ad', {
      id: 'group:' + group,
    });
    edges.push({
      data: {
        source: root,
        target: group,
        kind: 'hierarchy',
      },
    });
    files.forEach((doc, i) => {
      const a = (2 * Math.PI * i) / files.length + (group.length % 3) * 0.5;
      const r = 24 + (i % 3) * 12;
      add(doc.id, '', 'leaf', x + Math.cos(a) * r * 1.3, y + Math.sin(a) * r, '#80ae99', {
        id: doc.id,
      });
      edges.push({
        data: {
          source: group,
          target: doc.id,
          kind: 'hierarchy',
        },
      });
      collectionByDocument.set(doc.id, group);
    });
  }
  // Include real citations between collections, with a small sample for overview legibility.
  const sampledCollectionPairs = new Set();
  for (const doc of docs) {
    for (const target of doc.links) {
      const citingCollection = collectionByDocument.get(doc.id);
      const citedCollection = collectionByDocument.get(target);
      const pair = citingCollection + '|' + citedCollection;
      if (
        citingCollection &&
        citedCollection &&
        citingCollection !== citedCollection &&
        !sampledCollectionPairs.has(pair)
      ) {
        sampledCollectionPairs.add(pair);
        edges.push({
          data: {
            source: doc.id,
            target,
            kind: 'citation',
          },
        });
      }
    }
  }
  return [...nodes, ...edges];
}
/**
 * Build a focused document and its direct incoming and outgoing neighbours.
 * Keep the citation direction even when the two documents cite each other.
 */
function documentNeighbourhoodElements(docs, focus) {
  const doc = docs.find((d) => d.id === focus);
  if (!doc) {
    return [];
  }
  const neighbours = docs.filter(
    (d) => d.id !== focus && (doc.links.includes(d.id) || d.links.includes(focus)),
  );
  const elements = [];
  const saved = loadSaved('layout:' + focus, {});
  /**
   * Append one labelled node.
   * Index -1 denotes the centre; other nodes start in successive rings of up to fourteen, unless the reader saved a dragged position.
   */
  function node(d, i) {
    const ring = Math.floor(i / 14);
    const angle =
      (2 * Math.PI * (i % 14)) / Math.min(14, neighbours.length - ring * 14) + ring * 0.25;
    const pos =
      i < 0
        ? {
            x: 0,
            y: 0,
          }
        : {
            x: Math.cos(angle) * (255 + ring * 245),
            y: Math.sin(angle) * (210 + ring * 205),
          };
    const label = d.title.length > 40 ? d.title.slice(0, 38) + '…' : d.title;
    elements.push({
      data: {
        id: d.id,
        label,
        role: i < 0 ? 'root' : 'doc',
        ink: i < 0 ? '#e1f2cd' : '#a8d5be',
        action: {
          id: d.id,
        },
      },
      position: saved[d.id] || pos,
    });
  }
  node(doc, -1);
  neighbours.forEach((d, i) => {
    node(d, i);
    if (doc.links.includes(d.id)) {
      elements.push({
        data: {
          source: doc.id,
          target: d.id,
          kind: 'directed',
        },
      });
    }
    if (d.links.includes(doc.id)) {
      elements.push({
        data: {
          source: d.id,
          target: doc.id,
          kind: 'directed',
        },
      });
    }
  });
  return elements;
}
/**
 * Mount a graph for this focus and dataset.
 * Keep its size in sync with the container and dispose its observer and Cytoscape instance when the view changes.
 */
export default function Network({ docs, focus, onPick, compact = false }) {
  const el = useRef(null);
  const graph = useRef(null);
  const action = useRef(onPick);
  const [, ready] = useState(false);
  action.current = onPick;
  useEffect(() => {
    const canvas = el.current;
    const cy = cytoscape({
      container: canvas,
      elements: focus
        ? documentNeighbourhoodElements(docs, focus)
        : collectionOverviewElements(docs),
      layout: {
        name: 'preset',
      },
      minZoom: 0.12,
      maxZoom: 4,
      boxSelectionEnabled: false,
      userZoomingEnabled: !compact,
      style: [
        {
          selector: 'node',
          style: {
            width: 5,
            height: 5,
            'background-color': 'data(ink)',
            label: 'data(label)',
            'font-size': 11,
            'font-family': 'DM Sans Variable, sans-serif',
            'font-weight': 550,
            color: '#e5f0e7',
            'text-valign': 'bottom',
            'text-margin-y': 5,
            'text-outline-width': 2,
            'text-outline-color': '#173d34',
          },
        },
        {
          selector: 'node[role="root"]',
          style: {
            width: 20,
            height: 20,
            'border-width': 5,
            'border-color': '#789e7e',
            'font-size': 15,
            'text-margin-y': 7,
          },
        },
        {
          selector: 'node[role="branch"],node[role="doc"]',
          style: {
            width: 10,
            height: 10,
            'border-width': 2,
            'border-color': '#64927b',
          },
        },
        {
          selector: 'edge',
          style: {
            width: 1,
            'line-color': '#739d85',
            opacity: 0.48,
            'curve-style': 'bezier',
          },
        },
        {
          selector: 'edge[kind="citation"]',
          style: {
            width: 0.65,
            opacity: 0.27,
          },
        },
        {
          selector: 'edge[kind="directed"]',
          style: {
            'target-arrow-shape': 'triangle',
            'target-arrow-color': '#8ab29b',
            'arrow-scale': 0.7,
          },
        },
        {
          selector: 'node:selected',
          style: {
            'background-color': '#fff6bc',
            'border-width': 4,
            'border-color': '#dfb86d',
          },
        },
      ],
    });
    graph.current = cy;
    const fit = () => {
      cy.resize();
      cy.fit(undefined, compact ? 12 : 48);
    };
    fit();
    const resizeObserver = new ResizeObserver(fit);
    resizeObserver.observe(canvas);
    cy.on('tap', 'node', (e) => action.current(e.target.data('action')));
    if (focus) {
      cy.on('dragfree', 'node', () =>
        save('layout:' + focus, Object.fromEntries(cy.nodes().map((n) => [n.id(), n.position()]))),
      );
    }
    ready(true);
    return () => {
      resizeObserver.disconnect();
      cy.destroy();
      graph.current = null;
    };
  }, [docs, focus, compact]);
  return (
    <div className={'net ' + (compact ? 'compact' : '')}>
      <div
        ref={el}
        className="net-canvas"
        aria-label={focus ? 'Document citation graph' : 'Atlas collection map'}
      />
      {!compact && (
        <div className="map-tools">
          {[
            [Plus, 'Zoom in', 1.3],
            [Minus, 'Zoom out', 0.78],
            [Maximize, 'Fit graph', 0],
          ].map(([Icon, label, n]) => (
            <button
              key={label}
              aria-label={label}
              title={label}
              onClick={() => {
                const cy = graph.current;
                if (!cy) {
                  return;
                }
                n
                  ? cy.zoom({
                      level: cy.zoom() * n,
                      renderedPosition: {
                        x: cy.width() / 2,
                        y: cy.height() / 2,
                      },
                    })
                  : cy.fit(undefined, 48);
              }}
            >
              <Icon size={15} />
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
