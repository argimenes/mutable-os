/** CARDex's occurrence-local Entity nexus and nested knowledge selections.
 * The reader returns current qualified identities. Only a separate draft
 * submission carries authorial authority.
 *
 * Glossary
 * [Entity](../../ontology/glossary.md#concept-entity) — exact Cabinet record.
 * [Claim](../../ontology/glossary.md#concept-claim) — independent statement.
 * [Trait](../../ontology/glossary.md#concept-trait) — shared characterisation.
 */
import { action, el, input, latestQuery } from './ui.mjs';

function field(label, control) {
  const container = el('div', 'nexus-field');
  container.append(el('span','',label),control);
  return container;
}
function choices(label, values) {
  const select = el('select');
  select.setAttribute('aria-label',label);
  for (const [value, name] of values) select.add(new Option(name, value));
  return select;
}

/** Own a single modal lifetime, including outstanding read and nested dialogs.
 * Return focus to the invoking control after selection or cancellation. */
function popup(panel, title, lifetime) {
  const opener = panel.ownerDocument.activeElement;
  const dialog = el('dialog','cardex-picker');
  dialog.setAttribute('aria-label',title);
  const scope = new AbortController();
  const signal = AbortSignal.any([lifetime,scope.signal]);
  const body = el('div','picker-content');
  const status = el('p','picker-status');
  status.setAttribute('role','status');
  let guard = () => true;
  const close = () => {
    if (!guard()) return;
    lifetime.removeEventListener('abort',retire);
    scope.abort();
    dialog.close();
    dialog.remove();
    if (opener?.isConnected) opener.focus();
  };
  dialog.append(el('h3','',title),body,status,action('Cancel',close));
  panel.append(dialog);
  dialog.addEventListener('cancel',event => { event.preventDefault(); close(); });
  dialog.addEventListener('keydown',event=>{
    if(event.key==='ArrowDown'&&event.target.matches('input:not([type=radio])')&&!event.defaultPrevented){
      const first=dialog.querySelector('.picker-results button');
      if(first){event.preventDefault();first.focus();}
    }
  });
  function retire(){scope.abort();dialog.remove();}
  lifetime.addEventListener('abort',retire,{once:true});
  dialog.showModal();
  return { body,status,signal,close,dialog,guard(check) { guard = check; } };
}

/** Display a read refusal within its originating popup/section. */
function pageQuery(lifetime, failure) {
  const read=latestQuery(lifetime);
  return (query,show)=>read(async signal=>{
    try{return {page:await query(signal)};}catch(error){return {error};}
  },result=>result.error?failure(result.error):show(result.page));
}

/** Present keyboard-navigable bounded results. Selection returns a value and
 * leaves both the parent criteria and the canonical store intact. */
function presentResults(container, records, label, select) {
  container.replaceChildren();
  const buttons = records.map(record => {
    const wording=label(record);
    const button=action(typeof wording==='string'?wording:'',()=>select(record),'record-row');
    if(Array.isArray(wording)){
      button.append(el('strong','',wording[0]));
      for(const context of wording.slice(1).filter(Boolean))button.append(el('small','',context));
    }
    return button;
  });
  container.append(...buttons);
  if (!buttons.length) container.append(el('p','','No matching records.'));
  container.onkeydown = event => {
    if (!['ArrowDown','ArrowUp'].includes(event.key)) return;
    event.preventDefault();
    const index=buttons.indexOf(container.ownerDocument.activeElement);
    buttons[Math.max(0,Math.min(buttons.length-1,index+(event.key==='ArrowDown'?1:-1)))]?.focus();
  };
  return buttons;
}

function claimLabel(row) {
  const context = row.roles?.map(role => (role.role==='type-of'?'Characteristic':role.role ?? 'Unspecified') + ': ' + role.name +
    (role.status !== 'resolved' ? ' (' + role.status + ')' : '')).join(' · ');
  return [row.name,context,row.moreContext?'More context…':''];
}
function relationLabel(row) {
  return (row.sourceName ?? 'Unavailable Entity') + (row.sourceDeleted?' (retired)':'') + ' → ' +
    row.type + ' → ' + (row.targetName ?? 'Unavailable Entity') + (row.targetDeleted?' (retired)':'') +
    (row.direction?' · '+({out:'Outgoing',in:'Incoming',both:'Both directions'}[row.direction]):'');
}

/** Create contextual picker controls for the currently mounted reader.
 * Entity eligibility is applied by the owner before paging. */
