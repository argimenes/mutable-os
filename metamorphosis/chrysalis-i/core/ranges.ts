/** Numeric reference rule used when an edit consumes a standoff endpoint.
 * Properties applies this rule to candidate records, then installs only the
 * exceptions that its cheaper suffix translation cannot represent.
 *
 * Glossary
 * [Standoff Property](../../ontology/glossary.md#term-property), [Endpoint affinity](../../ontology/glossary.md#term-affinity)
 * [Text gap](../../ontology/glossary.md#term-text-gap), [Unicode scalar](../../ontology/glossary.md#term-unicode-scalar)
 * [Text splice](../../ontology/glossary.md#term-splice)
 */
import type { AnnotationType, Mark } from '../sdk.ts';

/** Project one live half-open Block-local scalar range across replacement of
 * [cutStart, cutEnd) with insertedScalars. The caller supplies valid gaps and
 * the registered edge affinities. Pure calculation: return the original Mark
 * when both gaps survive unchanged, a frozen new image if they move, or
 * undefined when deletion consumes the whole segment. A completely replaced
 * segment takes the extent of the nonempty replacement. */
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

  if (cutStart === cutEnd) {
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
        return undefined;
      }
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
