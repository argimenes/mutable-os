/** Independent Q1 recipe. All origins are top-left [PDF points](../../../ontology/glossary.md#term-pdf-point).
 * Glossary. T is one [Block](../../../ontology/glossary.md#concept-block)
 * only in the prepared specimen. The PDF supplies no cross-page identity. */
import PDFDocument from 'pdfkit';
import { once } from 'node:events';
import { writeFile, mkdir } from 'node:fs/promises';
import { join, dirname } from 'node:path';
import { createCanvas } from '@napi-rs/canvas';
import { getDocument } from 'pdfjs-dist/legacy/build/pdf.mjs';
import { composePublication, validateInitialPlacement } from '../../host/folio-document.mjs';

export const T = 'Landucci noted the colours in his journal. On 𐌰 Landucci added a date.';
export const recipe = [
  ['A letter from the Florentine workshop',36,44,24,'Bol'],
  ['Pigments for the workshop',36,126,16,'Bol'],
  ['A study in silverpoint',36,190,16,'Italic'],
  ['The colours arrived at noon.',294,126,12],
  ['I opened the parcel.',308,190,12],
  ['Landucci noted the colours',294,286,12],
  ['in his journal.',294,302,12],
  ['On 𐌰 Landucci added a date.',36,62,12],
];
const fonts = '/System/Library/Fonts/Supplemental/';

/** Record authoring metrics and independently rasterise the first page
 * before the picker is used. Sample isolated rectangles from the recipe. */
export async function makeSource(base) {
  const pdf = new PDFDocument({size:[480,550],margin:0});
  const chunks = [], rows = [];
  pdf.on('data',chunk=>chunks.push(chunk));
  const done = once(pdf,'end');
  for (const [text,x,y,size,suffix=''] of recipe) {
    const face = fonts+'STIXGeneral'+suffix+'.otf';
    pdf.font(face).fontSize(size);
    const baseline = y+size*pdf._font.ascender/1000;
    rows.push({text,x,y,size,baseline,advance:pdf.widthOfString(text)});
    if (!text.includes('𐌰')) pdf.text(text,x,y,{lineBreak:false});
    else {
      pdf.addPage().font(face).fontSize(size);
      pdf.text('On ',x,y,{lineBreak:false,continued:true});
      pdf.font(fonts+'NotoSansGothic-Regular.ttf').text('𐌰',{lineBreak:false,continued:true});
      pdf.font(face).text(' Landucci added a date.',{lineBreak:false});
    }
  }
  pdf.end();
  await done;
  const bytes = Buffer.concat(chunks);
  await writeFile(join(base,'Letter.pdf'),bytes);
  const source = await getDocument({data:new Uint8Array(bytes)}).promise;
  const page = await source.getPage(1);
  const canvas = createCanvas(960,1100);
  const canvasContext = canvas.getContext('2d');
  await page.render({canvasContext,canvas,viewport:page.getViewport({scale:2})}).promise;
  await writeFile(join(base,'source.png'),canvas.toBuffer('image/png'));
  const pixels = canvasContext.getImageData(0,0,960,1100).data;
  const samples = [[0,30,480,92],[0,112,265,170],[0,175,265,236],
    [265,112,480,170],[265,175,480,236],[265,266,480,342]];
  const ink = samples.map(([left,top,right,bottom])=>{
    let x=960,y=1100,r=0,b=0;
    for (let j=top*2;j<bottom*2;j++) for (let i=left*2;i<right*2;i++) {
      if (pixels[(j*960+i)*4]>=180) continue;
      x=Math.min(x,i);
      y=Math.min(y,j);
      r=Math.max(r,i+1);
      b=Math.max(b,j+1);
    }
    if (r<=x) throw Error('Missing source ink');
    return [x/2,y/2,(r-x)/2,(b-y)/2];
  });
  await source.destroy();
  await writeFile(join(base,'recipe.json'),JSON.stringify({rows,ink},null,2));
  return bytes;
}

/** Prepare the independent, known continuation without touching the
 * imported Document. One native italic interval crosses the shared cut. */
export async function prepareKnown(cabinet,bytes) {
  const typography = {size:12,leading:16,family:'serif',align:'left'};
  const {file,assets} = composePublication(bytes,[
    {width:480,height:550,items:[{text:T,box:{x:294,y:286,width:150,height:32},
      typography,styles:[{type:'core/italic@1',start:34,end:56}]}]},
    {width:480,height:550,items:[]}
  ]);
  const pages = file.blocks.find(b=>b.data.pages).data.pages;
  const frame = pages[0].frames[0];
  frame.range = 'slice';
  pages[1].frames.push({...frame,id:crypto.randomUUID(),x:36,y:62,width:165,height:16});
  frame.cut = 43;
  validateInitialPlacement(file);
  for (const asset of assets.values()) {
    const target = join(cabinet,asset.path);
    await mkdir(dirname(target),{recursive:true});
    await writeFile(target,asset.bytes);
  }
  await writeFile(join(cabinet,'Known.ink'),JSON.stringify(file));
  return file;
}