export function createCardexPickers(panel, reader, lifetime) {
  function pickEntity(receive, eligibleKind, parent = lifetime) {
    const view = popup(panel,eligibleKind ? 'Find '+eligibleKind : 'Find Entity',parent);
    const term = input('Find Entity');
    const results = el('div','picker-results'), pager = el('div','pager');
    const read = pageQuery(view.signal,error=>{view.status.textContent=error.message;});
    let offset=0;
    function search() {
      return read(signal => reader.search('entities',{term:term.value,eligibleKind,limit:12,offset,candidateDetails:true},signal),page=>{
        presentResults(results,page.rows,row=>[row.name,[row.type,row.description].filter(Boolean).join(' · '),row.aliases?.[0]],row=>{
          view.close(); receive(row);
        });
        pager.replaceChildren(action('Previous',()=>{offset=Math.max(0,offset-12);search();}),
          el('small','',page.total+' Entities'),action('Next',()=>{if(offset+12<page.total){offset+=12;search();}}));
      }).catch(error=>{if(!view.signal.aborted)view.status.textContent=error.message;});
    }
    term.oninput=()=>{offset=0;search();};
    term.onkeydown=event=>{if(event.key==='ArrowDown'){event.preventDefault();results.querySelector('button')?.focus();}
      else if(event.key==='Enter'){event.preventDefault();search();}};
    view.body.append(field('Find Entity',term),results,pager);
    void search();
    term.focus();
  }

  /** An exact Entity value returns to the invoking criterion. */
  function entityField(label,parent,eligibleKind,initial) {
    let value=initial;
    const select=action(initial?.name??'Choose Entity',()=>pickEntity(row=>{value=row;select.textContent=row.name;},typeof eligibleKind==='function'?eligibleKind():eligibleKind,parent));
    function setValue(record) {
      value=record;
      select.textContent=record?.name??'Choose Entity';
    }
    return { node:field(label,el('span','picker-value')), select, value:()=>value, setValue, clear:()=>setValue(undefined) };
  }
  function appendEntityField(container,label,parent,eligibleKind,initial) {
    const result=entityField(label,parent,eligibleKind,initial);
    result.node.lastChild.append(result.select,action('Clear',result.clear));
    container.append(result.node);
    return result;
  }

  function pickSource(receive,parent) {
    const view=popup(panel,'Recorded documentary source',parent);
    const term=input('Search recorded source'),results=el('div','picker-results'),pager=el('div','pager');
    const read=pageQuery(view.signal,error=>{view.status.textContent=error.message;});
    function search(after) {
      return read(signal=>reader.cardexRead({kind:'sources',term:term.value,after},signal),page=>{
        presentResults(results,page.rows,row=>row.name+' · '+row.status+(row.status==='resolved'?'':' · '+row.id.slice(0,8)),row=>{view.close();receive(row);});
        pager.replaceChildren(action('First page',()=>search()),action('Next',()=>{if(page.next)search(page.next);}));
      }).catch(error=>{if(!view.signal.aborted)view.status.textContent=error.message;});
    }
    view.body.append(term,action('Search',()=>search(),'cardex-primary'),results,pager);
    term.onkeydown=event=>{if(event.key==='Enter'){event.preventDefault();search();}};
    void search();
  }

  /** Retain compound criteria across nested pickers. Search only on explicit
   * demand and keep one settled page/cursor per current predicate. */
  function pickClaims(trait,receive) {
    const view=popup(panel,trait?'Find Traits':'Find Claims',lifetime);
    const criteria=el('section','claim-criteria'), rows=[];
    function add(role='',family='participant') {
      const line=el('div','criterion-row');
      const roleField=input('Role',role==='type-of'?'Characteristic':role);
      const familyField=choices('Role family',[['participant','Participant'],['qualifier','Qualifier']]);
      const suggestions=el('datalist');
      suggestions.id='cardex-roles-'+crypto.randomUUID();
      roleField.setAttribute('list',suggestions.id);
      function showRoleSuggestions() {
        const roles=familyField.value==='participant'?['Subject','AccordingTo','Object']:['Characteristic','At time'];
        suggestions.replaceChildren(...roles.map(role=>new Option(role)));
      }
      familyField.value=family;
      const entity=appendEntityField(line,'Entity',view.signal,()=>familyField.value==='qualifier'&&['type-of','Characteristic'].includes(roleField.value)?'Concept':familyField.value==='qualifier'&&['at-time','At time'].includes(roleField.value)?'Time':undefined);
      const row={roleField,familyField,entity,edited:false};
      function roleChanged(){
        row.edited=true;
        if(familyField.value==='qualifier'&&['Characteristic','type-of','At time','at-time'].includes(roleField.value))entity.clear();
        showRoleSuggestions();
      }
      roleField.oninput=familyField.onchange=roleChanged;
      showRoleSuggestions();
      line.prepend(field('Role',roleField),suggestions,familyField);
      line.append(action('Remove',()=>{rows.splice(rows.indexOf(row),1);line.remove();}));
      rows.push(row);
      criteria.append(line);
    }
    add('Subject');
    if(trait){add('type-of','qualifier');add('AccordingTo');}
    const expression=input('Expression contains'),from=input('From year'),to=input('To year');
    let source;
    const sourceButton=action('Choose recorded source',()=>pickSource(row=>{source=row;sourceButton.textContent=row.name;},view.signal));
    const results=el('div','picker-results'),pager=el('div','pager');
    const read=pageQuery(view.signal,error=>{view.status.textContent=error.message;});
    let settled;
    function execute(browse=false) {
      try {
        const roles=rows.flatMap(row=>{
          const entity=row.entity.value(),wording=row.roleField.value.trim();
          let role=wording;
          if(row.familyField.value==='qualifier'){
            if(wording==='Characteristic')role='type-of';
            if(wording==='At time')role='at-time';
          }
          if (!entity && !row.edited) return [];
          if (!entity || !role) throw Error('Complete or remove each Role–Entity criterion.');
          return [{role,family:row.familyField.value,entity:entity.target}];
        });
        const parseYear=value=>{if(!value.trim())return undefined;if(!/^-?\d+$/.test(value.trim())||!Number.isSafeInteger(Number(value)))throw Error('Enter integer years');return Number(value);};
        const years={from:parseYear(from.value),to:parseYear(to.value)};
        if(!browse&&!roles.length&&!expression.value&&!source&&years.from===undefined&&years.to===undefined)
          throw Error('Supply criteria or choose Browse all.');
        settled={kind:'claims',claimKind:trait?'Trait':undefined,roles,expression:expression.value,years,source:source?.source};
        search();
      } catch(error){view.status.textContent=error.message;}
    }
    function search(after) {
      view.status.textContent='Recorded years compare unqualified structured point or closed-range years only.';
      return read(signal=>reader.cardexRead({...settled,after},signal),page=>{
        presentResults(results,page.rows,claimLabel,row=>{view.close();receive(row);});
        pager.replaceChildren(action('First page',()=>search()),action('Next',()=>{if(page.next)search(page.next);}));
      }).catch(error=>{if(!view.signal.aborted)view.status.textContent=error.message;});
    }
    expression.onkeydown=event=>{if(event.key==='Enter'){event.preventDefault();execute();}};
    const yearsFields=el('div','recorded-year-fields');
    yearsFields.append(field('Recorded years from',from),field('To',to));
    view.body.append(criteria,action('Add criterion',()=>add()),field('Expression',expression),
      yearsFields,field('Documentary source',sourceButton),
      action('Clear source',()=>{source=undefined;sourceButton.textContent='Choose recorded source';}),
      action('Search',()=>execute(),'cardex-primary'),action('Browse all',()=>execute(true)),results,pager);
  }

  function pickRelationships(anchor,receive) {
    const view=popup(panel,'Find Relationships',lifetime);
    const source=appendEntityField(view.body,'Source',view.signal);
    const type=input('Relationship type');
    const target=appendEntityField(view.body,'Target',view.signal);
    const direction=choices('Relative direction',[['any','Any relation'],['out','Outgoing'],['in','Incoming'],['both','Either direction']]);
    const results=el('div','picker-results'),pager=el('div','pager'),read=pageQuery(view.signal,error=>{view.status.textContent=error.message;});
    let settled;
    function search(after) {
      return read(signal=>reader.cardexRead({...settled,after},signal),page=>{
        presentResults(results,page.rows,relationLabel,row=>{view.close();receive(row);});
        pager.replaceChildren(action('First page',()=>search()),action('Next',()=>{if(page.next)search(page.next);}));
      }).catch(error=>{if(!view.signal.aborted)view.status.textContent=error.message;});
    }
    view.body.append(field('Type contains',type),field('Direction relative to '+anchor.name,direction),
      action('Search',()=>{settled={kind:'relationships',source:source.value()?.target,target:target.value()?.target,type:type.value,
        direction:direction.value,relativeTo:anchor.target};search();},'cardex-primary'),results,pager);
  }
  return {pickEntity,pickClaims,pickRelationships,appendEntityField};
}

