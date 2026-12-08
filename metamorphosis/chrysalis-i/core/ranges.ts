import type { AnnotationType, Mark } from '../sdk.ts';

// A nonempty I1 segment uses two scalar gaps. Only a consumed deletion retires it.
export function reanchor(
  mark: Mark,
  start: number,
  end: number,
  count: number,
  policy: AnnotationType,
): Mark | undefined {
  let left = mark.start,
    right = mark.end;
  const shift = count - (end - start);
  if (start === end) {
    if (left > start || (left === start && !policy.includeStart)) left += count;
    if (right > start || (right === start && policy.includeEnd)) right += count;
  } else if (left >= end) {
    left += shift;
    right += shift;
  } else if (right > start) {
    if (left >= start && right <= end) {
      if (!count) return undefined;
      left = start;
      right = start + count;
    } else {
      if (left >= start) left = start + count;
      right = right <= end ? start : right + shift;
    }
  }
  return left === mark.start && right === mark.end
    ? mark
    : Object.freeze({ ...mark, start: left, end: right });
}
