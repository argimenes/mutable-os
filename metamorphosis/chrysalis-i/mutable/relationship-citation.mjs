/** Relationship citation panel over independently borrowed Graph and Passage ports.
 * Selection is view state. Installation goes through the captured Document writer.
 * Glossary. [Relationship](../../ontology/glossary.md#concept-relationship) — an identified directional association.
 */
import { action, el, input, latestQuery } from './ui.mjs';
import { historicalRelationshipSource, matchesRelationshipInspection, relationshipInspection } from '@metamorphosis/chrysalis-i1/knowledge/identity';

/** Admit the selected exact association again immediately before invoking
 * the captured native writer. Callers retain their own selection generation. */
export async function commitCapturedRelationship({ reader, mark, target, lifetime, stillCurrent, property }) {
  const request = relationshipInspection(target);
  if (!request || !mark?.citeRelationship) throw Error('Choose an identified association and editable passage.');
  const answer = await reader.inspect('relationships', request.target, lifetime, request.source);
  lifetime.throwIfAborted();
  if (!stillCurrent() || !mark.current?.()) throw Error('Selection changed. Capture the passage again.');
  if (answer.status !== 'resolved' || !matchesRelationshipInspection(request, answer.record?.target))
    throw Error('The selected association is no longer available.');
  mark.citeRelationship(target, lifetime, property);
}

/** Explore relationship identities and cite one selected record.
 * The panel never writes to the Graph and does no work during ordinary typing. */
export function mountRelationshipCitation(panel, source, reader, lifetime) {
  const term = input('Find a relationship');
  const legacy = input('Historical MetaRelation UUID');
  const status = el('p');
  status.setAttribute('role', 'status');
  const results = el('div'), detail = el('div'), passage = el('p'), existing = el('select');
  existing.setAttribute('aria-label', 'Relationship mark to reassign');
  const search = latestQuery(lifetime), lookup = latestQuery(lifetime);
  let captured, selected, offset = 0, more = false, searchTerm = '';
  // Retires the selected association and any outstanding exact read on a new query.
  let selectionGeneration = 0;
  const cancelCapture = () => {
    captured = undefined;
    passage.textContent = 'Select a passage in the source edition, then capture it here.';
    existing.replaceChildren();
  };
  cancelCapture();
  lifetime.addEventListener('abort', () => {
    captured = selected = undefined;
    results.replaceChildren();
    detail.replaceChildren();
  }, { once: true });
  async function inspect(target, sourceConvention) {
    const generation = ++selectionGeneration;
    selected = undefined;
    detail.replaceChildren();
    status.textContent = 'Inspection pending';
    return lookup(async signal => {
      try { return await reader.inspect('relationships', target, signal, sourceConvention); }
      catch (error) { return { status: 'unavailable', message: error.message }; }
    }, value => {
      if (generation !== selectionGeneration) return;
      const record = value.record;
      if (value.status !== 'resolved' || !matchesRelationshipInspection({ target, source: sourceConvention }, record?.target)) {
        status.textContent = value.message ?? value.status;
        return;
      }
      selected = record.target;
      detail.append(el('p', '', record.name + ' · ' + record.id));
      for (const member of record.endpoints ?? [])
        detail.append(el('p', '', [member.role, member.name, member.target.id, member.status].filter(Boolean).join(' · ')));
      status.textContent = 'Exact association selected';
      if (source.relationshipWitnesses && source.navigateRelationshipWitness) {
        detail.append(action('Find citations in this edition', () => showWitnesses(record.target)));
      }
    });
  }
  /** Re-read the live authored extent when moving focus. The instrument
   * reports only the borrowing Edition's explicitly presented witnesses. */
  function showWitnesses(target) {
    if (lifetime.aborted || target !== selected) return;
    detail.querySelector('[aria-label="Relationship citations in this edition"]')?.remove();
    const group = el('section');
    group.setAttribute('aria-label', 'Relationship citations in this edition');
    try {
      const { rows, more } = source.relationshipWitnesses(target);
      if (!rows.length) group.append(el('p', '', 'No current citations in this edition'));
      for (const row of rows) group.append(action('Open citation ' + row.property + ' · ' + row.block, () => {
        try { source.navigateRelationshipWitness(row); }
        catch (error) { status.textContent = error.message; }
      }));
      if (more) group.append(el('p', '', 'Showing the first 32 extents in this edition'));
    } catch (error) { group.append(el('p', '', error.message)); }
    detail.append(group);
  }
  async function page(requestedOffset) {
    selectionGeneration++;
    selected = undefined;
    more = false;
    detail.replaceChildren();
    status.textContent = 'Relationship search pending';
    results.replaceChildren();
    return search(async signal => {
      try { return await reader.search('relationships', { term: searchTerm, offset: requestedOffset, limit: 12 }, signal); }
      catch (error) { return { error }; }
    }, value => {
      if (value.error) { status.textContent = value.error.message; return; }
      offset = requestedOffset;
      more = value.hasMore;
      status.textContent = value.rows.length ? 'Choose a relationship' : 'No matching relationships';
      for (const row of value.rows)
        results.append(action(row.name + ' · ' + row.id, () => inspect(row.target)));
    });
  }
  function capture() {
    try {
      captured = source.capture(lifetime);
      passage.textContent = captured.initial || 'Select a nonempty passage';
      existing.replaceChildren(...(captured.relationshipMarks ?? []).map(mark => {
        const option = el('option', '', 'Mark ' + mark.id + ' · ' + (relationshipInspection(mark.value)?.target?.id ?? mark.value));
        option.value = String(mark.id);
        return option;
      }));
    } catch (error) { status.textContent = error.message; }
  }
  async function cite(reassign) {
    const mark = captured, target = selected;
    if (!mark?.citeRelationship || !target || lifetime.aborted) {
      status.textContent = 'Select an association and capture an editable passage.';
      return;
    }
    if (reassign && !existing.value) {
      status.textContent = 'Choose a captured relationship mark to reassign.';
      return;
    }
    const property = reassign ? Number(existing.value) : undefined;
    try {
      await commitCapturedRelationship({
        reader, mark, target, lifetime, property,
        stillCurrent: () => selected === target && captured === mark,
      });
      cancelCapture();
      status.textContent = reassign ? 'Relationship citation reassigned' : 'Relationship cited';
    } catch (error) {
      if (!lifetime.aborted) status.textContent = error.message;
    }
  }
  panel.append(term, action('Search relationships', () => { searchTerm = term.value; return page(0); }),
    action('Previous relationships', () => offset > 0 && page(offset - 12)),
    action('Next relationships', () => more && page(offset + 12)),
    legacy, action('Inspect historical association', () => inspect(legacy.value.trim(), historicalRelationshipSource)),
    results, detail, action('Capture passage', capture), action('Clear capture', cancelCapture), passage,
    existing, action('Cite relationship', () => cite(false)), action('Reassign relationship mark', () => cite(true)), status);
}
