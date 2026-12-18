/**
 * Exploratory browser walkthrough of E4-1–6. Trusted Chrome input is
 * delivered via Playwright; range setup and state inspection use the fixture.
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
 await page.waitForFunction(()=>window.ephemeralCellsIV);
 const state=()=>page.evaluate(()=>window.ephemeralCellsIV.snapshot());
 const reset=async()=>{await page.evaluate(()=>window.ephemeralCellsIV.fixture());await page.waitForTimeout(70)};
 const select=async(a,b=a)=>{await page.evaluate(([a,b])=>window.ephemeralCellsIV.setSelection(a,b),[a,b]);await page.waitForTimeout(30)};
 const press=key=>page.keyboard.press(key);
 const type=text=>page.keyboard.type(text,{delay:35});
 // A row records a single scenario predicate with the whole detached native observation.
 const rows=[];
 const sample=async(label,check)=>{await page.waitForTimeout(45);const v=await state();let ok;try{ok=Boolean(check(v));}catch(e){ok=false;}rows.push({label,ok,observation:v});console.log(ok?'PASS':'FAIL',label, v.active?.phrase, v.lastClaim,v.provenance);};
 const native=v=>JSON.stringify([v.text,v.revision,v.undo,v.redo,v.dirty,v.property]);
 const directed=v=>[v.selection?.anchor.unit,v.selection?.head.unit].join(',');
 // Programmatic selection is setup only; the two actual key inputs admit the effect.
 const wrap=async(word,key='[')=>{const v=await state(),i=v.text.indexOf(word);if(i<0)throw Error('fixture missing '+word);await select(i,i+word.length);await type(key.repeat(2));const a=await state();if(!a.active)throw Error('wrap failed '+JSON.stringify(a));};
 await reset();await wrap('Leonardo');let before=await state();
 await press('Enter');await sample('E4-1 default highlight Enter DN',v=>native(v)===native(before)&&v.confirmationIntents.length===0&&v.lastClaim.includes('DN')&&directed(v)===directed(before));
 await select(0);before=await state();await press('Enter');await sample('E4-1 exterior Enter DN',v=>native(v)===native(before)&&v.confirmationIntents.length===0&&directed(v)===directed(before));
 await press('Control+1');await press('Enter');await sample('E4-1 nominated confirmation',v=>native(v)===native(before)&&v.confirmationIntents.length===1&&v.confirmationIntents[0].entity==='fixture:entity/1');
 await press('Control+=');await sample('E4-4 Ctrl equals second page',v=>v.active.page===1&&v.active.phrase==='Leonardo'&&!v.active.nomination);
 await press('Control+-');await sample('E4-4 Ctrl minus first page',v=>v.active.page===0&&v.active.phrase==='Leonardo');
 await press('Control+0');await sample('E4-4 physical Ctrl zero tenth row',v=>v.active.nomination==='fixture:entity/10');
 await press('Control+Shift+Equal');await sample('E4-4 delivered Control plus',v=>v.active.page===1&&v.active.phrase==='Leonardo');
 await page.locator('[data-claim="previous-page"]').click();await sample('E4-4 pointer page equivalent',v=>v.active.page===0&&v.lastClaim.includes('pointer control'));
 await press('ArrowDown');await sample('E4-4 Down nominates',v=>Boolean(v.active.nomination));
 // Actual reverse pointer drag elsewhere in the native Block, using browser Range hit coordinates.
 const points=await page.evaluate(()=>{const root=document.getElementById('editor');const walker=document.createTreeWalker(root,NodeFilter.SHOW_TEXT);let offset=0;const out={};for(let n=walker.nextNode();n;n=walker.nextNode()){if(n.parentElement.closest('[data-region]'))continue;for(const target of [48,53])if(target>=offset&&target<offset+n.length){const r=document.createRange();r.setStart(n,target-offset);r.setEnd(n,target-offset);const b=r.getBoundingClientRect();out[target]={x:b.x,y:b.y+b.height/2};}offset+=n.length;}return out;});
 if(points[48]&&points[53]){await page.mouse.move(points[53].x,points[53].y);await page.mouse.down();await page.mouse.move(points[48].x,points[48].y,{steps:6});await page.mouse.up();}
 before=await state();await sample('E4-2 reverse mouse selection setup',v=>v.selection.anchor.unit>v.selection.head.unit);
 const same=v=>native(v)===native(before)&&directed(v)===directed(before)&&v.regions[1].id===before.regions[1].id;
 await press('Shift+ArrowRight');await sample('E4-2 Shift Right to da',v=>same(v)&&v.active.phrase==='Leonardo da'&&!v.active.nomination);
 await press('Shift+ArrowRight');await sample('E4-2 Shift Right to Vinci',v=>same(v)&&v.active.phrase==='Leonardo da Vinci');
 await press('Shift+ArrowLeft');await sample('E4-2 Shift Left to da',v=>same(v)&&v.active.phrase==='Leonardo da');
 await press('Meta+=');await sample('E4-2 Meta equals extends',v=>same(v)&&v.active.phrase==='Leonardo da Vinci'&&JSON.parse(v.lastPhysicalKey).meta);
 await press('Meta+-');await sample('E4-2 Meta minus retracts',v=>same(v)&&v.active.phrase==='Leonardo da');
 let reads=(await state()).active.searchReads;await press('Tab');await sample('E4-3 Tab toggles without search',v=>same(v)&&v.active.unit==='Character'&&v.active.searchReads===reads);
 await press('Shift+ArrowRight');await sample('E4-3 Character extends whitespace',v=>same(v)&&v.active.phrase==='Leonardo da ');
 await press('Tab');await press('Shift+ArrowLeft');await press('Shift+ArrowLeft');await press('Shift+ArrowLeft');await sample('E4-3 empty remains live',v=>same(v)&&v.active.start===v.active.end&&v.active.phrase==='');
 reads=(await state()).active.searchReads;await press('Shift+ArrowLeft');await sample('E4-3 empty retract DN',v=>same(v)&&v.active.searchReads===reads&&v.lastClaim.includes('DN'));
 await press('Enter');await sample('E4-1 empty Enter DN',v=>same(v)&&v.confirmationIntents.length===1);
 await press('Shift+ArrowRight');await sample('E4-3 extends empty',v=>same(v)&&v.active.phrase==='Leonardo');
 await page.screenshot({path:process.argv[3],fullPage:true});
 await press('Escape');await sample('E4-4 Escape leaves label',v=>!v.active&&Boolean(v.label)&&native(v)===native(before));
 await reset();await wrap('Café','(');before=await state();await press('Tab');await press('Shift+ArrowLeft');await sample('E4-3 round grapheme retract',v=>native(v)===native(before)&&v.active.phrase==='Caf'&&v.active.kind==='round');
 await press('Shift+ArrowRight');await sample('E4-3 round grapheme extend',v=>native(v)===native(before)&&v.active.phrase==='Café');
 await reset();await wrap('End');before=await state();await press('Shift+ArrowRight');await sample('E4-3 trailing space Word DN',v=>native(v)===native(before)&&v.active.phrase==='End'&&v.lastClaim.includes('DN'));
 await press('Tab');await press('Shift+ArrowRight');await press('Shift+ArrowRight');await press('Shift+ArrowRight');await sample('E4-3 end Character DN',v=>native(v)===native(before)&&v.active.phrase==='End  '&&v.lastClaim.includes('DN'));
 await reset();await wrap('remarkable');before=await state();await press('Enter');await sample('E4-1 no match inside DN',v=>native(v)===native(before)&&v.active.matches===0&&v.confirmationIntents.length===0);
 await select(0);await press('Enter');await sample('E4-1 no match exterior DN',v=>native(v)===native(before)&&v.active.matches===0&&v.confirmationIntents.length===0);
 await reset();await wrap('Leonardo');reads=(await state()).active.searchReads;await select(0);await type('1');await sample('E4-4 bare digit native outside edit',v=>v.text.startsWith('1The')&&v.active.phrase==='Leonardo'&&v.active.searchReads===reads);
 await press('Control+Shift+8');await sample('E4-4 physical Ctrl Shift 8 case',v=>v.active.sensitive&&v.active.searchReads===reads+1);
 await press('Escape');await select(0);await press('Shift+ArrowRight');await sample('E4-4 inactive Shift Right native selection',v=>!v.active&&v.selection.anchor.unit===0&&v.selection.head.unit===1);
 await reset();let t=(await state()).text;let i=t.indexOf('The painter')+3;await select(i);await press('Delete');await select(i,i+'painter'.length);await type('[[');before=await state();await press('Meta+z');
 await sample('E4-5 genuine pre-capture open seam undo',v=>v.active?.phrase==='painter'&&v.active.start===i+1&&v.text.includes('The painter')&&v.provenance.includes('pre-capture'));
 await press('Meta+Shift+z');await sample('E4-5 genuine pre-capture open seam redo',v=>v.active?.phrase==='painter'&&v.active.start===i&&v.text.includes('Thepainter'));
 await reset();t=(await state()).text;i=t.indexOf('painter')+'painter'.length;await select(i);await press('Delete');await select(i-'painter'.length,i);await type('((');await press('Meta+z');await sample('E4-5 mirrored closing seam undo',v=>v.active?.phrase==='painter'&&v.active.end===i&&v.provenance.includes('pre-capture'));
 await press('Meta+Shift+z');await sample('E4-5 mirrored closing seam redo',v=>v.active?.phrase==='painter'&&v.active.end===i);
 await reset();await wrap('Leonardo');await select(0);await type('X');await press('Shift+ArrowRight');await press('Meta+z');await sample('E4-6 adjustment survives older content undo',v=>v.active?.phrase==='Leonardo da'&&v.text.startsWith('The')&&v.active.rangeIntent===1);
 await press('Meta+Shift+z');await sample('E4-6 adjustment survives redo',v=>v.active?.phrase==='Leonardo da'&&v.text.startsWith('XThe')&&v.active.rangeIntent===1);
 // Later edit at opening seam, then adjustment. Undo deletion is unambiguous;
 // redo has an applicable image created by the current-range replay, no stale snap.
 await reset();await wrap('Leonardo');let active=(await state()).active;
 await page.evaluate(u=>window.ephemeralCellsIV.setPosition(u,1),active.start);await type('X');
 await press('Shift+ArrowRight');await press('Meta+z');await sample('E4-6 later inner seam undo',v=>v.active?.phrase==='Leonardo da');
 await press('Meta+Shift+z');await sample('E4-6 later inner seam redo current image',v=>v.active?.phrase==='XLeonardo da');
 // Later opening seam deletion followed by adjustment: Undo inserts
 // at a seam with no applicable old image. Genuine pre-effect origin fails.
 await reset();await wrap('Leonardo');active=(await state()).active;
 await page.evaluate(u=>window.ephemeralCellsIV.setPosition(u,1),active.start);
 await press('Delete');await press('Shift+ArrowRight');await press('Meta+z');
 await sample('E4-6 later ambiguous seam retires after native undo',v=>!v.active&&v.text.includes('Leonardo da')&&v.provenance.includes('unresolved'));
 await reset();await wrap('Leonardo','(');before=await state();await press('Delete');await sample('inner outward Delete dismisses round',v=>!v.active&&native(v)===native(before)&&Boolean(v.label));
 await browser.close();
 fs.writeFileSync(process.argv[4],JSON.stringify({browser:'Chrome '+browserVersion+' via Playwright CDP trusted keyboard events',headless:process.env.EPHEMERAL_HEADED!=='1',platform:process.platform,setup:'Programmatic selection/fixture reset; keyboard and pointer inputs through Chrome',errors,rows},null,2));
 console.log('RESULT',rows.filter(r=>r.ok).length,'/',rows.length,'errors',errors);
 if(errors.length||rows.some(row=>!row.ok))process.exitCode=1;
})().catch(e=>{console.error(e);process.exit(1)});
