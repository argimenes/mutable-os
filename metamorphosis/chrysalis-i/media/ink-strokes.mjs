/** Install one type's underline in a caller-owned view registry. Each render receives
 * coordinates measured for its own occurrence. The optional edition provider owns the
 * emphasis lifetime. A headless converter never calls this presentation function.
 *
 * Glossary
 * [Occurrence](../../ontology/glossary.md#term-occurrence) — independently mounted view.
 * [Segment](../../ontology/glossary.md#term-segment) — one anchored extent with keyed line fragments.
 */
import { isNominated } from './entity-qualification.mjs';
import { editionProperties, readableTypes } from './vocabulary.mjs';

/** Build the standard open underline path in the caller's CSS-pixel space. */
export function scholarlyStrokePath(x, y, width) {
  return 'M ' + x + ' ' + y + ' h ' + Math.max(2, width);
}

/** Register a local stroke using the supplied CSS colour. A host with an ink port
 * and an emphasis provider also gets the existing centre-out reveal and revocation.
 * Each drawing visits its own measured fragments and performs no layout reads. */
export function registerScholarlyUnderline(views, type, stroke, emphasis) {
  const entity = readableTypes(editionProperties.entityReference).includes(type);
  views.registerStandoffRenderer(type, {
    labelStroke: stroke,
    render(slice, drawing) {
      if (entity && !isNominated(slice.header)) return;
      // A stand-alone media host can present these intervals without an edition
      // emphasis provider. Each fragment uses the same retained geometry and key.
      if (!emphasis || !drawing.ink) {
        for (const box of slice.fragments) {
          drawing.path(box.key, scholarlyStrokePath(box.x, box.laneY, box.width), stroke);
        }
        return;
      }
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
          scholarlyStrokePath(box.x, box.laneY, width),
          stroke,
          (receive, isDrawingLive) => emphasis.observe(slice.header.id, receive, isDrawingLive),
          { origin, delay, duration },
        );
      }
    },
  });
}
