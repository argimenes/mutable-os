/** Numeric reference rule used when an edit consumes a standoff endpoint.
 * Properties applies this rule to candidate records, then installs only the
 * exceptions that its cheaper suffix translation cannot represent.
 *
 * Glossary
 * [Standoff Property](../../ontology/glossary.md#term-property) — A typed annotation recorded separately from its text.
 * [Endpoint affinity](../../ontology/glossary.md#term-affinity) — The side of a gap an endpoint follows when text is inserted exactly there.
 * [Text gap](../../ontology/glossary.md#term-text-gap) — A boundary between scalars, including the two ends of the text.
 * [Unicode scalar](../../ontology/glossary.md#term-unicode-scalar) — A Unicode code point other than a surrogate (U+D800–U+DFFF).
 * [Text splice](../../ontology/glossary.md#term-splice) — One replacement described by its starting gap, the removed text and the inserted text.
 */
import type { AnnotationType, Mark } from '../sdk.ts';

/** Project one live Block-local scalar range or intentional point across replacement of
 * [cutStart, cutEnd) with insertedScalars. The caller supplies valid gaps and
 * the registered edge affinities. Pure calculation: return the original Mark
 * when both gaps survive unchanged, a frozen new image if they move, or
 * undefined on registered retirement. A completely replaced segment covers
 * the nonempty replacement by default. Only explicit deletion policy can
 * turn a consumed range into an intentional point.
 *
 * Pseudocode
 * If the mark is a point inside the cut, use its affinity to choose an edge of the replacement.
 * If text is inserted at a range boundary, use the type’s start or end inclusion policy.
 * If the cut consumes a range, keep it on the replacement by default, or apply its retirement
 *   or deletion policy. For a partial cut, preserve the surviving edges.
 * Example: replacing all of bold “cat” with “dog” normally leaves “dog” bold.
 */
export function projectMarkAcrossReplacement(
  mark: Mark,
  cutStart: number,
  cutEnd: number,
  insertedScalars: number,
  policy: AnnotationType,
): Mark | undefined {
  let nextStart = mark.start;
  let nextEnd = mark.end;
  const scalarDelta = insertedScalars - (cutEnd - cutStart);

  if (mark.pointAffinity) {
    // A point has no covered characters to consume. Inside the closed cut,
    // its affinity selects an edge even when the cut is the entire Block.
    if (mark.start > cutEnd) nextStart += scalarDelta;
    else if (mark.start >= cutStart) {
      nextStart = cutStart + (mark.pointAffinity === 'after' ? insertedScalars : 0);
    }
    nextEnd = nextStart;
  } else if (cutStart === cutEnd) {
    // At a shared insertion gap, start and end afford different choices.
    // Including the insertion holds a start fixed and moves an end right.
    if (nextStart > cutStart || (nextStart === cutStart && !policy.includeStart)) {
      nextStart += insertedScalars;
    }
    if (nextEnd > cutStart || (nextEnd === cutStart && policy.includeEnd)) {
      nextEnd += insertedScalars;
    }
  } else if (nextStart >= cutEnd) {
    nextStart += scalarDelta;
    nextEnd += scalarDelta;
  } else if (nextEnd > cutStart) {
    const fullyConsumed = nextStart >= cutStart && nextEnd <= cutEnd;
    if (fullyConsumed) {
      if (!insertedScalars) {
        if (policy.deleted === 'pointBefore' || policy.deleted === 'pointAfter') {
          return Object.freeze({
            ...mark, start: cutStart, end: cutStart,
            pointAffinity: policy.deleted === 'pointBefore' ? 'before' : 'after',
          });
        }
        return undefined;
      }
      if (policy.replaced === 'retireSegment') return undefined;
      nextStart = cutStart;
      nextEnd = cutStart + insertedScalars;
    } else {
      // Keep the surviving original portion. An interior start follows the
      // replacement, an interior end stays before it, a remote end translates.
      if (nextStart >= cutStart) {
        nextStart = cutStart + insertedScalars;
      }
      nextEnd = nextEnd <= cutEnd ? cutStart : nextEnd + scalarDelta;
    }
  }
  if (nextStart === mark.start && nextEnd === mark.end) {
    return mark;
  }
  return Object.freeze({ ...mark, start: nextStart, end: nextEnd });
}
