import assert from 'node:assert/strict';
import path from 'node:path';
import {readFile,writeFile} from 'node:fs/promises';

export async function qualify({page,url,root,source,base}) {
  const file=path.join(root,'Study.scroll'), original=await readFile(source);
  await writeFile(file,JSON.stringify(base));
  const shell=page.getByLabel('Scroll application',{exact:true});
  const paper=shell.locator('.space-sheet'), handles=paper.getByRole('button',{name:'Select standoff editor Block'});
  const panels=shell.locator('article.flint-portal'), inspector=page.getByRole('region',{name:'Selected Blocks'});
  async function open(){
    await page.goto(url+'?desktop');
    await page.locator('[data-desktop-application="scrollspace"]').dblclick();
    await shell.getByRole('button',{name:/Study.scroll/}).click();
    await handles.first().waitFor();
  }
  await open();
  await handles.first().click();
  await paper.getByRole('button',{name:'Create Portal',exact:true}).click();
  await panels.first().locator('.reactive-standoff-flow').waitFor();
  assert.equal(await panels.count(),1);
  assert.equal(await inspector.getByRole('button',{name:'Create Portal',exact:true}).count(),1);
  await handles.nth(1).click({modifiers:['Shift']});
  await inspector.getByRole('button',{name:'Create Section Portal'}).click();
  await panels.nth(1).getByLabel('Read-only Portal').waitFor();
  assert.equal(await panels.nth(1).locator('.bounded-portal p').count(),2);
  await inspector.getByRole('button',{name:'Clear selection'}).click();
  const flow=panels.first().locator('.reactive-standoff-flow');
  await flow.click();
  await page.evaluate(()=>{
    const repo=fixture.e.repository, counts={snapshot:0,boundary:0,requests:0};
    const snapshot=repo.snapshot, boundary=repo.readCanonicalResourceBoundary, fetch=window.fetch;
    repo.snapshot=function(...args){counts.snapshot++;return snapshot.apply(this,args);};
    repo.readCanonicalResourceBoundary=function(...args){counts.boundary++;return boundary.apply(this,args);};
    window.fetch=(...args)=>{counts.requests++;return fetch(...args);};
    window.endPortalTyping=()=>{repo.snapshot=snapshot;repo.readCanonicalResourceBoundary=boundary;window.fetch=fetch;return counts;};
  });
  await page.keyboard.insertText('SharedPortalEdit');
  await paper.getByText(/SharedPortalEdit/).first().waitFor();
  assert.match(await panels.nth(1).innerText(),/SharedPortalEdit/);
  assert.deepEqual(await page.evaluate(()=>endPortalTyping()),{snapshot:0,boundary:0,requests:0});
  assert.deepEqual(await readFile(source),original);
  assert.deepEqual(JSON.parse(await readFile(file)),base);
  await shell.locator('[data-space-dirty=false][data-source-dirty=true]').waitFor();
  await shell.getByRole('button',{name:'Save options'}).click();
  await shell.getByRole('button',{name:'Save Source Document',exact:true}).click();
  await shell.locator('[data-source-dirty=false]').waitFor();
  const saved=JSON.parse(await readFile(source));
  const lib=saved.document.blocks.find(b=>b.id===saved.document.root.target.blockId)?.properties.metadata.flintPortals;
  assert.equal(lib?.definitions.length,2);
  assert.equal(lib.definitions[1].target.scope.members.length,2);
  assert.equal(await page.locator('.flint-application__editor').count(),0);
  await open();
  await shell.getByRole('button',{name:'Portals',exact:true}).click();
  await shell.getByLabel('Portal cluster',{exact:true}).selectOption(lib.clusters[0].id);
  await panels.nth(1).getByLabel('Read-only Portal').waitFor();
  assert.equal(await panels.count(),2);
}
