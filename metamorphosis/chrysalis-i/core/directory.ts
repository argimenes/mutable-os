// Shared by scalar Cell pages and UTF-16 text leaves. The unit here is the
// number of function arguments, independent of either structure's page size.
// ECMAScript supplies no portable maximum for spread arguments. The inherited
// 1024 cutoff is a conservative safeguard, with no measured crossover on record.
const SPREAD_CUTOFF = 1024;

/** Replace an inclusive span (also accepts index zero in an empty directory).
 * The usual edit mutates the original array. A large paste builds a directory
 * without passing one argument per page. Callers must retain the return value. */
export function replaceDirectorySpan<T>(
  directory: T[],
  first: number,
  last: number,
  replacement: T[],
): T[] {
  if (replacement.length < SPREAD_CUTOFF) {
    directory.splice(first, last - first + 1, ...replacement);
    return directory;
  }
  return directory.slice(0, first).concat(replacement, directory.slice(last + 1));
}
