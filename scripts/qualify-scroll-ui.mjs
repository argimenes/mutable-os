import { scrollSurfaceAction } from './qualify-scroll-controls.mjs';
import assert from 'node:assert/strict';
import path from 'node:path';
import {writeFile,readFile} from 'node:fs/promises';
export async function qualify({page,url,root,source,output,base}) {
  const file=path.join(root,'Bologna.scroll');
  Object.assign(base.surfaces[0],{x:235,y:50,width:595});
  await writeFile(file, JSON.stringify(base));
  await page.setViewportSize({width:1700,height:900});
  await page.goto(url+'?desktop');
  await page.locator('[data-desktop-application="scrollspace"]').dblclick();
  const shell=page.getByLabel('Scroll application',{exact:true});
  const btn=name=>shell.getByRole('button',{name,exact:true});
  const modern=process.env.SCROLL_UI_MODERN==='1';
  if(modern){
    await btn('Begin exploring').click();
    await btn('Library').click();
  }else if (!process.env.SCROLL_UI_BEFORE) {
    for (const name of ['New Space', 'Add Document from Vault']) {
      const action=btn(name);
      await action.waitFor();
      const exposed=await action.evaluate(button=>{
        const rect=button.getBoundingClientRect();
        return button.contains(document.elementFromPoint(rect.x+rect.width/2,rect.y+rect.height/2));
      });
      assert.ok(exposed, name+' must be clickable before scrolling the initial Library');
    }
    await btn('New Space').click();
    await btn('Library').click();
    await shell.locator('.space-library').getByRole('button',{name:'Add Document from Vault'}).click();
    assert.equal(await shell.locator('.space-library').count(),0);
    const picker=shell.getByLabel('Resource Explorer');
    await picker.getByRole('searchbox').fill('letter.ink');
    const place=picker.getByRole('button',{name:'Add as Scroll',exact:true});
    await place.waitFor();
    const original=await readFile(source);
    const requests=[];
    const record=request=>requests.push(new URL(request.url()).pathname);
    page.on('request',record);
    try {
      await writeFile(source,Buffer.concat([original,Buffer.from(' ')]));
      await place.click();
      await shell.getByRole('status').filter({hasText:'Could not open'}).waitFor();
      assert.equal(await shell.locator('.space-sheet').count(),0);
    } finally {
      await writeFile(source,original);
    }
    await place.click();
    await shell.locator('.space-sheet .reactive-standoff-flow').first().waitFor();
    assert.equal(await shell.locator('.space-sheet').count(),1);
    assert.equal(requests.filter(p=>p.endsWith('/api/native/open')).length,2);
    assert.ok(!requests.includes('/api/native/vault/discover'));
    page.off('request',record);
    await btn('Close inspector').click();
    await page.goto(url+'?desktop');
    await page.locator('[data-desktop-application="scrollspace"]').dblclick();
  }
  await shell.getByRole('button',{name:/Bologna.scroll/}).click();
  await shell.locator('.reactive-standoff-flow').first().waitFor();
  const camera=shell.getByLabel('Space viewport');
  await camera.evaluate(el=>el.scrollTo(800,595));
  const shot=name=>shell.screenshot({path:path.join(output,name+'.png')});
  if(process.env.SCROLL_UI_BEFORE){await shot('00-before');return;}
  const errors=[];
  page.on('pageerror',error=>errors.push(error.message));
  const turn=()=>page.evaluate(()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r))));
  const click=async name=>{ await btn(name).click(); await turn(); };
  const current=()=>shell.locator('.space-sheet[data-selected=true]');
  const pose=()=>camera.evaluate(el=>[el.scrollLeft,el.scrollTop]);
  const revision=()=>page.evaluate(()=>fixture.e.repository.state.revision);
  const clean=()=>shell.locator('[data-space-dirty=false]').waitFor();
  const palette=shell.getByLabel('Spatial tools');
  await shot('01-workspace');
  const maximize=page.getByRole('button',{name:'Maximize window',exact:true});
  if(await maximize.count()) await maximize.first().click();
  await turn();
  const header=await shell.locator('.space-header').boundingBox(), footer=await shell.locator('.scroll-statusbar').boundingBox();
  const windowSize=await shell.boundingBox();
  const frame = page.locator('.reactive-window').filter({has:shell});
  assert.equal(await frame.locator('.reactive-window__header').count(),1);
  assert.equal(await shell.locator('.space-header.reactive-window__header .reactive-window__controls button').count(),3);
  assert.ok(header.height<=48 && footer.height<=34);
  assert.equal(await btn('Open in Flint').count(),0);
  const originalPose=await pose();
  await checkSurfaceDrop(page, current(), click, turn);
  await clean();
  const closedId=await current().getAttribute('data-occurrence');
  await current().getByRole('button',{name:'Close surface'}).click();
  assert.equal(await shell.locator(`[data-occurrence="${closedId}"]`).count(),0);
  await shell.locator('.space-header').getByRole('button',{name:'Undo Remove occurrence'}).click();
  await shell.locator(`[data-occurrence="${closedId}"]`).waitFor();
  await camera.evaluate((el,[x,y])=>el.scrollTo(x,y),originalPose);
  await turn();
  const original=await revision();
  const initial=await pose();
  const sheet=await current().boundingBox(), view=await camera.boundingBox();
  const pointer={x:Math.round(sheet.x+sheet.width/2),y:Math.round(sheet.y+90)};
  const scale=()=>camera.evaluate(el=>Number(getComputedStyle(el).getPropertyValue('--scrollspace-scale')));
  const cdp=await page.context().newCDPSession(page);
  for (const factor of [1.5, 1/1.5]) {
    const start=await pose(), before=await scale();
    await cdp.send('Input.synthesizePinchGesture',{...pointer,scaleFactor:factor,gestureSourceType:'mouse'});
    await turn();
    const after=await scale(), end=await pose();
    assert.ok(factor>1 ? after>before : after<before,'trackpad changes Scroll zoom');
    for (const [axis,offset] of [pointer.x-view.x,pointer.y-view.y].entries())
      assert.ok(Math.abs(start[axis]+offset/before-end[axis]-offset/after)<2,'pinch retains the world point under the pointer');
    assert.equal(await page.evaluate(()=>visualViewport.scale),1);
  }
  await cdp.detach();
  await click('Reset to 100%');
  await click('Constrain');await click('Zoom in');
  const local=current().locator('.space-local'), localTop=await local.evaluate(el=>el.scrollTop);
  const flowBox=await local.locator('.reactive-standoff-flow').first().boundingBox();
  const canvasBox=await camera.boundingBox();
  const panAt=async(x,y,dx,dy)=>{
    const start=await pose(), zoom=await scale();
    await page.mouse.move(x,y);await page.mouse.wheel(dx,dy);
    await page.waitForFunction(({el,start,dx,dy,zoom}) =>
      Math.abs((el.scrollLeft-start[0])*zoom-dx)<2 && Math.abs((el.scrollTop-start[1])*zoom-dy)<2,
      {el:await camera.elementHandle(),start,dx,dy,zoom});
    assert.equal(await scale(),zoom);
  };
  await panAt(flowBox.x+flowBox.width/2,flowBox.y+8,65,80);
  assert.equal(await local.evaluate(el=>el.scrollTop),localTop);
  await panAt(canvasBox.x+canvasBox.width-100,canvasBox.y+75,-65,-80);
  await click('Reset to 100%');await click('Undo Constrain');
  await camera.evaluate((el,[x,y])=>el.scrollTo(x,y),initial);await turn();
  assert.equal(await revision(),original);await clean();
  await click('Inspector');
  if(modern)await shell.getByLabel('Surface Inspector').waitFor();
  else await shell.getByLabel('Resource Explorer').getByRole('button',{name:'Add as Scroll'}).first().waitFor();
  await shot('03-inspector');
  await click('Surfaces');
  await click('Workspace menu');await click('Reading mode');await shot('07-reading');
  assert.equal(await palette.count(),0);
  await click('Exit reading mode');
  await shell.getByLabel('Surface Inspector').waitFor();
  await click('Close inspector');
  assert.deepEqual(await pose(),initial);
  await click('Save options');await shot('04-save');await page.keyboard.press('Escape');
  await click('Grid settings');await shot('05-grid');
  await shell.getByLabel('Space grid').selectOption('plain');
  await page.keyboard.press('Escape');await click('Undo Grid Change');
  await clean();
  await click('Overview');await shell.getByLabel('Representation').selectOption('Structural');
  await shell.locator('.research-map').first().waitFor();
  await shot('06-overview');
  await shell.getByLabel('Representation').selectOption('Textual');
  await click('Close overview');await shell.locator('.reactive-standoff-flow').first().waitFor();
  const beforeZoom=await palette.boundingBox();await click('Zoom out');
  assert.equal((await palette.boundingBox()).width,beforeZoom.width);
  await click('Reset to 100%');
  await camera.focus();
  await page.keyboard.down('Space');
  assert.equal(await btn('Pan').getAttribute('aria-pressed'),'true');
  const paper=await current().boundingBox();
  const x=paper.x+paper.width/2, y=paper.y+100;
  await page.mouse.move(x,y);await page.mouse.down();await page.mouse.move(x-35,y-25,{steps:4});await page.mouse.up();
  await page.keyboard.up('Space');await turn();assert.notDeepEqual(await pose(),initial);
  assert.equal(await btn('Select').getAttribute('aria-pressed'),'true');await clean();
  await click('Research trails');await shell.getByLabel('Research navigation').waitFor();await click('Research trails');
  await click('Scissors');await shell.locator('.cut-preview').waitFor();await shot('02-scissors');
  await camera.press('ArrowDown');await camera.press('Enter');
  await shell.locator('[data-section]').nth(1).waitFor();
  await click('Fit');await click('Fit Space');await turn();await shot('08-fragments');
  const undo=shell.locator('.scroll-history button').first(),redo=shell.locator('.scroll-history button').last();
  await undo.click();await clean();await redo.click();assert.equal(await shell.locator('[data-section]').count(),2);
  assert.equal(await revision(),original);
  await click('Save options');await shell.getByRole('group',{name:'Save options'}).getByText('Save Space',{exact:true}).click();
  await clean();assert.equal(JSON.parse(await readFile(file)).surfaces.length,2);
  await click('Tether');await shell.locator('.space-sheet').first().getByLabel('Choose surface endpoint').click();
  await shell.locator('.space-sheet').nth(1).getByLabel('Choose surface endpoint').click();
  await shell.getByLabel('Tether Inspector').waitFor();
  await shell.locator('.space-sheet').first().getByRole('button',{name:'Surface actions',exact:true}).click();
  await shell.getByRole('group',{name:'More selection actions',exact:true}).getByText('Inspect surface').click();
  await shell.getByLabel('Surface Inspector').waitFor();
  await click('Connections');await shell.getByLabel('Authored Tethers').uncheck();await shell.getByLabel('Authored Tethers').check();
  await click('Close inspector');
  await page.setViewportSize({width:1024,height:768});await turn();
  await click('Fit');await click('Fit Width');await click('Inspector');
  await shot('09-compact');await click('Close inspector');
  const bounds=await shell.boundingBox();
  await click('Workspace menu');const pop=await shell.getByRole('group',{name:'Workspace menu'}).boundingBox();
  assert.ok(pop.x>=bounds.x&&pop.x+pop.width<=bounds.x+bounds.width+1);
  await page.keyboard.press('Escape');
  const firstText=shell.locator('.reactive-standoff-flow').first();
  const originalText=await firstText.evaluate(el=>{const h=fixture.e.mounts.resolveElement(el).handle; h.focus(); h.restoreInlineSelection({anchor:0,head:0});return h.captureText();});
  await page.keyboard.type('Paper ');
  assert.equal(await firstText.evaluate(el=>fixture.e.mounts.resolveElement(el).handle.captureText()),'Paper '+originalText);
  await click('Save options');await btn('Save Source Document').click();await shell.locator('[data-source-dirty=false]').waitFor();
  assert.match(await readFile(path.join(root,'letter.ink'),'utf8'),/Paper/);
  await scrollSurfaceAction(shell, 'Open in Flint');await page.waitForFunction(()=>fixture.e.documentSessions.sessions().some(s=>s.host.port?.kind==='flint-tab'));
  assert.deepEqual(errors,[]);
  await writeFile(path.join(output,'results.json'),JSON.stringify({header:header.height,status:footer.height,windowSize,compact:bounds,originalRevision:original,checks:['zoomed-out Surface drop, Undo and Redo retain screen positions','trackpad pinch keeps its anchor and ordinary wheel pans','inspector and reading restore camera','grid undo','overview and return to text','palette size at zoom','Space-drag over paper','Trail library','cut, undo, redo and Save Space','occurrence tether and layers','native text input including Space and explicit source save','Flint handoff'],errors},null,2));
}

