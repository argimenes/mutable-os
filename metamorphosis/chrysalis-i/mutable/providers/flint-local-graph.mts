/** Flint diagram projection. The paged text controls stay usable regardless
 * of available space or SVG support. No authored string is used as markup.
 * Glossary. [Block](../../../ontology/glossary.md#concept-block) supplies a stable node or edge ID. */
import type { LocalEdge } from '../../extensions/local-references.mts';

/** The initial visual budgets constrain drawing only. Preserve whole edges,
 * prefer the focus, then fill remaining places with isolated or other nodes. */
export function drawLocalGraph(
  host: HTMLElement,
  nodes: string[],
  edges: LocalEdge[],
  view: {
    /** Current one-hop centre, absent in Document mode. */ focus?: string;
    /** Shared exact choice, possibly outside this slice. */ selected?: string;
    /** Retrieve an excerpt only for an admitted slot. */ caption: (id: string) => string;
    /** Select a thought without touching a text occurrence. */ choose: (id: string) => void;
  },
) {
  const doc = host.ownerDocument,
    ns = 'http://www.w3.org/2000/svg';
  const status = doc.createElement('small');
  host.append(status);
  const totals = nodes.length + ' Glosses · ' + edges.length + ' relationships';
  status.textContent = totals + ' · diagram unavailable or too narrow, use the complete lists below.';
  if (host.clientWidth < 490 || !nodes.length) return;
  const ids = new Set<string>(view.focus ? [view.focus] : []),
    shown: LocalEdge[] = [];
  for (const edge of edges) {
    if (shown.length === 16) break;
    if (new Set([...ids, edge.source, edge.target]).size > 12) continue;
    ids.add(edge.source);
    ids.add(edge.target);
    shown.push(edge);
  }
  for (const id of nodes) {
    if (ids.size === 12) break;
    ids.add(id);
  }
  const svg = doc.createElementNS(ns, 'svg');
  svg.setAttribute('viewBox', '0 0 760 530');
  svg.setAttribute('aria-label', 'Directed Gloss relationships');
  function shape(tag: string, attrs: Record<string, string | number>, parent: Element = svg) {
    const item = doc.createElementNS(ns, tag);
    for (const [name, value] of Object.entries(attrs)) item.setAttribute(name, String(value));
    parent.append(item);
    return item;
  }
  const marker = 'arrow-' + crypto.randomUUID();
  shape(
    'path',
    { d: 'M0 0 L8 4 L0 8 Z', fill: '#537a73' },
    shape('marker', { id: marker, markerWidth: 8, markerHeight: 8, refX: 8, refY: 4, orient: 'auto' }),
  );
  // Stable perimeter slots leave the interior for directed lanes.
  const slots = [...ids];
  const points = slots.map((_, i) => {
    const angle = (i * 2 * Math.PI) / slots.length - Math.PI / 2;
    return { x: 380 + 289 * Math.cos(angle), y: 265 + 192 * Math.sin(angle) };
  });
  const lanes = new Map<string, number>();
  const labels: { x: number; y: number; width: number }[] = [];
  let crowded = false;
  function label(x: number, y: number, value: string, limit: number) {
    let text = '',
      seen = 0;
    for (const scalar of value) {
      if (seen++ === limit) {
        text += '…';
        break;
      }
      text += scalar;
    }
    const width = Math.min(150, Math.max(18, Array.from(text).length * 8));
    if (labels.some((p) => Math.abs(p.x - x) < (p.width + width) / 2 && Math.abs(p.y - y) < 19))
      crowded = true;
    if (y < 12 || y > 518 || x < width / 2 || x + width / 2 > 760) crowded = true;
    labels.push({ x, y, width });
    const el = shape('text', {
      x,
      y: y + 5,
      'text-anchor': 'middle',
      'font-size': 15,
      'paint-order': 'stroke',
      stroke: '#fffef8',
      'stroke-width': 5,
      fill: '#263831',
    });
    el.textContent = text;
    return el;
  }
  for (const edge of shown) {
    const i = slots.indexOf(edge.source),
      j = slots.indexOf(edge.target),
      a = points[i],
      b = points[j];
    const pair = [Math.min(i, j), Math.max(i, j)].join('/');
    const lane = lanes.get(pair) ?? 0;
    lanes.set(pair, lane + 1);
    const dx = b.x - a.x,
      dy = b.y - a.y,
      length = Math.hypot(dx, dy) || 1;
    const offset = (i < j ? 1 : -1) * (lane % 2 ? -1 : 1) * (18 + Math.floor(lane / 2) * 54);
    const x = (a.x + b.x) / 2 - (dy * offset) / length,
      y = (a.y + b.y) / 2 + (dx * offset) / length;
    const loop = 48 + lane * 30;
    const end = Math.hypot(b.x - x, b.y - y) || 1;
    const d =
      i === j
        ? `M${a.x - 14} ${a.y} c-54 -${loop} 82 -${loop} 28 0`
        : `M${a.x} ${a.y} Q${x} ${y} ${b.x - (17 * (b.x - x)) / end} ${b.y - (17 * (b.y - y)) / end}`;
    const path = shape('path', {
      d,
      fill: 'none',
      stroke: '#537a73',
      'stroke-width': 2,
      'marker-end': 'url(#' + marker + ')',
    });
    shape('title', {}, path).textContent = edge.predicate + ' · ' + edge.id;
    // Move labels off the central crossing on diameters. Evaluate the
    // quadratic at a fixed fraction from the source in SVG coordinates.
    const t = 0.36,
      u = 1 - t;
    label(
      i === j ? a.x : u * u * a.x + 2 * u * t * x + t * t * b.x,
      i === j ? a.y - loop * 0.75 : u * u * a.y + 2 * u * t * y + t * t * b.y,
      edge.predicate,
      17,
    );
  }
  slots.forEach((id, i) => {
    const { x, y } = points[i];
    const dot = shape('circle', {
      cx: x,
      cy: y,
      r: 14,
      fill: id === view.selected ? '#a34d1b' : '#215d54',
    });
    const name = label(x, y + 30, view.caption(id), 16);
    for (const el of [dot, name]) {
      shape('title', {}, el).textContent = id;
      el.setAttribute('cursor', 'pointer');
      el.addEventListener('click', () => view.choose(id));
    }
  });
  if (crowded) {
    status.textContent = totals + ' · labels overlap, use the complete lists below.';
    return;
  }
  host.append(svg);
  status.textContent = `Diagram shows ${ids.size} of ${nodes.length} Glosses · ${shown.length} of ${edges.length} relationships. Complete lists below.`;
}
