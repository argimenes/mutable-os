import { createSignal, For, onCleanup, onMount, Show } from 'solid-js';
import { modalities, type MaterialCollection, type Modality } from '../material/collection';
import type { CollectionAction } from '../material/collection';

export function CollectionControls(p:{
  collection:MaterialCollection; label(id:string):string; peek(id:string):Promise<string>; manage():void;
  act(action:CollectionAction):void;
}) {
  const c=()=>p.collection, index=()=>c().members.indexOf(c().foreground);
  const [peek,setPeek]=createSignal(''), [excerpt,setExcerpt]=createSignal('');
  let ticket=0;
  onCleanup(()=>ticket++);
  async function inspect(id:string) {
    const generation=++ticket;
    setPeek(id);setExcerpt('');
    try {const text=await p.peek(id);if(ticket===generation)setExcerpt(text);}
    catch {if(ticket===generation)setExcerpt('Source unavailable');}
  }
  const turn=(member:string)=>p.act({kind:'foreground',id:c().id,member});
  const neighbor=(delta:number)=>c().members[index()+delta];
  return <><nav class="collection-binding" aria-label="Material collection" data-modality={c().modality}>
    <button class="collection-title" title="Arrange collection" onClick={p.manage}>{c().title}</button>
    <select aria-label="Collection modality" value={c().modality} onChange={e=>p.act({kind:'modality',id:c().id,modality:e.currentTarget.value as Modality})}>
      <For each={modalities}>{m=><option>{m}</option>}</For>
    </select>
    <button aria-label="Previous member" disabled={!neighbor(-1)} onClick={()=>turn(neighbor(-1))}>‹</button>
    <button class="collection-index" title="Browse collection members" aria-label="Browse collection members"
      aria-expanded={!!peek()} onClick={()=>peek()?(ticket++,setPeek('')):void inspect(neighbor(1)??neighbor(-1)??c().foreground)}>
      {index()+1} / {c().members.length}
    </button>
    <button aria-label="Next member" disabled={!neighbor(1)} onClick={()=>turn(neighbor(1))}>›</button>
    <Show when={c().modality==='Rolodex'}>
      <select aria-label="Indexed members" value={c().foreground} onChange={e=>turn(e.currentTarget.value)}>
        <For each={[...c().members].sort((a,b)=>p.label(a).localeCompare(p.label(b)))}>{id=><option value={id}>{p.label(id)}</option>}</For>
      </select>
    </Show>
    <Show when={peek()}><aside class="collection-peek" aria-label="Member preview">
      <select aria-label="Peek at member" value={peek()} onChange={e=>void inspect(e.currentTarget.value)}>
        <For each={c().members}>{id=><option value={id}>{p.label(id)}</option>}</For>
      </select>
      <p aria-live="polite">{excerpt() || 'Opening preview…'}</p>
      <button onClick={()=>turn(peek())}>Bring to foreground</button>
      <button onClick={()=>{ticket++;setPeek('');}}>Close preview</button>
    </aside></Show>
  </nav>
    <Show when={c().modality==='Carousel'}><For each={[-1,1]}>{step=><Show when={neighbor(step)}>{id=>
      <button class="collection-neighbour" data-side={step} aria-label={'Turn to '+p.label(id())}
        onClick={()=>turn(id())}><span>{p.label(id())}</span></button>
    }</Show>}</For></Show>
    <Show when={c().modality==='Flipbook' && neighbor(1)}>
      <button class="collection-turn" title="Turn to next document" aria-label="Turn to next document" onClick={()=>turn(neighbor(1))}>›</button>
    </Show>
    <Show when={c().modality==='Rolodex'}>
      <div class="collection-guides" aria-label="Nearby index cards"><For each={c().members.slice(Math.max(0,index()-1),index()+3)}>{id=>
        <button aria-current={id===c().foreground?'page':undefined} title={p.label(id)} onClick={()=>turn(id)}>{p.label(id).replace(/\.ink$/i,'')}</button>
      }</For></div>
    </Show></>;
}

export function CollectionDialog(p:{
  collection?:MaterialCollection; origin:string; candidates:string[]; label(id:string):string;
  apply(action:CollectionAction):boolean; close():void;
}) {
  const [name,setName]=createSignal(p.collection?.title ?? 'Stack');
  const [members,setMembers]=createSignal<string[]>(p.collection?[]:[p.origin]);
  let el!:HTMLDialogElement;
  onMount(()=>el.showModal());
  function apply(action:CollectionAction){if(p.apply(action))p.close();}
  return <dialog ref={el} class="collection-dialog" aria-label="Arrange collection" onCancel={p.close}>
    <form onSubmit={e=>{e.preventDefault();if(!p.collection)apply({kind:'create',title:name(),members:members()});}}>
      <header><strong>{p.collection?'Arrange collection':'Create Stack'}</strong><button type="button" aria-label="Cancel" onClick={p.close}>×</button></header>
      <label>Name <input required maxlength="1024" value={name()} onInput={e=>setName(e.currentTarget.value)}/></label>
      <Show when={p.collection}>{c=><>
        <button type="button" disabled={!name().trim() || name().trim()===c().title} onClick={()=>apply({kind:'rename',id:c().id,title:name()})}>Rename</button>
        <ol><For each={c().members}>{(id,index)=><li><span>{p.label(id)}</span>
          <button type="button" aria-label={'Move earlier · '+p.label(id)} disabled={!index()} onClick={()=>p.apply({kind:'reorder',id:c().id,member:id,direction:-1})}>↑</button>
          <button type="button" aria-label={'Move later · '+p.label(id)} disabled={index()===c().members.length-1} onClick={()=>p.apply({kind:'reorder',id:c().id,member:id,direction:1})}>↓</button>
          <button type="button" onClick={()=>apply({kind:'extract',id:c().id,member:id})}>Extract</button>
        </li>}</For></ol>
      </>}</Show>
      <Show when={p.candidates.length}><fieldset><legend>{p.collection?'Add occurrences':'Select occurrences'}</legend>
        <For each={p.candidates}>{id=><label><input type="checkbox" checked={members().includes(id)} onChange={e=>setMembers(current=>e.currentTarget.checked?[...current,id]:current.filter(i=>i!==id))}/>{p.label(id)}</label>}</For>
      </fieldset></Show>
      <Show when={p.collection} fallback={<button disabled={!name().trim() || !members().length}>Create Stack</button>}>{c=>
        <button type="button" disabled={!members().length} onClick={()=>apply({kind:'add',id:c().id,members:members()})}>Add selected occurrences</button>
      }</Show>
    </form>
  </dialog>;
}
