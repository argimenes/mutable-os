// Browser-only checks that run after performance sampling.
import assert from 'node:assert/strict';
import {writeFile} from 'node:fs/promises';
import path from 'node:path';

export async function qualifyInput({evaluate,send,sessionId,artifacts,sampleTyping}) {
  const input=(method,params)=>send(method,params,sessionId);
  const start=await evaluate('proof.noteMount.captureText()');
  await input('Input.imeSetComposition',{text:'漢',selectionStart:1,selectionEnd:1});
  const composing=await evaluate(`(()=>{const m=proof.noteMount,p=m.root.closest('.liminal-panel');
    const before=m.composing;p.querySelector('[aria-label^="Collapse "]').click();return {before,retained:p.isConnected&&!p.inert};})()`);
  assert.ok(composing.before && composing.retained);
  await input('Input.insertText',{text:'漢'});
  const committed=await evaluate('proof.noteMount.captureText()');
  assert.ok(committed.includes('漢'));
  await evaluate('proof.editor.focus.request(proof.text.key);proof.editor.repository.undo()');
  assert.equal(await evaluate('proof.noteMount.captureText()'),start);
  await evaluate('proof.editor.repository.redo()');
  assert.equal(await evaluate('proof.noteMount.captureText()'),committed);

  const inlineMarker=await evaluate(`(()=>{
    const flow=proof.mount.focusElement, marker=flow.querySelector('.liminal-marker');
    const next=marker.nextElementSibling, range=document.createRange();
    range.selectNodeContents(next);
    const letter=range.getBoundingClientRect(), mark=marker.getBoundingClientRect();
    const boundary=proof.mount.inlinePoint(next.firstChild,0);
    const overlap=mark.left<letter.right && letter.left<mark.right && mark.top<letter.bottom && letter.top<mark.bottom;
    return {label:marker.dataset.label,boundary,width:mark.width,overlap,editable:marker.isContentEditable};
  })()`);
  assert.equal(inlineMarker.label,'R1');
  assert.equal(inlineMarker.boundary,100);
  assert.ok(inlineMarker.width>0 && !inlineMarker.overlap && !inlineMarker.editable);
  const sourceText=await evaluate('proof.mount.captureText()');
  await evaluate('proof.editor.focus.request(proof.text.key);proof.mount.restoreInlineSelection({anchor:100,head:100})');
  await input('Input.insertText',{text:'X'});
  assert.equal(await evaluate('proof.mount.captureText()'),[...sourceText].slice(0,100).join('')+'X'+[...sourceText].slice(100).join(''));
  await evaluate('proof.editor.repository.undo()');
  assert.equal(await evaluate('proof.mount.captureText()'),sourceText);
  await evaluate('proof.mount.restoreInlineSelection({anchor:100,head:100})');
  await input('Input.imeSetComposition',{text:'漢',selectionStart:1,selectionEnd:1});
  await input('Input.insertText',{text:'漢'});
  assert.equal(await evaluate('proof.mount.captureText()'),[...sourceText].slice(0,100).join('')+'漢'+[...sourceText].slice(100).join(''));
  await evaluate('proof.editor.repository.undo();proof.mount.restoreInlineSelection({anchor:99,head:99})');
  const markedTyping=await sampleTyping();
  assert.ok(markedTyping.restored && !markedTyping.snapshots && !markedTyping.serviceRequests);
  // Exercise native keyboard activation inside contenteditable, including its editor gateway.
  assert.ok(await evaluate("(()=>{const button=proof.flow.querySelector('.liminal-marker');button.focus();return document.activeElement===button})()"),'Source marker receives keyboard focus');
  for(const type of ['keyDown','keyUp']) await input('Input.dispatchKeyEvent',{type,key:'Enter',code:'Enter',windowsVirtualKeyCode:13});
    assert.equal(await evaluate("document.activeElement.closest('[data-runtime-key]')?.dataset.runtimeKey"),await evaluate("proof.noteMount.root.dataset.runtimeKey"),'Enter on the source marker focuses its note');
  assert.equal(await evaluate('proof.mount.captureText()'),sourceText);
  const nativeHeader=await evaluate(`(()=>{const p=proof.noteMount.root.closest('.liminal-panel'),field=p.querySelector('header input');
    field.focus();field.select();return document.activeElement===field;})()`);
  assert.ok(nativeHeader);
  const headerRevision=await evaluate('proof.editor.repository.state.revision');
  const modifiers=await evaluate('/Mac|iPhone|iPad/.test(navigator.platform)?4:2');
  for(const type of ['keyDown','keyUp'])await input('Input.dispatchKeyEvent',{type,key:'b',code:'KeyB',windowsVirtualKeyCode:66,modifiers});
  assert.equal(await evaluate('proof.editor.repository.state.revision'),headerRevision);
  await input('Input.insertText',{text:'Evidence notes'});
  assert.equal(await evaluate('proof.noteMount.captureText()'),committed);
  await evaluate("proof.noteMount.root.closest('.liminal-panel').querySelector('header input').blur()");
  const touch=await evaluate(`(()=>{const slider=proof.noteMount.root.closest('.liminal-panel').querySelector('input[type=range]');
    proof.touchCapture=false;
    slider.addEventListener('gotpointercapture',()=>{proof.touchCapture=true;},{once:true});
    slider.scrollIntoView({block:'center'});const r=slider.getBoundingClientRect();return {x:r.left+4,y:r.top+r.height/2,end:r.right-4,value:slider.value};})()`);
  await input('Emulation.setTouchEmulationEnabled',{enabled:true,maxTouchPoints:1});
  await input('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{x:touch.x,y:touch.y}]});
  await input('Input.dispatchTouchEvent',{type:'touchMove',touchPoints:[{x:touch.end,y:touch.y}]});
  await input('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});
  const afterTouch=await evaluate("proof.noteMount.root.closest('.liminal-panel').querySelector('input[type=range]').value");
  assert.notEqual(afterTouch,touch.value);
  await input('Emulation.setTouchEmulationEnabled',{enabled:false});
  const keyboardBefore=await evaluate(`(()=>{const field=proof.noteMount.root.closest('.liminal-panel').querySelector('input[type=range]');
    field.focus();return field.value;})()`);
  for(const type of ['keyDown','keyUp'])await input('Input.dispatchKeyEvent',{type,key:'ArrowRight',code:'ArrowRight',windowsVirtualKeyCode:39});
  const keyboardAfter=await evaluate('document.activeElement.value');
  assert.notEqual(keyboardAfter,keyboardBefore);
  const clipboard=await evaluate(`(async()=>{
    const m=proof.noteMount, flow=m.focusElement, key=m.root.dataset.runtimeKey, n=proof.editor.node(key);
    const select=(a,b)=>{m.focus();m.restoreInlineSelection({anchor:a,head:b});proof.editor.selections.setPrimary(key,n.contentKey,n.viewId,a,b);};
    const original=proof.mount.captureText();
    select(0,8);
    const transfer=new DataTransfer();flow.dispatchEvent(new ClipboardEvent('copy',{clipboardData:transfer,bubbles:true,cancelable:true}));
    const copied=transfer.getData('text/plain');
    select(0,0);
    const paste=new DataTransfer();paste.setData('text/plain','Inserted ');
    flow.dispatchEvent(new ClipboardEvent('paste',{clipboardData:paste,bubbles:true,cancelable:true}));
    await new Promise(requestAnimationFrame);
    return {copied,note:m.captureText(),principalUnchanged:original===proof.mount.captureText()};
  })()`);
  assert.equal(clipboard.copied,'Evidence');
  assert.equal(clipboard.note,'Inserted '+committed);
  assert.ok(clipboard.principalUnchanged);
  const cycles=[];
  await evaluate('proof.noteMount=undefined');
  for(let i=0;i<6;i++){
    await evaluate(`(async()=>{
      const p=proof.root.querySelector('.liminal-east');
      p.querySelector('[aria-label^="Collapse "]').click();
      await Promise.all(p.getAnimations().map(a=>a.finished.catch(()=>{})));
      await new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r)));
      if(p.isConnected)throw Error('Fold retained panel');
    })()`);
    await input('HeapProfiler.collectGarbage',{});
    const dom=await input('Memory.getDOMCounters',{});
    cycles.push({...dom,...await evaluate('({editors:proof.root.querySelectorAll(".reactive-standoff-flow").length,observers:{...proofObservers}})')});
    await evaluate(`(async()=>{proof.mount.root.querySelector('.liminal-marker').click();
      await new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r)));})()`);
  }
  assert.ok(cycles.every(row=>row.editors===cycles[0].editors && JSON.stringify(row.observers)===JSON.stringify(cycles[0].observers)));
  const openPicker=await evaluate(`(()=>{
    const {editor,mount,text}=proof;
    editor.focus.request(text.key);mount.restoreInlineSelection({anchor:2,head:6});
    const action=mount.contextActions().find(a=>a.label.startsWith('Add note to ')).children.find(a=>a.label==='Associate with existing note…');
    action.run();const dialog=proof.root.querySelector('dialog');return dialog?.open;
  })()`);
  assert.ok(openPicker);
  await evaluate(`proof.root.querySelector('dialog li button').click();`);
  const nav=await evaluate(`(async()=>{
    await new Promise(requestAnimationFrame);
    const panel=proof.root.querySelector('.liminal-east'), slider=panel.querySelector('input[type=range]');
    slider.value='370';slider.dispatchEvent(new Event('input',{bubbles:true}));
    panel.querySelector('.liminal-note-options summary').click();
    const next=panel.querySelector('[aria-label="Next referent"]');next.focus();if(document.activeElement!==next)throw Error('Referent control did not receive focus');
    return panel.querySelector('.liminal-item button[aria-expanded]').textContent;
  })()`);
  assert.ok(nav);
  for(const type of ['keyDown','keyUp'])await input('Input.dispatchKeyEvent',{type,key:'Enter',code:'Enter',windowsVirtualKeyCode:13,...(type==='keyDown'?{text:'\r'}:{})});
  const navigation=await evaluate(`(async()=>{
    await new Promise(r=>setTimeout(r,50));
    const {editor,text,mount}=proof, panel=proof.root.querySelector('.liminal-east');
    const indicator=panel.querySelector('.liminal-item button[aria-expanded]');
    return {indicator:indicator.textContent,sourceFocus:editor.focus.state.focusedKey===text.key,selection:mount.captureInlineSelection()};
  })()`);
  assert.equal(navigation.indicator,nav==='Referent 1 of 2'?'Referent 2 of 2':'Referent 1 of 2');
  assert.ok(navigation.sourceFocus);
  assert.deepEqual(navigation.selection,navigation.indicator==='Referent 1 of 2'?{anchor:2,head:6}:{anchor:91,head:100});
  await evaluate(`proof.root.querySelector('.liminal-item button[aria-expanded]').click()`);
  await writeFile(path.join(artifacts,'referents.png'),Buffer.from((await input('Page.captureScreenshot',{format:'png'})).data,'base64'));
  const disclosure=await evaluate(`(()=>{const summary=proof.root.querySelector('.liminal-frame > details > summary');
    summary.focus();return summary.parentElement.open;})()`);
  for(const type of ['keyDown','keyUp'])await input('Input.dispatchKeyEvent',{type,key:'Enter',code:'Enter',windowsVirtualKeyCode:13,...(type==='keyDown'?{text:'\r'}:{})});
  assert.equal(await evaluate("proof.root.querySelector('.liminal-frame > details').open"),!disclosure);
  const unnumbered = await evaluate(`(async()=>{
    const panel=proof.root.querySelector('.liminal-east');
    panel.querySelector('.liminal-write').click();
    await new Promise(requestAnimationFrame);
    const key=proof.editor.focus.state.focusedKey;
    const mount=proof.editor.mounts.get(key);
    return panel.contains(mount?.focusElement) && !mount.focusElement.closest('[data-liminal-note]');
  })()`);
  assert.ok(unnumbered);
  await input('Input.insertText',{text:'Free prose'});
  assert.equal(await evaluate('proof.editor.mounts.get(proof.editor.focus.state.focusedKey).captureText()'),'Free prose');
  const results={unnumbered,keyboardDisclosure:true,headerFormattingShortcutPreservedRevision:true,browser:(await send('Browser.getVersion')).product,composition:composing,committed,undoAcrossFocus:true,
    redo:true,nativeHeader,keyboardResize:{from:keyboardBefore,to:keyboardAfter},clipboard,keyboardNavigation:navigation,foldCycles:cycles,simulatedTouch:{from:touch.value,to:afterTouch,pointerCapture:await evaluate('proof.touchCapture')},inlineMarker,markedTyping};
  await writeFile(path.join(artifacts,'input.json'),JSON.stringify(results,null,2));
}
