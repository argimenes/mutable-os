/** Elect a subset of one delivered Scry page. No implicit selection.
 * Glossary. [Entity](../../../ontology/glossary.md#concept-entity) identity
 * includes the Cabinet. A [Property](../../../ontology/glossary.md#term-property)
 * is independent even when another target occupies the same passage. */
import { el } from '../ui.mjs';
import { entityReferenceKey, isCabinetKnowledgeTarget } from '../../media/knowledge-reference.mjs';
import { resolveAuthoringEntity } from '../semantic-authoring.mjs';

/** The inspector owns checks only while this delivered page and gesture
 * survive. Editing a check during a read invalidates even an A→B→A switch. */
export function mountCandidateElection(container,source,access,session,checkObservation) {
  const box = el('details','scry-references');
  const summary = el('summary','','Elect candidates');
  const choices = el('div'), status = el('p');
  const apply = el('button');
  apply.type = 'button';
  status.setAttribute('role','status');
  box.append(summary,choices,status,apply);
  container.append(box);
  let snapshot, interest;
  const selected = new Map();
  function clear() {
    interest?.abort();
    selected.clear();
    snapshot = undefined;
    choices.replaceChildren();
    apply.disabled = true;
  }
  function renewConsent() {
    interest?.abort();
    interest = new AbortController();
    apply.textContent = 'Retain undecided ('+selected.size+')';
    apply.disabled = !selected.size;
    status.textContent = 'Only checked results on this page · '+(snapshot.policy?'duplicates suppressed':'duplicates allowed');
  }
  box.ontoggle = ()=>{
    clear();
    if (!box.open || box.hidden) return;
    snapshot = session();
    for (const record of snapshot.rows) {
      const target = record.target;
      const key = entityReferenceKey(target);
      const label = el('label');
      const check = el('input');
      check.type = 'checkbox';
      label.append(check,record.name+' · '+record.id);
      choices.append(label);
      try {
        if (!key || record.deleted || !isCabinetKnowledgeTarget(target,'entities') ||
            target.cabinet!==snapshot.cabinet || target.id!==record.id) throw Error('Unavailable');
        source.checkDirect(target,snapshot.policy);
      } catch (error) {
        check.disabled = true;
        label.append(el('small','',' · '+error.message));
      }
      check.onchange = ()=>{
        if (check.disabled || !box.contains(check)) return;
        if (check.checked) selected.set(key,Object.freeze({...target}));
        else selected.delete(key);
        renewConsent();
      };
    }
    renewConsent();
  };
  function matches(now) {
    return snapshot && now.electionBasis===snapshot.electionBasis && now.gesture===snapshot.gesture && now.observed===snapshot.observed &&
      now.passage===snapshot.passage && now.cabinet===snapshot.cabinet &&
      now.policy===snapshot.policy && now.rows===snapshot.rows && !now.blocked;
  }
  apply.onclick = async ()=>{
    if (apply.disabled || !matches(session())) return;
    const signal = AbortSignal.any([access.signal,interest.signal]);
    const targets = [...selected.values()];
    const {observed,policy} = snapshot;
    apply.disabled = true;
    try {
      // Each singleton consent fence uses the very same original stamp.
      // Gateway admission deliberately limits these reads to one key.
      for (const target of targets) {
        signal.throwIfAborted();
        await resolveAuthoringEntity(access.knowledge,{target,cabinet:target.cabinet,id:target.id},signal);
        await checkObservation(observed,target);
      }
      signal.throwIfAborted();
      if (!matches(session()) || targets.length!==selected.size ||
          targets.some(t=>selected.get(entityReferenceKey(t))!==t)) throw Error('Candidate selection changed.');
      source.retainCandidates(targets,policy,signal);
      if (!access.signal.aborted) access.dismiss(true);
    } catch (error) {
      if (!signal.aborted) {
        status.textContent = error.code==='uncertain' ? 'Inspect the Document before retrying.' : error.message;
        apply.disabled = error.code==='uncertain';
      }
    }
  };
  access.signal.addEventListener('abort',clear,{once:true});
  return ()=>{
    const now = session();
    box.hidden = now.blocked || !now.observed?.consistency || !now.rows.length;
    if (snapshot && !matches(now)) { box.open = false; clear(); }
  };
}
