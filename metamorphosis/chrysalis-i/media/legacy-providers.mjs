/** Register only the semantic interval types understood by the I-A converter. Authored
 * JSON values stay on the native header. A missing visual interpretation leaves the
 * semantic anchor available to the SDK. The host owns registration and view lifetime.
 *
 * Glossary
 * [Provider](../../ontology/glossary.md#term-registration) — installed interpretation of a versioned type.
 * [Segment](../../ontology/glossary.md#term-segment) — one identified extent in a source Text Block.
 */
import { membership } from '../extensions/topology.ts';
import { installScholarlyBlocks, relativeSizeScale } from './scholarly.mjs';
import { editionProperties, readableTypes } from './vocabulary.mjs';
import { registerScholarlyUnderline } from './ink-strokes.mjs';
import { inkMarks } from '../extensions/ink-repertoire.mts';
export { registerScholarlyUnderline } from './ink-strokes.mjs';
import { isRelationshipReference } from './knowledge-reference.mjs';
import { isHistoricalTraitId } from './trait-reference.mjs';
export { createArchiveTraitReader } from './archive-traits.mjs';
export { editionProperties } from './vocabulary.mjs';
export { inspectTraitReference } from './trait-reference.mjs';
export { readTeiDate, createDateConventions, lexicalDateConvention } from './tei-date.mjs';
// Only the converter translates historical source tags. Consumers speak native meanings.
export const scholarlyTypes = Object.freeze({
  'codex/entity-reference': editionProperties.entityReference,
  'codex/document-reference': editionProperties.documentReference,
  'codex/claim-reference': editionProperties.claimReference,
  'codex/trait-reference': editionProperties.traitReference,
  'codex/meta-relation-reference': editionProperties.relationshipReference,
  'block/font/size': editionProperties.relativeSize,
  'tei/core/date': editionProperties.teiDate,
  'codex/time-reference': editionProperties.timeReference,
  'style/italics': editionProperties.italics,
  'style/bold': editionProperties.bold,
  'style/superscript': editionProperties.superscript,
  'style/uppercase': editionProperties.uppercase,
  'manuscript/line': editionProperties.manuscriptLine,
  language: editionProperties.language,
  page: editionProperties.page,
  hyphen: editionProperties.hyphen,
  'text/colour': inkMarks.colour,
  'text/background-colour': inkMarks.background,
  'reference/url': inkMarks.url,
  'liminal/note-anchor': inkMarks.note,
  'text/ghost': inkMarks.retainedPoint,
  'autocomplete/highlight': inkMarks.highlight,
  'style/character-surface': inkMarks.initialis,
});
export const legacyTypes = Object.freeze(
  Object.fromEntries(
    Object.entries(scholarlyTypes).flatMap(([source, key]) =>
      readableTypes(key)
        .slice(1)
        .map((previous) => [source, previous]),
    ),
  ),
);
/** Admit the mapped headers under the established SDK. Insertions on either outer
 * boundary stay outside a legacy range. Point affinity is carried on the actual anchor. */
export function installLegacyMediaProviders(registry) {
  installScholarlyBlocks(registry);
  registry.install({
    blocks: [
      {
        key: 'legacy/image@1',
        validateData: (data) =>
          typeof data.url === 'string' &&
          !!data.url &&
          ['alt', 'title'].every((key) => data[key] === undefined || typeof data[key] === 'string'),
        capabilities: ['document.content', 'visual.surface'],
        roles: membership(),
      },
    ],
    annotations: [...Object.entries(legacyTypes), ...Object.entries(scholarlyTypes)]
      .filter(([, key]) => !Object.values(inkMarks).includes(key)).map(
      ([label, key]) => ({
        key,
        label,
        includeStart: false,
        includeEnd: false,
        anchorKinds: ['range', 'point'],
        validateValue:
          key === editionProperties.traitReference
            ? isHistoricalTraitId
            : key === editionProperties.relationshipReference
              ? isRelationshipReference
              : key === editionProperties.relativeSize
              ? (value) => value === null || relativeSizeScale(value) !== undefined
              : undefined,
      }),
    ),
  });
}

/** Install native shaping for the two supported style presentations. TEI dates and Trait references use keyed local underlines. An edition can supply its
 * emphasis owner for animated ink. Stand-alone views draw the same extents directly. */
export function installLegacyMediaViews(views, emphasis) {
  views.registerDrawingStylesheet?.({
    id: 'scholarly/date-ink@1',
    scope: 'drawing',
    rules: '[data-renderer="mutable/tei-date@1"] path {stroke-linecap:round}',
  });
  views.registerStandoffRenderer(editionProperties.relativeSize, {
    resolveRunStyle(header) {
      const scale = relativeSizeScale(header.value);
      return scale === undefined ? undefined : { fontScale: scale };
    },
  });
  registerScholarlyUnderline(
    views,
    editionProperties.teiDate,
    'var(--ink-date, #70582b)',
    emphasis,
  );
  registerScholarlyUnderline(
    views,
    editionProperties.traitReference,
    'var(--ink-trait, blue)',
    emphasis,
  );
  registerScholarlyUnderline(views, editionProperties.relationshipReference, 'var(--ink-relationship, #94632b)', emphasis);
  views.register('legacy/image@1', (port) => {
    const { alt, title, url } = port.settings();
    const caption = port.host.ownerDocument.createElement('figcaption');
    caption.textContent = [title, alt, url].filter(Boolean).join(' · ');
    port.host.append(caption);
  });
  for (const key of readableTypes(editionProperties.italics))
    views.registerStandoffRenderer(key, { run: { fontStyle: 'italic' } });
  for (const key of readableTypes(editionProperties.bold))
    views.registerStandoffRenderer(key, { run: { fontWeight: 'bold' } });
}
