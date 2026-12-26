/** Transient geometry for one visible reconstruction. DOM order always
 * follows native reading order. No measurement of live text is needed.
 * Glossary. [Frame](../../../ontology/glossary.md#term-layout-frame) boxes
 * are in [PDF points](../../../ontology/glossary.md#term-pdf-point) from
 * the displayed page's top left, before the single sheet zoom. */
import { entityTypes } from '../../extensions/edition-mentions.mjs';
import { inkMarks,inkPaintColour } from '@metamorphosis/chrysalis-i1/ink-repertoire';
import { el } from '../ui.mjs';

function laneFor(frame) {
  return {left:frame.x,right:frame.x+frame.width,top:frame.y,
    bottom:frame.y+frame.height,frames:[frame]};
}

/** Detect runs of vertically progressing, horizontally overlapping frames.
 * Separate headings and wide bands before looking for repeated extents
 * on both sides of a gutter. An isolated label gives no column evidence. */
function readingBands(frames) {
  const runs = [];
  for (const frame of frames) {
    const last = runs.at(-1);
    // A parser heading label alone cannot sever a lane. Isolate a
    // larger spanning title when it overhangs the following measure.
    const title = last?.frames[0];
    if (!last || (title.heading && title.size>frame.size && title.width>frame.width) ||
        frame.y < last.top ||
        frame.x >= last.right || frame.x+frame.width <= last.left ||
        last.frames.at(-1).y >= frame.y) {
      runs.push(laneFor(frame));
    } else {
      last.left = Math.min(last.left,frame.x);
      last.right = Math.max(last.right,frame.x+frame.width);
      last.bottom = Math.max(last.bottom,frame.y+frame.height);
      last.frames.push(frame);
    }
  }
  const bands = [];
  for (const lane of runs) {
    const previous = bands.at(-1);
    const neighbour = previous?.lanes.at(-1);
    if (neighbour && neighbour.frames.length>=2 && lane.frames.length>=2 &&
        lane.left>neighbour.right && lane.top<neighbour.bottom && lane.bottom>neighbour.top) {
      previous.lanes.push(lane);
      previous.top = Math.min(previous.top,lane.top);
      previous.bottom = Math.max(previous.bottom,lane.bottom);
    } else bands.push({top:lane.top,bottom:lane.bottom,lanes:[lane]});
  }
  return bands;
}

/** Reserve source minima and positive gaps. Flex columns expand independently
 * and push later bands down. Ambiguous overlaps fall through to ordered
 * flow. Return whether the reader should check local placement. */
export function arrangeReading(sheet,page,frames,mount) {
  let bottom = 0, uncertain = false;
  for (const band of readingBands(frames)) {
    const row = el('div','folio-band');
    row.style.paddingTop = Math.max(0,band.top-bottom)+'px';
    if (band.top<bottom) uncertain = true;
    sheet.append(row);
    let right = 0;
    for (const lane of band.lanes) {
      const column = el('div','folio-lane');
      column.style.marginLeft = Math.max(0,lane.left-right)+'px';
      column.style.width = (lane.right-lane.left)+'px';
      right = lane.right;
      row.append(column);
      let occupied = band.top;
      for (const frame of lane.frames) {
        const box = el('div','folio-frame');
        const style = box.style;
        if (frame.x<0 || frame.y<occupied || frame.x+frame.width>page.width)
          uncertain = true;
        style.marginLeft = (frame.x-lane.left)+'px';
        style.marginTop = Math.max(0,frame.y-occupied)+'px';
        style.width = frame.width+'px';
        style.minHeight = frame.height+'px';
        if (frame.size) style.fontSize = frame.size+'px';
        if (frame.leading) style.lineHeight = frame.leading+'px';
        style.fontFamily = frame.family ?? 'serif';
        style.textAlign = frame.align ?? 'left';
        column.append(box);
        mount(frame,box);
        occupied = Math.max(occupied,frame.y+frame.height);
      }
    }
    bottom = Math.max(bottom,band.bottom);
  }
  return uncertain;
}

/** Ink backgrounds, bold, italic and the registered Entity reference spellings affect reading. */
export function isReadingMark(type) {
  return type === inkMarks.background || type === 'core/bold@1' || type === 'core/italic@1' || entityTypes.includes(type);
}

/** Paint the intersection of native styles with one interval. Sweep events
 * in scalar order so overlapping ranges never duplicate characters. */
export function paintReadingMarks(node,text,start,ranges) {
  const scalars = Array.from(text);
  const events = [];
  for (const mark of ranges) {
    if (!isReadingMark(mark.type)) continue;
    const from = Math.max(0,mark.start-start), to = Math.min(scalars.length,mark.end-start);
    if (from>=to) continue;
    const face = mark.type===inkMarks.background ? 'background' : entityTypes.includes(mark.type) ? 'entity' : mark.type === 'core/bold@1' ? 'bold' : 'italic';
    events.push({at:from,face,mark,step:1},{at:to,face,mark,step:-1});
  }
  if (!events.length) {
    node.textContent = text;
    return;
  }
  // Current covering native ranges per face, including deliberate duplicates.
  const depth = {bold:0,italic:0,entity:0,background:0};
  const entities=new Set(),backgrounds=new Map();
  const content = document.createDocumentFragment();
  let cursor = 0;
  events.push({at:scalars.length,face:'bold',step:0});
  for (const {at,face,step,mark} of events.sort((a,b)=>a.at-b.at)) {
    if (at>cursor) {
      const run = el('span','',scalars.slice(cursor,at).join(''));
      if (depth.bold) run.style.fontWeight = 'bold';
      if (depth.italic) run.style.fontStyle = 'italic';
      if (backgrounds.size) {
        const colour=inkPaintColour([...backgrounds.values()].at(-1));
        if (colour) run.style.backgroundColor=run.dataset.highlight=colour;
      }
      if (depth.entity) {
        if (entities.size) run.dataset.segments=[...entities].join(',');
        run.className = 'folio-entity';
        run.dataset.links = String(depth.entity);
        run.style.textDecoration = 'underline var(--ink-entity)';
        run.style.textUnderlineOffset = '0.16em';
      }
      content.append(run);
      cursor = at;
    }
    if (face==='entity' && mark.segment!==undefined)
      step>0?entities.add(mark.segment):entities.delete(mark.segment);
    if (face==='background')
      step>0?backgrounds.set(mark.segment,mark.value):backgrounds.delete(mark.segment);
    depth[face] += step;
  }
  node.replaceChildren(content);
}
