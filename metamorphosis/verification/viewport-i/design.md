# Viewport I · Assessment and design

| Concern | Disposition | Source and consequence |
| --- | --- | --- |
| Authored ownership and presentation retirement | Already satisfied | The native lease owns the BlockGraph and revision. The view registry already releases each occurrence and its children. Transclusion III closes an Echo when its binding view retires. Use those boundaries for viewport removal. |
| Whole-Block demand | Change needed | `mountOrderedRoleChildren` eagerly walks and mounts the complete root content role. A stock browser baseline mounted the entire logical inventory. Replace that choice in the opted-in Document presentation, preserving the existing child mounting function. |
| Logical navigation | Change needed | The navigation solver already uses native topology. Its ordered-role directory can include unmounted children. The focus broker already invokes a parent activation gate. The viewport supplies that gate before the broker focuses the existing Text presenter. |
| Native selection and input | Already satisfied for a mounted Block | Native selection is directed and uses Text-local UTF-16 coordinates mapped to scalar positions. Retain the actual occurrence while focused, composing, actively selected or used for a pending transfer. Existing editing remains Block-local. |
| Extents and cadence | Change needed | The existing frame coordinator and ResizeObserver are sufficient. Retain coarse heights per logical sibling and update only measured rows. Native Text geometry still owns exact caret and Standoff boxes. |
| Prior virtual flow | Reuse ideas | Mutable OS #1's `src/rendering/virtual-text-flow.tsx` uses estimated sizes, measured rows, overscan plus input pins, reveal by logical index and stable mounted outlets. Its Solid and TanStack contracts are tied to that editor. Viewport I uses those presentation decisions with current Chrysalis role occurrences and the established frame clock. |
| Intra-Block shaping and multiple presentations | Deferred | DW-029 and Split View I retain their separate triggers. A mounted root child can still contain a complete nested composition. |

## Semantic delta

A hoisted child bears presentation resources and its native registered view. A logical child remains a Block of the same Document when that view is absent. This follows independently from the native lease and the existing occurrence cleanup path. A counterexample distinguishes the roles: an unloaded presentation can lose its Text DOM and live Echo connection while a headless lease edits the Originator. A later hoist reads current authored state and acquires new dependent access. Native Save continues to bear only authored state.

One role inventory and its owner-qualified ordinals are prepared on attach and structure changes. A prefix index starts with nominal one-line CSS heights and uses ResizeObserver deltas from mounted wrappers. Offscreen footprints are scroll estimates. They never supply exact Text geometry. A viewport frame chooses the intersection plus overscan and active input pins, retains surviving wrappers and fills skipped spans with spacers. Only the authored-root content role uses this presentation option. Its direct children retain their installed renderers, including nested composition. Structure updates retain the existing release-before-mount phases.

The existing native navigation broker activates the demanded child before focus. Explicit authored queries use the native lease. Requesting an offscreen result can hoist its owning root child, while passive scroll never becomes an authored edit. No authority or runtime changes are necessary. [Existing ordered role mount](../../chrysalis-i/html/views.ts) · [Native logical navigation](../../chrysalis-i/html/navigation.ts) · [Legacy flow](../../../src/rendering/virtual-text-flow.tsx) · [Mounted Echo acceptance](../transclusion-iii/acceptance.md)

The stock edition had document-wide reads that used the set of mounted Text surfaces as their inventory. Its explicit passage and reference consumers now read the native logical tree where viewport demand is installed. A live mention consumer borrows native Text and relationship subscriptions only while that existing consumer needs them. This keeps entity membership independent of scroll, while same-Block text changes retain the existing changed-header filter. Exact reveal can hoist a root child. A geometry consumer still borrows only the available occurrence geometry, which retires with the surface. [Edition ports](../../chrysalis-i/extensions/edition-context.mts) · [Mention projection](../../chrysalis-i/extensions/edition-mentions.mjs)

## Glossary

- [Viewport](../../ontology/glossary.md#term-viewport) — Visible scroll extent in this presentation's CSS pixels.
- [Occurrence](../../ontology/glossary.md#term-occurrence) — One view with its own DOM, input and geometry lifetime.
- [Block](../../ontology/glossary.md#concept-block) — Authored unit identified within the Document.
