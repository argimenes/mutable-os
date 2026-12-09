/** Register only the semantic interval types understood by the I-A converter. Authored
 * JSON values stay on the native header. A missing visual interpretation leaves the
 * semantic anchor available to the SDK. The host owns registration and view lifetime.
 *
 * Glossary
 * [Provider](../../ontology/glossary.md#term-registration) — installed interpretation of a versioned type.
 * [Segment](../../ontology/glossary.md#term-segment) — one identified extent in a source Text Block.
 */
import { membership } from '../extensions/topology.ts';
export const legacyTypes = Object.freeze({
  'codex/entity-reference': 'legacy/entity-reference@1',
  'codex/document-reference': 'legacy/document-reference@1',
  'codex/claim-reference': 'legacy/claim-reference@1',
  'codex/time-reference': 'legacy/time-reference@1',
  'style/italics': 'legacy/italics@1',
  'style/bold': 'legacy/bold@1',
  'style/superscript': 'legacy/superscript@1',
  'style/uppercase': 'legacy/uppercase@1',
  'manuscript/line': 'legacy/manuscript-line@1',
  language: 'legacy/language@1',
  page: 'legacy/page@1',
  hyphen: 'legacy/hyphen@1',
});

/** Admit the mapped headers under the established SDK. Insertions on either outer
 * boundary stay outside a legacy range. Point affinity is carried on the actual anchor. */
export function installLegacyMediaProviders(registry) {
  registry.install({
    blocks: [
      {
        key: 'legacy/image@1',
        validateData: (data) =>
          typeof data.url === 'string' &&
          !!data.url &&
          ['alt', 'title'].every((key) => data[key] === undefined || typeof data[key] === 'string'),
        capabilities: ['document.content', 'visual.surface'],
        roles: membership(),
      },
    ],
    annotations: Object.entries(legacyTypes).map(([label, key]) => ({
      key,
      label,
      includeStart: false,
      includeEnd: false,
      anchorKinds: ['range', 'point'],
    })),
  });
}

/** Install native shaping for the two supported style presentations. Other registered
 * meanings remain inspectable, and can gain a visual provider in an independent registry. */
export function installLegacyMediaViews(views) {
  views.register('legacy/image@1', (port) => {
    const { alt, title, url } = port.settings();
    const caption = port.host.ownerDocument.createElement('figcaption');
    caption.textContent = [title, alt, url].filter(Boolean).join(' · ');
    port.host.append(caption);
  });
  views.registerStandoffRenderer(legacyTypes['style/italics'], { run: { fontStyle: 'italic' } });
  views.registerStandoffRenderer(legacyTypes['style/bold'], { run: { fontWeight: 'bold' } });
}
