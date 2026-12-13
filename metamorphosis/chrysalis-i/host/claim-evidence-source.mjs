/** Verify explicit Graph evidence against one acknowledged native source.
 * Glossary. [Text coordinates](../../ontology/glossary.md#term-coordinates) —
 * the quotation range uses half-open UTF-16 gaps within the saved Text Block.
 */
import { interpretDocument } from '@metamorphosis/chrysalis-i1/media';
import { captureSavedDocumentImage } from './historical-reference-source.mjs';

/** Read only the named saved generations, coalescing edits to the same source.
 * The caller invokes the returned file-generation rechecks at Graph commitment. */
export async function stageClaimEvidenceSources(folder, activation, edits) {
  const images = new Map();
  for (const edit of edits) {
    if (edit?.op !== 'add' && edit?.op !== 'update') continue;
    const { binding, block, startIndex, endIndex, quote } = edit.passage ?? {};
    if (!binding || binding.activation !== activation) throw Error('Saved passage belongs to a different Cabinet activation');
    const key = JSON.stringify([binding.key, binding.document, binding.token]);
    if (!images.has(key)) {
      const source = await captureSavedDocumentImage(folder, binding,
        async bytes => (await interpretDocument(bytes)).file);
      images.set(key, source);
    }
    const source = images.get(key);
    const text = source.decoded.blocks.find(candidate => candidate.id === block)?.data.text;
    if (typeof text !== 'string' || !Number.isSafeInteger(startIndex) || !Number.isSafeInteger(endIndex) ||
        startIndex < 0 || endIndex <= startIndex || endIndex > text.length ||
        typeof quote !== 'string' || !quote.isWellFormed() || text.slice(startIndex, endIndex) !== quote)
      throw Error('Selected quotation does not match the exact saved passage');
  }
  return [...images.values()].map(image => image.verifyCurrentSource);
}
