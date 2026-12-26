/** Reveal authored assertions in the spatial inspector on explicit demand.
 * Glossary. A [Property](../../../ontology/glossary.md#term-property) counts
 * once in the chosen live or saved interval, irrespective of Segment count. */
import { el } from '../ui.mjs';
import { judgements } from '../../media/entity-qualification.mjs';
import { entityReferenceKey } from '../../media/knowledge-reference.mjs';

/** Mount one disclosure. Every new filter, scope, passage or closed
 * disclosure cancels earlier evidence and pending nomination consent.
 * The private editor adapter keeps all native commands. */
export function mountReferenceInspector(container,source,access,session) {
  const disclosure = el('details','scry-references');
  const summary = el('summary','','Inspect references');
  const filter = el('select'), origin = el('select'), target = el('input');
  const rows = el('div'), coverage = el('p','scry-coverage');
  coverage.setAttribute('role','status');
  filter.setAttribute('aria-label','Reference status');
  origin.setAttribute('aria-label','Reference source');
  for (const [label,key] of [['All references','all'],['Nominated','NOMINATED'],['Undecided','UNDECIDED']])
    filter.add(new Option(label,key));
  origin.add(new Option('Opened passage','live'));
  origin.add(new Option('Same whole extent','whole'));
  origin.add(new Option('Opened Document','document'));
  origin.add(new Option('Saved passage','saved'));
  target.type = 'checkbox';
  const selected = el('label');
  selected.append(target,' Selected Entity only');
  const assessment = el('select');
  assessment.setAttribute('aria-label','Filter certainty');
  assessment.add(new Option('All assessments','all'));
  for (const word of ['Unassessed',...judgements]) assessment.add(new Option(word,word));
  const apply = el('button');
  apply.type = 'button';
  apply.hidden = true;
  disclosure.append(summary,origin,filter,assessment,selected,coverage,apply,rows);
  container.append(disclosure);
  // A read and each row's controls belong to exactly one rendered observation.
  let demand, snapshot;
  const refresh = ()=>void reveal().catch(error=>{
    if (!access.signal.aborted && error.name!=='AbortError') coverage.textContent = error.message;
  });
  for (const control of [filter,origin,target,assessment])
    control.addEventListener('change',refresh,{signal:access.signal});
  disclosure.addEventListener('toggle',refresh,{signal:access.signal});

  /** Resolve display names as optional evidence. A missing Entity cannot
   * disable judgement changes or removal. Never match by display name. */
  async function reveal() {
    demand?.abort();
    apply.hidden = true;
    apply.onclick = null;
    rows.replaceChildren();
    if (!disclosure.open || access.signal.aborted) { snapshot = undefined; return; }
    demand = new AbortController();
    const signal = AbortSignal.any([access.signal,demand.signal]);
    const {cabinet,chosen,passage,gesture} = snapshot = session();
    const saved = origin.value==='saved';
    const current = ()=>!signal.aborted && disclosure.open && session().passage===passage &&
      session().gesture===gesture && !session().busy;
    target.disabled = !chosen;
    if (!chosen) target.checked = false;
    coverage.textContent = 'Reading passage…';
    let all;
    try {
      all = saved ? await source.references.saved(cabinet,signal) :
        origin.value==='document' ? source.references.document(cabinet) : source.references.live(cabinet);
      if (origin.value==='whole') all = all.filter(row=>row.whole);
    } catch (error) {
      if (!signal.aborted) coverage.textContent = error.message;
      return;
    }
    signal.throwIfAborted();
    const shown = all.filter(row=>(filter.value==='all' || row.nomination===filter.value) &&
      (assessment.value==='all' || (row.certainty ?? 'Unassessed')===assessment.value) &&
      (!target.checked || entityReferenceKey(row.target)===entityReferenceKey(chosen)));
    coverage.textContent = (saved?'Saved':'Live')+' · '+shown.length+' of '+all.length+
      (origin.value==='document'?' Document Properties · ':origin.value==='whole'?' whole Properties · ':' intersecting Properties · ')+all.filter(row=>row.nomination==='INVALID').length+' invalid';
    let pending = false;
    const elected = new Map();
    let election = new AbortController();
    function renew() {
      election.abort();
      election = new AbortController();
      apply.hidden = elected.size===0;
      apply.disabled = false;
      apply.textContent = 'Apply decisions ('+elected.size+')';
    }
    apply.onclick = async ()=>{
      if (!current() || !elected.size || apply.disabled || pending) return;
      const interest = AbortSignal.any([signal,election.signal]);
      apply.disabled = true;
      pending = true;
      try {
        await source.references.decideMany([...elected.values()],{signal:interest,current,knowledge:access.knowledge});
        if (!signal.aborted) access.dismiss(true);
      } catch (error) {
        if (!interest.aborted) {
          coverage.textContent = error.code==='uncertain' ? 'Inspect the Document before retrying.' : error.message;
          apply.disabled = error.code==='uncertain';
        }
      } finally { pending = false; }
    };
    const labels = new Map();
    for (const row of shown) {
      const group = el('fieldset');
      group.dataset.property = row.authored ?? String(row.id);
      group.dataset.target = row.target?.id ?? '';
      const title = el('legend','','Entity '+(row.target?.id ?? 'unavailable'));
      const key = entityReferenceKey(row.target);
      if (key && row.target.cabinet===cabinet) {
        const item = labels.get(key) ?? {target:row.target,nodes:[]};
        item.nodes.push(title);
        labels.set(key,item);
      }
      if (row.target && row.target.cabinet!==cabinet)
        title.textContent += ' · Cabinet '+row.target.cabinet;
      const relation = saved?'Saved intersection':row.whole?'Same extent':
        origin.value==='document'?'Document':'Intersects';
      group.append(title,el('small','',relation+' · '+group.dataset.property),
        el('p','',row.nomination+' · '+(row.certainty ?? 'unassessed')));
      rows.append(group);
      // Each part keeps its own address and complete evidence. Long
      // excerpts disclose on demand without another editor or Graph read.
      for (const part of row.locations??[]) {
        const label=el('small','',part.address);
        if (!part.wording) label.append(part.point?' · No text at point':' · Wording unavailable');
        group.append(label);
        if (!part.wording) continue;
        const quote=el('q','',part.wording);
        quote.style.whiteSpace='pre-wrap';
        if (part.wording.length<=120) group.append(quote);
        else {
          const full=el('details');
          full.append(el('summary','',part.wording.slice(0,120).replace(/[\uD800-\uDBFF]$/,'')+'… Show full text'),quote);
          group.append(full);
        }
      }
      if (row.readable===false) continue;
      if (saved || !source.canEdit()) continue;
      const decision = el('select');
      decision.setAttribute('aria-label','Set decision');
      decision.add(new Option('Exclude from set',''));
      if (row.nomination!=='INVALID') {
        if (row.nomination==='NOMINATED') decision.add(new Option('Return to undecided','UNDECIDED'));
        else if (row.target && row.target.cabinet===cabinet) decision.add(new Option('Nominate','NOMINATED'));
        for (const word of judgements)
          if (word!==row.certainty) decision.add(new Option('Certainty · '+word,word));
        if (row.certainty) decision.add(new Option('Clear assessment','clear'));
      }
      decision.add(new Option('Reject','reject'));
      decision.onchange = ()=>{
        if (signal.aborted) return;
        if (decision.value) elected.set(row,{row,action:decision.value});
        else elected.delete(row);
        renew();
      };
      group.append(decision);
      function add(label,decision) {
        const control = el('button','',label);
        control.type = 'button';
        control.onclick = async ()=>{
          if (!current() || pending) return;
          pending = true;
          try {
            const result = await source.references.decide(row,decision(),{signal,current,knowledge:access.knowledge});
            if (!result.changed) throw Error('No judgement changed.');
            if (!signal.aborted) access.dismiss(true);
          } catch (error) {
            if (!signal.aborted) coverage.textContent = error.message;
          } finally { pending = false; }
        };
        group.append(control);
      }
      if (row.nomination!=='INVALID') {
        if (row.nomination==='NOMINATED') add('Return to undecided',()=> 'UNDECIDED');
        else if (row.target && row.target.cabinet===cabinet) add('Nominate',()=> 'NOMINATED');
        else group.append(el('small','','Nomination needs a current local Entity.'));
        const certainty = el('select');
        certainty.setAttribute('aria-label','Certainty');
        certainty.add(new Option('Unassessed','clear'));
        for (const word of judgements) certainty.add(new Option(word,word));
        certainty.value = row.certainty ?? 'clear';
        group.append(certainty);
        add('Apply certainty',()=>certainty.value);
      }
      add('Reject',()=> 'reject');
    }
    const entries = [...labels.values()];
    // A local presentation batch of 32 limits outstanding names per call.
    // This is a scheduling choice, not a calibrated provider limit.
    for (let i=0;i<entries.length;i+=32) {
      const page = entries.slice(i,i+32);
      const results = await access.knowledge.resolveReferences?.(page.map(item=>item.target),signal,
        {evidence:'observed'}).catch(()=>[]);
      signal.throwIfAborted();
      for (const {record} of results ?? []) {
        const item = labels.get(entityReferenceKey(record?.target));
        if (item) for (const title of item.nodes) title.textContent = record.name+' · '+item.target.id;
      }
    }
  }
  return ()=>{
    const state = session();
    if (!disclosure.open || !snapshot) return;
    // Query edits invalidate consent without rereading every intersection
    // or requesting names per keystroke. A new reveal is always explicit.
    if (snapshot.electionBasis!==state.electionBasis || snapshot.gesture!==state.gesture || snapshot.passage!==state.passage) {
      demand?.abort();
      disclosure.open = false;
      rows.replaceChildren();
    } else if (snapshot.cabinet!==state.cabinet) refresh();
  };
}
