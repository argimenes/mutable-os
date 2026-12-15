/** Inspect supported Document wire fields during Adoption. Generic binary access
 * never interprets bytes. An unqualified provider may own hidden relative references,
 * so relocation of its content requires an explicit future provider contract.
 *
 * Glossary
 * [Adoption](../../ontology/glossary.md#concept-adoption) — verified transfer into Cabinet stewardship.
 * [Block](../../ontology/glossary.md#concept-block) — provider-owned authored content.
 */
import { types } from '../extensions/foundation.ts';
import { composite } from '../extensions/topology.ts';
import { inkBlocks, inkProperties, isInkImageLocator } from '../extensions/ink-repertoire.mts';
import { blockMeanings } from './scholarly.mjs';
import { legacyTypes, scholarlyTypes } from './legacy-providers.mjs';
import { blockBindingType, isBlockBindingAddress } from '../extensions/block-binding.mts';
import { validateDocumentProvenance } from '../extensions/document-origin.ts';
const understoodHeaders = new Set([
  ...Object.values(legacyTypes),
  ...Object.values(scholarlyTypes),
  types.italic,
  types.bold,
  types.red,
  types.blue,
  types.underlineRed,
  types.underlineBlue,
]);
/** List local file dependencies relative to the source Document. HTTP(S) targets remain
 * remote locators. Derivation in the same Cabinet can preserve typed Cabinet references
 * and validated provenance. External Adoption keeps its existing dependency boundary. */
export function documentAssetReferences(file, { sameCabinetDerivation = false } = {}) {
  const local = new Set(),
    remote = new Set();
  const inkStructure = Object.values(inkBlocks).filter(type =>
    type !== inkBlocks.image && type !== inkBlocks.listItem && type !== inkBlocks.retainedText);
  function addImageLocator(url) {
    if (!isInkImageLocator(url)) throw Error('Image needs a qualified source');
    if (/^https?:\/\//i.test(url)) remote.add(url);
    else local.add(url);
  }
  /** Find locator fields in admitted metadata and file-valued Property payloads.
   * Scalar semantic IDs remain ordinary values. A historical file-valued reference
   * uses the same explicit-grant rule as an Image Block. */
  function collectMetadataLocators(value, field = '') {
    if (typeof value === 'string') {
      const addressField = /^(url|src|href|path|filename|uri|imageurl|sourceurl|canonicalurl)$/i.test(field);
      const fileValue =
        field === 'value' &&
        /\.(?:png|jpe?g|gif|svg|webp|pdf|mp[34]|wav|ink)(?:[?#].*)?$/i.test(value);
      if (value && (addressField || fileValue)) {
        if (/^https?:\/\//i.test(value)) remote.add(value);
        else local.add(value);
      }
      return;
    }
    if (!value || typeof value !== 'object') return;
    for (const [name, data] of Object.entries(value)) collectMetadataLocators(data, name);
  }
  function requireKnownFields(record, keys) {
    if (Object.keys(record).some((key) => !keys.includes(key)))
      throw Error('Unqualified provider dependency field');
  }
  requireKnownFields(file, [
    'format',
    'kind',
    'schema',
    'owner',
    'root',
    'rev',
    'blocks',
    'relations',
    'standoff',
  ]);
  for (const edge of file.relations) {
    requireKnownFields(edge, ['id', 'kind', 'role', 'subject', 'object', 'order']);
    requireKnownFields(edge.object, ['owner', 'id']);
  }
  for (const block of file.blocks) {
    requireKnownFields(block, ['id', 'type', 'rev', 'data', 'properties']);
    const keys = Object.keys(block.data);
    if (sameCabinetDerivation && block.type === blockBindingType) {
      // The binding's optional filename is an advisory Cabinet source hint.
      // Its target stays external to any moved or derived receiving image.
      if (!isBlockBindingAddress(block.data)) throw Error('Invalid Block binding dependency');
    } else if (block.type === 'legacy/image@1') {
      if (keys.some((k) => !['url', 'alt', 'title'].includes(k)))
        throw Error('Unknown image dependency');
      const url = block.data.url;
      if (typeof url !== 'string' || !url) throw Error('Image needs a source');
      if (/^https?:\/\//i.test(url)) remote.add(url);
      else local.add(url);
    } else if (block.type === inkBlocks.image) {
      requireKnownFields(block.data, ['alt', 'title', 'legacyInlineImage']);
      collectMetadataLocators(block.data.legacyInlineImage);
      for (const property of block.properties)
        if (property.type === inkProperties.image) addImageLocator(property.value);
    } else if (inkStructure.includes(block.type) || block.type === composite.container) {
      // These provider fields are archival spellings, not paths used by the native view.
      requireKnownFields(block.data, ['legacyBlockType', 'legacyLocation', 'legacyComposition', 'legacyOwnershipRole',
        'face', 'ordered', 'legacyVideo']);
      collectMetadataLocators(block.data.legacyVideo);
      for (const property of block.properties)
        if (property.type === inkProperties.video) addImageLocator(property.value);
    } else if (
      ![types.document, types.text, inkBlocks.listItem, inkBlocks.retainedText].includes(block.type) ||
      keys.some((k) => !(sameCabinetDerivation && k === 'derivedFrom' &&
        block.type === types.document && validateDocumentProvenance(block.data)) &&
        !['text', 'title', 'legacyRootType', 'legacyRootPlacement', 'legacyLocation',
          'legacyTextMetadata'].includes(k))
    )
      throw Error('Provider asset dependencies are unqualified for ' + block.type);
    for (const p of block.properties) {
      if (Object.keys(p).some((key) => !['id', 'type', 'value', 'meta', 'order'].includes(key)))
        throw Error('Unqualified Block Property payload');
      collectMetadataLocators(p.value, 'value');
      collectMetadataLocators(p.meta);
    }
    if (
      block.properties.some(
        (p) => ![...Object.values(types), ...Object.values(blockMeanings), ...Object.values(inkProperties)].includes(p.type),
      )
    )
      throw Error('Unknown Block Property dependency');
  }
  for (const mark of file.standoff) {
    if (!understoodHeaders.has(mark.type)) throw Error('Unknown Standoff dependency ' + mark.type);
    // Provider metadata can itself describe a linked asset. Preserve the locator
    // and require an independent grant for its bytes, even on otherwise known marks.
    if (
      Object.keys(mark).some(
        (key) => !['id', 'type', 'value', 'meta', 'owner', 'order', 'segments'].includes(key),
      )
    )
      throw Error('Unqualified Standoff payload');
    for (const segment of mark.segments) {
      requireKnownFields(segment, ['id', 'block', 'order', 'anchor']);
      requireKnownFields(segment.anchor, ['kind', 'start', 'end', 'at', 'affinity']);
    }
    if (mark.owner) requireKnownFields(mark.owner, ['kind', 'block']);
    collectMetadataLocators(mark.meta);
    collectMetadataLocators(mark.value, mark.type === scholarlyTypes['reference/url'] ? 'url' : 'value');
  }
  return { local: [...local], remote: [...remote] };
}
