/** Bind one saved media image to original Entity-reference Properties.
 * The Cabinet file authority reads and rechecks the pinned path. The
 * Knowledge authority alone reads canonical records and admits interpretations.
 *
 * Glossary
 * [Property](../../ontology/glossary.md#term-property) — authored identity and detached value in a Document.
 * [Storage token](../../ontology/glossary.md#term-token) — SHA-256 of the observed saved file bytes.
 */
import fs from 'node:fs';
import { selectLocalFile } from './cabinet-files.mjs';
const sameVersion = (left, right) => left.dev === right.dev && left.ino === right.ino &&
  left.size === right.size && left.mtimeNs === right.mtimeNs && left.ctimeNs === right.ctimeNs;

/** Observe an exact saved generation and normalise its reference selectors
 * through the same media interpreter as Flint. Read this Document only.
 * For an explicit re-observation at an already admitted location and identity,
 * observeCurrent selects the saved generation now at that location. */
export async function captureSavedDocumentImage(folder, binding, interpret, { observeCurrent = false } = {}) {
  const { key, document, token } = binding ?? {};
  if (typeof document !== 'string' || typeof key !== 'string' ||
      (!observeCurrent && (typeof token !== 'string' || !/^[a-f0-9]{64}$/.test(token))))
    throw Error('An acknowledged Cabinet Document generation is required');
  const location = await folder.resolve(key);
  const before = fs.lstatSync(location, { bigint: true });
  if (!before.isFile()) throw Error('Expected a saved Document');
  const image = await selectLocalFile(location);
  function verifyCurrentSource() {
    folder.verifyRootAtCommit();
    if (fs.realpathSync(location) !== location ||
        !sameVersion(before, fs.lstatSync(location, { bigint: true })))
      throw Error('Source Document changed. Reopen it and inspect the reference again.');
  }
  verifyCurrentSource();
  if (!observeCurrent && token !== image.token) throw Error('The opened Document differs from the saved source. Reopen it.');
  const decoded = await interpret(image.bytes);
  verifyCurrentSource();
  if (decoded?.owner !== document) throw Error('Saved Document identity or format changed');
  return { key, document, token: image.token, decoded, verifyCurrentSource };
}

/** Qualify the original Entity-reference selectors from an exact saved image. */
export async function captureSavedReferenceSource(folder, binding, interpretReferenceDocument) {
  const { key, document, token, decoded, verifyCurrentSource } =
    await captureSavedDocumentImage(folder, binding, interpretReferenceDocument);
  const properties = decoded.references.map(({ selector, property, lexical }) => ({
    selector, source: { document, property, lexical, fingerprint: token },
  }));
  return { key, document, token, properties, verifyCurrentSource };
}
