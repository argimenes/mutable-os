/** Local isolated mounted witness. Only fixed SDK operations, one native
 * lease and explicit inert inquiry cross the HTTP boundary. Facta is the sole
 * durable Cabinet store; the token and all transport state are ephemeral.
 * Glossary: ../../../ontology/glossary.md#concept-cabinet, #term-grant.
 */
import {createServer} from 'node:http';
import {randomUUID} from 'node:crypto';
import {readFileSync} from 'node:fs';
import {openFactaCabinet} from './store.mjs';
import {createFactaTransport} from './gateway.mjs';
import {createFactaNativeResolver} from './native.mjs';
import {executeQuery} from './query.mjs';
import {recordInquiry} from './inquiry.mjs';
import {seedSpecimen} from './specimen.mjs';
import {parseAddressKey} from './codec.mjs';

const [mode,root]=process.argv.slice(2);
if(!['--new','--open'].includes(mode)||!root)throw Error('Usage: server.mjs --new|--open DISPOSABLE_DIRECTORY');
const store=openFactaCabinet(root,{create:mode==='--new'});
const actor=mode==='--new'?await seedSpecimen(store):parseAddressKey(store.prepare("SELECT record_key FROM facta_node_index WHERE record_kind='actor' AND state='active' ORDER BY record_key LIMIT 1").pluck().get());
const gateway=createFactaTransport(store,actor);
const reader=store.roleGrant('reader',actor),inquiry=store.roleGrant('inquiry',actor);
const resolver=createFactaNativeResolver(store,actor);
const filename='Illustrative notes.ink';
let document=await resolver.open(filename);
let nativeQueue=Promise.resolve();
const token=randomUUID();
const html=`<!doctype html><html><head><meta charset="utf-8"><title>Facta II · Native Admission I specimen</title><link rel="stylesheet" href="/stock.css"><style>
body{display:block;height:auto;background:#eee7d7;margin:0;color:#24241c}header.specimen{background:#204735;color:#f8f3e8;padding:12px 20px;font:700 23px Georgia,serif}
main{display:grid;grid-template-columns:minmax(0,1.4fr) minmax(300px,1fr);gap:16px;padding:16px;align-items:start}
#cardex{container-type:inline-size;max-height:90vh;overflow:auto;border:1px solid #a49f8d;border-radius:10px}aside section{background:#f8f3e8;border:1px solid #a49f8d;border-radius:8px;padding:14px;margin-bottom:12px}
aside input{display:block;margin:5px 0;width:100%}aside textarea{width:100%;min-height:80px}aside pre{white-space:pre-wrap;overflow-wrap:anywhere;max-height:240px;overflow:auto}aside button{border:1px solid #a49f8d;margin:3px}h2{font-family:Georgia,serif} @media(max-width:850px){main{grid-template-columns:1fr}}
</style></head><body><header class="specimen">Facta II · Native Admission I experimental Cabinet</header><main><div id="cardex" class="instrument"></div><aside><section id="native"></section><section id="inquiry"></section></aside></main><p id="notice" role="status"></p><script type="module" src="/browser.js"></script></body></html>`;
const bundle=readFileSync(new URL('../../dist/facta-ii/browser.js',import.meta.url));
const css=readFileSync(new URL('../../mutable/style.css',import.meta.url));
function send(res,status,value,type='application/json'){
  res.writeHead(status,{'Content-Type':type,'Cache-Control':'no-store'});
  res.end(type==='application/json'?JSON.stringify(value):value);
}
function nativeState(){return {revision:document.revision,dirty:document.dirty,text:document.editor(document.first).read(),owner:document.owner};}
async function native(request){
  if(request.kind==='read')return nativeState();
  if(request.expected!==document.revision)throw Error('Native owner revision changed');
  if(request.kind==='save')await document.save();
  else if(request.kind==='reopen'){document.close();document=await resolver.open(filename);}
  else if(['replace','undo','redo'].includes(request.kind)){
    const editor=document.editor(document.first);
    const change=request.kind==='replace'?{kind:'replace',start:request.start,end:request.end,text:request.text}:{kind:request.kind};
    editor.dispatch(change,request.expected);
  }else throw Error('Unsupported native operation');
  return nativeState();
}
const server=createServer(async(req,res)=>{
  try{
    if(req.method==='GET'&&req.url==='/')return send(res,200,html,'text/html; charset=utf-8');
    if(req.method==='GET'&&req.url==='/browser.js')return send(res,200,bundle,'text/javascript');
    if(req.method==='GET'&&req.url==='/stock.css')return send(res,200,css,'text/css');
    if(req.headers.authorization!=='Bearer '+token)return send(res,403,{error:'Local Facta session required'});
    if(req.url==='/session'&&req.method==='GET')return send(res,200,{activation:gateway.activate.root,participation:gateway.participation,cabinet:store.cabinetId});
    if(req.url!=='/rpc'||req.method!=='POST')return send(res,404,{error:'Unknown route'});
    let data='';
    for await(const chunk of req){data+=chunk;if(Buffer.byteLength(data)>1024*1024)throw Error('Bounded mounted request required');}
    const {op,request}=JSON.parse(data);
    let result;
    if(op==='native'){const pending=nativeQueue.then(()=>native(request));nativeQueue=pending.catch(()=>{});result=await pending;}
    else if(op==='query')result=executeQuery(store,reader,request.definition);
    else if(op==='record-query')result=recordInquiry(store,inquiry,reader,{definition:request.definition});
    else if(op.startsWith('knowledge-'))result=await gateway.transport.call(op,request);
    else throw Error('Unsupported experimental route');
    send(res,200,result??null);
  }catch(error){send(res,400,{error:error.message,code:error.code??'refused'});}
});
server.listen(Number(process.env.FACTA_PORT??0),'127.0.0.1',()=>console.log('Facta II · http://127.0.0.1:'+server.address().port+'/#'+token));
function close(){server.close();gateway.close();try{document.close({discard:true});}catch{}store.close();}
process.once('SIGTERM',close);process.once('SIGINT',close);
