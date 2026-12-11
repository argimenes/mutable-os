/** Offline humanist reading defaults. The installed face is selected by the browser.
 * Glossary
 * [Occurrence](../../../ontology/glossary.md#term-occurrence) — the scoped edition using this sheet.
 */
import type { createTypographyThemes } from '../reading-typography.mts';
export const venetian = 'edition/venetian@1';
export function registerVenetianTypography(themes: ReturnType<typeof createTypographyThemes>) {
  themes.register({
    id: venetian,
    scope: 'typography',
    rules: `
    :scope {background:#f7efd9; color:#32291e; font-size:19px;
      --ink-date:#83632f; --ink-entity:#437266; --ink-trait:#7d4b39; --ink-rest:.42;
      padding-inline:clamp(18px,5%,64px)}
    .flow {font-family:Palatino, "Palatino Linotype", "Book Antiqua", Georgia, serif;
      font-size:inherit; color:inherit}
    [role=heading] {color:#854330; font-size:1.38em}
    [role=heading][aria-level="1"] {font-size:1.8em}
    [role=doc-footnote] {font-size:.8em}
    [role=note] {font-size:.85em; color:#695840}
  `,
  }, "Venetian");
}
