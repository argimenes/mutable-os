/** Historical whole-Block meanings admitted for scholarly reading. Preserve each
 * source descriptor while applying an explicit local presentation policy.
 *
 * Glossary
 * [Block](../../ontology/glossary.md#concept-block) — authored unit to which a descriptor applies.
 * [Property](../../ontology/glossary.md#term-block-property) — identified authored meaning.
 */
import { inkProperties } from '../extensions/ink-repertoire.mts';

export const blockMeanings = {
  page: 'mutable/page-number@1',
  language: 'mutable/block-language@1',
  'manuscript/line': 'mutable/manuscript-line-number@1',
  'block/alignment/right': 'mutable/block-alignment@1',
  'block/alignment/left ': 'mutable/block-alignment@1',
  'alignment/justify': 'mutable/block-alignment@1',
  'block/alignment': 'mutable/block-alignment@1',
  'block/font/size': 'mutable/text-size@1',
  'block/font/size/h2': inkProperties.headingSize,
  'block/font/size/h3': inkProperties.headingSize,
  'block/alignment/center': 'mutable/block-alignment@1',
  'block/indent': inkProperties.indent,
  'style/italics': 'mutable/block-italics@1',
};
const exportedSizeCarrier = 'mutable/exported-size-carrier@1';
/** Read a positive decimal multiplier of inherited type from the carried em spelling.
 * A null or unfamiliar unit has no numeric interpretation. */
export function relativeSizeScale(value) {
  if (typeof value !== 'string' || !/^\d+(?:\.\d+)?em$/.test(value)) return;
  const scale = Number(value.slice(0, -2));
  return Number.isFinite(scale) && scale > 0 ? scale : undefined;
}
const validators = {
  [exportedSizeCarrier]: (v) => relativeSizeScale(v) !== undefined,
  'mutable/block-alignment@1': (v) =>
    ['left', 'right', 'center', 'justify', 'start', 'end'].includes(v),
  'mutable/text-size@1': (v) => typeof v === 'string' && /^\d+(?:\.\d+)?(?:em|px|%)$/.test(v),
  'mutable/block-italics@1': (v) => v === true,
  'mutable/page-number@1': (v) => typeof v === 'string' || Number.isFinite(v),
  'mutable/manuscript-line-number@1': (v) => typeof v === 'string' || Number.isFinite(v),
  'mutable/block-language@1': (v) => typeof v === 'string' && /^[\w-]+$/.test(v),
};
/** Convert in authored array order; retain missing values and editorial metadata in
 * provenance. Unknown shapes and unsupported units keep the source protected. */
export function mapScholarlyBlockProperties(block, text) {
  return (block.properties.blockProperties ?? []).map((p) => {
    let type = blockMeanings[p.type];
    if (
      !type ||
      p.isDeleted ||
      !p.id ||
      Object.keys(p).some((k) => !['id', 'type', 'value', 'isDeleted', 'metadata'].includes(k))
    )
      throw Error('Unqualified Block Property ' + p.type);
    let value = p.value;
    if (p.type === 'block/alignment/right') value = 'right';
    if (p.type === 'block/alignment/left ') {
      value = 'left';
      if (block.properties.blockProperties.some(other => other.type === 'block/alignment'))
        return { id: p.id, type: inkProperties.legacyAlign, value, meta: { source: p } };
    }
    if (p.type === 'block/alignment/center') value = 'center';
    if (type === inkProperties.headingSize) value = p.type.split('/').at(-1);
    if (p.type === 'block/font/size' && typeof value === 'string' && /^h[1-4]$/.test(value))
      type = inkProperties.headingSize;
    if (p.type === 'block/indent' && typeof value === 'string' && /^-?\d+$/.test(value))
      value = Number(value);
    if (type === inkProperties.headingSize || type === inkProperties.indent)
      return { id: p.id, type, value, meta: { source: p } };
    if (p.type === 'alignment/justify') value = 'justify';
    if (p.type === 'style/italics') value = true;
    if (!validators[type](value)) throw Error('Unqualified Block Property value ' + p.type);
    if (p.type === 'block/font/size') {
      const ranges = (block.properties.standoffProperties ?? []).filter(
        (mark) => mark.type === p.type,
      );
      if (ranges.length) {
        const [mark] = ranges;
        const length = [...text].length;
        // ToExportDto also emitted a Block descriptor for a whole-line range.
        // Resaved exports can give these carriers independent IDs and append a CR.
        const originalMirror = mark.id === p.id && mark.end === length - 1;
        const resavedLine = mark.id !== p.id && text.endsWith('\r') && mark.end === length - 2;
        const blockSizes = block.properties.blockProperties.filter((item) => item.type === p.type);
        if (
          ranges.length !== 1 ||
          blockSizes.length !== 1 ||
          mark.start !== 0 ||
          !(originalMirror || resavedLine) ||
          mark.value !== value ||
          relativeSizeScale(value) === undefined ||
          JSON.stringify(p.metadata) !== JSON.stringify(mark.metadata)
        )
          throw Error('Unresolved Block and Standoff size relationship');
        type = exportedSizeCarrier;
        return { id: p.id, type, value, meta: { source: p, rangeCarrier: mark.id } };
      }
    }
    return { id: p.id, type, value, meta: { source: p } };
  });
}
export function installScholarlyBlocks(registry) {
  registry.install({
    blockProperties: Object.entries(validators).map(([key, validateValue]) => ({
      key,
      group: key,
      scopes: ['entity'],
      appliesTo: ['standoff.text'],
      inherit: false,
      validateValue,
      invalidates: key === exportedSizeCarrier ? [] : ['style', 'geometry', 'overlay'],
    })),
  });
}
/** Apply to this mounted text only, undoing the effect on withdrawal. Page and line
 * numbers identify the edition; they are labels, not automatic page breaks. */
export function installScholarlyBlockViews(views, registry) {
  views.registerComponentStylesheet({
    id: 'scholarly/edition-labels@1', scope: 'component',
    rules: `.flow[data-edition-page]::before {
  content: 'p. ' attr(data-edition-page);
  font: 11px Georgia;
  color: var(--annotation, #687c72);
  margin-right: 0.65em;
}

.flow[data-manuscript-line]::after {
  content: attr(data-manuscript-line);
  margin-inline-start: 0.7em;
  font: 11px Georgia;
  color: var(--annotation, #687c72);
}
`,
  });
  for (const key of Object.keys(validators).filter((key) => key !== exportedSizeCarrier))
    views.registerBlockEffect(registry, key, ({ content }, { value }) => {
      const style = {
        'mutable/block-alignment@1': 'text-align',
        'mutable/text-size@1': 'font-size',
        'mutable/block-italics@1': 'font-style',
      }[key];
      if (style) {
        const before = content.style.getPropertyValue(style);
        content.style.setProperty(style, key.endsWith('italics@1') ? 'italic' : String(value));
        return () => content.style.setProperty(style, before);
      }
      const attr = {
        'mutable/page-number@1': 'data-edition-page',
        'mutable/manuscript-line-number@1': 'data-manuscript-line',
        'mutable/block-language@1': 'lang',
      }[key];
      const old = content.getAttribute(attr);
      content.setAttribute(attr, String(value));
      return () => (old === null ? content.removeAttribute(attr) : content.setAttribute(attr, old));
    });
}
