/** Historical whole-Block meanings admitted for scholarly reading. Preserve each
 * source descriptor while applying an explicit local presentation policy.
 *
 * Glossary
 * [Block](../../ontology/glossary.md#concept-block) — authored unit to which a descriptor applies.
 * [Property](../../ontology/glossary.md#term-block-property) — identified authored meaning.
 */
export const blockMeanings = {
  page: 'mutable/page-number@1',
  language: 'mutable/block-language@1',
  'manuscript/line': 'mutable/manuscript-line-number@1',
  'block/alignment/right': 'mutable/block-alignment@1',
  'block/alignment/left ': 'mutable/block-alignment@1',
  'alignment/justify': 'mutable/block-alignment@1',
  'block/alignment': 'mutable/block-alignment@1',
  'block/font/size': 'mutable/text-size@1',
  'style/italics': 'mutable/block-italics@1',
};
const validators = {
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
export function mapScholarlyBlockProperties(block) {
  return (block.properties.blockProperties ?? []).map((p) => {
    const type = blockMeanings[p.type];
    if (
      !type ||
      p.isDeleted ||
      !p.id ||
      Object.keys(p).some((k) => !['id', 'type', 'value', 'isDeleted', 'metadata'].includes(k))
    )
      throw Error('Unqualified Block Property ' + p.type);
    let value = p.value;
    if (p.type === 'block/alignment/right') value = 'right';
    if (p.type === 'block/alignment/left ') value = 'left';
    if (p.type === 'alignment/justify') value = 'justify';
    if (p.type === 'style/italics') value = true;
    if (!validators[type](value)) throw Error('Unqualified Block Property value ' + p.type);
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
      invalidates: ['style', 'geometry', 'overlay'],
    })),
  });
}
/** Apply to this mounted text only, undoing the effect on withdrawal. Page and line
 * numbers identify the edition; they are labels, not automatic page breaks. */
export function installScholarlyBlockViews(views, registry) {
  for (const key of Object.keys(validators))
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
