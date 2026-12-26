/** The Folio Application owns one current comparison per Window, one
 * Document client and its scoped media requests. Direct Link and replay use this
 * editor. Edit in Flint opens the saved image independently. A route never grants a PDF path.
 * Glossary. [Lease](../../../ontology/glossary.md#term-lease) is revocable.
 * [Cabinet](../../../ontology/glossary.md#concept-cabinet) scopes files.
 * [Spread](../../../ontology/glossary.md#term-spread) composes the Leaves. */
import { spatialPublisher } from './folio-scry.mjs';
import { action, el } from '../ui.mjs';
import { wireTree } from '../../extensions/folio-profile.mjs';
import { mountFolioSpread } from './folio-spread.mjs';

const key = 'mutable/folio@1';

/** Lend this instance only the approved publication operations. Grant,
 * Cabinet and live delivery are verified independently of shell visibility. */
export function folioDefinition(borrow, host, transport, reader) {
  return {key,title:'Folio',async start(ctx,input) {
    const files = borrow(ctx);
    const root = files.current?.id;
    function request(op,body,signal) {
      if (!['folio-check','folio-source','folio-import','folio-preview','folio-cancel','folio-publish'].includes(op) || host.authenticate(ctx.grant)?.definition !== key ||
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
      if (!client?.blockBindingScope || !files.isClient(client) || files.current?.id !== root) {
        status.textContent = 'Reopen this publication in its Cabinet first.';
        return;
      }
      try { await ctx.open({kind:'document',value:{key:client.key}}); }
      catch(error) { status.textContent = 'Flint could not open this Document. '+error.message; }
    });
    const save = action('Save',()=>ctx.execute('resource.save'));
    const open = action('Open Folio Document',()=>browse(''));
    const intake = action('Import PDF',choosePdf);
    const discard = action('Discard',discardCandidate);
    const cancel = action('Cancel',()=>pending?.abort());
    tools.append(open,intake,title,link,edit,save,discard,cancel);
    frame.append(tools,options,stage,status);
    win.body.append(frame);
    const unresolved = new Set(input.routes ?? []);
    // Exactly one installed reader or unsaved ticket. The old reader stays
    // until its replacement is admitted. Each owns its own subscriptions.
    let client, closeSpread, stopDirty, candidate;
    // A negotiation can be cancelled. An admitted write must settle first.
    let pending;
    let saving = false;
    // Generation of this Window's picker. Closing invalidates late replies.
    let menuTicket = 0;
    let invoker;
    const dirty = ()=>!!candidate || !!client?.lease.dirty;
    function refresh() {
      title.textContent = (candidate?.name || client?.name || 'Choose a publication') + (dirty() ? ' *' : '');
      open.disabled = intake.disabled = !root || !!pending || saving || !!candidate;
      discard.hidden = !candidate || saving;
      save.textContent = candidate?.verifying ? 'Verify Save' : 'Save';
      edit.disabled = !client || !!pending || saving || !ctx.discover().some(app=>app.handles?.includes('document'));
      save.disabled = !dirty() || !!pending || saving;
      cancel.hidden = !pending;
      if (!client && !candidate) link.disabled = true;
    }
    /** Ignore an obsolete picker result, including native dialog cancellation.
     * Return focus to the initiating button when no replacement was chosen. */
    async function menuResult(ticket,operation) {
      try {
        const result = await operation();
        if (ticket === menuTicket && !ctx.signal.aborted) return result;
      } catch(error) {
        if (ticket === menuTicket && !ctx.signal.aborted) {
          closeMenu();
          status.textContent = error.message;
        }
      }
    }
    function closeMenu() {
      menuTicket++;
      options.hidden = true;
      options.replaceChildren();
      invoker?.focus();
      invoker = undefined;
    }
    async function browse(folder) {
      const ticket = ++menuTicket;
      invoker = open;
      const entries = await menuResult(ticket,()=>files.list(folder));
      if (!entries) return;
      options.hidden = false;
      options.replaceChildren(action('Cancel',closeMenu));
      if (folder) options.append(action('↑ Parent',()=>browse(folder.split('/').slice(0,-1).join('/'))));
      for (const entry of entries) {
        const path = folder ? folder+'/'+entry.name : entry.name;
        if (entry.kind === 'folder') options.append(action('▸ '+entry.name,()=>browse(path)));
        else if (/\.(ink|json)$/i.test(entry.name))
          options.append(action(entry.name,()=>openPublication(path)));
      }
      options.firstElementChild.focus();
    }
    /** Only explicit user choices yield a PDF grant. The import host
     * accepts one ticket at a time and owns the file bytes until release. */
    async function choosePdf() {
      const ticket = ++menuTicket;
      invoker = intake;
      const choices = await menuResult(ticket,()=>files.transport.call('choices'));
      if (!choices) return;
      options.hidden = false;
      options.replaceChildren(action('Cancel',closeMenu));
      for (const choice of choices) if (choice.kind === 'external' && /\.pdf$/i.test(choice.name))
        options.append(action(choice.name,()=>importPdf(choice.id,choice.name)));
      options.append(action('Choose local PDF…',async()=>{
        const choice = await menuResult(ticket,()=>files.transport.call('pick',{kind:'external'}));
        if (choice) await importPdf(choice,'Publication.pdf');
      }));
      options.firstElementChild.focus();
    }
    async function revoke(ticket) {
      try { await request('folio-cancel',{ticket}); }
      catch(error) {
        if (!ctx.signal.aborted && !/expired/.test(error.message)) status.textContent = error.message;
      }
    }

    /** Preserve the current reader until the isolated candidate has passed
     * native admission. No resource route or file is created by preview. */
    async function importPdf(choice,name) {
      if (pending || saving || candidate) return;
      closeMenu();
      const ticket = crypto.randomUUID();
      pending = new AbortController();
      const signal = pending.signal;
      signal.addEventListener('abort',()=>void revoke(ticket),{once:true});
      refresh();
      status.textContent = 'Preparing PDF…';
      try {
        const {file,warnings} = await request('folio-import',{choice,ticket},signal);
        signal.throwIfAborted();
        if (dirty() && !confirm('Discard unsaved changes if this is the last reader?')) {
          await revoke(ticket);
          status.textContent = 'Import cancelled.';
          return;
        }
        const tree = wireTree(file);
        const surface = el('div');
        // Index only the selected unsaved preview's native style segments.
        const styles = new Map();
        for (const property of file.standoff) for (const {block,anchor} of property.segments) {
          if (!styles.has(block)) styles.set(block,[]);
          styles.get(block).push({type:property.type,...anchor});
        }
        const stop = mountFolioSpread(surface,{tree,styles,text:id=>tree.data(id).text,
          media:(asset,scope)=>request('folio-preview',{ticket,asset},scope)},link);
        release();
        candidate = {ticket,name:name.replace(/\.pdf$/i,'')+'.ink',owner:file.owner};
        closeSpread = stop;
        stage.replaceChildren(...surface.childNodes);
        stage.querySelector('[aria-label="Reconstruction page"]').focus({preventScroll:true});
        status.textContent = 'Unsaved preview · '+warnings.join(' ');
      } catch(error) {
        await revoke(ticket);
        status.textContent = signal.aborted ? 'Import cancelled.' : error.message;
      } finally {
        pending = undefined;
        refresh();
      }
    }

    /** Keep the same destination on uncertain delivery. A successful
     * install retires the preview even if subsequent Open fails. */
    async function publishCandidate() {
      const preview = candidate;
      const path = preview.verifying ?? prompt('Save Folio Document as',preview.name)?.trim();
      if (!path) return;
      saving = true;
      refresh();
      closeMenu();
      try {
        const receipt = await request('folio-publish',{ticket:preview.ticket,key:path});
        if (receipt?.key !== path || !receipt.token)
          throw Object.assign(Error('Incomplete receipt. Verify Save.'),{code:'uncertain'});
        release();
        candidate = undefined;
        await revoke(preview.ticket);
        saving = false;
        await openPublication(receipt.key,undefined,preview.owner);
        if (!client) status.textContent = 'Saved. Reopen failed. '+status.textContent;
        else if (receipt.index !== 'complete') status.textContent += ' Saved. Index coverage pending or unconfirmed.';
      } catch(error) {
        preview.verifying = error.code === 'uncertain' ? path : undefined;
        status.textContent = error.message;
      } finally { saving = false; refresh(); }
    }
    async function discardCandidate() {
      if (!candidate || saving || !confirm('Discard this unsaved preview?')) return;
      const ticket = candidate.ticket;
      release();
      candidate = undefined;
      await revoke(ticket);
      status.textContent = 'Preview discarded.';
      refresh();
    }

    function release(retain=false) {
      if (client && !ctx.signal.aborted) ctx.publish(undefined);
      closeSpread?.();
      stopDirty?.();
      client?.release(retain);
      closeSpread = stopDirty = client = undefined;
    }
    /** Admit an exact native file before showing the new Spread. A failed
     * offer leaves the previous comparison and its dirty guard in place. */
    async function openPublication(path,route,expectedOwner) {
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
        if (expectedOwner && proof.owner !== expectedOwner) throw Error('Published identity changed.');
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
        // Bind only after the stored proof, and withdraw the previous
        // publication before admitting any borrower of this generation.
        const current = ()=>client===active && files.isClient(active) && files.current?.id===root &&
          host.authenticate(ctx.grant)?.definition===key && !lease.closed;
        // The existing annotated reader serves exactly the selected interval
        // at this client's acknowledged generation. Never infer correspondence
        // across dirty text, a new activation or a later Save.
        async function readSaved(block,{start,end},lifetime) {
          const token = active.savedSource?.token;
          if (!current() || lease.dirty || !token) throw Error('Save first to inspect this saved interval.');
          // This closed read stays inside the authenticated Folio definition.
          // No participant receives a transport or arbitrary owner lookup.
          const result = await transport.call('saved-block',{
            root,ref:ref(block),expectedToken:token,annotated:true,interval:{start,end},
          },AbortSignal.any([lifetime,ctx.signal]));
          lifetime.throwIfAborted();
          if (!current() || lease.dirty || active.savedSource?.token!==token ||
              result.edition?.status!=='current' || result.edition.token!==token)
            throw Error('Saved coverage unavailable or pending. Retry after publication.');
          return result.block;
        }
        const spatial = spatialPublisher(ctx,active,files.media.registry,current,
          message=>{status.textContent=message;},readSaved);
        const stop = mountFolioSpread(surface,{tree,lease,spatial,current,
          registry:files.media.registry,reader:signal=>reader(ctx,signal),text:id=>lease.editor(ref(id)).read(),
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
        spatial.publish();
        stopDirty = lease.subscribeOwner('dirty',refresh);
        stage.replaceChildren(...surface.childNodes);
        stage.querySelector('[aria-label="Reconstruction page"]').focus({preventScroll:true});
        if (route) unresolved.delete(route);
        status.textContent = 'Select a passage for Scry · Edit in Flint opens the saved Document.';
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
      if (candidate) return publishCandidate();
      saving = true;
      refresh();
      try {
        await files.save(client);
        status.textContent = 'Saved '+client.name+'. Index coverage is separate.';
      } catch(error) { status.textContent = error.message; }
      finally { saving = false; refresh(); }
    }
    ctx.bind({key:'resource.save',gesture:'Mod+s',run:savePublication,available:()=>!save.disabled});
    frame.addEventListener('keydown',event=>{
      if (event.key === 'Escape') { closeMenu(); pending?.abort(); }
    });
    status.textContent = root ? 'Open a Folio publication from this Cabinet.' : 'Choose a Cabinet first.';
    refresh();
    open.focus();
    for (const route of [...unresolved]) {
      const record = files.describeDocumentRoutes(ctx.grant).find(item=>item.id===route);
      if (!record) status.textContent = 'Stored Folio route unavailable. Open the publication again.';
      if (record && !client) await openPublication(record.key,route);
    }
    return {
      routes:()=>[...unresolved,...(client?.route ? [client.route] : [])],
      dirty:()=>!!pending || saving || dirty(),
      closeRevision:()=>JSON.stringify([client?.route,client?.lease.revision,dirty(),saving,!!pending]),
      canClose(closing,reason) {
        if (saving || pending) return false;
        if (candidate && !confirm('Discard this unsaved Folio preview?')) return false;
        if (reason === 'close' && unresolved.size && !confirm('Forget the unavailable Folio route?')) return false;
        return !client || !files.wouldDiscard(client,closing) || confirm('Discard unsaved changes and close Folio?');
      },
      dispose(reason) {
        pending?.abort();
        if (candidate) void transport.call('folio-cancel',{root,ticket:candidate.ticket}).catch(()=>{});
        release(reason !== 'close');
      },
    };
  }};
}
