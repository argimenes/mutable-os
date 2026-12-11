/** Show an explicit reading of scholarly headers selected by one occurrence.
 * The dialog displays a snapshot taken at the gesture. Only the independent Trait
 * reader can supply a catalogue label. Neither rendering nor text input enters it.
 *
 * Glossary
 * [Property](../../ontology/glossary.md#term-property) — the authored header being inspected.
 * [Occurrence](../../ontology/glossary.md#term-occurrence) — the view whose lifetime owns this dialog.
 */
import { inspectTraitReference, readTeiDate, editionProperties } from '@metamorphosis/chrysalis-i1/media/providers';

/** Limit inspection to the recognised scholarly types at the selected scalar gap. */
export function isInspectableScholarlyHeader(header) {
  return header.type === editionProperties.teiDate || header.type === editionProperties.traitReference;
}

/** Open a dismissible reading at a real input gesture. Author strings enter as text
 * only. Closing the dialog or retiring its Text surface suppresses late lookup results.
 * A header with several overlapping Segments is shown once by its own identity. */
export function openScholarlyInspection(owner, hits, lifetime, readTrait, readDate = readTeiDate) {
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
  const retire = () => { if (dialog.open) dialog.close(); dialog.remove(); };
  dialog.addEventListener('close', () => {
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
    const row = document.createElement('p');
    close.before(row);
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
    } else {
      row.textContent = 'Trait · ' + header.value;
      void inspectTraitReference(header, readTrait).then(result => {
        if (!dialog.open || lifetime.aborted) return;
        const label = result.status === 'resolved' ? result.record.name ?? 'Unlabelled attribution'
          : result.status === 'unavailable' ? 'Catalogue unavailable' : 'Unresolved attribution';
        row.textContent = 'Trait · ' + label + ' · ' + result.target;
      });
    }
  }
  return true;
}
