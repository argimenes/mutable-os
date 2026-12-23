/** Prepare exact normalized linked wording for one native owner. The read-only
 * worker compares affected-owner identities and only extracts changed ranges.
 * Glossary: [Text gap](../../ontology/glossary.md#term-text-gap) — saved scalar gap;
 * [Publication](../../ontology/glossary.md#term-publication) — coherent derived head and rows.
 */
import { PAGE_SCALARS } from '../application/fragment-postings.mts';
import { isLinkedExtent, linkedTextProfile, normalizeLinkedWording } from '../../../src/knowledge-sqlite/native-linked-extent.mjs';

/** Prepare one owner-local range reader. Retain at most 128 decoded pages
 * while handling that immutable saved generation. Each page is at most 512
 * scalars. Reuse overlapping source pages during derivative backfill. */
function createSavedScalarReader(db, owner, check=()=>{}) {
  const read=db.prepare('SELECT text FROM NativeTextPage WHERE document=? AND block=? AND page=?');
  const pages=new Map();
  return (block,start,end)=>{
    const pieces=[];
    let length=0;
    for(let page=Math.floor(start/PAGE_SCALARS);page<=Math.floor((end-1)/PAGE_SCALARS);page++){
      check();
      const key=JSON.stringify([block,page]);
      let scalars=pages.get(key);
      if(!scalars){
        const text=read.get(owner,block,page)?.text;
        if(typeof text!=='string'||!text.isWellFormed())throw Error('Saved linked wording page unavailable');
        scalars=Array.from(text);
        if(pages.size>=128)pages.delete(pages.keys().next().value);
        pages.set(key,scalars);
      }
      const origin=page*PAGE_SCALARS;
      const slice=scalars.slice(Math.max(0,start-origin),Math.min(PAGE_SCALARS,end-origin));
      length+=slice.length;pieces.push(slice.join(''));
    }
    if(length!==end-start)throw Error('Saved linked extent is incomplete');
    return pieces.join('');
  };
}

/** Exact scalar slice of the pinned source; no complete native file read. */
export function readLinkedScalarRange(db,owner,block,start,end) {
  return createSavedScalarReader(db,owner)(block,start,end);
}

/** Compare lexical keys for one verified image using existing text-change and
 * mark-bound evidence. Keep only a single Block's scalar array while extracting. */
export function prepareLinkedExtentDelta(db, { image, rows, lengths, changedTextBlocks, previous }) {
  const priorRows=db.prepare(`SELECT x.property,p.block,p.startGap,p.endGap FROM NativeLinkedExtent x
    JOIN NativeStandoffProperty p USING(document,property) WHERE x.document=?`).all(image.owner);
  const prior=new Map(priorRows.map(row=>[row.property,row]));
  const readKey=db.prepare('SELECT wordingKey FROM NativeLinkedExtent WHERE document=? AND property=?');
  const blocks=new Map(image.blocks.map(block=>[block.id,block]));
  const extract=new Map();
  const write=[],remove=[];
  let omissions=0,extractedScalars=0,extractedRanges=0;
  for (const row of rows) {
    if (!row.isEntityReference) continue;
    const block=blocks.get(row.block);
    if (!isLinkedExtent(row,block?.type,lengths.get(row.block))) {omissions++;continue;}
    const old=prior.get(row.property);
    prior.delete(row.property);
    if (previous?.linkedTextProfile===linkedTextProfile && old && !changedTextBlocks.has(row.block) &&
      old.block===row.block && old.startGap===row.startGap && old.endGap===row.endGap) continue;
    if (!extract.has(row.block)) extract.set(row.block,[]);
    extract.get(row.block).push(row);
  }
  for (const [block, marks] of extract) {
    const scalars=Array.from(blocks.get(block).data.text);
    for (const row of marks) {
      const wordingKey=normalizeLinkedWording(scalars.slice(row.startGap,row.endGap).join(''));
      extractedScalars+=row.endGap-row.startGap;extractedRanges++;
      if (readKey.get(image.owner,row.property)?.wordingKey!==wordingKey) write.push({property:row.property,wordingKey});
    }
  }
  for (const property of prior.keys()) remove.push(property);
  return {write,remove,omissions,comparisonRows:priorRows.length+extractedRanges,extractedRanges,extractedScalars};
}

/** Backfill one verified persisted head, without rereading the native file.
 * The host rechecks the expected head and pending admission before commit. */
export function prepareLinkedExtentBackfill(db, head, check=()=>{}) {
  const current=db.prepare('SELECT * FROM NativeStandoffSource WHERE document=?').get(head.document);
  if (!current || current.path!==head.path || current.generation!==head.generation || current.profile!==head.profile)
    throw Error('Native generation changed during linked-wording preparation');
  const marks=db.prepare(`SELECT p.*,b.type,b.scalarLength FROM NativeStandoffProperty p
    LEFT JOIN NativeBlock b ON b.document=p.document AND b.block=p.block WHERE p.document=? AND p.isEntityReference=1`).all(head.document);
  const prior=new Map(db.prepare('SELECT property,wordingKey FROM NativeLinkedExtent WHERE document=?').all(head.document).map(row=>[row.property,row.wordingKey]));
  const write=[];
  const readRange=createSavedScalarReader(db,head.document,check);
  let omissions=0;
  for (const row of marks) {
    check();
    if (!isLinkedExtent(row,row.type,row.scalarLength)) {omissions++;continue;}
    const wordingKey=normalizeLinkedWording(readRange(row.block,row.startGap,row.endGap));
    if (prior.get(row.property)!==wordingKey) write.push({property:row.property,wordingKey});
    prior.delete(row.property);
  }
  return {head,linked:{write,remove:[...prior.keys()],omissions}};
}
