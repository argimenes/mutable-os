/** Show an explicit reading of scholarly headers selected by one occurrence.
 * The dialog displays an authored header captured at the gesture and keeps each
 * joined result with its own header. Rendering and typing do not invoke its readers.
 *
 * Glossary
 * [Property](../../ontology/glossary.md#term-property) — the authored header being inspected.
 * [Occurrence](../../ontology/glossary.md#term-occurrence) — the view whose lifetime owns this dialog.
 */
import { isHistoricalTraitId } from '../media/trait-reference.mjs';
import { isCabinetKnowledgeTarget } from '../media/knowledge-reference.mjs';

import { inspectTraitReference, readTeiDate, editionProperties } from '@metamorphosis/chrysalis-i1/media/providers';
import { matchesRelationshipInspection, relationshipInspection } from '@metamorphosis/chrysalis-i1/knowledge/identity';

/** Limit inspection to the recognised scholarly types at the selected scalar gap. */
export function isInspectableScholarlyHeader(header) {
  return header.type === editionProperties.teiDate || header.type === editionProperties.traitReference ||
    header.type === editionProperties.claimReference || header.type === editionProperties.relationshipReference;
}

/** Open a dismissible reading at a real input gesture. Author strings enter as text
 * only. Closing the dialog or retiring its Text surface suppresses late lookup results.
 * A header with several overlapping Segments is shown once by its own identity. */