/** Render the one qualified record as a single focusable destination. Tags
 * express only actual projected roles matching the selected Entity, or actual
 * binary direction. No extra record inspection is needed for this display. */
function connectedRecordRow(row, entity, family, open) {
  const relation = family === 'relationships';
  const button = action('', () => open(relation ? 'relationships' : 'claims', row.target), 'record-row cardex-knowledge-row');
  button.dataset.cardexFocus = family + ':' + row.id;
  const text = el('span', 'cardex-knowledge-text');
  let primary, secondary;
  const tags = el('span', 'cardex-role-tags');
  if (relation) {
    const source = (row.sourceName ?? 'Unavailable Entity') + (row.sourceDeleted ? ' (retired)' : '');
    const target = (row.targetName ?? 'Unavailable Entity') + (row.targetDeleted ? ' (retired)' : '');
    primary = source + ' → ' + row.type + ' → ' + target;
    secondary = 'Source: ' + source + ' · Target: ' + target;
    const direction = { in: 'Incoming', out: 'Outgoing', both: 'Both' }[row.direction];
    if (direction) tags.append(el('span', 'cardex-role-tag', direction));
  } else {
    const roles = row.roles ?? [];
    const roleLabel = role => role.role === 'type-of' ? 'Characteristic' : role.role === 'at-time' ? 'At time' : role.role ?? 'Unspecified role';
    const subject = roles.find(role => role.family === 'participant' && role.role === 'Subject');
    const characteristic = roles.find(role => role.family === 'qualifier' && role.role === 'type-of');
    // The qualified projection uses the kind as fallback when no expression
    // exists. Retain the supplied name and use actual roles to enrich that label.
    primary = row.name;
    if (family === 'traits' && row.name === row.type && subject && characteristic) {
      primary = row.name + ' · ' + subject.name + ' · ' + characteristic.name;
    }
    secondary = roles.map(role => roleLabel(role) + ': ' + role.name +
      (role.status !== 'resolved' ? ' (' + role.status + ')' : '')).join(' · ');
    const actual = new Set();
    for (const role of roles) {
      if (role.target?.id === entity.target.id && role.target.cabinet === entity.target.cabinet &&
          role.target.namespace === entity.target.namespace && role.target.family === entity.target.family) actual.add(roleLabel(role));
    }
    for (const role of actual) tags.append(el('span', 'cardex-role-tag', role));
  }
  text.append(el('strong', '', primary));
  if (secondary) text.append(el('small', '', secondary));
  if (row.moreContext) text.append(el('small', '', 'More context available'));
  button.append(text, tags);
  return button;
}

