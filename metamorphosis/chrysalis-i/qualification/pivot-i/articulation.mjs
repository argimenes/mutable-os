/** One stock Flint placement witness. Only the second fixture letter changes.
 * Glossary. A [Mention](../../../ontology/glossary.md#concept-entity) refers
 * to the existing artist. [Text gaps](../../../ontology/glossary.md#term-text-gap)
 * count scalars in a Block. The test phrases are ASCII. */
import assert from 'node:assert/strict';
import { join } from 'node:path';
import { newDocument, makeBlock, relation } from '../../application/index.mjs';

const paragraph = 'At the far end of the workshop I found Leonardo tracing the outline of a horse.';
const start = paragraph.indexOf('Leonardo');
const lines = [
  'My dear friend,',
  'The drawings arrived this morning, tied in a roll with a narrow strip of green silk.',
  'I took them across the river to the workshop before the light began to fail.',
  'Andrea had gone out to see the bronze cast. His assistants were still at work.',
  'On the long table by the window lay a sheet of prepared paper and a silver point.',
  paragraph,
  'He had drawn the head three times, each time turning it a little further to the left.',
  'I asked if the study was meant for the panel we had discussed in the spring.',
  'He smiled and handed me a smaller sheet, folded once and sealed with red wax.',
  'It is enclosed with this letter. Please keep it flat until I return to Florence.',
  'Your friend in the workshop'
];

/** Construct ordinary authored paragraphs with one addressable short mark. */
export function letter() {
  const seed = newDocument(crypto.randomUUID(), 'Florence, 12 May 1476');
  lines.forEach((text, index) => {
    const id = text === paragraph ? 'study' : 'line-' + index;
    seed.blocks.push(makeBlock(id, 'core/text@1', { text }));
    seed.relations.push(relation('entry-' + index, 'owned', 'content', seed.owner, seed.owner, id, index + 1));
  });
  return seed;
}
export function markLetter(letter, value) {
  letter.semantics.dispatch({kind:'createProperty', type:'mutable/entity-reference@1', value,
    owner:{kind:'document'}, segments:[{block:'study',anchor:{kind:'range',start,end:start+8}}]}, letter.revision);
}

/** Measure the real text in the witness independently of Pivot's projections.
 * Intersections use viewport CSS pixels. Hit testing rejects an invisible
 * pointer shield even if the visible cards appear to clear the passage. */
async function measurePassage(flow, [from,to]) {
  return flow.evaluate((node, [from,to]) => {
    function endpoint(offset) {
      const walker = document.createTreeWalker(node,NodeFilter.SHOW_TEXT);
      let child = walker.nextNode();
      while (child && offset > child.length) { offset -= child.length; child = walker.nextNode(); }
      return [child,offset];
    }
    const range = document.createRange();
    range.setStart(...endpoint(from));
    range.setEnd(...endpoint(to));
    const pane = node.closest('.folio').getBoundingClientRect();
    const boxes = [...range.getClientRects()].filter(rect => rect.width > 0);
    return { pane:pane.toJSON(), box:range.getBoundingClientRect().toJSON(),
      editable:node.isContentEditable && boxes.every(rect => node.contains(
        document.elementFromPoint(rect.x + rect.width/2,rect.y + rect.height/2))) };
  }, [from,to]);
}

/** Open one short mark, edit it and check independent disclosure. Then
 * inspect only the constrained shape of the original wrapped reference. */
