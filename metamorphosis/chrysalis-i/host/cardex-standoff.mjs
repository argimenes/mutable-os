/** Cabinet host bridge for explicit saved mark observation. The verified file
 * supplies authored identity and referent. A Graph writer owns enrolment and
 * enrichments. A failed source read supplies no withdrawal proof.
 *
 * Glossary
 * [Cabinet](../../ontology/glossary.md#concept-cabinet) — directory and canonical Graph scope.
 * [Storage token](../../ontology/glossary.md#term-token) — digest of one saved native file generation.
 */
import { isNominated } from '../media/entity-qualification.mjs';
import { editionProperties, interpretDocument } from '@metamorphosis/chrysalis-i1/media';
import { qualifyEntityReference } from '@metamorphosis/chrysalis-i1/knowledge/identity';
import { captureSavedDocumentImage } from './historical-reference-source.mjs';

/** Read exactly one eligible native Ink file. An omitted capture is allowed
 * only for the stored location hint of an already enrolled source. The result
 * is provisional until its synchronous file-generation check passes. */
export async function observeCardexSavedMark({ folder, cabinet, activation, binding, known, property }) {
  if (binding && binding.activation !== activation)
    throw Error('Selected mark belongs to a different Cabinet activation');
  const selection = binding ?? { key: known.key, document: known.document };
  if (known && selection.document !== known.document) throw Error('Enrolled source Document identity changed');
  const image = await captureSavedDocumentImage(folder, selection, async bytes => {
    const { report, file } = await interpretDocument(bytes);
    if (report.format !== 'mutable.chrysalis' || report.status !== 'editable')
      throw Error('An editable native Ink image is required');
    return file;
  }, { observeCurrent: !binding });
  const authored = image.decoded.standoff.find(mark => mark.id === property);
  const base = { document: image.document, property, key: image.key, token: image.token,
    verify: image.verifyCurrentSource };
  if (!authored) return { ...base, status: 'withdrawn' };
  const target = qualifyEntityReference(authored.value, cabinet);
  if (!isNominated(authored) || authored.type !== editionProperties.entityReference || target?.cabinet !== cabinet)
    throw Error('The persisted Property is outside the admitted Entity-reference profile');
  return { ...base, status: 'verified-saved', entity: target.id };
}

/** Return the authored source label for an exact Graph object. Association
 * labels are descriptive. Selection and navigation use qualified IDs. */
export function qualifyStandoffRead(request, cabinet, isTarget) {
  if (request?.kind === 'inverse' &&
      (!isTarget(request.target, request.target?.family) || request.target.cabinet !== cabinet))
    throw Error('Choose an exact target in this Cabinet');
  return request;
}
