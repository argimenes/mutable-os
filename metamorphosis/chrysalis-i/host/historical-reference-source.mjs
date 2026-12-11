/** Bind one saved media image to original Entity-reference Properties.
 * The Cabinet file authority reads and rechecks the pinned path. The
 * Knowledge authority alone reads canonical records and admits interpretations.
 *
 * Glossary
 * [Property](../../ontology/glossary.md#term-property) — authored identity and detached value in a Document.
 * [Storage token](../../ontology/glossary.md#term-token) — SHA-256 of the observed saved file bytes.
 */
import fs from 'node:fs';
import path from 'node:path';
import { selectLocalFile } from './cabinet-files.mjs';
const sameVersion = (left, right) => left.dev === right.dev && left.ino === right.ino &&
  left.size === right.size && left.mtimeNs === right.mtimeNs && left.ctimeNs === right.ctimeNs;

/** Observe an exact saved generation and normalise its reference selectors
 * through the same media interpreter as Flint. Read this Document only. */
export async function captureSavedReferenceSource(folder, binding, interpretReferenceDocument) {
  const { key, document, token } = binding ?? {};
  if (typeof document !== 'string' || typeof key !== 'string' ||
      typeof token !== 'string' || !/^[a-f0-9]{64}$/.test(token))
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
  if (token !== image.token) throw Error('The opened Document differs from the saved source. Reopen it.');
  const decoded = await interpretReferenceDocument(image.bytes);
  verifyCurrentSource();
  if (decoded?.owner !== document) throw Error('Saved Document identity or format changed');
  const properties = decoded.references.map(({ selector, property, lexical }) => ({
    selector, source: { document, property, lexical, fingerprint: image.token },
  }));
  return { key, document, token: image.token, properties, verifyCurrentSource };
}

/** Load the Cabinet owner's verified import manifest on first historical use.
 * The manifest is a retained qualification artifact, guarded by Cabinet ID,
 * exact included Document bytes and the canonical Entity's import provenance. */
export function readReferenceProvenance(home, cabinet) {
  const file = path.join(home, 'reference-provenance.json');
  let stat;
  try { stat = fs.lstatSync(file); }
  catch (error) { if (error.code === 'ENOENT') return; throw error; }
  if (!stat.isFile() || stat.nlink !== 1 || stat.size > 8 * 1024 * 1024)
    throw Error('Invalid historical reference provenance manifest');
  const manifest = JSON.parse(fs.readFileSync(file, 'utf8'));
  if (manifest.version !== 1 || manifest.cabinet !== cabinet || !manifest.documents || !manifest.targets ||
      !/^[a-f0-9]{64}$/.test(manifest.snapshot) || !/^[a-f0-9]{64}$/.test(manifest.graphHash))
    throw Error('Historical reference provenance belongs to a different Cabinet or format');
  return manifest;
}

/** Find this saved generation in the retained corpus witness. Absence withholds
 * source qualification. The caller still verifies the Entity's import evidence. */
export function referenceCorpusBinding(manifest, capture) {
  if (!manifest || !Object.hasOwn(manifest.documents, capture.key)) return;
  const [document, token, archiveHash] = manifest.documents[capture.key];
  if (document === capture.document && token === capture.token && /^[a-f0-9]{64}$/.test(archiveHash))
    return { manifest, archiveHash };
}
