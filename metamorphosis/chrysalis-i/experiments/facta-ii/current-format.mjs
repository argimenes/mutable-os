/** Physical encoding for a fresh format-5 Cabinet. The fixed dictionary
 * consists solely of grammar and common structural spelling. It is part
 * of the format, immutable across stores, and contains no authored state.
 * Glossary: ../../../ontology/glossary.md#concept-cabinet, #term-revision. */
import { readFileSync } from 'node:fs';
import { deflateRawSync, inflateRawSync } from 'node:zlib';
export const currentSchema = readFileSync(new URL('./current-state.sql', import.meta.url), 'utf8');
const limit = 16 * 1024 * 1024; // The existing canonical expression ceiling.
const dictionary = Buffer.from(
  [
    '(record-v1 (address "00000000-0000-4000-8000-000000000000" "facta/standoff-property@1" ',
    '"standoff-property" "0" "active" (map (entry "amendmentActor" (string "(address ',
    '"createdUtc" (string "2026-01-01T00:00:00.000Z")) (entry "creationActor" (string ',
    '"modifiedUtc" (string "2026-01-01T00:00:00.000Z")) (entry "wire" (ordered-map ',
    '(entry "id" (string "00000000-0000-4000-8000-000000000000")) (entry "type" (string "mutable/entity-reference@1")) ',
    '(entry "value" (ordered-map (entry "cabinet" (string " (entry "family" (string "entities")) ',
    '(entry "meta" (ordered-map))) (entry "wireKeys" (list (string "id") (string "type") (string "meta") (string "value") (string "segments"))) (incidences))',
    '"facta/standoff-segment@1" "standoff-segment" (entry "anchor" (ordered-map (entry "kind" (string "range")) (entry "start" (integer "0")) (entry "end" (integer "1")))',
    '(entry "generation" (string " (string "block") (string "anchor") (incidences (incidence "header" "segment" "header" (reference (address ',
    '(incidence "target" "segment" "target" (reference (address "facta/block@1" "text")) null)))',
  ].join(''),
);
/** Choose the shorter lossless physical cell for one changed expression.
 * SQLite TEXT distinguishes plain cells from raw deflate BLOBs. */
export function packCurrent(source) {
  const bytes = Buffer.from(source);
  if (bytes.length > limit) throw Error('Record limit');
  if (bytes.length < 256) return source;
  const packed = deflateRawSync(bytes, { level: 1, dictionary });
  return packed.length < bytes.length ? packed : source;
}
/** Decode one demanded body under the grammar's size ceiling. Parsing
 * and typed membership checks belong to the caller, without a second hash. */
export function unpackCurrent(cell) {
  if (typeof cell === 'string') return cell;
  if (!Buffer.isBuffer(cell)) throw Error('Unknown canonical encoding');
  return new TextDecoder('utf-8', { fatal: true }).decode(
    inflateRawSync(cell, { dictionary, maxOutputLength: limit }),
  );
}
