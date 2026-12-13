# Preliminary Findings and Architectural Questions

**I-A · 13 December 2026.** Historical observations are scoped to the pinned sources. Current dispositions below cite earlier qualification and apply only to the observed slice. Phase I-A establishes no fundamental constitutional violation in current Mutable. The historical export defects are proven at their own boundary and warrant explicit adverse controls in a later concordance.

## Triangulating meaning across generations

Compare a concrete research or composition activity through the generations in which it appears. Follow the model, actual writer and reader, and the experience available to a person. Compare what each manifestation expresses with the architect's testimony and with Mutable's current realised behaviour. A Semantica assertion records the accepted interpretation within its scope. Compare its premise with the witnesses and its outcome with the implementation. [Domain foundations](../../ontology/domain-foundations.md) · [Semantic Foundations revision](../../semantica/revisions/semantic-foundations.xml) · [Historical Authority Register](authority-register.md)

| Distinction | Historical manifestations and testimony | Contemporary evidence and a later discriminator |
| --- | --- | --- |
| Statement, source and characterisation | The architect recalls facta preceding text. The academic graph supports standalone Claims. The original Trait picker and Landucci exports connect an independently identified attribution to a passage and a characteristic Concept. | The earlier qualified import retains those distinctions for goldsmith, and I-C1 resolves a Trait mark to the attribution. In I-B and I-D, test whether a direct Claim can remain queryable without evidence and whether two same-label Traits with different attributions can coexist and be found by the intended roles. |
| Authored mark and graph-side knowledge | The Knockout intertext handler and typed Standoff paths expose mark-related graph links. The portable exporter filters some layers. The architect confirms Document authority over the authored mark and graph authority over independent enrichments. | Current Semantica expresses both authorities. I-D should compare what a rebuild reconstructs and what separately authored graph information remains. Withdrawal of an enriched mark remains an architectural question. |
| Identity, binding and presentation | The hand-authored Block-tree supplies a saved external Workspace reference and an experimental Embed builder. The successor's initial Solid milestone describes reconstructing the historical workspace. The architect identifies transclusion by its intentional source binding and allows contextual differences in the bound occurrence. | Compare the qualified native and external opening paths and their actual update and retirement behaviour in I-C. A reloadable file reference, a second mounted reading and a transclusion may each support a different activity. Ask which has continuity through source editing and renaming. |

