/** Public scholarly identifiers for native authorship and presentation. A reader can
 * request earlier native spellings without knowing anything about source serialization.
 * Glossary
 * [Property](../../ontology/glossary.md#term-property) — an identified meaning with its own anchored extent.
 */
const earlierEditionProperties = Object.freeze({
  entityReference: 'mutable/entity-reference@1',
  documentReference: 'mutable/document-reference@1',
  claimReference: 'mutable/claim-reference@1',
  timeReference: 'mutable/time-reference@1',
  italics: 'mutable/italics@1',
  bold: 'mutable/bold@1',
  superscript: 'mutable/superscript@1',
  uppercase: 'mutable/uppercase@1',
  manuscriptLine: 'mutable/manuscript-line@1',
  language: 'mutable/language@1',
  page: 'mutable/page@1',
  hyphen: 'mutable/hyphen@1',
});
export const editionProperties = Object.freeze({
  ...earlierEditionProperties,
  traitReference: 'mutable/trait-reference@1',
  relationshipReference: 'mutable/relationship-reference@1',
  relativeSize: 'mutable/relative-size@1',
  teiDate: 'mutable/tei-date@1',
});
// Only I-A types have earlier native aliases. New historical source mappings
// acquire a native identity at first admission.
const previousKeys = new Map(
  Object.values(earlierEditionProperties).map((type) => [type, type.replace('mutable/', 'legacy/')]),
);
/** Return the canonical registration first and its I-A native equivalent when known. */
export function readableTypes(type) {
  const previous = previousKeys.get(type);
  return previous ? [type, previous] : [type];
}
