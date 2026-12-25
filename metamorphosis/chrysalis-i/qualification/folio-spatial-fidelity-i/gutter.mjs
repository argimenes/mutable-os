/** Narrow structural regression for the first import failure. Model just
 * the observed joins using the independent recipe's metrics. No PDF read,
 * parser or publication. This cannot qualify an actual corrected import.
 * Glossary. [PDF points](../../../ontology/glossary.md#term-pdf-point)
 * measure source rows from the page's top left. */
import { readFileSync } from 'node:fs';
import assert from 'node:assert/strict';
import { recoverPassages } from '../../host/folio-passages.mjs';

const source = new URL('../../../verification/folio-spatial-fidelity-i/evidence/recipe.json',import.meta.url);
const {rows} = JSON.parse(readFileSync(source,'utf8'));
const textItems = rows.slice(0,7).map(row=>({...row,fontSize:row.size,width:row.advance,height:row.size}));
const blocks = [[0],[1,3],[2,4],[5,6]].map((textItemIndices,i)=>({
  kind:i===0 || i===2 ? 'heading' : 'paragraph',textItemIndices
}));
const result = recoverPassages({width:480,blocks,textItems},new Set());
assert.deepEqual(result.map(r=>r.text),[...rows.slice(0,5).map(row=>row.text),rows[5].text+' '+rows[6].text]);
assert.deepEqual(result.map(r=>r.box.x),[36,36,36,294,308,294]);
console.log('Recipe grouping only · six ordered passages across the recurring gutter');
