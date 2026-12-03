import assert from 'node:assert/strict';
import {readFile,readdir,writeFile} from 'node:fs/promises';
import path from 'node:path';
import {paragraphFixture} from './qualify-scrollspace.mjs';

export async function qualify({page,url,root,source,output,newSpace,browser}){
  const bytes=await readFile(source), id=JSON.parse(bytes).resourceId;
  const sourceDir='vaults/imported/documents/michelangelo-letters', docs=[{name:'letter.ink',id}];
  for(const name of await readdir(sourceDir)){
    if(docs.length>=100)break;if(!name.endsWith('.ink'))continue;
    const body=await readFile(path.join(sourceDir,name)), id=JSON.parse(body).resourceId;
    if(docs.some(d=>d.id===id))continue;
    await writeFile(path.join(root,name),body);docs.push({name,id});
  }
  const cases=[];
  for(const count of [1,20,100])for(const shared of count===1?[true]:[true,false]){
    const title='Collection-'+count+'-'+(shared?'shared':'distinct'), m=newSpace(title,id,'letters/letter.ink'), paper=m.surfaces[0];
    for(let i=1;i<count;i++){
      const ref=shared?paper.ref:'source-'+i;
      if(!shared)m.resources.push({ref,kind:'document',resourceId:docs[i].id,locationHint:'letters/'+docs[i].name});
      m.surfaces.push({...paper,id:'member-'+i,ref,z:i});
    }
    m.schemaVersion=10;m.tethers=[];m.composition={groups:[],junctions:[],layers:{historical:true,canonical:false,proposed:true,junctions:true}};
    m.collections=[{id:'letters',title:'Letters',modality:'Stack',foreground:paper.id,members:m.surfaces.map(s=>s.id)}];
    await writeFile(path.join(root,title+'.scroll'),JSON.stringify(m));cases.push({title,count,shared,paper:paper.id});
  }
  const long=JSON.parse(paragraphFixture(bytes,1000)), longId=crypto.randomUUID();
  long.resourceId=long.document.resourceId=long.document.root.target.blockId=longId;
  long.document.blocks.find(b=>b.id===id).id=longId;
  await writeFile(path.join(root,'Long.ink'),JSON.stringify(long));
  await writeFile(path.join(root,'Long.scroll'),JSON.stringify(newSpace('Long',longId,'letters/Long.ink')));
  const cdp=await page.context().newCDPSession(page);await cdp.send('Performance.enable');
  const metrics=async()=>Object.fromEntries((await cdp.send('Performance.getMetrics')).metrics.map(m=>[m.name,m.value]));
  const shell=page.locator('.persistent-space'), flow=shell.locator('.space-sheet .reactive-standoff-flow').first();
  const frame=()=>page.evaluate(()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r))));
  let opens=0;page.on('request',r=>{if(new URL(r.url()).pathname==='/api/native/open')opens++;});
  const stats=()=>page.evaluate(()=>{
    const e=fixture.e,g=e.measurements.blockGeometry.diagnostics;
    return {sessions:e.documentSessions.sessions().map(s=>s.host.slotKey),projections:e.projections.size,flows:document.querySelectorAll('.space-sheet .reactive-standoff-flow').length,
      geometryBuilds:g.builds,geometryHits:g.hits};
  });
  const heap=async()=>{await cdp.send('HeapProfiler.collectGarbage');const m=await metrics();
    return {heap:m.JSHeapUsedSize,nodes:m.Nodes,listeners:m.JSEventListeners};};
  const traces=[], runs=[],cycles=[],transitions=[];
  async function open(title,enabled,profile){
    await page.goto(url+'?desktop&material='+(enabled?'on':'off'),{waitUntil:'domcontentloaded'});
    await page.locator('[data-desktop-application=scrollspace]').dblclick();
    const row=shell.getByRole('button',{name:new RegExp(title+'\\.scroll')}).first();await row.waitFor();
    const before=await metrics();opens=0;
    await page.evaluate(profile=>{
      if(profile)window.materialStages={};
      window.samples=[];window.started=performance.now();performance.mark("collection-start");window.presented=undefined;window.done=false;let last=window.started;
      function tick(t){window.samples.push(t-last);last=t;if(window.presented===undefined && document.querySelector('.space-sheet'))window.presented=t-window.started;if(!window.done)requestAnimationFrame(tick);}
      requestAnimationFrame(tick);
    },profile);
    await row.evaluate(el=>el.click());await flow.waitFor({timeout:90000});await flow.click();await frame();
    const result=await page.evaluate(()=>{window.done=true;performance.mark("collection-ready");return {presented:window.presented,usable:performance.now()-window.started,
      frames:window.samples.slice(1),stages:window.materialStages};});
    const after=await metrics();
    return {...result,opens,...await stats(),layoutMs:(after.LayoutDuration-before.LayoutDuration)*1000,
      styleMs:(after.RecalcStyleDuration-before.RecalcStyleDuration)*1000};
  }
  const traceEvents=[];
  cdp.on('Tracing.dataCollected',({value})=>{for(const e of value)if((e.ph==='X' && ['Layout','Paint','PrePaint','UpdateLayoutTree','RunTask','MinorGC','MajorGC'].includes(e.name)) || ['collection-start','collection-ready'].includes(e.name))
    traceEvents.push({name:e.name,ts:e.ts,us:e.dur,thread:e.tid,pid:e.pid});});
  for(let i=0;i<(process.env.MATERIAL_CASE?0:6);i++){
    traceEvents.length=0;
    await cdp.send('Tracing.start',{categories:'devtools.timeline,v8,blink.user_timing',transferMode:'ReportEvents'});
    const enabled=i%2===1,result=await open('Long',enabled,true);
    const finished=new Promise(r=>cdp.once('Tracing.tracingComplete',r));await cdp.send('Tracing.end');await finished;
    const start=traceEvents.find(e=>e.name==='collection-start'),stop=traceEvents.find(e=>e.name==='collection-ready');
    assert(start && stop);
    const events=traceEvents.filter(e=>e.ts>=start.ts && e.ts<=stop.ts).map(e=>({...e,ts:e.ts-start.ts,main:e.thread===start.thread && e.pid===start.pid}));
    const beforeTyping=opens;
    await page.evaluate(()=>{
      window.materialStages={};const repo=fixture.e.repository,original=repo.snapshot;
      let snapshots=0;repo.snapshot=function(...args){snapshots++;return original.apply(this,args);};
      const far=Object.values(repo.readState().contents).filter(c=>c.viewType==='standoff-editor-block').at(-10).payload;
      const field='standoffProperties',descriptor=Object.getOwnPropertyDescriptor(far,field);let distant=0;
      Object.defineProperty(far,field,{configurable:true,get(){distant++;return descriptor?.get ? descriptor.get.call(this):descriptor?.value;}});
      window.stopTyping=()=>{repo.snapshot=original;if(descriptor)Object.defineProperty(far,field,descriptor);else delete far[field];return {snapshots,distant,tabInventories:window.materialStages.readTabInventory?.calls??0};};
    });
    await page.keyboard.insertText('z');await frame();
    const typing={...await page.evaluate(()=>window.stopTyping()),opens:opens-beforeTyping};
    assert.deepEqual(typing,{snapshots:0,distant:0,tabInventories:0,opens:0});
    await flow.press('Meta+z');
    traces.push({enabled,...result,events,typing});
    console.log('Long',enabled,result.usable);
  }
  if(traces.length)await writeFile(path.join(output,'startup.json'),JSON.stringify(traces));
  for(const item of cases.filter(c=>!process.env.MATERIAL_CASE || c.title===process.env.MATERIAL_CASE)){
    const result=await open(item.title,true,false);
    assert.equal(result.sessions.length,1);assert.equal(result.sessions[0],item.paper);assert.equal(result.opens,1);
    runs.push({...item,...result,memory:await heap()});
    const nav=shell.getByRole('navigation',{name:'Material collection'});
    if(item.count>1){
      await flow.click();const original=await flow.innerText();const opensBefore=opens;
      await page.evaluate(()=>{const r=fixture.e.repository,fn=r.snapshot;let scans=0;r.snapshot=function(...args){scans++;return fn.apply(this,args);};window.finishSnapshotCount=()=>{r.snapshot=fn;return scans;};});
      await page.keyboard.insertText('Z');await frame();
      result.typing={snapshots:await page.evaluate(()=>window.finishSnapshotCount()),nativeOpens:opens-opensBefore};
      Object.assign(runs.at(-1),{typing:result.typing});assert.deepEqual(result.typing,{snapshots:0,nativeOpens:0});const edited=await flow.innerText();assert.notEqual(edited,original);
      const key=await flow.evaluate(el=>fixture.e.node(fixture.e.mounts.resolveElement(el).nodeKey).contentKey);
      await page.evaluate(key=>{window.editedRecord=fixture.e.repository.readState().contents[key];},key);
      const n=item.count===100?24:2;
      for(let i=0;i<n;i++){
        await page.evaluate(()=>{let prev=performance.now();window.turnFrames=[];window.turning=true;function sample(t){window.turnFrames.push(t-prev);prev=t;if(window.turning)requestAnimationFrame(sample);}requestAnimationFrame(sample);});
        const begin=Date.now();await nav.getByRole('button',{name:'Next member'}).click();
        await shell.locator('[data-occurrence="member-1"] .reactive-standoff-flow').first().waitFor();await frame();
        const release=Date.now()-begin, away=await stats();assert.deepEqual(away.sessions,['member-1']);
        const mode=['Carousel','Flipbook','Rolodex','Stack'][i%4],turn=Date.now();
        await nav.getByLabel('Collection modality').selectOption(mode);await frame();const modeMs=Date.now()-turn;
        const start=Date.now();await nav.getByRole('button',{name:'Previous member'}).click();
        await flow.waitFor();await frame();const restore=Date.now()-start;
        assert.equal(await flow.innerText(),edited);
        assert(await page.evaluate(([key,id])=>fixture.e.repository.readState().contents[key]===window.editedRecord && fixture.n.isDirty(id),[key,id]));
        const counters=await stats();assert.deepEqual(counters.sessions,[item.paper]);
        cycles.push({title:item.title,i,release,restore,mode,modeMs,frames:await page.evaluate(()=>{window.turning=false;return window.turnFrames.slice(1);}),away,...counters,memory:await heap()});
      }
      if(item.count===100){
        const tail=cycles.filter(c=>c.title===item.title).slice(-12);
        const spread=(rows,key)=>Math.max(...rows.map(r=>r.memory[key]))-Math.min(...rows.map(r=>r.memory[key]));
        assert(tail.every(c=>c.projections===result.projections && c.sessions.length===1));
        // Chrome builds a native option subtree for the Rolodex index.
        // Compare retained DOM and listeners at identical presentations.
        for(const mode of ['Stack','Carousel','Flipbook','Rolodex']){
          const same=tail.filter(c=>c.mode===mode);
          assert.equal(same.length,3);
          assert(spread(same,'heap')<1800000 && spread(same,'nodes')<180 && spread(same,'listeners')<70,JSON.stringify(same.map(c=>c.memory)));
        }
      }
      for(let i=0;i<3;i++){
        await nav.getByRole('button',{name:'Letters',exact:true}).click();
        await shell.getByRole('dialog').locator('li').nth(1).getByRole('button',{name:'Extract'}).click();
        const undone=shell.getByRole('button',{name:'Undo Extract member',exact:true});await undone.click();await frame();
        transitions.push({title:item.title,i,...await stats(),memory:await heap()});
        assert.equal(await flow.innerText(),edited);
      }
      await flow.click();await flow.press('Meta+z');assert.equal(await flow.innerText(),original);
    }
    console.log('Collection',item.title);
    await writeFile(path.join(output,'collections.json'),JSON.stringify({browser:browser.version(),runs,cycles,transitions},null,2));
  }
}
