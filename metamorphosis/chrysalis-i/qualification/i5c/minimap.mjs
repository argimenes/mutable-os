/** Independent occurrence minimap. The host supplies the measured presentation port and
 * an SVG for this diagram. One keyed paint consumes the union of affected Segment IDs.
 * Every shape is derived from published local CSS pixels. The diagram never reads layout.
 *
 * Glossary
 * [Occurrence](../../../ontology/glossary.md#term-occurrence) — the one source presentation being summarised.
 * [Segment](../../../ontology/glossary.md#term-segment) — one identified anchored extent of a semantic Property.
 */
export {mountAnnotationMinimap} from '@metamorphosis/chrysalis-i1/instruments/minimap';
