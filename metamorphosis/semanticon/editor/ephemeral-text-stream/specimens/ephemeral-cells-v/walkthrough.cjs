/**
 * E5-1–6 exploratory walkthrough in actual Chrome. The keyboard and pointer
 * enter through Chrome; controlled setup uses the fixture only for reset,
 * exact canonical range/seam selection, and a held local page delivery.
 * Glossary: ../../../../../ontology/glossary.md#term-revision (native owner
 * publication); #term-text-gap (canonical boundary, UTF-16 in this fixture).
 */
const {chromium}=require(process.env.EPHEMERAL_PLAYWRIGHT || 'playwright-core');
const {pathToFileURL}=require('node:url');
const fs=require('node:fs');
(async()=>{
 const browser=await chromium.launch({executablePath:process.env.EPHEMERAL_CHROME||'/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',headless:process.env.EPHEMERAL_HEADED!=='1',args:['--disable-background-networking','--no-first-run']});
 const browserVersion=browser.version();
 const page=await browser.newPage({viewport:{width:1200,height:900}});
 const errors=[];page.on('pageerror',e=>errors.push(String(e)));
 await page.goto(pathToFileURL(process.argv[2]).href);
 await page.waitForFunction(()=>window.ephemeralCellsV);
 const state=()=>page.evaluate(()=>window.ephemeralCellsV.snapshot());
 const reset=async()=>{await page.evaluate(()=>window.ephemeralCellsV.fixture());await page.waitForTimeout(80)};
 const select=async(a,b=a)=>{await page.evaluate(([a,b])=>window.ephemeralCellsV.setSelection(a,b),[a,b]);await page.waitForTimeout(35)};
 const seam=async(unit,side)=>{await page.evaluate(([u,s])=>window.ephemeralCellsV.setPosition(u,s),[unit,side]);await page.waitForTimeout(35)};
 const press=key=>page.keyboard.press(key);
 const type=text=>page.keyboard.type(text,{delay:35});
 const click=claim=>page.locator('[data-claim="'+claim+'"]').click();
 const rows=[];
 // Record each discriminator with the complete native owner observation.
 const sample=async(label,check)=>{
   await page.waitForTimeout(45);
   const v=await state();
   let ok;try{ok=Boolean(check(v))&&v.text===v.projected&&!v.errors.length;}catch{ok=false;}
   rows.push({label,ok,observation:v});
   console.log(ok?'PASS':'FAIL',label,v.active?.phrase,v.lastClaim,v.provenance);
   return v;
 };
 const native=v=>JSON.stringify([v.text,v.revision,v.undo,v.redo,v.dirty,v.property,v.nativeWriterCount]);
 const directed=v=>[v.selection?.anchor.unit,v.selection?.head.unit].join(',');
 const ids=v=>v.regions.map(r=>r.id).join(',');
 const noNativeChange=(v,before)=>native(v)===native(before)&&directed(v)===directed(before)&&ids(v)===ids(before);
 // Selection is controlled setup; actual delivered opener keys admit live mode.
 const wrap=async(word,key='[')=>{
   const v=await state(),i=v.text.indexOf(word);if(i<0)throw Error('fixture missing '+word);
   await select(i,i+word.length);await type(key.repeat(2));
   const a=await state();if(!a.active)throw Error('wrap failed '+JSON.stringify(a));
 };
 // Coordinate hit testing for actual reverse mouse drag elsewhere in the Block.
 async function reverseDrag() {
   const points=await page.evaluate(()=>{
     const root=document.getElementById('editor'),walker=document.createTreeWalker(root,NodeFilter.SHOW_TEXT);
     let offset=0;const out={};
     for(let n=walker.nextNode();n;n=walker.nextNode()){
       if(n.parentElement.closest('[data-region]'))continue;
       for(const target of [48,53])if(target>=offset&&target<offset+n.length){
         const r=document.createRange();r.setStart(n,target-offset);r.setEnd(n,target-offset);
         const b=r.getBoundingClientRect();out[target]={x:b.x,y:b.y+b.height/2};
       }
       offset+=n.length;
     }
     return out;
   });
   await page.mouse.move(points[53].x,points[53].y);await page.mouse.down();
   await page.mouse.move(points[48].x,points[48].y,{steps:6});await page.mouse.up();
 }
 await reset();await wrap('Leonardo da Vinci');await reverseDrag();let before=await state();
 await sample('E5-1 reverse pointer selection',v=>v.selection.anchor.unit>v.selection.head.unit&&v.active.matches===1&&v.active.nomination==='fixture:entity/1'&&v.selectionIntents.length===0);
 await press('Meta+Shift+ArrowLeft');
 await sample('E5-1 opening Word to of',v=>noNativeChange(v,before)&&v.active.phrase==='of Leonardo da Vinci'&&v.active.end===before.active.end&&v.active.boundaryIntent.open===1&&JSON.parse(v.lastPhysicalKey).meta);
 await press('Meta+Shift+ArrowRight');
 await sample('E5-1 opening Word returns Leonardo',v=>noNativeChange(v,before)&&v.active.phrase==='Leonardo da Vinci'&&v.active.end===before.active.end);
 await press('Shift+ArrowLeft');
 await sample('E5-1 closing Word retracts to da',v=>noNativeChange(v,before)&&v.active.phrase==='Leonardo da'&&v.active.start===before.active.start);
 await press('Shift+ArrowRight');await sample('E5-1 closing Word returns Vinci',v=>noNativeChange(v,before)&&v.active.phrase==='Leonardo da Vinci');
 await reset();await wrap('onard');before=await state();
 await press('Meta+Shift+ArrowLeft');await press('Shift+ArrowRight');
 await sample('E5-1 strict word-start/end from internal gaps',v=>noNativeChange(v,before)&&v.active.phrase==='Leonardo');
 await reset();await wrap('é and','(');before=await state();
 await press('Tab');
 await sample('E5-1 Tab unit only, same page and native selection',v=>noNativeChange(v,before)&&v.active.unit==='Character'&&v.active.searchReads===before.active.searchReads&&v.active.pageGeneration===before.active.pageGeneration);
 await press('Meta+Shift+ArrowRight');
 await sample('E5-1 opening Character crosses combining grapheme',v=>noNativeChange(v,before)&&v.active.phrase===' and'&&v.active.start===before.active.start+2);
 await press('Meta+Shift+ArrowLeft');await sample('E5-1 opening Character restores grapheme',v=>noNativeChange(v,before)&&v.active.phrase==='é and');
 await reset();await wrap('Leonardo');before=await state();
 await press('Meta+Shift+ArrowRight');
 let empty=await sample('E5-2 collapse from opening, keep between-delimiters slot',v=>noNativeChange(v,before)&&v.active.start===v.active.end&&v.active.phrase===''&&!v.active.nomination&&v.selection.head.side===1);
 await press('Meta+Shift+ArrowRight');
 await sample('E5-2 opening contraction DN',v=>noNativeChange(v,empty)&&v.active.rangeIntent===empty.active.rangeIntent&&v.active.searchReads===empty.active.searchReads&&v.lastClaim.includes('DN'));
 await press('Meta+Shift+ArrowLeft');await sample('E5-2 revive left',v=>noNativeChange(v,before)&&v.active.phrase==='Leonardo');
 await press('Shift+ArrowLeft');empty=await sample('E5-2 collapse from closing',v=>noNativeChange(v,before)&&v.active.start===v.active.end&&v.active.phrase==='');
 await press('Shift+ArrowLeft');await sample('E5-2 closing contraction DN',v=>noNativeChange(v,empty)&&v.active.searchReads===empty.active.searchReads&&v.active.rangeIntent===empty.active.rangeIntent&&v.lastClaim.includes('DN'));
 await press('Shift+ArrowRight');await sample('E5-2 revive right',v=>noNativeChange(v,before)&&v.active.phrase==='Leonardo');
 await reset();await wrap('The');before=await state();await press('Meta+Shift+ArrowLeft');
 await sample('E5-2 no earlier word start DN',v=>noNativeChange(v,before)&&v.active.rangeIntent===0&&v.lastClaim.includes('DN'));
 await reset();await wrap('End');before=await state();await press('Shift+ArrowRight');
 await sample('E5-2 trailing space Word DN',v=>noNativeChange(v,before)&&v.active.rangeIntent===0&&v.lastClaim.includes('DN'));
 await reset();await wrap('Leonardo');before=await state();
 await sample('E5-4 page arrival auto-nominates first without Selection',v=>v.active.nomination==='fixture:entity/1'&&v.selectionIntents.length===0&&v.nativeWriterCount===0&&v.active.matches===13);
 await press('Enter');
 await sample('E5-4 explicit Enter on automatic nominee',v=>noNativeChange(v,before)&&v.selectionIntents.length===1&&v.selectionIntents[0].entity==='fixture:entity/1'&&v.selectionIntents[0].page.generation===v.active.pageGeneration);
 await page.keyboard.down('Enter');await page.keyboard.down('Enter');await page.keyboard.up('Enter');
 await sample('E5-4 repeat Enter consumed DN',v=>noNativeChange(v,before)&&v.selectionIntents.length===2&&JSON.parse(v.lastPhysicalKey).repeat&&v.lastClaim.includes('DN'));
 await press('Control+2');await press('Enter');
 await sample('E5-4 nominate row two and explicitly Select',v=>noNativeChange(v,before)&&v.selectionIntents.length===3&&v.selectionIntents[2].entity==='fixture:entity/2');
 await press('Control+ArrowLeft');await sample('E5-3 first page Ctrl Left DN',v=>noNativeChange(v,before)&&v.active.page===0&&v.active.nomination==='fixture:entity/2'&&v.lastClaim.includes('DN'));
 await press('Control+ArrowRight');let second=await sample('E5-3 Ctrl Right pages and auto-nominates',v=>noNativeChange(v,before)&&v.active.page===1&&v.active.nomination==='fixture:entity/11'&&JSON.parse(v.lastPhysicalKey).ctrl);
 await press('Control+ArrowRight');await sample('E5-3 terminal Ctrl Right DN',v=>noNativeChange(v,second)&&v.active.pageGeneration===second.active.pageGeneration&&v.lastClaim.includes('DN'));
 await press('Control+ArrowLeft');const first=await state();await press('Control+ArrowRight');await click('previous-page');await press('Control+0');await press('ArrowUp');
 await sample('E5-3 pointer previous page, tenth row, Up nomination',v=>noNativeChange(v,before)&&first.active.page===0&&first.active.nomination==='fixture:entity/1'&&v.active.page===0&&v.active.nomination==='fixture:entity/9');
 // These browser-delivered keys reach the instance unclaimed; keep the old
 // host defaults free (CDP cannot establish macOS shortcut interception).
 const released=[];
 for(const chord of ['Meta+=','Meta+-','Control+=','Control+-','Control+Shift+Equal','Control+NumpadAdd','Control+NumpadSubtract']){
   await press(chord);const v=await state();
   released.push({chord,event:v.lastPhysicalKey,disposition:v.lastKeyDisposition,page:v.active?.page,rangeIntent:v.active?.rangeIntent,nativeUnchanged:native(v)===native(before)});
 }
 await sample('E5-3 superseded delivered chord claims released',v=>released.every(r=>r.disposition==='unclaimed'&&r.page===0&&r.rangeIntent===0&&r.nativeUnchanged));
 rows.at(-1).released=released;
 await press('Control+ArrowRight');await click('case');
 let caseOn=await sample('E5-5 Aa pointer case resets page and excludes lowercase fixture',v=>noNativeChange(v,before)&&v.active.sensitive&&v.active.page===0&&v.active.matches===12&&v.active.nomination==='fixture:entity/1'&&v.lastClaim.includes('pointer control'));
 const pressed=await page.locator('#case-toggle').getAttribute('aria-pressed');
 await press('Control+Shift+8');
 await sample('E5-5 physical Digit8 toggles same action to folded',v=>noNativeChange(v,before)&&pressed==='true'&&!v.active.sensitive&&v.active.matches===13&&v.active.pageGeneration===caseOn.active.pageGeneration+1);
 await press('Control+2');let nominated=await state();await select(0);await type('8');
 await sample('E5-5 bare 8 native, unchanged query retains page and nomination',v=>v.text.startsWith('8The')&&v.nativeWriterCount===1&&v.active.searchReads===nominated.active.searchReads&&v.active.pageGeneration===nominated.active.pageGeneration&&v.active.nomination===nominated.active.nomination);
 await reset();await wrap('Leonardo');before=await state();
 await page.evaluate(()=>window.ephemeralCellsV.holdNextDelivery());await press('Control+ArrowRight');await press('Enter');
 let pending=await sample('E5-4 controlled pending page Enter DN',v=>noNativeChange(v,before)&&v.active.pagePending&&!v.active.nomination&&v.selectionIntents.length===0&&v.lastClaim.includes('DN'));
 await press('Shift+ArrowRight');const releasedOld=await page.evaluate(()=>window.ephemeralCellsV.releaseHeldDelivery());
 await sample('E5-4 newer query nominates, stale held page discarded',v=>noNativeChange(v,before)&&!releasedOld&&!v.active.pagePending&&v.active.phrase==='Leonardo da'&&v.active.pageGeneration>pending.active.pageGeneration&&v.active.nomination==='fixture:entity/1'&&v.selectionIntents.length===0);
 await press('Enter');await sample('E5-4 current query Selection records current range and page',v=>noNativeChange(v,before)&&v.selectionIntents.length===1&&v.selectionIntents[0].source.rangeIntent===1&&v.selectionIntents[0].page.generation===v.active.pageGeneration);
 await reset();await wrap('Leonardo');before=await state();
 await click('open-backward');await click('open-forward');
 await page.locator('.candidate').nth(1).click();await click('select');
 await sample('E5 pointer range equivalents and explicit row Selection',v=>noNativeChange(v,before)&&v.active.phrase==='Leonardo'&&v.active.boundaryIntent.open===2&&v.selectionIntents.length===1&&v.selectionIntents[0].entity==='fixture:entity/2'&&v.lastClaim.includes('pointer control'));
 await reset();await wrap('remarkable');before=await state();await press('Enter');
 await sample('E5-4 no match Enter DN',v=>noNativeChange(v,before)&&v.active.matches===0&&!v.active.nomination&&v.selectionIntents.length===0&&v.lastClaim.includes('DN'));
 await reset();await wrap('Leonardo','(');await press('Shift+ArrowLeft');before=await state();await press('Enter');
 await sample('E5-4 empty round Enter DN',v=>noNativeChange(v,before)&&v.active.phrase===''&&!v.active.nomination&&v.selectionIntents.length===0);
 // Reproduce the exact IV opening-counterexample, then mirror it.
 await reset();await wrap('Leonardo');before=await state();await seam(before.active.start,1);await press('Delete');await press('Shift+ArrowRight');
 let expanded=await sample('E5-6 opening deletion then opposite expansion',v=>v.active.phrase==='eonardo da'&&v.nativeWriterCount===1&&v.active.boundaryIntent.open===0&&v.active.boundaryIntent.close===1&&ids(v)===ids(before));
 await press('Meta+z');
 await sample('E5-6 native Undo retains opening and translates expanded closing',v=>v.active?.phrase==='Leonardo da'&&v.active.start===expanded.active.start&&v.active.end===expanded.active.end+1&&v.nativeWriterCount===2&&ids(v)===ids(expanded)&&v.provenance.includes('retained open / translated close'));
 await press('Meta+Shift+z');
 await sample('E5-6 Redo restores eonardo da with same pair',v=>v.active?.phrase==='eonardo da'&&v.active.start===expanded.active.start&&v.active.end===expanded.active.end&&v.nativeWriterCount===3&&ids(v)===ids(expanded));
 await reset();await wrap('Leonardo','(');before=await state();await seam(before.active.end,0);await press('Backspace');await press('Meta+Shift+ArrowLeft');
 expanded=await sample('E5-6 mirrored closing deletion then opening expansion',v=>v.active.phrase==='of Leonard'&&v.nativeWriterCount===1&&v.active.boundaryIntent.open===1&&v.active.boundaryIntent.close===0);
 await press('Meta+z');
 await sample('E5-6 mirrored native Undo retains closing and translates opening',v=>v.active?.phrase==='of Leonardo'&&v.active.start===expanded.active.start&&v.active.end===expanded.active.end+1&&ids(v)===ids(expanded)&&v.provenance.includes('translated open / retained close'));
 await press('Meta+Shift+z');await sample('E5-6 mirrored Redo retains of Leonard',v=>v.active?.phrase==='of Leonard'&&v.nativeWriterCount===3&&ids(v)===ids(expanded));
 // Same-gap return with a new opening intent invalidates the actual older
 // image. The user's native Undo must still succeed; the mode cannot guess.
 await reset();await wrap('Leonardo');before=await state();await seam(before.active.start,1);await press('Delete');await press('Meta+Shift+ArrowLeft');await press('Meta+Shift+ArrowRight');await press('Meta+z');
 await sample('E5-6 later seam with changed own intent unresolved',v=>!v.active&&v.text.includes('Leonardo da')&&v.nativeWriterCount===2&&v.provenance.includes('unresolved (opening)'));
 await reset();let t=(await state()).text;let i=t.indexOf('The painter')+3;await select(i);await press('Delete');await select(i,i+'painter'.length);await type('[[');await press('Meta+z');
 await sample('E5-6 genuine pre-capture seam remains exterior',v=>v.active?.phrase==='painter'&&v.active.start===i+1&&v.provenance.includes('pre-capture exterior open'));
 await press('Meta+Shift+z');await sample('E5-6 pre-capture Redo preserves painter',v=>v.active?.phrase==='painter'&&v.active.start===i);
 await reset();await wrap('Leonardo');before=await state();await page.screenshot({path:process.argv[3],fullPage:true});
 await press('Delete');await sample('E5 control inner outward dismissal preserves independent label',v=>!v.active&&native(v)===native(before)&&v.label===before.label);
 await browser.close();
 fs.writeFileSync(process.argv[4],JSON.stringify({browser:'Chrome '+browserVersion+' via Playwright CDP trusted keyboard events',headless:process.env.EPHEMERAL_HEADED!=='1',platform:process.platform,setup:'Programmatic fixture reset and selection/seam setup; one controlled held fixture page; keyboard and pointer inputs through actual Chrome',errors,rows},null,2));
 console.log('RESULT',rows.filter(r=>r.ok).length,'/',rows.length,'errors',errors);
 if(errors.length||rows.some(row=>!row.ok))process.exitCode=1;
})().catch(e=>{console.error(e);process.exit(1)});
