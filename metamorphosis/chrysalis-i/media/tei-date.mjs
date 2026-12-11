/** Interpret the lexical qualification of one TEI date without changing its source
 * metadata or the passage it marks. A reader can call this independently of a view.
 * No clock, calendar, catalogue or Document scan participates.
 *
 * Glossary
 * [Property](../../ontology/glossary.md#term-property) — identified temporal annotation.
 * [Text gap](../../ontology/glossary.md#term-text-gap) — the live anchor's scalar coordinate, independent of the lexical date.
 */
import { editionProperties } from './vocabulary.mjs';

/** Return a lexical precision for a single recognised historical when attribute.
 * An unqualified annotation still identifies a date passage. Unknown editorial
 * qualifiers, repeated attributes and unusual spellings stay on the header and
 * receive a diagnostic. Precision describes the written units, never an instant. */
/* <site id="media.read-tei-date" contributes="assertion:ScholarlyDateFidelity"/> */
function readLexicalDate(header) {
  if (header?.type !== editionProperties.teiDate)
    return { diagnostic: 'Expected a TEI date Property.' };
  if (header.value !== undefined && header.value !== null && header.value !== '') {
    return { diagnostic: 'Uninterpreted TEI date value retained on the Property.' };
  }
  const attributes = header.meta?.authored?.metadata;
  if (attributes === undefined || (Array.isArray(attributes) && !attributes.length)) return {};
  if (
    !Array.isArray(attributes) ||
    attributes.length !== 1 ||
    typeof attributes[0] !== 'string' ||
    !attributes[0].startsWith('when|')
  ) {
    return { diagnostic: 'Uninterpreted TEI date attributes retained on the Property.' };
  }
  const lexical = attributes[0].slice('when|'.length);
  const match = /^(\d{4})(?:-(\d{2})(?:-(\d{2}))?)?$/.exec(lexical);
  if (match) {
    const month = Number(match[2]),
      day = Number(match[3]);
    // February 29 is possible. No calendar has been declared to adjudicate leap years.
    const maxDays = [31, 29, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31];
    if (!match[2]) return { lexical, precision: 'year' };
    if (month >= 1 && month <= 12) {
      if (!match[3]) return { lexical, precision: 'month' };
      if (day >= 1 && day <= maxDays[month - 1]) return { lexical, precision: 'day' };
    }
  }
  return { lexical, diagnostic: 'TEI when retained verbatim. Its precision is undetermined.' };
}

/** Version of the lexical-only reading used for unbound historical date marks.
 * It describes written precision and carries no claim about the calendar. */
export const lexicalDateConvention = 'scholarly/tei-lexical@1';

/** Create a publisher's independent catalogue of date readers. A convention is
 * bound when the publisher creates the assertion. Moving its native bytes cannot
 * change the selection. Existing unbound dates retain the historical lexical reader.
 * Each reader receives only the detached header, never a writer or Cabinet handle. */
/* <site id="media.bind-convention" contributes="assertion:BoundScholarlyConvention"/> */
export function createDateConventions() {
  const providers = new Map([[lexicalDateConvention, readLexicalDate]]);
  function register(id, interpret) {
    if (
      typeof id !== 'string' ||
      !/^[\w.-]+\/[\w.-]+@[1-9]\d*$/.test(id) ||
      typeof interpret !== 'function' ||
      providers.has(id)
    )
      throw Error('Invalid date convention');
    providers.set(id, interpret);
    let live = true;
    return () => {
      if (live) providers.delete(id);
      live = false;
    };
  }
  function bindNewDate(meta, defaults = {}) {
    const dateConvention =
      meta.dateConvention ?? defaults.document ?? defaults.cabinet ?? lexicalDateConvention;
    if (!providers.has(dateConvention))
      throw Error('Unavailable date convention ' + dateConvention);
    return { ...meta, dateConvention };
  }
  function read(header) {
    if (header?.type !== editionProperties.teiDate)
      return { diagnostic: 'Expected a TEI date Property.' };
    const id = Object.hasOwn(header.meta ?? {}, 'dateConvention')
      ? header.meta.dateConvention
      : lexicalDateConvention;
    const reader = providers.get(id);
    if (!reader) return { diagnostic: 'Unavailable bound date convention: ' + String(id) };
    try {
      const { lexical, precision, diagnostic } = reader(header);
      if (
        [lexical, precision, diagnostic].some(
          (value) => value !== undefined && typeof value !== 'string',
        )
      )
        throw Error('Malformed date reading');
      return {
        ...(lexical === undefined ? {} : { lexical }),
        ...(precision === undefined ? {} : { precision }),
        ...(diagnostic === undefined ? {} : { diagnostic }),
      };
    } catch {
      return { diagnostic: 'Date convention could not interpret the authored assertion.' };
    }
  }
  return { register, bindNewDate, read };
}
const defaultConventions = createDateConventions();
/** Read the declared scholarly convention. The default catalogue only supplies the
 * versioned lexical reader, and discloses an unavailable foreign binding. */
export function readTeiDate(header) {
  return defaultConventions.read(header);
}
