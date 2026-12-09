/**
 * Own mounted spatial-frame geometry for the Folio reader.
 * Editor decorations are authoritative.
 * Cache measured fragments relative to each frame in unzoomed pixels; scroll can reposition thread endpoints without measuring text again.
 * One animation frame reads geometry before publishing SVG updates.
 *
 * Glossary
 * Fragment — A visible line rectangle from a mounted DOM Range, cached relative to its owning frame.
 * Stage — The overlay container whose origin defines thread path coordinates in CSS pixels.
 * Thread — A transient SVG connector between mounted endpoints of a logical relationship.
 * Scalar gap — A text position between Unicode scalar values. A supplementary character advances it by one.
 * UTF-16 offset — A JavaScript string or DOM text position measured in 16-bit code units. A supplementary character advances it by two.
 */
import { createSignal, createEffect, onCleanup, For, batch } from 'solid-js';
import { Region } from '../../../src/rendering/visual-effect-renderers';
import { resolveThreads } from '../../../src/features/folio/threads';
// Decorations intersect a canonical Block in scalar coordinates. DOM Range
// takes UTF-16 offsets. Keep the output relative to the mounted frame so
// scrolling can reuse its fragments and zoom is removed exactly once.
/**
 * Intersect a canonical scalar interval with each mounted text span.
 * Convert only the intersecting offsets to DOM UTF-16 units and return frame-local rectangles with viewport zoom removed.
 */
function measureFragments(
  spans,
  frameStart,
  selectionStart,
  selectionEnd,
  origin,
  scale,
  instrument,
) {
  let spanStart = frameStart;
  const fragments = [];
  for (const span of spans) {
    const scalars = Array.from(span.textContent);
    const spanEnd = spanStart + scalars.length;
    if (spanStart < selectionEnd && spanEnd > selectionStart && span.firstChild) {
      const range = document.createRange();
      range.setStart(
        span.firstChild,
        scalars.slice(0, Math.max(0, selectionStart - spanStart)).join('').length,
      );
      range.setEnd(span.firstChild, scalars.slice(0, selectionEnd - spanStart).join('').length);
      instrument.rangeReads++;
      for (const bounds of range.getClientRects()) {
        fragments.push({
          x: (bounds.left - origin.left) / scale,
          y: (bounds.top - origin.top) / scale,
          width: bounds.width / scale,
          height: bounds.height / scale,
        });
      }
    }
    spanStart = spanEnd;
    if (spanStart >= selectionEnd) {
      break;
    }
  }
  return fragments;
}

// The Solid owner owns observers and one queued frame. Read invalidated
// geometry first, then publish invalidated overlays together after all layout reads.
/**
 * Create a Solid-owner-scoped cache keyed by mounted element.
 * Text, decoration, font and size changes dirty shape geometry; focus, placement and scroll can require thread endpoint projection.
 * Dispose listeners and observers with the owner.
 */
