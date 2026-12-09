/** Supply independent semantic renderers with occurrence-local emphasis. LER and
 * pointer/keyboard exploration hold separate requests; neither owns SVG or geometry.
 *
 * Glossary
 * [Segment](../../ontology/glossary.md#term-segment) — one extent with retained line fragments.
 * [Occurrence](../../ontology/glossary.md#term-occurrence) — mount owning these effect subscriptions.
 */
import { editionProperties, readableTypes } from '../media/vocabulary.mjs';
export function createInkEmphasis() {
  const observers = new Map(),
    requests = new Map();
  function enabled(id) {
    for (const set of requests.values()) if (set.has(id)) return true;
    return false;
  }
  return {
    observe(id, notify) {
      const group = observers.get(id) ?? new Set();
      observers.set(id, group);
      group.add(notify);
      notify(enabled(id));
      return () => {
        group.delete(notify);
        if (!group.size) observers.delete(id);
      };
    },
    /** Replace one owner’s current emphasis set, touching only changed Property IDs.
     * @param {symbol} owner @param {Iterable<number>} ids */
    request(owner, ids = []) {
      const previous = requests.get(owner) ?? new Set(),
        next = new Set(ids);
      if (next.size) requests.set(owner, next);
      else requests.delete(owner);
      for (const id of new Set([...previous, ...next]))
        if (previous.has(id) !== next.has(id))
          for (const notify of observers.get(id) ?? []) notify(enabled(id));
    },
  };
}
/** Allocate stable keys on renderer reconciliation. Hover changes CSS only; a line
 * retains its resting path and its independently fading high-opacity path. */
export function installEditionInk(views, emphasis) {
  const meanings = {
    [editionProperties.entityReference]: 'entity',
    [editionProperties.timeReference]: 'time',
    [editionProperties.claimReference]: 'claim',
    [editionProperties.documentReference]: 'document',
  };
  for (const [source, colour] of Object.entries(meanings))
    for (const type of readableTypes(source)) {
      views.registerStandoffRenderer(type, {
        render(slice, drawing) {
          const total = slice.fragments.reduce((sum, b) => sum + Math.max(2, b.width), 0);
          let offset = 0;
          // Normalised distances from the centre along the fragment sequence. CSS owns
          // every intermediate frame; only a new geometry revision changes these numbers.
          for (const box of slice.fragments) {
            const width = Math.max(2, box.width),
              from = offset / total,
              to = (offset + width) / total;
            offset += width;
            const origin = Math.max(0, Math.min(1, (0.5 - from) / (to - from))),
              delay = 2 * Math.max(0, 0.5 - to, from - 0.5),
              duration = Math.min(
                1,
                2 * Math.max(Math.abs(from - 0.5), Math.abs(to - 0.5)) - delay,
              );
            drawing.ink(
              box.key,
              'M ' + box.x + ' ' + box.laneY + ' h ' + Math.max(2, box.width),
              'var(--ink-' + colour + ')',
              (notify) => emphasis.observe(slice.header.id, notify),
              { origin, delay, duration },
            );
          }
        },
      });
    }
  for (const type of readableTypes(editionProperties.superscript))
    views.registerStandoffRenderer(type, { run: { verticalAlign: 'super' } });
  for (const type of readableTypes(editionProperties.hyphen))
    views.registerStandoffRenderer(type, {
      placement: 'none',
      render(slice, drawing) {
        if (slice.segment.anchor.kind === 'point' && slice.fragments[0])
          drawing.label('hyphen', { x: slice.fragments[0].x, y: slice.fragments[0].laneY }, '‐');
      },
    });
}
