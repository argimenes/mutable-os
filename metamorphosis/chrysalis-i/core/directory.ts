/** Replace a span of ordered pages during text or identity-projection repacking.
 * This shared primitive deals only in directory slots. It preserves the identity
 * of surviving page objects on both the small-edit and large-paste paths.
 *
 * Glossary
 * [Directory](../../ontology/glossary.md#term-directory) — Ordered index that identifies which bounded part contains a requested position.
 * [Cell page](../../ontology/glossary.md#term-cell-page) — One scalar-slot partition in the Cell directory. This array helper also replaces text leaves and never interprets a page’s contents.
 * [Text leaf](../../ontology/glossary.md#term-leaf) — One bounded string in the TextBuffer directory, with its own index of supplementary scalar positions.
 */
// Shared by scalar Cell pages and UTF-16 text leaves. The unit here is the
// number of function arguments, independent of either structure's page size.
// ECMAScript supplies no portable maximum for spread arguments. The inherited
// 1024 cutoff is a conservative safeguard, with no measured crossover on record.
const SPREAD_CUTOFF = 1024;

/** Replace an inclusive span (also accepts index zero in an empty directory).
 * The usual edit mutates the original array. A large paste builds a directory
 * without passing one argument per page. Callers must retain the return value.
 *
 * Pseudocode
 * Keep the pages before and after the removed span and put the replacement pages between them.
 * Use splice for a small set of incoming pages. For a large paste, concatenate the three spans
 *   so each replacement page need not become a separate function argument.
 * Example: replacing the middle page in [A, B, C] with [X, Y] keeps the same A and C objects.
 */
export function replaceDirectoryPageSpan<T>(
  directory: T[],
  firstRemovedIndex: number,
  lastRemovedIndex: number,
  replacementPages: T[],
): T[] {
  if (replacementPages.length < SPREAD_CUTOFF) {
    const removedPageCount = lastRemovedIndex - firstRemovedIndex + 1;
    directory.splice(firstRemovedIndex, removedPageCount, ...replacementPages);
    return directory;
  }
  return directory
    .slice(0, firstRemovedIndex)
    .concat(replacementPages, directory.slice(lastRemovedIndex + 1));
}
