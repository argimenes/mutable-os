import assert from 'node:assert/strict';
import {readFile, readdir, writeFile} from 'node:fs/promises';
import path from 'node:path';
import {paragraphFixture} from './qualify-scrollspace.mjs';

export async function qualify({page,url,root,source,output,newSpace}) {
  const bytes=await readFile(source), original=JSON.parse(bytes);
  const large=JSON.parse(paragraphFixture(bytes,1000));
  const longId=crypto.randomUUID(), prev=large.resourceId;
  large.resourceId=large.document.resourceId=large.document.root.target.blockId=longId;
  large.document.blocks.find(b=>b.id===prev).id=longId;
  await writeFile(path.join(root,'Long.ink'),JSON.stringify(large));
  const names=['letter.ink'], ids=[original.resourceId], letters='vaults/imported/documents/michelangelo-letters';
  for(const filename of await readdir(letters)){
    if(names.length===100)break;
    if(!filename.endsWith('.ink'))continue;
    const data=await readFile(path.join(letters,filename)), id=JSON.parse(data).resourceId;
    if(ids.includes(id))continue;
    ids.push(id);names.push(filename);await writeFile(path.join(root,filename),data);
  }
  assert.equal(ids.length,100);
  const cases=[];
  for(const count of [1,20,100])for(const shared of (count===1?[true]:[true,false])){
    const name='Papers-'+count+'-'+(shared?'shared':'distinct');
    const space=newSpace(name,ids[0],'letters/'+names[0]), paper=space.surfaces[0];
    for(let i=1;i<count;i++){
      const ref=shared?paper.ref:'ref-'+i;
      if(!shared)space.resources.push({ref,kind:'document',resourceId:ids[i],locationHint:'letters/'+names[i]});
      space.surfaces.push({...paper,id:'paper-'+i,ref,x:(i%10)*800,y:Math.floor(i/10)*1100,z:i});
    }
    await writeFile(path.join(root,name+'.scroll'),JSON.stringify(space));cases.push(name);
  }
  await writeFile(path.join(root,'Long.scroll'),JSON.stringify(newSpace('Long',longId,'letters/Long.ink')));cases.push('Long');
  const cdp=await page.context().newCDPSession(page);
  await cdp.send('Performance.enable');
  const memory=async()=>{const {metrics}=await cdp.send('Performance.getMetrics');return Object.fromEntries(metrics.filter(m=>['JSHeapUsedSize','Nodes','JSEventListeners','Documents'].includes(m.name)).map(m=>[m.name,m.value]));};
  await page.addInitScript(()=>{
    const work=window.materialWork={rect:0,range:0};
    for(const [owner,name,field] of [[Element.prototype,'getBoundingClientRect','rect'],[Range.prototype,'getClientRects','range']]){
      const fn=owner[name];owner[name]=function(...args){work[field]++;return fn.apply(this,args);};
    }
  });
  const runs=[],cycles=[];
  let typing;
  let requests=[];
  page.on('request',r=>requests.push(new URL(r.url()).pathname));
  for(const name of cases.filter(n=>!process.env.MATERIAL_LONG_ONLY || n === 'Long'))for(const enabled of [false,true]){
    await page.goto(url+'?desktop&material='+(enabled?'on':'off'));
    await page.locator('[data-desktop-application=scrollspace]').waitFor();
    const shell=page.locator('.persistent-space'), btn=(n)=>shell.getByRole('button',{name:n,exact:true});
    for(const temperature of ['cold','warm']){
      if(temperature==='cold')await page.locator('[data-desktop-application=scrollspace]').dblclick();
      const entry=shell.getByRole('button',{name:new RegExp(name+'\\.scroll')}).first();
      await entry.waitFor();
      requests=[];
      await page.evaluate(()=>{
        const e=fixture.e, geometry=e.measurements.blockGeometry.diagnostics;
        window.materialWork.rect=window.materialWork.range=0;
        const sample=window.materialSample={start:performance.now(),frames:[],cache:{...geometry}};
        let last=sample.start;
        const tick=t=>{
          sample.frames.push(t-last);last=t;
          if(!sample.canvas && document.querySelector('.space-camera'))sample.canvas=t-sample.start;
          if(!sample.paper && document.querySelector('.space-sheet'))sample.paper=t-sample.start;
          if(!sample.done)requestAnimationFrame(tick);
        };requestAnimationFrame(tick);
      });
      await entry.evaluate(el=>el.click());
      const flow=shell.locator('.space-sheet .reactive-standoff-flow').first();
      await flow.waitFor({timeout:90000});
      await flow.click();
      await page.evaluate(()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r))));
      const sample=await page.evaluate(()=>{
        const s=window.materialSample;s.done=true;
        const frames=s.frames.slice(1).sort((a,b)=>a-b),e=fixture.e,g=e.measurements.blockGeometry.diagnostics;
        return {canvasFrameMs:s.canvas,paperFrameMs:s.paper,firstUsableClickMs:performance.now()-s.start,
          frames:frames.length,p95:frames[Math.ceil(.95*frames.length)-1],p99:frames[Math.ceil(.99*frames.length)-1],
          ...window.materialWork,hits:g.hits-s.cache.hits,builds:g.builds-s.cache.builds,
          flows:document.querySelectorAll('.space-sheet .reactive-standoff-flow').length,sessions:e.documentSessions.sessions().length};
      });
      runs.push({name,enabled,temperature,...sample,memory:await memory(),nativeOpens:requests.filter(p=>p==='/api/native/open').length});
      console.log('measured',name,enabled,temperature);
      if(name==='Long' && enabled && temperature==='warm'){
        await page.evaluate(()=>{
          const repo=fixture.e.repository, snapshot=repo.snapshot;
          const far=Object.values(repo.readState().contents).filter(c=>c.viewType==='standoff-editor-block').at(-10);
          const bag=far.payload, prop='standoffProperties', original=Object.getOwnPropertyDescriptor(bag,prop);
          const work={snapshots:0,distantAnnotationReads:0};
          repo.snapshot=function(...args){work.snapshots++;return snapshot.apply(this,args);};
          Object.defineProperty(bag,prop,{configurable:true,get(){work.distantAnnotationReads++;return original?.get ? original.get.call(this) : original?.value;}});
          window.finishTyping=()=>{repo.snapshot=snapshot;if(original)Object.defineProperty(bag,prop,original);else delete bag[prop];return work;};
        });
        const at=requests.length;
        await page.keyboard.insertText('x');
        await page.evaluate(()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r))));
        typing={...await page.evaluate(()=>window.finishTyping()),requests:requests.slice(at).filter(p=>p.startsWith('/api/'))};
        assert.deepEqual(typing,{snapshots:0,distantAnnotationReads:0,requests:[]});
        const editedKey=await flow.evaluate(el=>fixture.e.node(fixture.e.mounts.resolveElement(el).nodeKey).contentKey);
        await page.evaluate(key=>{ window.editedRecord=fixture.e.repository.readState().contents[key]; },editedKey);
        assert(await page.evaluate(id=>fixture.n.isDirty(id),longId));
        const paper=shell.locator('.space-sheet').first(), roll=paper.locator('.material-roll');
        // Keep the same passage window across cycles. Focusing an offscreen full
        // roll can otherwise pan the camera through a different set of paragraphs.
        await roll.press('Home');
        for(let i=0;i<3;i++)await roll.press('Shift+ArrowDown');
        await flow.waitFor();
        await paper.locator('.space-local').evaluate(el=>{el.scrollTop=0;});
        await page.evaluate(()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r))));
        const rev=await page.evaluate(()=>fixture.e.repository.state.revision);
        for(let i=0;i<Number(process.env.MATERIAL_CYCLES||12);i++){
          const start=Date.now();
          await roll.press('Home');await page.waitForFunction(()=>!document.querySelector('.space-sheet .reactive-standoff-flow'));
          const hidden=await page.evaluate(()=>fixture.e.documentSessions.sessions().length);
          await roll.press('Enter');await flow.waitFor();
          assert(await page.evaluate(([key,id])=>fixture.e.repository.readState().contents[key]===window.editedRecord &&
            fixture.n.isDirty(id),[editedKey,longId]));
          await page.evaluate(()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r))));
          await cdp.send('HeapProfiler.collectGarbage');
          const counters=await page.evaluate(()=>({...fixture.e.measurements.blockGeometry.diagnostics,revision:fixture.e.repository.state.revision,
            flows:document.querySelectorAll('.space-sheet .reactive-standoff-flow').length,sessions:fixture.e.documentSessions.sessions().length}));
          assert.equal(counters.revision,rev);
          const reading=await paper.locator('.space-local').evaluate(el=>({top:el.scrollTop,height:el.clientHeight,
            first:el.querySelector('.reactive-standoff-flow')?.closest('[data-block-id]')?.getAttribute('data-block-id')}));
          if(cycles.length)assert.deepEqual(reading,cycles[0].reading);
          cycles.push({i,ms:Date.now()-start,reading,hiddenSessions:hidden,...counters,memory:await memory()});
        }
        if (cycles.length >= 12) {
          const tail=cycles.slice(-8);
          const spread=key=>Math.max(...tail.map(c=>c.memory[key]))-Math.min(...tail.map(c=>c.memory[key]));
          assert(tail.every(c=>c.hiddenSessions===0 && c.sessions===1));
          assert(tail.at(-1).hits>tail[0].hits && tail.at(-1).builds===tail[0].builds);
          assert(spread('JSEventListeners')<=16 && spread('Nodes')<=128,'Detached consumers accumulated');
          assert(spread('JSHeapUsedSize')<=1500000,'Heap failed to settle for the fixed reading window');
        }
        await flow.click();await flow.press('Meta+z');
      }
      if(temperature==='cold'){
        await btn('Space menu').click();await btn('Close Space').click();
        await shell.locator('.space-sheet').first().waitFor({state:'detached'});
      }
      await writeFile(path.join(output,'matrix.json'),JSON.stringify({runs,cycles,typing},null,2)+'\n');
    }
  }
}
