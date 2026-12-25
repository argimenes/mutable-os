/** Encode an ordered extraction as an unsaved native publication. The same
 * encoder prepares the separate A example. Only explicit B publication installs
 * a candidate. No path or digest determines an authored identity.
 * Glossary. [Document](../../ontology/glossary.md#concept-document) owns
 * its ordered [Blocks](../../ontology/glossary.md#concept-block). */
import { randomUUID } from 'node:crypto';
import { newDocument, makeBlock, relation } from '../application/profile.mts';
import { spreadType, leafType, sourceType, figureType, inspectFrameCoverage,
  readFolioComposition, wireTree } from '../extensions/folio-profile.mjs';
import { requireInitialCuts } from '../extensions/folio-cuts.mjs';
import { digest } from './cabinet-files.mjs';

/** Allocate a fresh semantic owner and a relative media directory. Each
 * fragment has independent frame and Block IDs, with a live end. */
export function composePublication(pdf, surfaces) {
  const owner = randomUUID();
  const file = newDocument(owner);
  file.blocks = [makeBlock(owner,'core/document@1')];
  file.relations = [];
  const assets = new Map();
  const domain = digest(pdf);
  function addChild(parent, id, type, data, order=0) {
    file.blocks.push(makeBlock(id,type,data));
    file.relations.push(relation(randomUUID(),'owned','content',parent,owner,id,order));
  }
  const spread = randomUUID(), original = randomUUID(), reconstruction = randomUUID();
  addChild(owner,spread,spreadType,{version:1,original,reconstruction});
  addChild(spread,original,leafType,{purpose:'original'});
  const folder = 'Folio-'+owner;
  const source = {id:randomUUID(),path:folder+'/original.pdf',domain,mime:'application/pdf',count:surfaces.length};
  addChild(original,source.id,sourceType,source);
  assets.set(source.id,{...source,bytes:pdf});
  const pages = [];
  addChild(spread,reconstruction,leafType,{purpose:'reconstruction',domain,pages},1);
  let order = 0;
  for (const {width,height,items} of surfaces) {
    const frames = [];
    pages.push({id:randomUUID(),width,height,units:'pt',frames});
    for (const item of items) {
      const block = randomUUID();
      if (item.bytes) {
        const format = item.mime === 'image/png' ? 'png' : 'jpg';
        const figure = {path:folder+'/'+block+'.'+format,domain:digest(item.bytes),mime:item.mime};
        assets.set(block,{...figure,bytes:item.bytes});
        addChild(reconstruction,block,figureType,figure,order++);
      } else {
        addChild(reconstruction,block,'core/text@1',{text:item.text},order++);
        // Each emphasis run has its own native identity. Layout carries
        // no duplicate copy of the wording or authored annotation.
        for (const {type,start,end} of item.styles ?? []) {
          file.standoff.push({id:randomUUID(),type,value:true,meta:{},
            segments:[{id:randomUUID(),block,anchor:{kind:'range',start,end}}]});
        }
      }
      frames.push({id:randomUUID(),block,range:'whole',heading:!!item.heading,...item.box,...item.typography});
    }
  }
  validateInitialPlacement(file);
  return {file,assets};
}

/** Check one newly prepared publication before exposing or writing it.
 * A shortened saved Document uses live display resolution on Open. */
export function validateInitialPlacement(file) {
  const tree = wireTree(file);
  const publication = readFolioComposition(tree);
  for (const [block,{preferences}] of publication.placements) {
    if (preferences.length) requireInitialCuts(tree.data(block).text,preferences);
  }
  if (inspectFrameCoverage(tree,publication).attention)
    throw Error('Incomplete native coverage');
}
