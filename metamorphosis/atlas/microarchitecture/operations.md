# Operations beneath TEXT

Each row is an entity entry at L4–L6. The parent links navigate upward. The linked specification and test or source provide its passport details and review witness. These are decomposition points for human review, with no implied class layout.

<a id="mut"></a>
### MUT · Mutation processing

Parent [TEXT](../../ontology/entity-catalogue.md#text). Depends on [TX](../../ontology/entity-catalogue.md#tx), [SEL](../../ontology/entity-catalogue.md#sel) and [RANGE](../../ontology/entity-catalogue.md#range). A committed edit accepts a valid target, preimage and intention and produces a coherent logical result, transformed annotations and history. A projection patch has no authoring side effects. [Map II.4](../../specifications/block-synchronisation.md#change) · [Locality intent](../../constitution/design-intents.md#dir-005) · [Boundary decision](../../decisions/register.md#adr-001) · [Q5](../../progress/open-questions.md#q5)

| Constituent | AS-IS evidence | TO-BE behavioural witness / open issue |
|---|---|---|
| <a id="insert"></a>INS · Insert into a gap | [Numeric rules](../../archaeology/reference-anchors/INDEX.md#a18) | Add a character before a range. Preserve both resident endpoints locally and update current logical positions, with zero unrelated range visits on a qualified path. |
| <a id="delete"></a>DEL · Delete an extent | [Endpoint owner lookup](../../archaeology/reference-anchors/INDEX.md#a39) | Delete one endpoint, then both. Check surviving contents, type-specific consumption and inverse. |
| <a id="replace"></a>REPL · Replace a selection | [Replacement examples](mutation.md) | Test a whole ordinary extent, durable passage and point with both affinities. Both editable peers agree on the result. |
| <a id="split"></a>SPLIT · Partition a Block | [Cross-block tests](../../archaeology/reference-anchors/INDEX.md#a33) | Verify ownership of prefix/suffix, new Block identity, boundary properties, caret destination and one coherent undo. Segment identity open. |
| <a id="merge"></a>JOIN · Join compatible Blocks | [Cross-block tests](../../archaeology/reference-anchors/INDEX.md#a33) | Join on a shared placement. Identify which references survive, which are unresolved and how old segments restore. |
| <a id="affinity"></a>AFF · Resolve a point at the cut | [Point policy](../../archaeology/reference-anchors/INDEX.md#a18) | At a left cut ordinary after-affine point can be consumed; a Ghost can remain at the cut. Try empty text and legacy point form. |

<a id="geom-ops"></a>
### GEOM · Measure, cache and invalidate

Parent [GEOM](../../ontology/entity-catalogue.md#geom). Inputs include a resolved range, current occurrence and local layout assumptions. The output is usable fragments or a known unavailable state. [Geometry map](rendering.md) · [Scroll transition](../../specifications/block-synchronisation.md#scenario-d) · [Representational intent](../../constitution/design-intents.md#dir-004) · [Q6](../../progress/open-questions.md#q6)

| Constituent | AS-IS evidence | TO-BE operational witness |
|---|---|---|
| <a id="measure"></a>MEASURE · Read local geometry | [Range fragments](../../archaeology/reference-anchors/INDEX.md#a21) | Two consumers in one mount use a common valid origin and fragments. Compare bidi gaps and wraps. |
| <a id="cache"></a>CACHE · Reuse valid layout | [Geometry stamp](../../archaeology/reference-anchors/INDEX.md#a50) | With source fixed, change width, transform or font. The correct reuse decision may differ for each measurement space. |
| <a id="invalidate"></a>INVALIDATE · Mark affected layout stale | [Render evidence](../../archaeology/historical-lessons.md) | Reflow a visible peer while another is hidden. Rebuild on valid demand and discard delayed callbacks on release. |

<a id="prop-ops"></a>
### PROP · Bind, transform and retire

Parent [PROP](../../ontology/entity-catalogue.md#prop). [DIR-001](../../constitution/design-intents.md#dir-001) · [ADR-001](../../decisions/register.md#adr-001) · [Q5](../../progress/open-questions.md#q5)

| Constituent | Study | Verification |
|---|---|---|
| BIND · bind an authored range to resident endpoints | [Persistent and resident representations](../../specifications/text-materialisation.md#resident) | Reconstruct both endpoints in two streams with distinct runtime identities. |
| RANGE · transform extents and points | [Boundary cases](../../specifications/text-materialisation.md#endpoints) | Test [point affinity](#affinity) and complete consumption. |
| RETIRE · property lifecycle and Ghost provenance | [Retirement and restoration](mutation.md) | Distinguish exact Undo from a new restored historical fragment. |

[Parent Atlas](../INDEX.md) · [Domain and operation coverage](../../progress/entity-coverage.md#text)

## Glossary

- [Witness](../../ontology/glossary.md#term-witness) — In the archaeology records, a witness states what a cited artifact demonstrates and where that inference stops.
- [Ghost](../../ontology/glossary.md#concept-ghost) — Retired text or material with source provenance and optional anchors.
- [Endpoint affinity](../../ontology/glossary.md#term-affinity) — The side of a gap an endpoint follows when text is inserted exactly there.
- [Position / Range](../../ontology/glossary.md#concept-position) — A boundary or extent whose unit, origin and endpoint rules must be specified.
- [Passport](../../ontology/glossary.md#term-passport) — An architectural record of one concept or structure, naming its identity, authority, lifetime, collaborators and outstanding decisions.
- [Block](../../ontology/glossary.md#concept-block) — Compositional unit encapsulating content, intrinsic behaviour and presentation, with shared infrastructure available through contracts.
- [Model status](../../ontology/glossary.md#term-model-status) — AS-IS identifies traced behaviour at a stated baseline, TO-BE describes a proposed design, and TRANSITION relates an existing mechanism to the outcome under review.
