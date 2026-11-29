import {watchSemanticChanges} from '../../feature-api/semantic-changes';
import type {JSX} from 'solid-js';
import {For,Show,createEffect,createSignal,onCleanup,untrack} from 'solid-js';
import type {ReactiveEditor} from '../../reactive-editor/editor';
import {openThesisSource} from '../../application/thesis';
import {nativeDocumentSession} from '../../persistence/native-session';
import {selectApplicationDocument} from '../../application/document-application-navigation';
export const detailTabs=['Identity','Documents','Mentions','Claims','Relationships','Dossier'];
export function CardexDetailPane(props:{followEntity?:(id:string)=>void;claimType?:string;targetSearch?:(choose:(id:string)=>void)=>JSX.Element;anchorLocked?:boolean;pickTarget?:(receive:(id:string)=>void)=>void;navigated?(applicationKey?:string):void;host:ReactiveEditor;id:string;vault:string;tab:string;active:boolean;call:(r:any,s?:AbortSignal)=>Promise<any>;notice:(s:string)=>void;pendingChanged:(v:boolean)=>void;writingChanged:(v:boolean)=>void}){
 const [query,setQuery]=createSignal(''),[filters,setFilters]=createSignal<Record<string,string>>(props.claimType?{type:props.claimType}:{}),[sort,setSort]=createSignal('title'),[data,setData]=createSignal<any>({rows:[]}),[busy,setBusy]=createSignal(false),[form,setForm]=createSignal<any>(),[inspection,setInspection]=createSignal<any>();
 let initialized=false,alive=true,controller:AbortController|undefined,submitted:any,pending:any,serial=0,loadingPage=false,currentPage:string|undefined;
 createEffect(()=>props.pendingChanged(!!form()));
 const [writing,setWriting]=createSignal(false);createEffect(()=>props.writingChanged(writing()));
 const op=props.tab.toLowerCase();
 const compactRelations = op==='relationships' && !!props.followEntity;
 const createRelationship=()=>setForm({source:props.id,target:'',type:''});
 let filterTimer: ReturnType<typeof setTimeout> | undefined;
 const run=async(after?:string,reuse=false)=>{
   controller?.abort();
   const request=controller=new AbortController(),token=++serial;
   loadingPage=true;currentPage=after;setBusy(true);props.notice('');
   if(!submitted||!reuse&&!after)submitted={op,id:props.id,query:query(),filters:{...filters()},...(op==='documents'?{sort:sort()}:{})};
   try{const result=await props.call({...submitted,after},request.signal);if(alive&&serial===token)setData(result);}
   catch(e){if(alive&&serial===token&&!request.signal.aborted)props.notice(String(e));}
   finally{if(alive&&serial===token){loadingPage=false;setBusy(false);}}
 };
 createEffect(()=>{
   if(!compactRelations || !props.active || query()===(submitted?.query??''))return;
   filterTimer=setTimeout(()=>void run(),180);
   onCleanup(()=>clearTimeout(filterTimer));
 });
 onCleanup(watchSemanticChanges((vault,kind)=>{
   if(vault!==props.vault||writing()||op==='dossier'||(kind!==op&&kind!=='identity'))return;
   initialized=props.active;
   if(initialized)void run(currentPage,true);
 }));
 createEffect(()=>{
   if(props.active&&!initialized){
     initialized=true;if(op!=='dossier')untrack(()=>void run(currentPage,true));
   }else if(!props.active&&loadingPage){
     controller?.abort();serial++;loadingPage=false;initialized=false;setBusy(false);
   }
 });
 onCleanup(()=>{alive=false;serial++;controller?.abort();});
 const change=(key:string,value:string)=>setFilters(f=>({...f,[key]:value}));
 const field=(key:string,value:string)=>setForm((f:any)=>({...f,[key]:value}));
 const inspect=async(id:string)=>{setBusy(true);try{const r=await props.call({op:'semantic',command:{op:'get',recordType:'Claim',guid:id}});if(alive){setInspection(r.record);setForm({mode:'edit',id,revision:r.record.revision,type:r.record.typename??'',expression:r.record.expression??''});}}catch(e){if(alive)props.notice(String(e));}finally{if(alive)setBusy(false);}};
 const submit=async()=>{if(busy())return;setWriting(true);setBusy(true);try{
  if(!pending){const f=form();let command:any;
   if(op==='claims'){
    if(f.mode==='unlink')command={op:'remove',recordType:'ClaimParticipant',guid:f.participantId,expectedRevision:f.participantRevision,expectedParentRevision:f.revision};
    else if(f.mode==='attach'){
     if(!f.role?.trim())throw Error('Choose an explicit participant role');const result=await props.call({op:'semantic',command:{op:'get',recordType:'Claim',guid:f.id}}),c=result.record;if(!c||c.childrenIncomplete)throw Error('Claim unavailable or exceeds the bounded participant editor');
     command={op:'add',recordType:'ClaimParticipant',guid:crypto.randomUUID(),claimGuid:f.id,entityGuid:props.id,role:f.role,ordinal:Math.max(-1,...c.participants.map((p:any)=>p.ordinal))+1,expectedParentRevision:c.revision};
    }else if(f.mode==='edit')command={op:'update',recordType:'Claim',guid:f.id,expectedRevision:f.revision,expression:f.expression,typename:f.type||null};
    else{if(!f.role?.trim())throw Error('Choose an explicit participant role');command={op:'create',recordType:'Claim',guid:crypto.randomUUID(),expression:f.expression||null,typename:f.type||null,participants:[{guid:crypto.randomUUID(),entityGuid:props.id,role:f.role,ordinal:0}]};}
   }else if(f.mode==='unlink')command={op:'relationship-unlink',recordType:'Relationship',id:f.id,expected:f.revision,source:f.source,target:f.target,confirmation:f.id};
   else command={op:f.id?'relationship-update':'relationship-create',recordType:'Relationship',id:f.id??crypto.randomUUID(),expected:f.revision,source:props.anchorLocked&&!f.id?(f.incoming?f.target:props.id):f.source,target:props.anchorLocked&&!f.id&&f.incoming?props.id:f.target,type:f.type};
   pending={op:'semantic',command:{...command,operationId:crypto.randomUUID()}};props.pendingChanged(true);
  }
  await props.call(pending);if(!alive)return;pending=undefined;props.pendingChanged(false);setForm(undefined);setInspection(undefined);if(props.active)await run(currentPage,true);else initialized=false;props.notice('Saved.');
 }catch(e){if(alive)props.notice(String(e)+(pending?' Retry retains the same operation receipt.':''));}finally{if(alive){setWriting(false);setBusy(false);}}};
 const navigate=async(row:any,segment?:any)=>{try{
  if(segment){if(segment.coordinate!=='cell')throw Error('This source coordinate cannot be selected safely. Open its Document instead.');props.notice(await openThesisSource(props.host,{version:1,vault:props.vault,vaultGuid:'',resourceGuid:row.resourceGuid,blockGuid:segment.blockGuid,start:segment.start,end:segment.end,coordinate:'cell',text:segment.text,blockHash:segment.blockHash,sourceRevision:0,capturedUtc:new Date().toISOString()},()=>alive));if(alive)props.navigated?.();return;}
  const native=nativeDocumentSession(props.host),id=row.resourceGuid??row.id,loaded=Object.values(props.host.repository.readState().contents).filter(c=>c.viewType==='document-block'&&String((c.payload.metadata as any)?.documentId??c.payload.id)===id);if(loaded.length>1)throw Error('Document identity is ambiguous');
  if(!loaded.length){const listing=await native.discoverVault(props.vault);if(!alive)return;const matches=listing.documents.filter((d:any)=>d.resourceId===id);if(matches.length!==1)throw Error('Document identity is missing or ambiguous');const opened=await native.openCompatible(matches[0].location,props.vault);if(!alive)return;if(opened!==id)throw Error('Document identity changed');}
  let hosts=[...props.host.projections.values()].flatMap(v=>Object.values(v.state.nodes)).filter(n=>n.viewType==='flint-application-block');if(!hosts.length){const root=[...props.host.projections.values()][0]?.state.rootKey;if(root)await props.host.commandRegistry.execute('flint.open',{targetKey:root,args:undefined});hosts=[...props.host.projections.values()].flatMap(v=>Object.values(v.state.nodes)).filter(n=>n.viewType==='flint-application-block');}
  for(const host of hosts)if(selectApplicationDocument(props.host,host.key,id)){const win=props.host.blockQueries.ancestors(host.key).find(n=>n.viewType==='window-block');if(win)props.host.windowManager?.lifecycle.reveal(win.key);props.navigated?.(host.key);break;}
 }catch(e){if(alive)props.notice(String(e));}};
 return <section hidden={!props.active} role="tabpanel" aria-label={props.tab} data-relation-list={compactRelations && !form() ? 'true' : undefined} class="cardex-detail-pane"><Show when={op!=='dossier'} fallback={<p>Dossier associations are not yet available.</p>}>
 <Show when={compactRelations} fallback={<form class="cardex-search-form" onSubmit={e=>{e.preventDefault();void run();}}><input aria-label={'Search '+props.tab} value={query()} placeholder={op==='documents'?'Document title…':op==='mentions'?'Excerpt text…':'Filter…'} onInput={e=>setQuery(e.currentTarget.value)}/><button disabled={busy()}>Search</button><button type="button" disabled={busy()} onClick={()=>void run()}>Refresh</button>
 <Show when={op==='documents'}><select aria-label="Sort Documents" value={sort()} onChange={e=>setSort(e.currentTarget.value)}><option value="title">Title</option><option value="date">Date</option><option value="mentions">Mentions</option></select></Show>
 <Show when={op==='mentions'}><input aria-label="Document GUID filter" placeholder="Document GUID (optional)" value={filters().document??''} onInput={e=>change('document',e.currentTarget.value)}/></Show>
 <Show when={op==='claims'||op==='relationships'}><input readOnly={!!props.claimType} aria-label={props.tab+' type'} placeholder="Type (exact)" value={filters().type??''} onInput={e=>change('type',e.currentTarget.value)}/><input aria-label="Other Entity GUID" placeholder="Other Entity GUID" value={filters().other??''} onInput={e=>change('other',e.currentTarget.value)}/><Show when={op==='claims'} fallback={<select aria-label="Relationship direction" onChange={e=>change('direction',e.currentTarget.value)}><option value="both">Both directions</option><option value="out">Outgoing</option><option value="in">Incoming</option></select>}><input aria-label="Claim participant role" placeholder="Participant role (exact)" value={filters().role??''} onInput={e=>change('role',e.currentTarget.value)}/></Show></Show></form>}>
 <Show when={!form()}><form class="pivot-relation-filter" onSubmit={e=>{e.preventDefault();clearTimeout(filterTimer);void run();}}>
   <input type="search" aria-label="Filter relations by type" placeholder="Filter relations…" value={query()} onInput={e=>setQuery(e.currentTarget.value)} />
   <details><summary aria-label="More relationship filters" title="More relationship filters">⋯</summary>
     <label>Direction<select value={filters().direction??'both'} onChange={e=>change('direction',e.currentTarget.value)}><option value="both">Both directions</option><option value="in">Incoming</option><option value="out">Outgoing</option></select></label>
     <label>Exact type<input value={filters().type??''} onInput={e=>change('type',e.currentTarget.value)} /></label>
     <label>Other entity GUID<input value={filters().other??''} onInput={e=>change('other',e.currentTarget.value)} /></label>
     <button>Apply filters</button>
   </details>
 </form></Show>
 </Show>
 <Show when={!compactRelations && (op==='claims'||op==='relationships')}><div class="cardex-toolbar"><button disabled={busy()||!!form()} onClick={()=>{setInspection(undefined);setForm(op==='claims'?{mode:'create',type:props.claimType??'',expression:'',role:props.anchorLocked?'subject':''}:{source:props.id,target:'',type:''});}}>Create {op==='claims'?(props.claimType??'Claim'):'Relationship'}</button><Show when={op==='claims'&&!props.claimType}><button disabled={busy()||!!form()} onClick={()=>{setInspection(undefined);setForm({mode:'attach',id:'',role:''});}}>Attach to Claim</button></Show></div></Show>
 <Show when={form()}>{f=><form class="cardex-semantic-form" onSubmit={e=>{e.preventDefault();void submit();}}><fieldset disabled={busy()||!!pending}><legend>{f().mode==='attach'?'Attach context Entity':f().id?'Edit':'Create'}</legend><p>{props.anchorLocked?'Graph edit in this Vault · bound entity':'Context Entity'}: {props.id}</p>
 <Show when={f().mode!=='unlink'} fallback={<p>{op==='claims'?'Remove this participant from the Claim? Its other participants, qualifiers and evidence are retained.':`Unlink ${f().sourceName} → ${f().type} → ${f().targetName} in this Vault? Both entities are retained.`}</p>}>
 <Show when={op==='claims'} fallback={<><Show when={props.anchorLocked&&!f().id}><label>Direction<select onChange={e=>setForm((v:any)=>({...v,incoming:e.currentTarget.value==='in'}))}><option value="out">From this entity</option><option value="in">To this entity</option></select></label></Show><label>{f().incoming?'Target':'Source'} Entity GUID<input readOnly={props.anchorLocked && !f().id} required value={f().source} onInput={e=>field('source',e.currentTarget.value)}/></label><label>{f().incoming?'Source':'Target'} Entity GUID<input required value={f().target} onInput={e=>field('target',e.currentTarget.value)}/></label>{props.targetSearch?.(id=>{if(form()&&!writing())field('target',id);})}<Show when={props.pickTarget}><button type="button" onClick={()=>{const original=form();props.pickTarget?.(id=>{if(form()===original)field('target',id);});}}>Choose linked target in document</button></Show><label>Relationship type<input required value={f().type} onInput={e=>field('type',e.currentTarget.value)}/></label></>}>
 <Show when={f().mode==='attach'} fallback={<><label>Claim type<input readOnly={!!props.claimType&&f().mode==='create'} value={f().type} onInput={e=>field('type',e.currentTarget.value)}/></label><label>Expression<textarea value={f().expression} onInput={e=>field('expression',e.currentTarget.value)}/></label></>}><label>Existing Claim GUID<input required value={f().id} onInput={e=>field('id',e.currentTarget.value)}/></label></Show><Show when={f().mode!=='edit'}><label>Participant role<input required value={f().role} onInput={e=>field('role',e.currentTarget.value)}/></label></Show>
 </Show></Show></fieldset><button disabled={busy()}>{pending?'Retry operation':f().mode==='unlink'?'Confirm unlink':'Save'}</button><button type="button" disabled={busy()} onClick={()=>{if(pending&&!window.confirm('Discard this unresolved operation receipt?'))return;pending=undefined;props.pendingChanged(false);setForm(undefined);setInspection(undefined);}}>Cancel</button></form>}</Show>
 <Show when={inspection()}>{c=><details open><summary>Claim participants, qualifiers and evidence</summary><For each={['participants','qualifiers','evidence']}>{key=><div><strong>{key}</strong><For each={c()[key]??[]}>{(v:any)=><p>{v.role??v.evidenceKind??''} · {v.entityGuid??v.excerpt??v.guid}
   <Show when={key==='participants'&&v.entityGuid===props.id&&form()?.mode==='edit'&&form()?.expression===(c().expression??'')&&form()?.type===(c().typename??'')}>
     <button type="button" onClick={()=>setForm({mode:'unlink',id:c().guid,revision:c().revision,participantId:v.guid,participantRevision:v.revision})}>Unlink participant…</button>
   </Show></p>}</For></div>}</For></details>}</Show>
 <Show when={busy()}><p role="status">Working…</p></Show><div class="cardex-detail-list" hidden={compactRelations && !!form()}><For each={data().rows}>{(row:any)=><article>
 <Show when={op==='documents'}><strong>{row.title||row.path}</strong><span>{row.mentions} mentions · {row.date??'Unknown date'}</span><button onClick={()=>void navigate(row)}>Open Document</button></Show>
 <Show when={op==='mentions'}><strong>{row.title||row.path}</strong><For each={row.segments}>{(segment:any)=><p>{segment.before}<mark>{segment.text}</mark>{segment.after} <button onClick={()=>void navigate(row,segment)}>Open passage</button></p>}</For></Show>
 <Show when={op==='claims'}><strong>{row.expression||'(No expression)'}</strong><span>{row.typename||'No type'}</span><button disabled={busy()||!!form()} onClick={()=>void inspect(row.id)}>Inspect / edit Claim</button></Show>
 <Show when={op==='relationships' && compactRelations} fallback={<Show when={op==='relationships'}><span>{row.sourceName} → <strong>{row.type}</strong> → {row.targetName}</span><Show when={props.followEntity}>{follow=><button disabled={busy()} onClick={()=>follow()(row.source===props.id?row.target:row.source)}>Open {row.source===props.id?row.targetName:row.sourceName}</button>}</Show><button disabled={busy()||!!form()} onClick={()=>setForm({...row})}>Edit Relationship</button><button disabled={busy()||!!form()} onClick={()=>setForm({...row,mode:'unlink'})}>Unlink…</button></Show>}>
   <div class="pivot-relation-row">
     <button class="pivot-relation-name" aria-label={'Open '+(row.source===props.id?row.targetName:row.sourceName)} onClick={()=>props.followEntity?.(row.source===props.id?row.target:row.source)}>{row.source===props.id?row.targetName:row.sourceName}</button>
     <span class="pivot-relation-kind" title={row.sourceName+' → '+row.type+' → '+row.targetName}>{row.type} {row.source===props.id?'→':'←'}</span>
     <button class="pivot-relation-edit" title="Edit relationship" aria-label="Edit relationship" disabled={busy()||!!form()} onClick={()=>setForm({...row})}>✎</button>
     <button class="pivot-relation-unlink" title="Unlink relationship" aria-label="Unlink relationship" disabled={busy()||!!form()} onClick={()=>setForm({...row,mode:'unlink'})}>×</button>
   </div>
 </Show>
 </article>}</For></div><Show when={!busy()&&!data().rows.length&&!(compactRelations && form())}><p>No matching {props.tab.toLowerCase()}.</p></Show><Show when={compactRelations&&!form()}><button class="pivot-add-relation" aria-label="Create Relationship" disabled={busy()} onClick={createRelationship}>+ Relationship</button></Show><div class="cardex-toolbar" hidden={compactRelations && (!!form() || (!data().next && !data().previous))}><button disabled={busy()||!data().previous} onClick={()=>void run(data().previous)}>Previous page</button><button disabled={busy()||!data().next} onClick={()=>void run(data().next)}>Next page</button></div>
 </Show></section>;
}
