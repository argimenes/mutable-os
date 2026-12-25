/** Recover horizontal prose within the parser's ordered membership. All
 * item ordinals, lines and separator evidence expire before IPC. Thresholds
 * are reversible trials from verification/folio-spatial-fidelity-i/history.alg.md.
 * Glossary. [PDF points](../../ontology/glossary.md#term-pdf-point) are from
 * page top left. [Scalar gaps](../../ontology/glossary.md#term-text-gap)
 * are zero-based in one emitted passage, with exclusive ends. */
function median(values) {
  return values.sort((a,b)=>a-b)[Math.floor(values.length/2)];
}

function family(name) {
  if (/mono|courier|consolas/i.test(name)) return 'monospace';
  if (/sans|helvetica|arial/i.test(name)) return 'sans-serif';
  if (/times|serif|garamond|stix|georgia/i.test(name)) return 'serif';
}

/** Partition one known group by physical top, then by paragraph breaks.
 * Never let a local sort interleave items from separate reading regions. */
function paragraphs(words,heading) {
  const lines = [];
  for (const word of words.sort((a,b)=>a.y-b.y || a.x-b.x)) {
    let line = lines.at(-1);
    if (!line || word.y-line.top > Math.max(2,.48*word.size)) {
      line = {top:word.y,words:[]};
      lines.push(line);
    }
    line.words.push(word);
  }
  const groups = [];
  let previous;
  for (const line of lines) {
    line.words.sort((a,b)=>a.x-b.x);
    line.size = median(line.words.map(w=>w.size));
    if (!previous || line.top-previous.top > 1.65*line.size ||
        (heading && Math.abs(line.size-previous.size)>1) ||
        /\n\s*\n/u.test(previous.words.at(-1).text)) groups.push([]);
    groups.at(-1).push(line);
    previous = line;
  }
  return groups;
}

/** Emit one native string, supported style intervals and the original ink
 * union. A supplied separator takes precedence over adjacency heuristics.
 * Check the temporary scalar account before dropping the source ordinals. */
function composePassage(lines,heading,pageWidth,consumed) {
  const pieces = [], styles = [];
  let cursor = 0, previous;
  let x = Infinity, y = Infinity, right = -Infinity, bottom = -Infinity;
  function append(text,index) {
    const start = cursor;
    cursor += Array.from(text).length;
    pieces.push({text,index,start,end:cursor});
  }
  for (const line of lines) for (const word of line.words) {
    const body = word.text.trim();
    if (previous) {
      const wrapped = word === line.words[0];
      const supplied = /\s$/u.test(previous.text) || /^\s/u.test(word.text);
      const adjacent = wrapped ? /[-‐]$/u.test(previous.text) && /^\p{Letter}/u.test(body)
        : word.x-previous.x-previous.width < .12*word.size;
      if (supplied || !adjacent) append(' ',supplied ? 'delivered' : 'synthetic');
    }
    const start = cursor;
    append(body,word.index);
    if (!word.fontIsBuggy) {
      const name = word.fontName ?? '';
      if (word.fontWeight >= 600 || /bold(?:italic|oblique)?(?:mt)?$/i.test(name))
        styles.push({type:'core/bold@1',start,end:cursor});
      if (/(italic|oblique)(?:mt)?$/i.test(name))
        styles.push({type:'core/italic@1',start,end:cursor});
    }
    x = Math.min(x,word.x);
    y = Math.min(y,word.y);
    right = Math.max(right,word.x+word.width);
    bottom = Math.max(bottom,word.y+word.height);
    previous = word;
  }
  let end = 0;
  for (const piece of pieces) {
    if (piece.start !== end || piece.end <= end) throw Error('Incomplete PDF wording');
    if (typeof piece.index === 'number') {
      if (consumed.has(piece.index)) throw Error('Repeated PDF item');
      consumed.add(piece.index);
    }
    end = piece.end;
  }
  const text = pieces.map(p=>p.text).join('');
  if (end !== Array.from(text).length) throw Error('Invalid PDF text extent');
  const box = {x,y,width:Math.max(1,right-x),height:Math.max(1,bottom-y)};
  const size = median(lines.map(l=>l.size));
  const steps = lines.slice(1).map((l,i)=>l.top-lines[i].top);
  const leading = Math.max(size,median(steps) ?? box.height);
  const face = family(lines[0].words[0].fontName);
  const align = heading && Math.abs((x+right-pageWidth)/2)<12 ? 'center' : 'left';
  return {text,box,heading,styles,typography:{size,leading,align,...(face && {family:face})}};
}

/** Return passages in parser order, retaining unclaimed material separately.
 * Unsupported orientation stays readable without claiming spatial fidelity. */
export function recoverPassages(page,warnings) {
  const claimed = new Set(), consumed = new Set();
  const items = [];
  function recover(indices,heading) {
    const words = [];
    for (const index of indices) {
      const item = page.textItems[index];
      if (!item) throw Error('Invalid PDF text group');
      if (claimed.has(index)) continue;
      claimed.add(index);
      if (!item.text.trim()) continue;
      if (!item.fontSize || item.fontIsBuggy) warnings.add('Some type metrics are approximate.');
      words.push({...item,index,size:item.fontSize > 0 ? item.fontSize : Math.max(1,item.height)});
    }
    if (words.some(w=>w.rotation || /\p{Script=Arabic}|\p{Script=Hebrew}/u.test(w.text))) {
      warnings.add('Check direction and order of non-horizontal or bidirectional text in Original.');
      return words.map(w=>composePassage(paragraphs([w],false)[0],false,page.width,consumed));
    }
    return paragraphs(words,heading).map(group=>composePassage(group,heading,page.width,consumed));
  }
  for (const block of page.blocks ?? []) {
    items.push(...recover(block.textItemIndices,block.kind === 'heading'));
    if (block.kind === 'table' || block.kind === 'grid_fallback')
      warnings.add('Table structure is approximate. Check the original.');
  }
  for (const [index,item] of page.textItems.entries()) {
    if (claimed.has(index) || !item.text.trim()) continue;
    warnings.add('Some reading order is uncertain.');
    const next = items.findIndex(other=>other.box.y>item.y);
    items.splice(next<0 ? items.length : next,0,...recover([index],false));
  }
  if (page.textItems.some((w,i)=>w.text.trim() && !consumed.has(i)))
    throw Error('Incomplete PDF text membership');
  return items;
}