export async function witnessFormation(page, flint, {filename, second, passage, artist}) {
  const directory = process.env.PIVOT_EVIDENCE;
  const capture = async name => {
    if (directory) await flint.screenshot({path:join(directory,name + '.png')});
  };
  const pivot = flint.locator('.pivot');
  const button = name => pivot.getByRole('button',{name,exact:true});
  const north = pivot.locator('[aria-label="Mentions"]:not(button)');
  const west = pivot.locator('[aria-label="Claims"]:not(button)');
  const openFile = name => flint.locator('.tree button').filter({hasText:name}).click();
  const openMenu = async (box, many) => {
    await page.mouse.click(box.left+9, box.top+10, {button:'right'});
    await page.getByRole('menuitem',{name:'Unfold Pivot'}).click();
    if (many) await page.getByRole('menuitem').filter({hasText:'[6, ' + (6+passage.length) + ')'}).click();
    await pivot.getByText(artist.name,{exact:true}).waitFor();
    await button('Mentions').waitFor();
  };
  const reads = [];
  page.on('request', request => {
    if (request.method() !== 'POST') return;
    const op = request.postDataJSON()?.op;
    if (['knowledge-inspect','knowledge-cardex-read'].includes(op)) reads.push(op);
  });
  await openFile(second);
  const flow = flint.locator('.folio:visible [data-block="study"] .flow');
  await flow.waitFor();
  const short = await measurePassage(flow,[start,start+8]);
  assert.ok(short.box.height < 38 && short.box.top - short.pane.top > 170 && short.box.left - short.pane.left > 260);
  await openMenu(short.box,false);
  await capture('folded');
  const headings = await Promise.all(['Mentions','Claims'].map(name => button(name).boundingBox()));
  console.log(JSON.stringify({short:short.box,headings}));
  assert.ok(headings[0].y + headings[0].height <= short.box.top, 'Mentions must face the north edge');
  assert.ok(headings[1].x + headings[1].width <= short.box.left &&
    headings[1].y < short.box.bottom && headings[1].y + headings[1].height > short.box.top,
    'Claims must face west at the passage, independently of the north heading');
  const binding = await pivot.getAttribute('data-property');
  await button('Mentions').click();
  await north.getByText(/Saved · /).waitFor();
  assert.equal(await west.isVisible(),false);
  await button('Claims').click();
  await west.getByText(/Any role · /).waitFor();
  const a = await north.boundingBox(), b = await west.boundingBox();
  assert.ok(a.y+a.height <= short.box.top && b.x+b.width <= short.box.left);
  assert.ok(a.x < short.box.right && a.x+a.width > short.box.left);
  assert.ok(a.y+a.height <= b.y || b.x+b.width <= a.x);
  assert.ok((await measurePassage(flow,[start,start+8])).editable);
  await capture('formation');
  const prior = reads.length;
  // Home is a deliberate caret departure, so pin before the prefix edit.
  await button('Pin').click();
  await page.mouse.click(short.box.left+11, short.box.top+10);
  assert.ok(await flow.evaluate(node => node.contains(document.activeElement)));
  await page.keyboard.press('Home');
  await page.keyboard.type('Now ');
  await north.getByText(/live · unsaved .*43, 51/).waitFor();
  await page.waitForFunction(x => document.querySelector('.pivot .pivot-heading-claims')?.getBoundingClientRect().right > x+3,
    headings[1].x + headings[1].width);
  const moved = await measurePassage(flow,[start+4,start+12]);
  assert.ok(moved.editable && moved.box.x > short.box.x);
  assert.equal(await pivot.getAttribute('data-property'),binding);
  await button('Mentions').click();
  assert.equal(await north.isVisible(),false);
  assert.equal(await west.isVisible(),true);
  assert.equal(reads.length,prior);
  await button('Close').click();
  await openFile(filename);
  const long = flint.locator('.folio:visible [data-block="text"] .flow');
  await long.filter({hasText:'Note. Leonardo'}).waitFor();
  const extent = [6,6+passage.length];
  const wrapped = await measurePassage(long,extent);
  // A wrapped bounding box begins at the leftmost subsequent line.
  // Invoke inside the first word of the first line.
  await openMenu((await measurePassage(long,[6,14])).box,true);
  await button('Mentions').click();
  await north.getByText(/Saved · /).waitFor();
  await button('Claims').click();
  await west.getByText(/Any role · /).waitFor();
  assert.equal(await pivot.getAttribute('data-formation'),'shelf');
  assert.ok(wrapped.box.height > 60 && wrapped.box.left-wrapped.pane.left < 150);
  for (const view of [north,west]) {
    const rect = await view.boundingBox();
    assert.ok(rect.y >= wrapped.box.bottom || rect.y+rect.height <= wrapped.box.top);
  }
  assert.ok((await measurePassage(long,extent)).editable);
  await capture('constrained');
  console.log(JSON.stringify({chrome:page.context().browser().version(), binding,
    north:a,west:b,afterEdit:moved.box,extraReadsOnEditAndFold:0,wrapped:wrapped.box,
    westClearance:wrapped.box.left-wrapped.pane.left}));
}
