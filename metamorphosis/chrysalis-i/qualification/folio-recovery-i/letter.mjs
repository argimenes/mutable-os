/** Invent two source pages with independent expected text for the single
 * journey. The prepared reader example is never substituted for B's result.
 * Glossary. [Cabinet](../../../ontology/glossary.md#concept-cabinet) is disposable.
 * [Frame](../../../ontology/glossary.md#term-layout-frame) uses top-left PDF points. */
import PDFDocument from 'pdfkit';
import { once } from 'node:events';
import { writeFile, mkdir } from 'node:fs/promises';
import { join, dirname } from 'node:path';
import { composePublication } from '../../host/folio-document.mjs';
import { newDocument, makeBlock, relation } from '../../application/index.mjs';

export const lines = [
  ['Florence, 12 May 1476','Landucci left a list of colours on the table.',
    'We paused beside the easel to read the letter.','At the far end of the workshop'],
  ['A visit to the workshop','On leaf 𐌰 I heard Landucci describe the painters.',
    'Andrea worked with great care.','I wrote the two accounts on separate leaves.']
];

/** Produce actual PDF text using the installed local typeface. Keep the
 * original outside the Cabinet unless preparing the distinct A example. */
export async function prepareLetter(base,cabinet) {
  const pdf = new PDFDocument({size:[480,550],margin:0,autoFirstPage:false});
  const bytes = [];
  pdf.on('data',chunk=>bytes.push(chunk));
  const done = once(pdf,'end');
  const surfaces = lines.map(page=>{
    pdf.addPage();
    pdf.font(process.env.FOLIO_FONT || '/System/Library/Fonts/Supplemental/STIXGeneral.otf');
    const items = page.map((text,index)=>{
      const y = [62,132,184,234][index];
      pdf.fontSize(index ? 17 : 26);
      if (text.includes('𐌰')) {
        // Use a stable Gothic letter. Mathematical italic x loses its
        // supplementary-plane distinction in compatibility normalisation.
        const [prefix,suffix] = text.split('𐌰');
        pdf.text(prefix,36,y,{continued:true,lineBreak:false});
        pdf.font('/System/Library/Fonts/Supplemental/NotoSansGothic-Regular.ttf')
          .text('𐌰',{continued:true,lineBreak:false});
        pdf.font(process.env.FOLIO_FONT || '/System/Library/Fonts/Supplemental/STIXGeneral.otf')
          .text(suffix,{lineBreak:false});
      } else pdf.text(text,36,y,{lineBreak:false});
      return {text,heading:index===0,box:{x:36,y,width:408,height:index?22:34}};
    });
    return {width:480,height:550,items};
  });
  pdf.end();
  await done;
  const original = Buffer.concat(bytes);
  const selected = join(base,'Workshop.pdf');
  await writeFile(selected,original);
  const {file,assets} = composePublication(original,surfaces);
  for (const asset of assets.values()) {
    const target = join(cabinet,asset.path);
    await mkdir(dirname(target),{recursive:true});
    await writeFile(target,asset.bytes);
  }
  await writeFile(join(cabinet,'Prepared.ink'),JSON.stringify(file));
  // A genuine source Block under a generic Document is insufficient.
  const ordinary = newDocument(crypto.randomUUID(),'Ordinary letter with a PDF reference');
  const source = file.blocks.find(b=>b.type==='folio/source@1');
  const id = crypto.randomUUID();
  ordinary.blocks.push(makeBlock(id,source.type,{...source.data,id}));
  ordinary.relations.push(relation('original','owned','content',ordinary.owner,ordinary.owner,id,1));
  await writeFile(join(cabinet,'Ordinary.ink'),JSON.stringify(ordinary));
  return selected;
}
