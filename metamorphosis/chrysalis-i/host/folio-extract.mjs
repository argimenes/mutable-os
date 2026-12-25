/** Disposable Node child. Parse only the supplied PDF bytes. No Cabinet,
 * path or transport handle crosses into the parser. Exit after one result.
 * Glossary. [Frame](../../ontology/glossary.md#term-layout-frame) coordinates
 * are displayed PDF points measured from page top left. */
import { LiteParse } from '@llamaindex/liteparse';
import { pageLimit, figureLimit, pixelLimit } from '../extensions/folio-profile.mjs';

/** Reconstruct each page from the parser's ordered groups, consuming each
 * native item once. Keep lexical hyphens. The page-local layout interface
 * has no cross-page paragraph ID, so continuation is conservatively split. */
function reconstructPage(page, images, warnings) {
  const claimed = new Set();
  const items = [];
  function placePassage(indices,heading) {
    const words = [];
    for (const index of indices) {
      const item = page.textItems[index];
      if (!item) throw Error('Invalid PDF text group');
      if (claimed.has(index)) continue;
      claimed.add(index);
      if (item.text.trim()) words.push(item);
    }
    if (!words.length) return;
    let text = '', x = Infinity, y = Infinity, right = 0, bottom = 0;
    for (const word of words) {
      if (text && !/\s$/u.test(text) && !/^\s/u.test(word.text)) text += ' ';
      text += word.text;
      x = Math.min(x,word.x);
      y = Math.min(y,word.y);
      right = Math.max(right,word.x+word.width);
      bottom = Math.max(bottom,word.y+word.height);
      if (word.rotation) warnings.add('Rotated text is shown horizontally.');
    }
    const box = {x,y,width:Math.max(1,right-x),height:Math.max(1,bottom-y)};
    items.push({text:text.trim(),box,heading});
  }
  for (const block of page.blocks ?? []) {
    placePassage(block.textItemIndices,block.kind === 'heading');
    if (block.kind === 'table' || block.kind === 'grid_fallback')
      warnings.add('Table structure is approximate. Check the original.');
  }
  // Unclassified source items retain their text and approximate vertical
  // position without collapsing a second occurrence of the same wording.
  for (const [index,item] of page.textItems.entries()) {
    if (claimed.has(index) || !item.text.trim()) continue;
    warnings.add('Some reading order is uncertain.');
    placePassage([index],false);
    const fragment = items.pop();
    insertByHeight(items,fragment);
  }
  for (const image of images) {
    const mime = {png:'image/png',jpg:'image/jpeg',jpeg:'image/jpeg'}[image.format.toLowerCase()];
    if (!mime || !image.bytes.length || image.width*image.height > pixelLimit || image.rotation) {
      warnings.add('Some figures are available only in Original.');
      continue;
    }
    insertByHeight(items,{box:image.bbox,bytes:image.bytes,mime});
  }
  return {width:page.width,height:page.height,items};
}

/** Insert an extra item without sorting away the parser's column order. */
function insertByHeight(items,item) {
  const next = items.findIndex(other=>other.box.y > item.box.y);
  items.splice(next < 0 ? items.length : next,0,item);
}

process.once('message',async bytes=>{
  const parser = new LiteParse({ocrEnabled:false,extractImages:true,extractBlocks:true,
    extractDocumentMetadata:true,extractTextMetadata:true,keepHeadersFooters:true,
    preserveVerySmallText:true,maxPages:pageLimit,quiet:true});
  try {
    const result = await parser.parse(bytes);
    if (result.docMeta?.isEncrypted) throw Error('Encrypted PDF. Choose an unencrypted original.');
    if (result.totalPages > pageLimit) throw Error('PDF exceeds the 200 page import limit.');
    if (!result.pages.length || result.pages.length !== result.totalPages || result.pageErrors.length)
      throw Error('Could not read every PDF page.');
    if (result.images.reduce((sum,image)=>sum+image.bytes.length,0) > figureLimit)
      throw Error('Extracted figures exceed 64 MiB.');
    const warnings = new Set(['Check wording and symbols for normalisation. Reading order and figure placement are approximate. Vector artwork may appear only in Original.']);
    if (result.totalPages > 1) warnings.add('Paragraphs are split at page breaks.');
    if (result.imageErrorCount) warnings.add('Some figures could not be decoded.');
    const byPage = new Map();
    for (const image of result.images) {
      if (!byPage.has(image.page)) byPage.set(image.page,[]);
      byPage.get(image.page).push(image);
    }
    const pages = result.pages.map(page=>{
      const figures = byPage.get(page.pageNum) ?? [];
      byPage.delete(page.pageNum);
      return reconstructPage(page,figures,warnings);
    });
    if (byPage.size) warnings.add('Unplaced figures remain in Original.');
    if (!pages.some(page=>page.items.some(item=>item.text)))
      throw Error('No native text found. Scanned PDFs require OCR.');
    if (pages.some(page=>!page.items.some(item=>item.text))) warnings.add('Some pages have no native text.');
    process.send({pages,warnings:[...warnings]});
  } catch(error) {
    process.send({error:'PDF import failed. '+error.message});
  } finally { parser.close(); }
});