/** Mount the three owner-backed independent inverse pages of the selected
 * Entity. Only one bounded page per section is resident. Its current cursor
 * and selection focus can survive visiting an exact record or draft. */
export function mountEntityNexus(container, { reader, entity, lifetime, open, newClaim, connectClaim,
  newRelation, connectRelation, pages = {} }) {
  const scope = new AbortController();
  const signal = AbortSignal.any([lifetime, scope.signal]);
  const refreshers = new Map();
  const initialReads = [];
  for (const [family, title] of [['traits', 'Traits'], ['relationships', 'Relations'], ['claims', 'Claims']]) {
    const section = el('section', 'nexus-section'), header = el('div', 'nexus-heading'), results = el('div', 'nexus-results');
    section.setAttribute('aria-label', title);
    const relation = family === 'relationships';
    header.append(el('h4', '', title));
    if (!entity.deleted && (relation ? newRelation : newClaim)) {
      const create = action('New ' + (relation ? 'Relation' : family === 'traits' ? 'Trait' : 'Claim'),
        () => relation ? newRelation() : newClaim(family === 'traits'), 'cardex-secondary');
      const connect = action(relation ? 'Find relation' : 'Connect existing',
        () => relation ? connectRelation() : connectClaim(family === 'traits'), 'cardex-primary');
      create.dataset.cardexFocus = 'new:' + family;
      connect.dataset.cardexFocus = 'connect:' + family;
      header.append(create, connect);
    }
    section.append(header, results);
    container.append(section);
    const showFailure = error => {
      results.replaceChildren(el('p', '', 'Unavailable · ' + error.message),
        action('First page', () => refresh()));
    };
    const read = pageQuery(signal, showFailure);
    function refresh(after) {
      results.replaceChildren(el('p', '', 'Loading…'));
      return read(interest => reader.cardexRead({ kind: 'connected', entity: entity.target, family, after }, interest), page => {
        pages[family] = after;
        results.replaceChildren();
        const buttons = page.rows.map(row => connectedRecordRow(row, entity, family, open));
        results.append(...buttons);
        if (!buttons.length) results.append(el('p', '', 'No connected ' + title));
        results.onkeydown = event => {
          if (!['ArrowDown', 'ArrowUp'].includes(event.key)) return;
          event.preventDefault();
          const index = buttons.indexOf(results.ownerDocument.activeElement);
          const next = Math.max(0, Math.min(buttons.length - 1, index + (event.key === 'ArrowDown' ? 1 : -1)));
          buttons[next]?.focus();
        };
        if (page.next) results.append(action('More ' + title, () => refresh(page.next)));
        if (after) results.append(action('First page', () => refresh()));
      });
    }
    refreshers.set(family, () => refresh(pages[family]));
    initialReads.push(refresh(pages[family]));
  }
  return { ready: Promise.all(initialReads), close: () => scope.abort(),
    refresh(family) {
      if (family === 'claims') { refreshers.get('traits')(); refreshers.get('claims')(); }
      else refreshers.get(family)?.();
    },
  };
}

