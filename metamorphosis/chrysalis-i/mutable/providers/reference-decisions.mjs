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
  const parts = property.segments.map(({id,block,anchor})=>{
    const wording = anchor.kind==='range'
      ? lease.editor({owner:lease.owner,id:block}).readRange(anchor.start,anchor.end) : '';
    return JSON.stringify([id,block,anchor,wording]);
  }).sort();
  const authored = lease.semantics.authoredId(id);
  const {value,meta,type,owner} = property;
  const witness = JSON.stringify([lease.owner,lease.epoch,lease.revision,block,passage,authored,id,type,owner,value,meta,parts]);
  const whole = sameExtent(property.segments,[{block,anchor:{kind:'range',start:passage.start,end:passage.end}}]);
  const qualified = qualifyEntityReference(value,cabinet);
  const row = Object.freeze({id,authored,cabinet,whole,target:qualified && Object.freeze({...qualified}),
    ...readQualification(property)});
  observations.set(row,{capture,witness,meta});
  return row;
}

/** Admit exactly one explicitly chosen action. Only a new nomination
 * consults Knowledge. A missing Entity cannot prevent native rejection. */
export async function decideReference(capture,row,action,{signal,current,knowledge}) {
  const {lease} = capture;
  const observation = observations.get(row);
  function check() {
    signal.throwIfAborted();
    if (!current() || observation?.capture!==capture || !capture.canEdit() ||
        observations.get(observeReference(capture,row.id,row.cabinet)).witness!==observation.witness)
      throw Error('The selected assertion or permission changed. Inspect again.');
  }
  check();
  const property = row.id;
  function apply(command) {
    const dispatch = ()=>lease.semantics.dispatch(command,capture.revision,signal);
    return capture.installDecision ? capture.installDecision(dispatch,action) : dispatch();
  }
  if (action==='reject')
    return apply({kind:'removeProperty',property});
  const changingUse = ['NOMINATED','UNDECIDED'].includes(action);
  const nomination = changingUse ? action : row.nomination;
  const certainty = changingUse ? row.certainty : action==='clear' ? undefined : action;
  const meta = reviseQualification(observation.meta,nomination,certainty);
  if (nomination==='NOMINATED' && row.nomination==='UNDECIDED') {
    const {target,cabinet} = row;
    if (!target || !cabinet || target.cabinet!==cabinet) throw Error('Current Cabinet target unavailable.');
    await resolveAuthoringEntity(knowledge,{target,cabinet,id:target.id},signal);
    check();
  }
  return apply({kind:'updateProperty',property,meta});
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
