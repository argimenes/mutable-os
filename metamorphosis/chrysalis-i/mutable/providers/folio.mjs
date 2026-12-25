/** The Folio Application owns one current comparison per Window, one
 * Document client and its scoped media requests. It delegates all authored
 * edits to Flint's own receiver. A route never grants a PDF path.
 * Glossary. [Lease](../../../ontology/glossary.md#term-lease) is revocable.
 * [Cabinet](../../../ontology/glossary.md#concept-cabinet) scopes files.
 * [Spread](../../../ontology/glossary.md#term-spread) composes the Leaves. */
import { action, el } from '../ui.mjs';
import { mountFolioSpread } from './folio-spread.mjs';

const key = 'mutable/folio@1';

/** Lend this instance only the two current publication reads. Grant,
 * Cabinet and live delivery are verified independently of shell visibility. */
export function folioDefinition(borrow, host, transport) {
  return {key,title:'Folio',async start(ctx,input) {
    const files = borrow(ctx);
    const root = files.current?.id;
    function request(op,body,signal) {
      if (!['folio-check','folio-source'].includes(op) || host.authenticate(ctx.grant)?.definition !== key ||
          !root || files.current?.id !== root) throw Error('Choose an active Cabinet first.');
      return transport.call(op,{...body,root},signal ? AbortSignal.any([signal,ctx.signal]) : ctx.signal);
    }
    const win = ctx.window({x:35,y:16,width:Math.max(320,Math.min(innerWidth-85,1300)),
      height:Math.max(320,innerHeight-106),z:0});
    const frame = el('div','folio-app');
    const tools = el('nav','folio-tools');
    const title = el('strong');
    const status = el('div','folio-status');
    status.setAttribute('role','status');
    const stage = el('div','folio-stage');
    const options = el('div','folio-options');
    options.hidden = true;
    const link = action('Link pages',()=>{});
    const edit = action('Edit in Flint',async()=>{
      if (!client?.blockBindingScope || !files.isClient(client)) return;
      await ctx.open({kind:'document',value:{key:client.key}});
    });
    const save = action('Save',()=>ctx.execute('resource.save'));
    const open = action('Open Folio Document',()=>browse(''));
    const intake = action('Import PDF',()=>{});
    intake.disabled = true;
    intake.title = 'Import follows native Open';
    const cancel = action('Cancel',()=>pending?.abort());
    tools.append(open,intake,title,link,edit,save,cancel);
    frame.append(tools,options,stage,status);
    win.body.append(frame);
    const unresolved = new Set(input.routes ?? []);
    let client, closeSpread, stopDirty, pending;
    let saving = false;
    let menuTicket = 0;
    const dirty = ()=>!!client?.lease.dirty;
    function refresh() {
      title.textContent = (client?.name || 'Choose a publication') + (dirty() ? ' *' : '');
      open.disabled = !root || !!pending || saving;
      edit.disabled = !client || !!pending || saving || !ctx.discover().some(app=>app.handles?.includes('document'));
      save.disabled = !dirty() || !!pending || saving;
      cancel.hidden = !pending;
      if (!client) link.disabled = true;
    }
    function closeMenu() {
      menuTicket++;
      options.hidden = true;
      options.replaceChildren();
    }
    async function browse(folder) {
      const ticket = ++menuTicket;
      const entries = await files.list(folder);
      if (ticket !== menuTicket || ctx.signal.aborted) return;
      options.hidden = false;
      options.replaceChildren(action('Cancel',closeMenu));
      if (folder) options.append(action('↑ Parent',()=>browse(folder.split('/').slice(0,-1).join('/'))));
      for (const entry of entries) {
        const path = folder ? folder+'/'+entry.name : entry.name;
        if (entry.kind === 'folder') options.append(action('▸ '+entry.name,()=>browse(path)));
        else if (/\.(ink|json)$/i.test(entry.name))
          options.append(action(entry.name,()=>openPublication(path)));
      }
    }
    function release(retain=false) {
      closeSpread?.();
      stopDirty?.();
      client?.release(retain);
      closeSpread = stopDirty = client = undefined;
    }
    /** Admit an exact native file before showing the new Spread. A failed
     * offer leaves the previous comparison and its dirty guard in place. */
    async function openPublication(path,route) {
      if (pending || saving) return;
      closeMenu();
      if (dirty() && !confirm('Discard unsaved changes if this is the last reader?')) return;
      pending = new AbortController();
      const signal = pending.signal;
      refresh();
      let next;
      try {
        status.textContent = 'Opening…';
        const proof = await request('folio-check',{key:path},signal);
        next = await files.acquire({grant:ctx.grant,request:route ? {route} : {key:path},
          negotiation:signal,present:()=>()=>{}});
        const active = next;
        const {lease} = active;
        const owner = lease.owner;
        if (active.draft || active.key !== path || owner !== proof.owner || active.savedSource?.token !== proof.token)
          throw Error('Publication changed. Check the file and reopen.');
        const ref = id=>({owner,id});
        const tree = {owner,root:lease.root.id,children:id=>lease.targets(ref(id),'content').map(r=>r.id),
          type:id=>lease.type(ref(id)),data:id=>lease.settings(ref(id))};
        const surface = el('div','folio-stage');
        const stop = mountFolioSpread(surface,{tree,lease,text:id=>lease.editor(ref(id)).read(),
          media(asset,scope) {
            const source = active.savedSource;
            if (scope.aborted || !source || !active.blockBindingScope || !files.isClient(active))
              throw Error('Publication closed');
            return request('folio-source',{key:path,owner,token:source.token,asset},scope);
          }},link);
        release();
        client = active;
        next = undefined;
        closeSpread = stop;
        stopDirty = lease.subscribeOwner('dirty',refresh);
        stage.replaceChildren(...surface.childNodes);
        if (route) unresolved.delete(route);
        status.textContent = 'Independent page positions · Edit in Flint to annotate the current publication.';
      } catch(error) {
        next?.release(!!route);
        status.textContent = signal.aborted ? 'Open cancelled' : error.message;
      } finally {
        pending = undefined;
        refresh();
      }
    }
    async function savePublication() {
      if (save.disabled) return;
      saving = true;
      refresh();
      try {
        await files.save(client);
        status.textContent = 'Saved '+client.name;
      } catch(error) { status.textContent = error.message; }
      finally { saving = false; refresh(); }
    }
    ctx.bind({key:'resource.save',gesture:'Mod+s',run:savePublication,available:()=>!save.disabled});
    frame.addEventListener('keydown',event=>{
      if (event.key === 'Escape') { closeMenu(); pending?.abort(); }
    });
    status.textContent = root ? 'Open a Folio publication from this Cabinet.' : 'Choose a Cabinet first.';
    refresh();
    for (const route of [...unresolved]) {
      const record = files.describeDocumentRoutes(ctx.grant).find(item=>item.id===route);
      if (record && !client) await openPublication(record.key,route);
    }
    return {
      routes:()=>[...unresolved,...(client?.route ? [client.route] : [])],
      dirty:()=>!!pending || saving || dirty(),
      closeRevision:()=>JSON.stringify([client?.route,client?.lease.revision,dirty(),saving,!!pending]),
      canClose(closing,reason) {
        if (saving || pending) return false;
        if (reason === 'close' && unresolved.size && !confirm('Forget the unavailable Folio route?')) return false;
        return !client || !files.wouldDiscard(client,closing) || confirm('Discard unsaved changes and close Folio?');
      },
      dispose(reason) { pending?.abort(); release(reason !== 'close'); },
    };
  }};
}
