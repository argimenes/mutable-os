/** Classify native Entity References before discovery and display. These
 * fields belong only to this extension. Glossary. [Property](../../ontology/glossary.md#term-property)
 * denotes one authored assertion across all of its extents. */
const key = 'mutable/epistemic@1';
export const judgements = Object.freeze(['UNKNOWN','POSSIBLE','PROBABLE','CERTAIN']);
const ordinary = Object.freeze({nomination:'NOMINATED',certainty:undefined});
const invalid = Object.freeze({nomination:'INVALID',certainty:undefined});

/** Interpret only the supported sparse vocabulary. Preserve unsupported
 * explicit data on the Property while withholding ordinary Link membership. */
export function readQualification({meta}) {
  if (!meta) return ordinary;
  const keys = Object.keys(meta).filter(name=>name.startsWith('mutable/epistemic@'));
  if (!keys.length) return ordinary;
  const data = meta[key];
  if (keys.length!==1 || !data || typeof data!=='object' || Array.isArray(data) ||
      !Object.keys(data).length || Object.keys(data).some(k=>k!=='nomination' && k!=='certainty') ||
      (Object.hasOwn(data,'nomination') && data.nomination!=='UNDECIDED') ||
      (Object.hasOwn(data,'certainty') && !judgements.includes(data.certainty))) return invalid;
  return {nomination:data.nomination ?? 'NOMINATED',certainty:data.certainty};
}

/** Preserve every other header field when preparing a native replacement.
 * Clearing both choices removes the extension key entirely. */
export function reviseQualification(meta,nomination,certainty=undefined) {
  if (readQualification({meta}).nomination==='INVALID' ||
      !['NOMINATED','UNDECIDED'].includes(nomination) ||
      (certainty!==undefined && !judgements.includes(certainty))) throw Error('Invalid Entity qualification.');
  const next = {...meta};
  delete next[key];
  if (nomination==='UNDECIDED' || certainty)
    next[key] = {...(nomination==='UNDECIDED' && {nomination}),...(certainty && {certainty})};
  return next;
}

/** True only for an ordinary Link, regardless of its expressed certainty. */
export function isNominated(header) {
  return readQualification(header).nomination==='NOMINATED';
}
