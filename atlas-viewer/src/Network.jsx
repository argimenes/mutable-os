/**
 * Build the Atlas collection overview and focused citation neighbourhood as Cytoscape elements.
 * All positions are presentation state.
 * Focused graphs restore dragged positions by document ID, while edges always come from the current catalogue.
 *
 * Glossary
 * [Collection](../../metamorphosis/ontology/glossary.md#term-collection) — A group of documents derived from their directory under metamorphosis.
 * [Neighbour](../../metamorphosis/ontology/glossary.md#term-neighbour) — Another document that cites the focus document, or is cited by it.
 */
import React, { useEffect, useRef, useState } from 'react';
import cytoscape from 'cytoscape';
import { Maximize, Plus, Minus } from 'lucide-react';
import {
  groupFor as getCollectionPresentation,
  loadSaved as readBrowserPreference,
  save as persistBrowserPreference,
} from './model';
/**
 * Place collection branches at fixed overview positions and their documents on short rings.
 * Include at most one real citation per directed collection pair to keep the overview readable.
 */
function collectionOverviewElements(docs) {
  const collectionByDocument = new Map();
  const nodes = [];
  const edges = [];
  const root = 'root';
  // Cytoscape keeps navigational metadata separate from the model-space
  // position. These overview positions are authored layout, in graph units.
  nodes.push({
    data: {
      id: root,
      label: 'Metamorphosis',
      role: 'root',
      ink: '#e7f4d7',
      action: { id: 'metamorphosis/README.md' },
    },
    position: { x: 320, y: 130 },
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
    const [label] = getCollectionPresentation(group);
    nodes.push({
      data: {
        id: group,
        label: label === 'Architecture Atlas' ? 'Atlas' : label,
        role: 'branch',
        ink: '#b8d9ad',
        action: { id: 'group:' + group },
      },
      position: { x, y },
    });
    edges.push({
      data: {
        source: root,
        target: group,
        kind: 'hierarchy',
      },
    });
    files.forEach((doc, i) => {
      // Stagger adjacent nodes over three rings. The phase and horizontal
      // stretch are visual layout choices without a recorded calibration.
      const angleRadians = (2 * Math.PI * i) / files.length + (group.length % 3) * 0.5;
      const radius = 24 + (i % 3) * 12;
      nodes.push({
        data: {
          id: doc.id,
          label: '',
          role: 'leaf',
          ink: '#80ae99',
          action: { id: doc.id },
        },
        position: {
          x: x + Math.cos(angleRadians) * radius * 1.3,
          y: y + Math.sin(angleRadians) * radius,
        },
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
  const saved = readBrowserPreference('layout:' + focus, {});
  /**
   * Append one labelled node.
   * Index -1 denotes the centre; other nodes start in successive rings of up to fourteen, unless the reader saved a dragged position.
   */
  function appendNeighbourhoodNode(documentRecord, neighbourIndex) {
    const ring = Math.floor(neighbourIndex / 14);
    const angleRadians =
      (2 * Math.PI * (neighbourIndex % 14)) / Math.min(14, neighbours.length - ring * 14) +
      ring * 0.25;
    const initialPosition =
      neighbourIndex < 0
        ? {
            x: 0,
            y: 0,
          }
        : {
            x: Math.cos(angleRadians) * (255 + ring * 245),
            y: Math.sin(angleRadians) * (210 + ring * 205),
          };
    const label =
      documentRecord.title.length > 40
        ? documentRecord.title.slice(0, 38) + '…'
        : documentRecord.title;
    elements.push({
      data: {
        id: documentRecord.id,
        label,
        role: neighbourIndex < 0 ? 'root' : 'doc',
        ink: neighbourIndex < 0 ? '#e1f2cd' : '#a8d5be',
        action: {
          id: documentRecord.id,
        },
      },
      position: saved[documentRecord.id] || initialPosition,
    });
  }
  appendNeighbourhoodNode(doc, -1);
  neighbours.forEach((d, i) => {
    appendNeighbourhoodNode(d, i);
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
    const fitVisibleGraph = () => {
      cy.resize();
      cy.fit(undefined, compact ? 12 : 48);
    };
    fitVisibleGraph();
    const resizeObserver = new ResizeObserver(fitVisibleGraph);
    resizeObserver.observe(canvas);
    cy.on('tap', 'node', (e) => action.current(e.target.data('action')));
    if (focus) {
      cy.on('dragfree', 'node', () =>
        persistBrowserPreference(
          'layout:' + focus,
          Object.fromEntries(cy.nodes().map((n) => [n.id(), n.position()])),
        ),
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
