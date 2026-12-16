/** Prepare a separate native Document for stock Save As. The file host owns
 * verified source and destination bindings. Native admission still owns graph
 * validation, authored Standoff and all later writer authority.
 *
 * Glossary
 * [Derivation](../../ontology/glossary.md#term-derivation) — A separate Document with explicit source provenance.
 * [Binding](../../ontology/glossary.md#term-binding) — A checked file location and generation.
 * [Owner-qualified identity](../../ontology/glossary.md#concept-owner-qualified-identity) — Owner and local Block ID.
 */
import path from 'node:path';
import { lstatSync, realpathSync } from 'node:fs';
import { lstat } from 'node:fs/promises';
import { randomUUID } from 'node:crypto';
import { parseFile } from '../application/profile.mts';
import { admitDocumentImage } from '../application/document.mts';
import { documentAssetReferences, parseMediaJson, requireMediaProviders } from '../media/convert.mjs';
import { relativeMediaName } from './cabinet-files.mjs';
import { captureSavedDocumentImage } from './historical-reference-source.mjs';

/** Translate native ownership and admitted local references. Provider settings
 * and Standoff values retain their original meaning, including intentional
 * references to the source Document. Version 1's opaque header fields are inert. */
function deriveDocumentImage(source, owner, cabinet) {
  if (source.owner === owner || source.blocks.some(block => block.id === owner))
    throw Error('New Document identity collides with captured content');
  const localId = id => id === source.root ? owner : id;
  return {
    ...source,
    owner,
    root: owner,
    blocks: source.blocks.map(block => block.id === source.root ? {
      ...block, id: owner,
      data: { ...block.data, derivedFrom: { type: 'mutable/document-reference@1', cabinet, document: source.owner } },
    } : block),
    relations: source.relations.map(edge => {
      if (edge.object.owner !== source.owner) throw Error('Unsupported external Document relationship');
      return { ...edge, subject: localId(edge.subject), object: { owner, id: localId(edge.object.id) } };
    }),
    standoff: source.standoff.map(header => ({
      ...header,
      ...(source.schema === 2 && header.owner?.kind === 'block'
        ? { owner: { ...header.owner, block: localId(header.owner.block) } } : {}),
      segments: header.segments.map(segment => ({ ...segment, block: localId(segment.block) })),
    })),
  };
}

/** Keep relative references bound to the same direct Cabinet file. Moving a
 * relative locator to a different base is refused in this slice. Return a final
 * admission check for the verified files, without copying or rewriting assets. */
async function verifyRelativeDerivationAssets(folder, sourceKey, targetKey, derivative) {
  const { local } = documentAssetReferences(derivative, { sameCabinetDerivation: true });
  const assets = [];
  for (const locator of local) {
    relativeMediaName(locator);
    const source = relativeMediaName(path.posix.join(path.posix.dirname(sourceKey), locator));
    const target = relativeMediaName(path.posix.join(path.posix.dirname(targetKey), locator));
    if (source !== target || target === targetKey)
      throw Error('Save As would change a relative media reference. Choose the source folder.');
    const location = await folder.resolve(source);
    const info = await lstat(location);
    if (!info.isFile()) throw Error('Expected a directly bound relative media file');
    assets.push({ location, dev: info.dev, ino: info.ino });
  }
  return function requireCurrentDerivationAssets() {
    for (const { location, dev, ino } of assets) {
      const current = lstatSync(location);
      if (!current.isFile() || current.dev !== dev || current.ino !== ino || realpathSync(location) !== location)
        throw Error('Relative media binding changed during Save As');
    }
  };
}

/** Verify the saved source binding while deriving from the authorised live
 * revision. Validate the new graph through native admission, then release the
 * validation runtime. The caller still must exclusively install these bytes. */
/* <site id="identity.prepare-native-derivation" contributes="assertion:DerivedDocumentIdentity"/> */
export async function prepareDocumentDerivation({ folder, registry, cabinet, from, key }) {
  if (!from || typeof from.bytes !== 'string' || typeof from.owner !== 'string')
    throw Error('Expected a captured native source Document');
  await folder.resolve(from.key, true);
  const saved = await captureSavedDocumentImage(folder, {
    key: from.key, document: from.owner, token: from.token,
  }, bytes => parseFile(new TextDecoder('utf-8', { fatal: true }).decode(bytes), 'document'));
  parseMediaJson(from.bytes);
  const captured = parseFile(from.bytes, 'document');
  if (captured.owner !== saved.document || captured.root !== saved.decoded.root || captured.rev < saved.decoded.rev)
    throw Error('Captured source differs from its admitted binding');
  requireMediaProviders(captured, registry);
  const derivative = deriveDocumentImage(captured, randomUUID(), cabinet);
  const bytes = JSON.stringify(derivative, null, 2) + '\n';
  const admitted = admitDocumentImage(registry, parseFile(bytes, 'document'), false);
  admitted.runtime.dispose();
  const requireCurrentAssets = await verifyRelativeDerivationAssets(folder, saved.key, key, derivative);
  return {
    owner: derivative.owner,
    image: derivative,
    bytes,
    /** Refuse source or relative binding changes before target installation. */
    admitInstallation() {
      saved.verifyCurrentSource();
      requireCurrentAssets();
    },
  };
}
