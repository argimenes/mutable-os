/** Contemporary reading defaults using offline system sans faces.
 * Glossary
 * [Occurrence](../../../ontology/glossary.md#term-occurrence) — the scoped edition using this sheet.
 */
import type { createTypographyThemes } from '../reading-typography.mts';
export const contemporary = 'edition/contemporary@1';
export function registerContemporaryTypography(themes: ReturnType<typeof createTypographyThemes>) {
  themes.register({
    id: contemporary,
    scope: 'typography',
    rules: `
    :scope {background:#fcfcfb; color:#182630; font-size:17px; --ink-date:#576988;
      --ink-trait:#514c85; --ink-entity:#23796e; padding-inline:clamp(16px,3%,42px)}
    .flow {font-family:system-ui, "Helvetica Neue", sans-serif; font-size:inherit; color:inherit}
    [role=heading] {font-size:1.3em}
    [role=heading][aria-level="1"] {font-size:1.65em}
    [role=doc-footnote], [role=note] {font-size:.85em}
  `,
  }, "Contemporary");
}
