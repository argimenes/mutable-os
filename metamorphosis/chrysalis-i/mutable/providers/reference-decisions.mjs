/** Lend single-Property decisions from a current Folio editor. The caller
 * owns the inspector lifetime. No inquiry or candidate set becomes state
 * in the Document. Glossary. [Segment](../../../ontology/glossary.md#term-segment)
 * spans scalar gaps from its own Block start, exclusive end. */
import { entityTypes } from '../../extensions/edition-mentions.mjs';
import { readQualification, reviseQualification } from '../../media/entity-qualification.mjs';
import { qualifyEntityReference } from '../../media/knowledge-reference.mjs';
import { resolveAuthoringEntity } from '../semantic-authoring.mjs';
import { requireCurrentPassage } from './folio-link.mjs';

// Keep the owner, original metadata and exact proof behind the opaque
// observed row. A copied or saved row cannot present live evidence.
const observations = new WeakMap();

/** Compare multisets without modifying reading order or dropping repeats. */
export function sameExtent(left,right) {
  function placements(parts) {
    return parts.map(({block,anchor:a})=>JSON.stringify(a.kind==='point'
      ? [block,a.kind,a.at,a.affinity] : [block,a.kind,a.start,a.end])).sort();
  }
  return left.length===right.length && JSON.stringify(placements(left))===JSON.stringify(placements(right));
}

/** Detach one exact judgement witness. Identity additionally includes
 * individual Segment handles and wording, even outside the visible frame. */
export function observeReference(capture,id,cabinet) {
  requireCurrentPassage(capture);
  const {lease,block,passage} = capture;
  const property = lease.semantics.property(id);
  if (!property || property.id!==id || !entityTypes.includes(property.type))
    throw Error('The selected Property changed.');
  // Lend the same strings used for proof to the live inspector. A failed
  // read can be disclosed but never establishes exact consent.
  const locations=[];
  let readable=true;
  const parts = property.segments.map(({id,block,anchor})=>{
    let wording;
    if (anchor.kind==='range') {
      try { wording=lease.editor({owner:lease.owner,id:block}).readRange(anchor.start,anchor.end); }
      catch { readable=false; }
      if (!wording) readable=false;
    }
    const address=block+' · Segment '+id+' '+(anchor.kind==='range'?'['+anchor.start+', '+anchor.end+')':'point '+anchor.at);
    locations.push({block,address,wording,start:anchor.start??anchor.at,point:anchor.kind==='point'});
    return JSON.stringify([id,block,anchor,wording]);
  }).sort();
  const authored = lease.semantics.authoredId(id);
  const {value,meta,type,owner} = property;
  const witness = JSON.stringify([lease.owner,lease.epoch,lease.revision,block,passage,authored,id,type,owner,value,meta,parts]);
  const whole = sameExtent(property.segments,[{block,anchor:{kind:'range',start:passage.start,end:passage.end}}]);
  const qualified = qualifyEntityReference(value,cabinet);
  if (locations.length>1) {
    const order=locations.some(part=>part.block!==locations[0].block)?capture.readingOrder?.():undefined;
    locations.sort((a,b)=>((order?.get(a.block)??Infinity)-(order?.get(b.block)??Infinity)) ||
      (a.block===b.block?a.start-b.start:a.block.localeCompare(b.block)));
  }
  requireCurrentPassage(capture);
  const row = Object.freeze({id,authored,cabinet,whole,locations,readable,target:qualified && Object.freeze({...qualified}),
    ...readQualification(property)});
  observations.set(row,{capture,witness,meta});
  return row;
}

/** Recheck the full native witness independently of target availability. */
function requireObservation(capture,row,{signal,current}) {
  signal.throwIfAborted();
  const proof = observations.get(row);
  if (!row.readable || !current() || proof?.capture!==capture || !capture.canEdit() ||
      observations.get(observeReference(capture,row.id,row.cabinet)).witness!==proof.witness)
    throw Error('The selected assertion or permission changed. Inspect again.');
  return proof;
}

/** Prepare one detached decision. Only new nomination needs current
 * Knowledge. Missing Entities cannot veto removal or a certainty edit. */
