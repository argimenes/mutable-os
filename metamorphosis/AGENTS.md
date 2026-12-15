# Working in Metamorphosis

Apply [Semantica TDD](constitution/semantica.md#development-lifecycle) by default for substantive changes. Derive discriminating tests from scoped meaning before translation. Keep prior contradictory evidence at its tested revision. Follow [Earned Generality](constitution/extension-first-directive.md#earned-generality) when proposing feature work or foundational admission.


Read the [mandate](constitution/foundational-directive.md), [Phase II directive](constitution/phase-ii-directive.md), [Phase III directive](constitution/phase-iii-directive.md), [Phase IV directive](constitution/phase-iv-directive.md), [engineering requirements](constitution/engineering-requirements.md) and [decisions](decisions/register.md) before extending this workspace. Keep architectural work here. The human architect approved Phase III and the Folio investigation. The [Phase V directive](constitution/phase-v-directive.md) authorises the core editor investigation. Phase V concludes at human review. Preserve historical reports as dated evidence.

- The roadmap directive records I1 (including I1-C/D) as complete. Apply [Development Through Architectural Leverage and bilateral contract qualification](constitution/architectural-leverage.md) when selecting and qualifying subsequent work. The [I2 brief](specifications/chrysalis-i/i2-brief.md) was approved for construction on 8 December 2026. The reviewed I2 implementation is the authorised baseline for I3. The I3 directive authorises the Block Topology Laboratory and its capability qualification. [I3 delivery](chrysalis-i/I3.md)
- The I1-C directive authorises consolidation, qualification and a minimal SolidJS host for independent review. The subsequent I2 directive authorises the local application and persistence host. [I1-C record](chrysalis-i/CONSOLIDATION.md)
- The I1 Trial Implementation directive authorises the bounded clean-room trial in [chrysalis-i](chrysalis-i/README.md). Keep the surrounding architecture workspace documentary. Diagram source and explicitly labelled pseudocode belong next to the explanation they support.
- Attribute observed behaviour to a repository revision and a named symbol or test. Record the workload and environment for measurements. Treat older guides as leads to verify.
- Label each model AS-IS, TO-BE or TRANSITION. Keep one identifier for each architectural entity across diagrams. Update passports, links, the matrix and question register together when a boundary changes.
- Preserve user terminology. Record collisions in the glossary. Add a layer only when a concrete responsibility and a caller justify it.
- Reserve approval for a recorded human decision. When scope, compatibility or interaction policy is unresolved, state the alternatives, consequences and evidence required.

Apply the [Human Legibility and Design Assurance standard](constitution/human-legibility.md) throughout Chrysalis. The first audit was returned for comprehensive reform. The foundational design assurance gate was satisfied for I5 on 9 December 2026. Each construction stage retains its source-level qualification obligations.

Include a Glossary in each human-maintained file. Explain specialised terms briefly in their local context and link their stable identifiers in the [project glossary](ontology/glossary.md). Explain the coordinate unit, origin and lifetime wherever a term has several meanings. Keep schema-valid documentation in configuration files and preserve generated artifacts as evidence. Check glossary references alongside function contracts.

A significant function’s name must identify its action and the object or unit it acts on. Test the name and signature before reading the comment. For example, getOrMaterialiseCell signals a possible allocation, and reconcileCellsAfterTextReplacement identifies a projection update after a committed edit. Keep established SDK entry points compatible and give their internal implementations descriptive names.

Check real callers as well as definitions. Start significant function documentation with what the operation does for its caller. Follow with conditional work, units, effects, lifetime and rationale. Document each nontrivial data member at its declaration, including private state, union branches, SDK descriptors, event and persistence fields. A counter must identify the event and unit it charges, its exclusions, and whether it is cumulative or a current quantity. Verify these statements against the writer of the field.

For all Chrysalis coding work, include purpose-first pseudocode in the source comments for significant operations you add or change. Follow real callers, helpers and state until you can explain the job each stage does in terms the reader can understand on its own. Name what the caller supplies and gets back. Use a small concrete scenario that shows an observable consequence, including the meaning of any consequential branch, refusal, notification or lifetime boundary. For example, after inserting text before “B”, a reader can find the same Cell object for “B” at its new scalar index. Keep straightforward functions to a short purpose statement and update the pseudocode when its behaviour changes. [Core example](chrysalis-i/core/cells.ts)

Apply Design Inspectability and Cumulative Engineering Intelligence at each increment. Use the [consolidated standard](constitution/human-legibility.md) to examine responsibilities, dependencies, state topology and mutation flow before changing implementation. Document invariants, failure boundaries and meaningful breakpoints at the owning code. Review every signature above six parameters and smaller signatures with broad captures. Maintain foundational passports, compare behaviour and measured work, and record independent findings. The human architect accepted the foundation on 9 December 2026 and authorised I5. See the [current gate](specifications/chrysalis-i/roadmap.md).

When changing a Chrysalis mutation, inspect the earliest observer, the last legal synchronous detail lookup, and terminal resource callbacks. Exercise a structural-only owner and a replay-retained editor when their lifetimes are affected. Maintain the actor port’s explicit allow-list and run the implementation type check plus the independent package consumer. [Consolidation contract](verification/foundational-design-consolidation/architecture.md)

## Glossary

- [Qualification](ontology/glossary.md#term-qualification) — Checks and evidence used to judge whether the stated requirements were met.
- [Folio](ontology/glossary.md#term-folio) — A series of source-reading experiments.
- [Capability](ontology/glossary.md#term-capability) — A named behaviour or participation a type offers.
- [Block](ontology/glossary.md#concept-block) — Compositional unit encapsulating content, intrinsic behaviour and presentation, with shared infrastructure available through contracts.
- [Passport](ontology/glossary.md#term-passport) — An architectural record of one concept or structure, naming its identity, authority, lifetime, collaborators and outstanding decisions.
- [Architectural layer](ontology/glossary.md#term-architecture-layer) — A grouping of responsibilities behind an interface used by other code.
- [Astra Assembly](ontology/glossary.md#term-astra-assembly) — The project’s name for source whose compressed form conceals a significant operation’s purpose, units, decisions or effects.
- [Model status](ontology/glossary.md#term-model-status) — AS-IS identifies traced behaviour at a stated baseline, TO-BE describes a proposed design, and TRANSITION relates an existing mechanism to the outcome under review.