export function openScholarlyInspection(owner, hits, lifetime, readTrait, readDate = readTeiDate, readKnowledge, readRelationship) {
  const headers = new Map();
  for (const { header } of hits)
    if (isInspectableScholarlyHeader(header)) headers.set(header.id, header);
  if (!headers.size || lifetime.aborted) return false;
  const document = owner.ownerDocument;
  const dialog = document.createElement('dialog');
  dialog.className = 'scholarly-inspection';
  dialog.setAttribute('aria-label', 'Scholarly annotation');
  const close = document.createElement('button');
  close.textContent = 'Close';
  close.onclick = () => dialog.close();
  const inspection = new AbortController();
  const scope = AbortSignal.any([lifetime, inspection.signal]);
  const retire = () => { inspection.abort(); if (dialog.open) dialog.close(); dialog.remove(); };
  dialog.addEventListener('close', () => {
    inspection.abort();
    lifetime.removeEventListener('abort', retire);
    dialog.remove();
  }, { once: true });
  lifetime.addEventListener('abort', retire, {once:true});
  // Transfer ownership to the live surface before invoking any independent reader.
  // A synchronous provider can retire the surface during its very first lookup.
  dialog.append(close);
  owner.append(dialog);
  dialog.showModal();
  /* <site id="edition.inspect-live-header" checks="assertion:ScholarlyInspectionContinuity"/> */
  for (const header of headers.values()) {
    if (!dialog.open || lifetime.aborted) break;
    const section = document.createElement('section');
    const row = document.createElement('p');
    section.append(row);
    close.before(section);
    if (header.type === editionProperties.teiDate) {
      let date;
      try {
        const {lexical, precision, diagnostic} = readDate(header);
        if ([lexical, precision, diagnostic].some(field => field !== undefined && typeof field !== 'string'))
          throw Error('Invalid date interpretation');
        date = {lexical, precision, diagnostic};
      } catch {
        date = {diagnostic: 'Scholarly date convention unavailable.'};
      }
      if (!dialog.open || lifetime.aborted) break;
      const authored = header.meta?.authored?.metadata;
      row.textContent = ['Date', date.lexical === undefined ? '' : 'when: ' + date.lexical,
        date.precision, date.diagnostic, date.diagnostic && JSON.stringify(authored),
        date.diagnostic && header.value != null && JSON.stringify(header.value)]
        .filter(Boolean).join(' · ');
    } else if (header.type === editionProperties.relationshipReference) {
      const requested = relationshipInspection(header.value);
      const id = typeof requested?.target === 'string' ? requested.target : requested?.target?.id;
      row.textContent = 'Relationship · ' + (id ?? 'Unsupported value');
      if (!requested || !readRelationship) continue;
      /* <site id="realignment.inspect-relationship-mark" contributes="assertion:RealignmentRelationshipMarkAdmission assertion:RealignmentInstrumentScopedDelivery"/> */
      void Promise.resolve().then(() => {
        scope.throwIfAborted();
        return readRelationship(header.value, scope);
      }).then(result => {
        if (!dialog.open || scope.aborted) return;
        if (result.status !== 'resolved' || !matchesRelationshipInspection(requested, result.record?.target)) {
          row.textContent += ' · ' + (result.status === 'resolved' ? 'unavailable' : result.status);
          return;
        }
        row.textContent = ['Relationship', result.record.name, id].filter(Boolean).join(' · ');
        for (const member of result.record.endpoints ?? []) {
          const detail = document.createElement('p');
          detail.textContent = [member.role, member.name, member.target.id, member.status].filter(Boolean).join(' · ');
          section.append(detail);
        }
      }).catch(() => {
        if (dialog.open && !scope.aborted) row.textContent += ' · Knowledge unavailable';
      });
    } else if (readKnowledge || header.type === editionProperties.claimReference) {
      const trait = header.type === editionProperties.traitReference;
      const caption = trait ? 'Trait' : 'Claim';
      const target = header.value;
      const qualified = !trait && isCabinetKnowledgeTarget(target, 'claims');
      const id = qualified ? target.id : target;
      row.textContent = caption + ' · ' + String(id);
      if ((!qualified && !isHistoricalTraitId(target)) || !readKnowledge) {
        row.textContent += ' · Interpretation unavailable';
        continue;
      }
      /* <site id="edition.inspect-canonical-claim" contributes="assertion:ScholarlyKnowledgeResolution"/> */
      const source = qualified ? undefined : trait ? 'codex/trait-reference' : 'codex/claim-reference';
      void Promise.resolve().then(() => {
        scope.throwIfAborted();
        return readKnowledge(source, target, scope);
      }).then(result => {
        if (!dialog.open || scope.aborted) return;
        const record = result.record;
        if (result.status !== 'resolved' || !record || record.id !== id ||
            (qualified && (record.target?.cabinet !== target.cabinet || record.target?.namespace !== target.namespace)) || (trait && record.type !== 'Trait')) {
          row.textContent += ' · ' + (result.status === 'resolved' ? 'unavailable' : result.status);
          return;
        }
        row.textContent = [caption, record.name, target, record.target?.cabinet].filter(Boolean).join(' · ');
        for (const member of [...(record.participants ?? []), ...(record.qualifiers ?? [])]) {
          const detail = document.createElement('p');
          const role = member.role === 'type-of' && trait ? 'Characteristic' : member.role ?? 'Unspecified role';
          detail.textContent = [role, member.name, member.status !== 'resolved' ? member.status : undefined,
            member.target.id, member.time?.expression, member.time?.precision].filter(Boolean).join(' · ');
          section.append(detail);
        }
        if (record.attribution || record.attributes?.legacyImport || result.complete === false) {
          const provenance = document.createElement('p');
          provenance.textContent = [record.attribution?.createdByActorGuid,
            record.attribution?.createdUtc, record.attributes?.legacyImport?.rule,
            result.complete === false ? 'Some attached records are outside this inspection window' : undefined]
            .filter(Boolean).join(' · ');
          section.append(provenance);
        }
      }).catch(() => {
        if (dialog.open && !scope.aborted) row.textContent += ' · Knowledge unavailable';
      });
    } else {
      row.textContent = 'Trait · ' + header.value;
      void inspectTraitReference(header, readTrait).then(result => {
        if (!dialog.open || lifetime.aborted) return;
        const label = result.status === 'resolved' ? result.record.name ?? 'Unlabelled attribution'
          : result.status === 'unavailable' ? 'Catalogue unavailable' : 'Unresolved attribution';
        row.textContent = 'Trait · ' + label + ' · ' + result.target + ' · Catalogue label';
      });
    }
  }
  return true;
}
