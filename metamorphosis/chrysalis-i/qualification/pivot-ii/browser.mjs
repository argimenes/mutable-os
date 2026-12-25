/** One opt-in mounted Pivot II journey using the existing disposable Cabinet.
 * Glossary. [Text gaps](../../../ontology/glossary.md#term-text-gap) here
 * count ASCII scalars. [Viewport](../../../ontology/glossary.md#term-viewport)
 * rectangles are independently observed in CSS pixels by the witness. */
import assert from 'node:assert/strict';
import { join } from 'node:path';
import { newDocument } from '../../application/index.mjs';
import { openFoundation } from '../../../../src/knowledge-sqlite/foundation.mjs';

// Leave clearance above the selected later line of the letter in a wide pane.
export const introduction = 'Florence, 12 May. We went to the studio to collect the drawings. ' +
  'I have copied the following note from the back of a sheet left beside the window. ' +
  'The old sketches were still in a roll on the table when the messenger arrived. ';

/** Give the same artist both directions, a self-edge and a later retired peer. */
export function seedEndpoints({ store, person, artist, participation }) {
  const teacher = person('Andrea del Verrocchio');
  const retired = person('Former assistant');
  function edge(source, target, type) {
    return store.writeRelationship({ cabinet: store.cabinet, id: crypto.randomUUID(),
      operationId: crypto.randomUUID(), expected: null, source: source.target, target: target.target, type },
    () => {}, participation).record.id;
  }
  return { retired, teacher, outgoing: edge(artist, teacher, 'studied with'),
    incoming: edge(teacher, artist, 'taught'), self: edge(artist, artist, 'portrayed'),
    unavailable: edge(artist, retired, 'employed') };
}

/** Cross both the existing 30-mark boundary and the new eight-Document step.
 * The canonical fixture deletion happens only after the seed writer releases. */
export async function seedSources({ edges, cabinet, artist, storage, mark }) {
  const foundation = openFoundation({ vault: cabinet });
  try {
    const { id, revision } = edges.retired;
    foundation.cardex({ op: 'delete', id, expected: revision, confirmation: id, operationId: crypto.randomUUID() });
  } finally { foundation.close(); }
  const files = [];
  for (let index = 1; index <= 7; index++) {
    const key = 'Study ' + index + '.ink';
    const count = index === 1 ? 31 : 1;
    const seed = newDocument(crypto.randomUUID(), 'Leonardo '.repeat(count));
    const doc = await (await storage()).create(key, { seed });
    for (let i = 0; i < count; i++) mark(doc, artist.target, [9*i, 9*i+8]);
    await doc.save();
    doc.close();
    files.push(key);
  }
  return files;
}

/** Locate a real native glyph without borrowing the projected Pivot boxes. */
async function glyph(flow, start) {
  return flow.evaluate((node, gap) => {
    const walker = document.createTreeWalker(node, NodeFilter.SHOW_TEXT);
    let text = walker.nextNode();
    while (gap >= text.length) { gap -= text.length; text = walker.nextNode(); }
    const range = document.createRange();
    range.setStart(text, gap);
    range.setEnd(text, gap + 1);
    const box = range.getBoundingClientRect();
    return { x:box.x, y:box.y, height:box.height,
      editable:node.isContentEditable && node.contains(document.elementFromPoint(box.x+2, box.y+9)) };
  }, start);
}

/** Check the four bodies and their attached bars in the actual Flint pane. */
async function observeLeaves(pivot) {
  return pivot.locator('.pivot-edge').evaluateAll(edges => edges.map(edge => {
    const box = edge.getBoundingClientRect();
    const title = edge.querySelector('.pivot-heading');
    const bar = title.getBoundingClientRect();
    return { title:title.textContent, x:box.x, y:box.y, right:box.right, bottom:box.bottom,
      attached:Math.abs(bar.width - box.width) <= 2, body:!edge.querySelector('.pivot-body').hidden };
  }));
}

