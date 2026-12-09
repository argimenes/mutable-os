/** One Flint instance owns one reading Window, its tab order and the selected occurrence.
 * Native writers, Workspace routes and external grants remain with the resource service.
 * Other Applications see only the public edition ports published by the selected pane.
 *
 * Glossary
 * [Occurrence](../../../ontology/glossary.md#term-occurrence) — independent mounted edition.
 * [Workspace](../../../ontology/glossary.md#term-workspace-layout) — authoritative route references across providers.
 */
export * from "./flint.mts";