These comparisons yield candidate diagnoses. **Deliberate evolution** follows a recorded choice to change meaning. **Enrichment** preserves the relevant distinctions while extending what the researcher can express or do. **Drift** is an unintentional change in meaning. It may show up as **impoverishment** of expression, **conflation** of distinct concepts, **inversion** of responsibility or **accretion** of an obligation the activity never required. Identify the first evidenced change and the consequence for a person or participating authority. Where intention or consequence is unsettled, retain the competing readings and seek an architectural disposition using a discriminating case. [Semantic Triangulation](../../constitution/semantic-triangulation.md#1-principle-of-semantic-triangulation)

## Export defects

| Historical export | Direct comparison | Writer evidence and consequence |
| --- | --- | --- |
| `agent_has_property.json` | All 910 ordered endpoint pairs exactly match `subset_of_concept.json`. The claimed Agent/Property pairs include Premises/Place, which occur in the Concept export. | `AgentService.AllAgentHasPropertyAsync` matches `subset_of_concept` and projects the results into an Agent/Property DTO. This export cannot establish ownership of historical values. Recover actual graph edges before making an ownership claim. [S26](specimens.md) |
| `property_at_time.json` | All 1,955 ordered endpoint pairs exactly match `type_of_property.json`. The nominal Time GUID in the first row is the PropertyType for Height (cms). | `PropertyService.AllPropertyAtTimeAsync` matches `type_of_property` and projects its target as Time. This export cannot establish dates of historical values. Keep the raw rows and obtain a corrected or original export before making those joins. [S27](specimens.md) |

The earlier SQLite qualification records quarantine of all 2,865 rows. That evidence supports preservation of the rejected payloads undertaken in that import. I-A independently verified the original endpoint-sequence comparison and named the two historical query sites. The audit did not rerun the import. [Qualification report](../../../docs/development/MUTABLE_LEGACY_IMPORT_PHASE_2_QUALIFICATION_REPORT.md)

The independent Savonarola observations show different dates in graph Time joins and portable witness entries. Those could express the event, an attribution or a bad historical association. The divergence is observable. Its explanation is currently **Unverified**. [W03](witnesses.md#w03-landucci-traits)

## Scoped dispositions

| Status | Observation and boundary |
| --- | --- |
| **GREEN — Conserved** | The goldsmith Claim's distinct GUID, Subject, AccordingTo, characteristic Concept and partial Time survived the previously qualified import for this record. This says nothing yet about the whole vocabulary, the semantics of participant order or the instrument coverage. [W03](witnesses.md#w03-landucci-traits) · [Import qualification](../../../docs/development/MUTABLE_LEGACY_IMPORT_PHASE_2_QUALIFICATION_REPORT.md) |
| **GREEN — Conserved** | Trait marks can resolve an identified attribution distinct from the characteristic label in the previously qualified I-C1 workflow. The underlying qualification included a wrong-target control and verified that normal typing bypassed archive lookups. [I-C1 Trait evidence](../emergence-ic1/traits.md) |
| **AMBER — Ambiguous** | A historical MetaRelation has identity and can be cited, while historical scripts explore a RelationshipStatement and an Agent-to-Agent shortcut. The three representations answer different queries. Mapping between them and present Relationship/Claim contracts needs a witness-led decision. [Questions](#questions-for-architectural-disposition) |
| **AMBER — Ambiguous** | External Workspace assembly and extraction demonstrate that filenames, slot IDs and content identity can diverge. The archived Embed builder supplies evidence of an experiment. It does not establish what kinds of shared updates the architect intended. [W07](witnesses.md#w07-external-workspace-binding) |
| **AMBER — Dormant** | The source-linked research instruments have recoverable queries and user flows. The earlier [research instruments study](../../atlas/knowledge/research-instruments.md) identifies incomplete successors for some combined explorations. Retest survivals at the level of a researcher task in I-E. |
| **Unverified** | Formal negation, epistemic status, canonical contradiction relations, original role-edge order/identity, authored graph annotation topology on live data and general referability of relationships remain unverified. The surviving evidence supports weaker, distinct propositions. |
| **Deferred** | A disposition for Universal Semantic Addressability, materialised Queries and further semantic architecture awaits separate mandate. The scoped Retirement Cleanup Ownership candidate remains experimental. Semantex production composition remains outside the accepted qualification. [Consolidation I](../consolidation-i/acceptance.md) |

No RED finding is assigned to current Mutable in I-A. The proven historical export errors concern a representation transfer. They are not evidence that the original live graph conflated those concepts, or that the gated rows reached current canonical state.

## Questions for architectural disposition

<a id="q1-can-a-claim-distinguish-role-circumstance-and-qualifier-independently"></a>

### Q1 · Can a Claim distinguish role, circumstance and qualifier independently?

- **Evidence.** The Cardinal Claim has five role-bearing edges and separate Concept and Time relations. A role type, parent Claim and a preceding Claim each use their own historical operation. Current import uses qualifier records for certain source families. [W02](witnesses.md#w02-cardinal-of-mantua) · [Knowledge inventory](knowledge.md)
- **Readings and consequences.** Where `At` and `From` are role-bearing participations, the role is part of the Claim's joinable description. Where an applicability qualifier limits an assertion as a whole, collapsing the two would obscure a research filter. Independent representability may be required even when the same Entity can serve both.
- **Discriminating case.** Ask for Francesco Gonzaga's journeys through Florence and for Claims that only apply in Florence. Add a case in which Florence appears both ways. Which queries and editable roles must stay independent? I-B can measure the distinction once the architect confirms its intended uses.

<a id="q2-what-constitutes-the-identity-of-a-relationship-that-is-itself-cited"></a>

### Q2 · What constitutes the identity of a relationship that is itself cited?

- **Evidence.** Landucci's writer/text MetaRelation has its own GUID. A historical Standoff relation can target that node. The conversion script copies properties to a RelationshipStatement, then transfers Time and Standoff links. Another script joins shortcut edges back to the identified node by GUID. [W05](witnesses.md#w05-landucci-and-the-diary) · [S09–S10](specimens.md)
- **Readings and consequences.** A citation may be to the identified assertion about the two Agents, or to traversal of a particular directional association in a representation. The former must survive a change in projection. The latter needs clear direction and endpoint semantics, potentially narrower than universal addressability.
- **Discriminating case.** Give the same endpoints two writer/text relations with different evidence and Time. A mark cites only the second. When renaming the schema or deriving a shortcut, which identity may the mark continue to cite? This answer governs I-B's comparison of node, edge and typed projection.

<a id="q3-what-did-distributing-markup-into-the-graph-authorise"></a>

### Q3 · What did distributing markup into the graph authorise?

- **Evidence.** The 2022 witness says markup in the graph enables queries. AC has identified Standoff nodes, occurrence extents and links to Claims, comments, intertext and containment. Its exporter purposefully omits some annotation layers. Current confirmed foundations preserve sovereignty and permit an unresolved graph target to coexist with a valid Document. [2022 witness](../../history/intellectual-history.md#4-dated-witnesses) · [Knowledge inventory](knowledge.md) · [Domain foundations](../../ontology/domain-foundations.md#2-standoff-the-same-mark-in-two-different-worlds)
- **Readings and consequences.** The architect already distinguishes a rebuildable representation of an authored mark from independent graph enrichments. The lifecycle question begins once an authored mark is withdrawn. An established independent enrichment might retain a separately addressable source stub, or persist as graph knowledge with an unresolved source citation. These choices give readers different navigation and maintenance outcomes. The historical code alone cannot choose a policy.
- **Discriminating case.** Annotate a passage, attach a graph-only comment link to that exact mark, then shorten or withdraw the mark while the Claim stays. What should remain addressable, who can edit it, and how should a missing occurrence be presented? A typed interface cannot settle the intended ownership on its own.

<a id="q4-what-does-the-historical-external-binding-promise-about-a-shared-block"></a>

### Q4 · What does the historical external binding promise about a shared Block?

- **Evidence.** External Workspace JSON omits a Document's children and reconstructs them by loading its path. Extraction writes a second file containing the serialized Block ID. The incomplete Embed builder hints at another occurrence. [Compositional inventory](composition.md) · [W07](witnesses.md#w07-external-workspace-binding)
- **Readings and consequences.** A file-loaded reference can intentionally reconstitute content on open. A live transclusion is a bound occurrence of an authoritative Block and may need identity-driven update and retirement. Independent duplication can share initial contents with a different lifecycle. Equal identifiers in a historical DTO are insufficient to distinguish the operations.
- **Discriminating case.** Open a source and two embeddings, edit the source, rename its file, and extract a duplicate with identical words. Which edit and rename should each occurrence observe? Which identities may change? Ask for desired semantics beyond the architect-confirmed distinction between content equivalence, identity and an intentional binding.

<a id="q5-how-should-conflicting-time-evidence-and-divergent-attributions-be-presented"></a>

### Q5 · How should conflicting time evidence and divergent attributions be presented?

- **Evidence.** Savonarola's subject is the same in both Traits, while speakers, graph Times and portable dates differ. W04 shows that a historical Time carries partial components and can be shared by multiple Claims and a text mark. [W03–W04](witnesses.md)
- **Readings and consequences.** A graph Time could date the event, the expressed opinion, or a researcher's contextual qualification. Treating all three as the diary entry date would erase uncertainty. Keeping each source independently visible may suffice where the relation between them is not known.
- **Discriminating case.** Present the 1471 Time join next to the 1497 witness. Can a researcher select “witness dates” versus “qualified event dates” and inspect the disagreement without changing either record? Ask which distinction is intentional and which source the architect can identify as erroneous.

## Glossary

- [Semantic Triangulation](../../ontology/glossary.md#concept-semantic-triangulation) — Compare readings through cases that would yield different meanings or behaviour.
- [Architectural Mandate](../../ontology/glossary.md#principle-architectural-mandate) — Authority to settle consequential architectural intent.
- [Qualification](../../ontology/glossary.md#term-qualification) — Evidence tied to a specific observation and revision.