async function prepareDecision(capture,row,action,access) {
  const proof = requireObservation(capture,row,access);
  const property = row.id;
  if (action==='reject') return {kind:'remove',property};
  const changingUse = ['NOMINATED','UNDECIDED'].includes(action);
  const nomination = changingUse ? action : row.nomination;
  const certainty = changingUse ? row.certainty : action==='clear' ? undefined : action;
  const meta = reviseQualification(proof.meta,nomination,certainty);
  if (nomination==='NOMINATED' && row.nomination==='UNDECIDED') {
    const {target,cabinet} = row;
    if (!target || !cabinet || target.cabinet!==cabinet) throw Error('Current Cabinet target unavailable.');
    await resolveAuthoringEntity(access.knowledge,{target,cabinet,id:target.id},access.signal);
  }
  return {kind:'metadata',property,meta};
}

/** Preserve the existing one-Property command and history behaviour. */
export async function decideReference(capture,row,action,access) {
  const decision = await prepareDecision(capture,row,action,access);
  requireObservation(capture,row,access);
  const command = decision.kind==='remove' ? {kind:'removeProperty',property:row.id}
    : {kind:'updateProperty',property:row.id,meta:decision.meta};
  const dispatch = ()=>capture.lease.semantics.dispatch(command,capture.revision,access.signal);
  return capture.installDecision ? capture.installDecision(dispatch,action) : dispatch();
}

/** Freeze exact row tokens and choices before any lookup. At most one
 * nomination read is outstanding. Dispatch once after the last full check. */
async function applyDecisions(capture,elected,access) {
  const frozen = elected.map(({row,action})=>({row,action}));
  const changes = [];
  for (const {row,action} of frozen) changes.push(await prepareDecision(capture,row,action,access));
  if (!frozen.length || frozen.length!==elected.length ||
      frozen.some(({row,action},i)=>row!==elected[i].row || action!==elected[i].action))
    throw Error('Selected decisions changed. Confirm again.');
  for (const {row} of frozen) requireObservation(capture,row,access);
  const {lease,epoch,revision} = capture;
  const dispatch = ()=>lease.semantics.applyPropertySet({
    kind:'reviseProperties',owner:lease.owner,epoch,changes,
  },revision,access.signal);
  return capture.installDecision ? capture.installDecision(dispatch,'decisions') : dispatch();
}

/** Select distinct intersecting Properties. Saved results expose only
 * returned intersections and can never enter the live decision path. */
export function referenceInspector(capture,readSaved) {
  function distinct(hits) {
    const properties = new Map();
    for (const {header} of hits)
      if (entityTypes.includes(header.type)) properties.set(header.id,header);
    return properties;
  }
  return {
    /** Explicit whole-editor demand only. Use typed membership, never mounted text. */
    document(cabinet) {
      requireCurrentPassage(capture);
      const ids = new Set();
      for (const type of entityTypes)
        for (const header of capture.lease.semantics.headers(type)) ids.add(header.id);
      return [...ids].map(id=>observeReference(capture,id,cabinet));
    },
    decideMany:(elected,access)=>applyDecisions(capture,elected,access),
    live(cabinet) {
      requireCurrentPassage(capture);
      const {lease,block,passage:{start,end}} = capture;
      const hits = lease.semantics.query(block,{kind:'intersect',start,end});
      return [...distinct(hits).keys()].map(id=>observeReference(capture,id,cabinet));
    },
    async saved(cabinet,signal) {
      requireCurrentPassage(capture);
      const {block,passage} = capture;
      const saved = await readSaved(block,passage,signal);
      requireCurrentPassage(capture);
      if (capture.passage!==passage || saved?.text!==passage.wording)
        throw Error('Saved interval unavailable or changed. Check Save and retry.');
      return [...distinct(saved.segments).values()].map(header=>({
        authored:header.id,target:qualifyEntityReference(header.value,cabinet),...readQualification(header),
      }));
    },
    decide:(row,action,access)=>decideReference(capture,row,action,access),
  };
}