async function checkSurfaceDrop(page, surface, click, turn) {
  // At this zoom the viewport is larger than the padded contents. Drag past
  // both world axes so committing the move also changes the field's origin.
  for (let i = 0; i < 6; i++) await click('Zoom out');
  const grip = surface.getByRole('button', {name:'Move Scroll',exact:true});
  await grip.hover();
  const handle = await grip.boundingBox(), start = await surface.boundingBox();
  const x = handle.x + handle.width / 2, y = handle.y + handle.height / 2;
  await page.mouse.move(x, y);
  await page.mouse.down();
  await page.mouse.move(x - 130, y - 65, {steps:5});
  await turn();
  const preview = await surface.boundingBox();
  const samePosition = (a, b) => Math.abs(a.x - b.x) < 1 && Math.abs(a.y - b.y) < 1;
  assert.ok(samePosition(preview, {x:start.x - 130, y:start.y - 65}), 'Surface follows the pointer');
  await page.mouse.up();
  await turn();
  assert.ok(samePosition(await surface.boundingBox(), preview), 'Surface stays at its drop position');
  await click('Undo Move Scroll');
  assert.ok(samePosition(await surface.boundingBox(), start), 'Undo restores the original position');
  await click('Redo Move Scroll');
  assert.ok(samePosition(await surface.boundingBox(), preview), 'Redo restores the drop position');
  await click('Undo Move Scroll');
  await click('Reset to 100%');
}