export async function witnessPivot(page, flint, { filename, second, artist, edges }) {
  const pivot = flint.locator('.pivot');
  const button = name => pivot.getByRole('button', { name, exact:true });
  const region = name => pivot.getByRole('region', { name, exact:true });
  const openFile = name => flint.locator('.tree button').filter({ hasText:name }).click();
  const capture = async name => {
    if (process.env.PIVOT_EVIDENCE) await flint.screenshot({path:join(process.env.PIVOT_EVIDENCE,name+'.png')});
  };
  const settle = () => page.evaluate(() => new Promise(resolve =>
    requestAnimationFrame(() => requestAnimationFrame(() => requestAnimationFrame(() => resolve())))));
  const reads = [];
  page.on('request', request => {
    if (request.method() !== 'POST') return;
    const { op, query, kind } = request.postDataJSON();
    if (op === 'knowledge-cardex-read' || op === 'knowledge-inspect') reads.push(query?.family || query?.kind || kind);
  });
  const invoke = async (box, name = artist.name) => {
    await page.mouse.click(box.x+2,box.y+9,{button:'right'});
    await page.getByRole('menuitem',{name:'Unfold Pivot'}).click();
    await pivot.getByText(name,{exact:true}).waitFor();
    await settle();
  };
  const names = ['Mentions','Claims','Relations','Provenance'];
  async function unfold() {
    for (const name of names) {
      await button(name).click();
      await region(name).getByText(/on this page/).first().waitFor();
    }
    await settle();
  }
  const cdp = await page.context().newCDPSession(page);
  await cdp.send('Profiler.enable');
  await cdp.send('Profiler.startPreciseCoverage',{callCount:true,detailed:false});
  async function costs() {
    const {result} = await cdp.send('Profiler.takePreciseCoverage');
    const calls = result.flatMap(script => script.functions);
    return Object.fromEntries(['deployPivot','followPivotRange','fitPivotLeaves','pinScalar'].map(name =>
      [name,calls.filter(fn => fn.functionName === name).reduce((sum,fn) => sum+fn.ranges[0].count,0)]));
  }

  await openFile(second);
  const short = flint.locator('.folio:visible [data-block="study"] .flow');
  const first = await glyph(short,39);
  await invoke(first);
  await capture('folded');
  assert.equal(reads.includes('saved-documents'),false);
  assert.equal(reads.includes('relationships'),false);
  await unfold();
  const formation = await observeLeaves(pivot);
  console.log(JSON.stringify({ first,formation,reads }));
  assert.equal(await pivot.getAttribute('data-formation'),'cardinal');
  assert.deepEqual(formation.map(leaf => leaf.title),names);
  for (const [i, leaf] of formation.entries()) {
    assert.ok(leaf.attached && leaf.body);
    for (const other of formation.slice(i+1)) assert.ok(leaf.right <= other.x || leaf.x >= other.right ||
      leaf.y >= other.bottom || leaf.bottom <= other.y);
  }
  assert.ok(formation[0].bottom < first.y && formation[1].right < first.x &&
    formation[2].x > (await glyph(short,46)).x && formation[3].y > first.y+first.height);
  assert.ok((await glyph(short,39)).editable);
  await capture('formation');
  const claims = region('Claims'), mentions = region('Mentions'), south = region('Provenance');
  await claims.locator('input').fill('Subject');
  await claims.getByText('Apply',{exact:true}).click();
  await claims.getByText(/participant · Subject · 1 on/).waitFor();
  await mentions.getByText('Inspect saved Mention',{exact:true}).first().click();
  await mentions.getByText('Close detail').waitFor();
  await button('Relations').click();
  assert.equal(await region('Relations').isVisible(),false);
  const before = reads.length;
  await costs();
  await button('Pin').click();
  await page.mouse.click(first.x+2,first.y+9);
  await page.keyboard.press('Home');
  await page.keyboard.type('Now ');
  await settle();
  const moved = await glyph(short,43);
  assert.ok(moved.editable && moved.x > first.x);
  const editWork = await costs();
  assert.equal(editWork.deployPivot + editWork.followPivotRange,0);
  assert.equal(reads.length,before);
  await button('Relations').click();
  const east = region('Relations');
  await east.getByText(/on this page/).waitFor();
  const afterOpen = reads.length;
  const resize = async width => {
    const grip = await flint.locator(':scope > .resize').boundingBox();
    const pane = await flint.boundingBox();
    await page.mouse.move(grip.x+8,grip.y+8);
    await page.mouse.down();
    await page.mouse.move(grip.x+8+width-pane.width, grip.y+8);
    await page.mouse.up();
    await settle();
    if (await pivot.count()) {
      console.log(JSON.stringify({width,visible:await pivot.isVisible(), state:await pivot.evaluate(node => ({
        hidden:node.hidden, ...node.dataset, display:getComputedStyle(node).display
      }))}));
    }
  };
  await resize(865);
  assert.equal(await pivot.getAttribute('data-formation'),'shelf');
  assert.ok(await pivot.isVisible());
  await capture('constrained');
  await resize(1140);
  assert.equal(await pivot.getAttribute('data-formation'),'cardinal');
  assert.equal(await claims.locator('input').inputValue(),'Subject');
  assert.ok(await mentions.getByText('Close detail').isVisible());
  assert.equal(reads.length,afterOpen);

  const documents = () => south.locator('[data-document]').evaluateAll(items => items.map(item => item.dataset.document));
  const ids = await documents();
  assert.equal(ids.length,8);
  await south.getByText('More',{exact:true}).click();
  await south.getByText(/1 on this page/).waitFor();
  ids.push(...await documents());
  assert.equal(new Set(ids).size,9);
  const repeated = mentions.locator('article').filter({hasText:'Study 1.ink'});
  assert.ok(await repeated.count());
  await mentions.getByText('More',{exact:true}).click();
  await mentions.getByText(/on this page/).first().waitFor();
  assert.ok(await repeated.count());
  const item = id => east.locator('[data-relationship="'+id+'"]');
  assert.equal(await east.locator('[data-relationship]').count(),4);
  for (const [id,direction] of [[edges.incoming,'Incoming'],[edges.self,'Both · self'],[edges.unavailable,'Outgoing'],[edges.outgoing,'Outgoing']]) {
    assert.ok((await item(id).innerText()).includes(direction));
    await item(id).locator('button').click();
    await east.getByText(id,{exact:true}).waitFor();
    const action = east.getByText('Inspect in CARDex',{exact:true});
    assert.equal(await action.count(),id === edges.self || id === edges.unavailable ? 0 : 1);
    if (id === edges.unavailable) assert.match(await east.innerText(),/retired/);
  }
  await capture('relationship');
  await east.getByText('Inspect in CARDex').click();
  const card = page.locator('.pane').filter({ has:page.locator('.titlebar strong',{hasText:/^cardex$/i}) });
  await card.getByText(edges.teacher.name,{exact:true}).filter({visible:true}).first().waitFor();
  console.log(JSON.stringify({moved,editWork,ids,edges:[edges.incoming,edges.self,edges.unavailable,edges.outgoing],counterpart:edges.teacher.id}));
  // Continue in the same disposable Flint instance.
  await flint.locator('.titlebar strong').click();
  if (await pivot.isVisible()) await button('Close').click();
  await page.setViewportSize({width:1880,height:980});
  await resize(1660);
  await openFile(filename);
  const long = flint.locator('.folio:visible [data-block="text"] .flow').first();
  await long.filter({hasText:'Note. Leonardo'}).waitFor();
  const offset = introduction.length + 196;
  const invoked = await glyph(long,offset);
  assert.ok(invoked.y > (await glyph(long,introduction.length+6)).y);
  await invoke(invoked);
  await unfold();
  assert.equal(await pivot.getAttribute('data-tracking'),'scalar');
  assert.ok((await glyph(long,offset)).editable);
  const marker = await pivot.locator('.pivot-start').boundingBox();
  assert.ok(Math.abs(marker.y - (await glyph(long,introduction.length+6)).y)<3);
  console.log(JSON.stringify({invoked,marker,layout:await observeLeaves(pivot)}));
  assert.equal(await pivot.getAttribute('data-formation'),'cardinal');
  await capture('multiline');
  await button('Pin').click();
  const initial = await pivot.getAttribute('data-property');
  const startReads = reads.length;
  await resize(920);
  const reflow = await glyph(long,offset);
  assert.ok(reflow.editable);
  assert.ok(Math.abs(invoked.y - reflow.y) > 15);
  await capture('reflow');
  await resize(1660);
  await page.mouse.click(invoked.x+2,invoked.y+9);
  await page.keyboard.press('Home');
  await page.keyboard.type('New ');
  await settle();
  assert.ok((await glyph(long,offset+4)).editable);
  await page.keyboard.press(process.platform === 'darwin' ? 'Meta+z' : 'Control+z');
  await settle();
  const scroll = async value => {
    await long.evaluate((node,v) => node.closest('.folio').scrollTop = v,value);
    await settle();
  };
  const top = await long.evaluate(node => node.closest('.folio').getBoundingClientRect().top);
  assert.equal(await long.innerText(), introduction + 'Note. Leonardo drew a study of the horses at the gate. ' +
    'The workshop sent silverpoint sketches to Florence. '.repeat(5) + 'The elder wrote again.');
  await scroll((await glyph(long,introduction.length+6)).y - top + 28);
  assert.equal(await pivot.getAttribute('data-clipped'),'true');
  assert.equal(await pivot.isVisible(),true);
  await capture('clipped');
  // Native Undo may also reveal the caret. Use current glyph coordinates
  // and scroll origin, leaving the next line visible beyond the upper edge.
  const beforeClip = await glyph(long,offset);
  const origin = await long.evaluate(node => node.closest('.folio').scrollTop);
  await scroll(origin + beforeClip.y - top + beforeClip.height + 7);
  const hiddenGlyph = await glyph(long,offset);
  const lastGlyph = await glyph(long,introduction.length+313);
  console.log(JSON.stringify({top,hiddenGlyph,lastGlyph}));
  assert.ok(hiddenGlyph.y + hiddenGlyph.height <= top);
  assert.equal(await pivot.isVisible(),false);
  assert.ok(lastGlyph.y + lastGlyph.height > top);
  await scroll(0);
  assert.ok(await pivot.isVisible());
  assert.equal(await pivot.getAttribute('data-property'),initial);
  assert.equal(reads.length,startReads);
  const again = await glyph(long,offset);
  await page.mouse.click(again.x+2,again.y+9);
  await page.keyboard.press('Delete');
  await settle();
  assert.equal(await pivot.getAttribute('data-tracking'),'uncertain');
  await capture('uncertain');
  const destination = south.locator('article').filter({hasText:'Study '}).first();
  const key = await destination.locator('b').innerText();
  await destination.getByText('Open document',{exact:true}).click();
  await flint.locator('.edition-title').filter({hasText:key}).first().waitFor();
  await pivot.waitFor({state:'detached'});
  console.log(JSON.stringify({chrome:page.context().browser().version(),invoked,marker,reflow,
    property:initial,clipped:true,suspended:true,returned:true,uncertain:true,extraReads:reads.length-startReads,
    documentFollow:key,reads}));

  // Give Andrea a live-only Mention through normal local admission. No Save.
  // This positive Here control distinguishes a saved-only empty south page
  // from failure to bind the teacher or absence of any local evidence.
  await openFile(second);
  const andrea = flint.locator('.folio:visible [data-block="line-3"] .flow');
  await andrea.focus();
  await andrea.evaluate(node => {
    const text = document.createTreeWalker(node,NodeFilter.SHOW_TEXT).nextNode();
    getSelection().setBaseAndExtent(text,6,text,0);
  });
  await page.keyboard.press('Shift+F10');
  await page.getByRole('menuitem',{name:'Link to Entity…',exact:true}).click();
  const linking = page.locator('.scry-passage');
  await linking.getByRole('radio',{name:'Name',exact:true}).click();
  await linking.locator('.scry-candidate').filter({hasText:edges.teacher.name}).dblclick();
  await linking.waitFor({state:'hidden'});
  await invoke(await glyph(andrea,2), edges.teacher.name);
  await button('Mentions').click();
  await mentions.getByText(/live · unsaved .*Andrea/).waitFor();
  await button('Provenance').click();
  await south.getByText(/current · 0 on this page/).waitFor();
  assert.deepEqual(await documents(),[]);
  console.log(JSON.stringify({liveOnly:edges.teacher.id,savedDocuments:0}));
}
