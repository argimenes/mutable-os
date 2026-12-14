/** Classic's two versioned policies can be installed by any publisher with a
 * theme catalogue. Their consumers own the CSS leases and their lifetimes.
 * Glossary. [Occurrence](../../../ontology/glossary.md#term-occurrence) — an independently mounted reading.
 */
import type { ThemePackage } from '../themes.mts';

/** Stock interface fallback. The darker sage keeps native focus legible. */
/* <site id="classic.register-interface" contributes="assertion:ClassicIndependentDefaults assertion:ClassicPresentationCoherence"/> */
export const classicInterface = {
  id: 'mutable/classic-interface@1', title: 'Classic', api: 1,
  asset: {
    id: 'mutable/classic-palette@1', scope: 'interface',
    colors: { paper: '#f8f6f5', surface: '#f6f4f0', ink: '#383a36', annotation: '#78968b', focus: '#527469' },
  },
} satisfies ThemePackage;

/** Stock reading rhythm. The existing typography installer invalidates affected
 * geometry when this sheet is selected or withdrawn. Inline authored styles
 * and specialised Block renderers retain their own typographic contracts. */
/* <site id="classic.register-reading" contributes="assertion:ClassicIndependentDefaults assertion:ClassicVisualVocabulary"/> */
export const classicReading = {
  id: 'mutable/classic-reading@1', title: 'Classic', api: 1,
  asset: {
    id: 'mutable/classic-reading@1', scope: 'typography',
    rules: `
      :scope { font: 19px/1.7 Georgia, Cambria, "Times New Roman", serif; color: var(--ink); }
      .flow { font: inherit; color: inherit; margin-block: .425em; }
      :scope > :is(div, section) { max-inline-size: 72ch; }
      [role=heading] { line-height: 1.25; }
    `,
  },
} satisfies ThemePackage;
