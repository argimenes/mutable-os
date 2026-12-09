/** Own the SVG elements drawn for one semantic Segment in one occurrence.
 * The external provider receives a synchronous drawing capability. Failed
 * callbacks and terminal retirement release even partially installed paths.
 *
 * Glossary
 * [Occurrence](../../ontology/glossary.md#term-occurrence) — One local presentation.
 * [Segment](../../ontology/glossary.md#term-segment) — One extent with a scoped drawing namespace.
 */
import { requireSynchronousResult } from './frame-coordinator.ts';
import type { OwnedDrawing, RenderSlice } from './standoff-rendering.ts';

export const svgNamespace = 'http://www.w3.org/2000/svg';
export interface DrawingWork {
  /** Cumulative render callback entries, including callbacks that later throw. */
  rendererUpdates: number;
  /** Cumulative created, updated and removed keyed SVG elements; groups are excluded. */
  svgCreated: number;
  /** Cumulative mutations to retained keyed elements, counted once per changed element per call. */
  svgUpdated: number;
  /** Cumulative keyed elements retired, including disposal. */
  svgRemoved: number;
  /** Cumulative renderer failures contained in this occurrence. */
  rendererFailures: number;
}

/** Keep a provider's group detached until its first drawing pass. An element
 * survives subsequent passes when its key and shape kind still agree. */
export function createOwnedDrawing(
  overlay: SVGSVGElement,
  hit: Pick<RenderSlice, 'header' | 'segment'>,
  work: DrawingWork,
) {
  const group = overlay.ownerDocument.createElementNS(svgNamespace, 'g');
  group.dataset.renderer = hit.header.type;
  group.dataset.property = String(hit.header.id);
  group.dataset.segment = String(hit.segment.id);
  const elements = new Map<string, SVGElement>();
  // Installed once per Segment, released with the drawing even on renderer failure.
  let releaseEmphasis: (() => void) | undefined;
  let closed = false;
  function remove(key: string) {
    const el = elements.get(key);
    if (el) {
      el.remove();
      elements.delete(key);
      work.svgRemoved++;
    }
  }
  return {
    render(slice: RenderSlice, draw: (slice: RenderSlice, drawing: OwnedDrawing) => void) {
      if (closed) return;
      const retained = new Set<string>();
      let active = true;
      function requireActive() {
        if (!active || closed) throw Error('Expired Segment drawing');
      }
      function put(
        key: string,
        tag: 'path' | 'text',
        attrs: Record<string, string>,
        text?: string,
      ) {
        requireActive();
        if (typeof key !== 'string' || !key) throw Error('Expected SVG contribution key');
        retained.add(key);
        let node = elements.get(key);
        if (node && node.localName !== tag) {
          remove(key);
          node = undefined;
        }
        const fresh = !node;
        if (!node) {
          node = overlay.ownerDocument.createElementNS(svgNamespace, tag);
          node.dataset.key = key;
          elements.set(key, node);
          group.append(node);
          if (group.parentNode !== overlay) overlay.append(group);
          work.svgCreated++;
        }
        let changed = false;
        for (const [name, value] of Object.entries(attrs))
          if (node.getAttribute(name) !== value) {
            node.setAttribute(name, value);
            changed = true;
          }
        if (text !== undefined && node.textContent !== text) {
          node.textContent = text;
          changed = true;
        }
        if (changed && !fresh) work.svgUpdated++;
      }
      try {
        work.rendererUpdates++;
        requireSynchronousResult(
          draw(
            slice,
            Object.freeze<OwnedDrawing>({
              path(key, d, stroke) {
                if (typeof d !== 'string' || typeof stroke !== 'string' || /url\s*\(/i.test(stroke))
                  throw Error('Invalid drawing path or colour');
                put(key, 'path', { d, stroke, fill: 'none' });
              },
              ink(key, d, stroke, observe, reveal) {
                requireActive();
                if (typeof stroke !== 'string' || /url\s*\(/i.test(stroke))
                  throw Error('Invalid ink colour');
                put('base/' + key, 'path', { d, stroke, fill: 'none', class: 'ink-base' });
                put('active/' + key, 'path', {
                  d,
                  stroke,
                  fill: 'none',
                  class: 'ink-active',
                  ...(reveal &&
                  Object.values(reveal).every((n) => Number.isFinite(n) && n >= 0 && n <= 1)
                    ? {
                        style:
                          '--origin:' +
                          reveal.origin * 100 +
                          '%;--wait:' +
                          reveal.delay +
                          ';--span:' +
                          reveal.duration,
                      }
                    : {}),
                });
                releaseEmphasis ??= observe((active) =>
                  group.classList.toggle('ink-emphasised', active),
                );
              },
              label(key, at, text) {
                if (!Number.isFinite(at.x) || !Number.isFinite(at.y) || typeof text !== 'string')
                  throw Error('Invalid drawing label');
                put(key, 'text', { x: String(at.x), y: String(at.y) }, text);
              },
              remove(key) {
                requireActive();
                remove(key);
              },
            }),
          ),
        );
        for (const key of elements.keys()) if (!retained.has(key)) remove(key);
      } finally {
        active = false;
      }
    },
    dispose() {
      closed = true;
      releaseEmphasis?.();
      for (const key of elements.keys()) remove(key);
      group.remove();
    },
  };
}
