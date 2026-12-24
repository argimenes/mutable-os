/** Mounted experimental witness: stock CARDex over the existing Knowledge
 * SDK transport bridge, and explicit native scalar commands through an actual
 * server-side Document lease. This is an isolated specimen, not stock Flint.
 * Glossary: ../../../ontology/glossary.md#concept-document, #term-text-gap.
 */
import {createCabinetKnowledgeAccess} from '../../mutable/persistent-knowledge.mjs';
import {mountCardex} from '../../mutable/cardex.mjs';
import {action,el,input} from '../../mutable/ui.mjs';

const token=location.hash.slice(1);
const response=await fetch('/session',{headers:{Authorization:'Bearer '+token}});
if(!response.ok)throw Error('Open the issued Facta specimen URL');
const session=await response.json();
const life=new AbortController(),listeners=new Set();
async function rpc(op,request={}){
  const response=await fetch('/rpc',{method:'POST',headers:{Authorization:'Bearer '+token,'Content-Type':'application/json'},body:JSON.stringify({op,request})});
  const result=await response.json();
  if(!response.ok)throw Object.assign(Error(result.error),{code:result.code});
  return result;
}
const transport={signal:life.signal,call:(op,request)=>rpc(op,request),observeKnowledge(listener){listeners.add(listener);return ()=>listeners.delete(listener);}};
const activate={root:session.activation,signal:life.signal};
const acquire=createCabinetKnowledgeAccess(transport,()=>activate,()=>session.participation);
const writer=acquire(life.signal,'writer'),claimWriter=acquire(life.signal,'claim-writer'),relationshipWriter=acquire(life.signal,'relationship-writer');
mountCardex(document.querySelector('#cardex'),{reader:{...writer.reader,lifetime:life.signal},entityWriter:writer.entityWriter,claimWriter,relationshipWriter},life.signal);
const native=document.querySelector('#native'),state=el('p'),text=el('pre'),start=input('Start scalar gap','0'),end=input('End scalar gap','0'),replacement=input('Replacement');
let current;
function show(snapshot){current=snapshot;text.textContent=snapshot.text;state.textContent='Revision '+snapshot.revision+' · '+(snapshot.dirty?'Unsaved':'Saved in facta.db');}
async function nativeAction(kind){
  try{show(await rpc('native',{kind,expected:current?.revision,start:Number(start.value),end:Number(end.value),text:replacement.value}));}
  catch(error){state.textContent=error.message;}
}
native.append(el('h2','','Actual native Document owner'),el('p','','Scalar gaps; manual checkpoint; existing history commands.'),state,text,
  start,end,replacement,action('Apply local edit',()=>nativeAction('replace')),action('Undo',()=>nativeAction('undo')),
  action('Redo',()=>nativeAction('redo')),action('Save to Facta',()=>nativeAction('save')),action('Reopen saved Document',()=>nativeAction('reopen')));
await nativeAction('read');
const inquiry=document.querySelector('#inquiry'),query=el('textarea');
query.setAttribute('aria-label','Inert Facta query');
query.value='(facta-query@1 (find "s") (node "s" (kind "statement")) (limit "12"))';
const results=el('pre'),inquiryStatus=el('p');
async function run(record=false){try{const page=await rpc(record?'record-query':'query',{definition:query.value});
  results.textContent=JSON.stringify(page.rows??page,null,2);inquiryStatus.textContent=record?'Recorded independent Query execution':'Read-only bounded query · '+page.coverage;}
catch(error){inquiryStatus.textContent=error.message;}}
inquiry.append(el('h2','','Facta inquiry'),query,action('Search',()=>run()),action('Record query',()=>run(true)),inquiryStatus,results);
window.addEventListener('pagehide',()=>life.abort(),{once:true});