export function spatialGeometry(editor, nodeKeys, zoom, enabled, focus, instrument) {
  const mounted = new Map();
  const [paths, setPaths] = createSignal([]);
  const [version, notifyMountChange] = createSignal(0);
  let stage;
  let inspector;
  let pendingAnimationFrame = 0;
  let closed = false;
  /**
   * Queue at most one geometry frame for the live owner.
   * Multiple notifications before repaint share its reads.
   */
  function invalidate() {
    if (!closed && !pendingAnimationFrame) {
      pendingAnimationFrame = requestAnimationFrame(measureAndPublishFrame);
    }
  }
  /**
   * Recompute dirty fragment caches, collect visible focused endpoints, then publish overlays and stage-relative thread paths together.
   * Clean frame caches survive pure scroll.
   */
  function measureAndPublishFrame() {
    pendingAnimationFrame = 0;
    const dirtyOccurrences = [];
    const endpoints = new Map();
    const links = [];
    const thread = enabled() && focus() && inspector?.isConnected && stage;
    const origins = new Map();
    const clips = new Map();
    for (const entry of mounted.values()) {
      const { el } = entry;
      if (!el.isConnected) {
        continue;
      }
      if (entry.dirty) {
        entry.dirty = false;
        const rangeDecorations = editor.decorations.nodes[nodeKeys().get(entry.id)] ?? [];
        const parts = [];
        const scale = zoom();
        if (rangeDecorations.length) {
          const origin = el.getBoundingClientRect();
          origins.set(el, origin);
          const spans = [...el.querySelectorAll(':scope > .folio-ink > span')];
          for (const d of rangeDecorations) {
            const start = Math.max(entry.slice().start, d.range.start);
            const end = Math.min(entry.slice().end, d.range.end);
            if (start >= end) {
              continue;
            }
            const fragments = measureFragments(
              spans,
              entry.slice().start,
              start,
              end,
              origin,
              scale,
              instrument,
            );
            parts.push({
              key: d.runtimeKey,
              fill: d.fill,
              fragments,
              range: d.range,
            });
          }
        }
        entry.cache = parts;
        dirtyOccurrences.push(entry);
      }
      if (thread && entry.cache.length) {
        const origin = origins.get(el) ?? el.getBoundingClientRect();
        const viewport = el.closest('.folio-viewport');
        if (!clips.has(viewport)) {
          clips.set(viewport, viewport.getBoundingClientRect());
        }
        for (const part of entry.cache) {
          // The III reader currently identifies focus decorations by the fill
          // supplied to attachRanges('folio-focus'). Thread endpoint identity
          // below combines its runtime key and frame ID within this projection.
          if (part.fill !== '#79a889') {
            continue;
          }
          const to = part.key + entry.id;
          endpoints.set(to, [
            {
              occurrence: entry.id,
              clip: clips.get(viewport),
              rects: part.fragments.map((f) => ({
                left: origin.left + f.x * zoom(),
                top: origin.top + f.y * zoom(),
                right: origin.left + (f.x + f.width) * zoom(),
                bottom: origin.top + (f.y + f.height) * zoom(),
              })),
            },
          ]);
          links.push({
            id: to,
            from: focus(),
            to,
            kind: 'entity-mention',
            origin: 'native-semantic-binding',
            review: 'not-applicable',
          });
        }
      }
    }
    let next = [];
    if (thread) {
      instrument.threadFrames++;
      const bounds = stage.getBoundingClientRect();
      endpoints.set(focus(), [
        {
          occurrence: 'inspector',
          clip: bounds,
          rects: [inspector.getBoundingClientRect()],
        },
      ]);
      next = resolveThreads(links, endpoints, bounds);
    }
    batch(() => {
      for (const e of dirtyOccurrences) {
        e.set(e.cache);
      }
      setPaths(next);
    });
  }
  const placement = new MutationObserver(() => {
    if (enabled()) {
      invalidate();
    }
  });
  const resize = new ResizeObserver((entries) => {
    for (const e of entries) {
      const item = mounted.get(e.target);
      if (item) {
        item.dirty = true;
      }
    }
    invalidate();
  });
  /**
   * Mark every currently mounted occurrence dirty after a shared zoom or font change.
   */
  function invalidateMountedFragments() {
    for (const e of mounted.values()) {
      e.dirty = true;
    }
    invalidate();
  }
  /**
   * Schedule endpoint reprojection only when the thread overlay is enabled.
   */
  function scroll() {
    if (enabled()) {
      invalidate();
    }
  }
  document.addEventListener('scroll', scroll, true);
  document.fonts?.addEventListener('loadingdone', invalidateMountedFragments);
  createEffect(() => {
    zoom();
    invalidateMountedFragments();
  });
  createEffect(() => {
    enabled();
    focus();
    invalidate();
  });
  onCleanup(() => {
    closed = true;
    cancelAnimationFrame(pendingAnimationFrame);
    resize.disconnect();
    placement.disconnect();
    document.removeEventListener('scroll', scroll, true);
    document.fonts?.removeEventListener('loadingdone', invalidateMountedFragments);
  });
  return {
    paths,
    invalidate,
    /** Bind the SVG coordinate origin and watch leaf swaps that can move endpoints without changing their own dimensions. */
    setStage(el) {
      stage = el;
      resize.observe(el);
      placement.observe(el, {
        subtree: true,
        attributes: true,
        attributeFilter: ['data-leaf'],
      });
    },
    /** Keep the mounted inspector heading as the source of focus threads; a new heading invalidates stage paths. */
    setInspector(el) {
      inspector = el;
      invalidate();
    },
    /** Register one physical frame element. Its slice accessor returns canonical half-open scalar bounds; content revision, decoration changes and resizing dirty this occurrence. The caller owns the returned unregister callback and the Solid effect scope. */
    mount(element, content, frameDescriptor, slice) {
      const [shapes, set] = createSignal([]);
      const entry = {
        el: element,
        id: frameDescriptor.id,
        slice,
        shapes,
        set,
        dirty: true,
        cache: [],
      };
      mounted.set(element, entry);
      notifyMountChange((n) => n + 1);
      resize.observe(element);
      createEffect(() => {
        content.revision;
        editor.decorations.nodes[nodeKeys().get(frameDescriptor.id)];
        entry.dirty = true;
        invalidate();
      });
      return () => {
        mounted.delete(element);
        resize.unobserve(element);
        invalidate();
      };
    },
    /** Render cached, frame-local SVG fragments for the content and this particular slice accessor. The same block may have several simultaneous continuation frames. */
    overlay(content, slice) {
      const shapes = () => {
        version();
        return (
          [...mounted.values()]
            .find((e) => e.id === content.payload.id && e.slice === slice)
            ?.shapes() ?? []
        );
      };
      return (
        <svg class="folio-range-layer" aria-hidden="true">
          <For each={shapes()}>
            {(p) => (
              <Region
                identity={p.key}
                tag="editor/folio-preview"
                geometry={() => ({
                  fragments: p.fragments,
                  offset: 0,
                })}
                params={() => ({
                  color: p.fill,
                  opacity: 0.34,
                })}
              />
            )}
          </For>
        </svg>
      );
    },
  };
}