/** Open a single explicit binary Relationship draft. Preserve original request
 * and participation on uncertain response so retry cannot create a second edge. */
export function mountRelationshipDraft(panel,{reader,writer,entity,record,type,pickers,lifetime,recovery,finished}) {
  const view=popup(panel,record?'Edit Relationship':'New Relationship',lifetime);
  const prior=record?.endpoints;
  const source=pickers.appendEntityField(view.body,'Source',view.signal,undefined,prior?.[0]??entity);
  const target=pickers.appendEntityField(view.body,'Target',view.signal,undefined,prior?.[1]);
  const typeField=input('Relationship type',record?.type??type??'');
  if(record)view.body.append(el('p','','Original: '+prior[0].name+' → '+record.type+' → '+prior[1].name));
  view.body.append(field('Type',typeField));
  let busy=false,pending,cabinet;
  const direction=action('Swap source and target',()=>{
    const previousSource=source.value();
    source.setValue(target.value());
    target.setValue(previousSource);
  });
  const save=action(record?'Save':'Create',async()=>{
    if(busy||!cabinet)return;
    const retry=!!pending;
    busy=true;save.disabled=true;
    try{
      if(!pending){
        const endpoints=[source.value()?.target,target.value()?.target];
        if(!endpoints.every(Boolean)||!typeField.value.trim())throw Error('Choose both endpoints and a type.');
        pending={change:{cabinet,id:record?.id??crypto.randomUUID(),operationId:crypto.randomUUID(),expected:record?.revision??null,
          source:endpoints[0],target:endpoints[1],type:typeField.value.trim()},origin:writer.captureOrigin()};
        recovery.set(cabinet,pending);
      }
      await writer.write(pending.change,pending.origin);
      recovery.delete(cabinet);pending=undefined;busy=false;view.close();finished();
    }catch(error){
      if(!retry&&error.code!=='uncertain'){recovery.delete(cabinet);pending=undefined;}
      view.status.textContent=pending?'Outcome unconfirmed. Retry the original operation.':error.message;
    }finally{busy=false;save.disabled=false;save.textContent=pending?'Retry unchanged Relationship':record?'Save':'Create';}
  });
  save.classList.add('cardex-primary');
  const abandon=action('Abandon retry',()=>{if(!busy&&pending&&confirm('The submitted Relationship may already have committed. Abandon recovery?')){
    recovery.delete(cabinet);pending=undefined;view.close();}});
  view.guard(()=>!busy&&!pending);
  view.body.append(direction,save,abandon);
  save.disabled=true;
  writer.identify().then(id=>{if(view.signal.aborted)return;cabinet=id;pending=recovery.get(id);save.disabled=false;
    if(pending){save.textContent='Retry unchanged Relationship';view.status.textContent='Recover the original operation before authoring another Relationship.';}
  }).catch(error=>{view.status.textContent=error.message;});
}
