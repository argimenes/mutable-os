# CARDex as a semantic knowledge workbench

**Phase III-B · architecture for review.** A researcher investigating an attribution should be able to find both rival Claims, identify the speaker and cited passage for each, change one participant, and explain afterwards which assertion changed. CARDex provides the space for this extended work. The same edit begun in Pivot should reach the same semantic authority. The following comparison distinguishes observed source paths from proposals. [Current CARDex](../atlas/knowledge/interactions.md#cardex) · [Historical administration](../archaeology/academic-admin-slices.md) · [Semantic operations OP01–22](semantic-operations.md)

<a id="matrix"></a>
### Comparative capability matrix

**Implemented** designates a traceable path in the inspected source. **Partial** identifies a specific missing or mismatched step. **Not located** bounds the finding to the examined sources. **Requires investigation** identifies evidence needed for a decision. The final column contains proposals for review.

| Capability | Academic Codex | Current Mutable | Metamorphosis direction and shared operation |
|---|---|---|---|
| Names, aliases, authority references | Implemented Agent name/alias administration, external authority lookup and contextual selection. The source spelling can differ. [HX04](../archaeology/academic-codex-sources.md#hx04) | Implemented Entity identity detail and alias curation, Scry name/alias discovery. External lookup parity requires investigation. [A56](../archaeology/reference-anchors/INDEX.md#a56) | Inspect homonyms, display authority IDs and retain attribution for an alias. Keep rename, bind and rebind distinct. OP01–02, 06–07. |
| Classification and hierarchies | Implemented type and concept pickers plus parent/subset traversal. Domain type, hierarchy edge and folder placement carry different meanings. [HX06](../archaeology/academic-codex-sources.md#hx06) | Implemented Entity reclassification and Concept-target validation. General vocabulary hierarchy workbench not located. [Semantic ontology](../ontology/semantic-knowledge.md) | Browse ancestry with relation type and scope visible. Check dependent records before reclassification, and cycle policy before reparenting. OP04, 15–16. |
| Claims and repeated participants | Implemented Claim forms, graph view, separately addressable acted-in role edits. Partial round trip for the aggregate form. [HX01](../archaeology/academic-codex-sources.md#hx01) | Implemented Claim detail/create, shared semantic service and identified participant rows. A recovered Claim repeats one referent in two roles. [A58](../archaeology/reference-anchors/INDEX.md#a58) | Show the assertion, child roles, order, speaker and separate recording actor. Support editing a single occurrence and retaining a rival Claim. OP09–10. |
| Qualifications and Time | Implemented typed time/type relations and partial dates with an expression. Different writers admit different fields. [HX01](../archaeology/academic-codex-sources.md#hx01) · [HX06](../archaeology/academic-codex-sources.md#hx06) | Implemented identified qualifier children, type-of / at-time constraints and Time extensions. Detail display and service authoring have different coverage. [A57](../archaeology/reference-anchors/INDEX.md#a57) | Expose a validated child editor. Preserve literal, precision, uncertainty and evidence. Show missing dates when displaying an ordered timeline. OP10–12, 19. |
| Trait authoring and hierarchical search | Implemented QuickAdd of Subject, AccordingTo, characteristic and Time. Search can include narrower characteristics. [HX02](../archaeology/academic-codex-sources.md#hx02) | Implemented Trait as a typed Claim and contextual trait inspection. Equivalent descendant search requires investigation. [Trait](../ontology/semantic-knowledge.md#trait) | Filter a vocabulary by descendants while displaying which characteristic each source actually attributes. Preserve disagreement and attribution. OP09–12, 16. |
| Relationships and MetaRelations | Implemented contextual QuickAdd, relation type, dominant/subordinate roles and graph display. Reification script records historical intent. [HX03](../archaeology/academic-codex-sources.md#hx03) | Implemented identified directed edges and independent Claim aggregates. CARDex and Pivot expose relationships. [A64](../archaeology/reference-anchors/INDEX.md#a64) | Preserve parallel edges, self-links, time and competing assertions. Preview any conversion to a Claim including information it cannot represent. OP09–15, 22. |
| Evidence, passage navigation, provenance | Implemented Claim–standoff–Text paths and sentence results. Some clicks open the Text by GUID only. [HX08](../archaeology/academic-codex-sources.md#hx08) | Implemented evidence children with version proof and separate Mention navigation. Direct reveal from an inspected ClaimEvidence child is partial. [A91](../archaeology/reference-anchors/INDEX.md#a91) | Add a source inspector with exact, stale, ambiguous and unavailable outcomes. Display speaker, source author, importer and editor separately when known. OP12, 18. |
| DataSets, DataPoints and quantitative work | Implemented set browsing, subset traversal, observation forms with citation, raw value and linked dimensions. Chart witnesses include counts and stored percentages. [HX05](../archaeology/academic-codex-sources.md#hx05) | Implemented typed values, ordered dimensions and membership. Comparable general-purpose chart and hierarchy UX not located in CARDex. [Quantity](../ontology/semantic-knowledge.md#quantity) | Separate inclusion, measurement, interpretation and aggregation. Select a mark to inspect underlying observations and units. OP16–19. |
| Graph, geographic, temporal and linguistic search | Implemented specialised controls and queries. Projection assumptions include positional coordinates and name-based graph keys. Some result-to-passage paths are partial. [Research instruments](../atlas/knowledge/research-instruments.md) | Implemented local graphs, linked references, saved passage retrieval and record browsing. Historical cross-layer query suite not located as a CARDex feature. [A68](../archaeology/reference-anchors/INDEX.md#a68) · [A70](../archaeology/reference-anchors/INDEX.md#a70) | Display question, unit and coverage; offer compatible projections, identity-preserving selection and verified source return. OP15–19. |
| Record reconciliation and bulk review | Partial. Agent transfer moves five named families with separate outcomes; general equivalence, rollback and complete reference repair remain unverified. [HX04](../archaeology/academic-codex-sources.md#hx04) | Implemented selected retire/restore operations. General cross-owner merge/reconciliation is proposed. [Current operations](semantic-operations.md#entities) | Compare records and origin, preview affected dependants, allow keep both and defer. Report outcome for each owner and recover interrupted acceptance. OP03, 05, 20–22. |
| Deletion, restoration and validation | Implemented Delete/Undelete in selected controllers, separate purge paths, MVC model checks and vector endpoint resolution. Deployment permissions require investigation. [Administration](../archaeology/academic-admin-slices.md) | Implemented confirmed soft deletion/restore and scoped semantic validation, revision checks and ledgered operations where supported. [A60](../archaeology/reference-anchors/INDEX.md#a60) | Explain separately unlinking, retiring a referent and removing an observation. Show invariant, scope and recovery before commit. OP04–05, 10, 14. |
| Corpus organisation, snapshots and sharing | Implemented Section, folder and Agent snapshot routes. A portable versioned *query definition* or complete query-result snapshot lifecycle was not located. [HX04](../archaeology/academic-codex-sources.md#hx04) · [HX11](../archaeology/academic-codex-sources.md#hx11) | Implemented scoped vault, saved retrieval and selected Ink exchange. General Dossier curation and versioned research-query sharing are proposed. [Exchange](workspace-exchange.md) | Specify which definition, bindings, results, evidence and omission manifest travel. Preserve what a scholar saw independently of later reruns. OP16, 19–22. |

<a id="workbench"></a>
### Workbench entities and interaction

| Proposed role | Identity, ownership and lifecycle | Failure or cancellation |
|---|---|---|
| CARDex session · APPSESSION | Owns browse filters, selection, history of inspected subjects and open panels. A selected record uses its canonical GUID and authority. A session may open several records. | Reopening a stale selection preserves the search and reports the record's current status. |
| Record draft | Scoped to one intended authoring operation and base version(s). Identifies edited children by their own identity. New Claim creation can stage multiple participants, qualifiers and evidence references. | Cancellation drops the draft. If a checked version changed, retain proposed edits and present the differences for review. |
| Review selection | A finite set of identified candidates, their revisions, origin, affected owners and explicit per-item choices. A query describes how candidates were discovered. Freeze membership before confirmation. | A changed candidate must be rechecked. Recovery identifies completed, pending and failed operations and their receipts. |
| Query and projection | The query can acquire its own identity if it must be saved or exchanged. An evaluation has a declared grain and coverage. The viewer holds selection, display state and a scoped lease. | Incompatible projections explain which required data is absent. Release fetches and ignore late results after switching scope. [Viewer passports](../atlas/knowledge/research-instruments.md#projection) |

**Proposed visual anatomy.** The three regions can also be successive views in a small Window. The requirement is that a researcher can return to the same filtered results and understand what was selected.

```text
Browse and scope             Inspect Claim                    Inspect evidence
┌─────────────────────────┐  ┌─────────────────────────────┐  ┌────────────────────────┐
│ Vault / corpus / filters│  │ Expression · type · revision│  │ Citation and excerpt   │
│ People, Claims, vocab.  │  │ Subject       [referent]    │  │ Document / Block       │
│ Results and coverage    │→ │ AccordingTo   [referent]    │→ │ Version and range proof│
│ Compare selected records│  │ Time · qualifiers · evidence│  │ Reveal source / Return │
│ Run or recall a query   │  │ Edit role / inspect history │  │ Review changed passage │
└─────────────────────────┘  └─────────────────────────────┘  └────────────────────────┘
          └─ review selected candidates → dependencies → choices → outcomes ─┘
```

```mermaid
flowchart LR
 S["CARDex session"] -->|selects by identity| C["Claim"]
 S -->|opens| D["Record draft"]
 D -->|names child and base versions| P["Participant incidence"]
 C --> P
 C --> E["Evidence child"]
 E -->|resolve source proof| B["Document passage"]
 S --> R["Review selection"]
 R -->|accepted operation| K["Owning semantic authority"]
 K -->|receipt or conflict| S
```

**Edit one role while comparing rival Claims.** Select two attributions of the same passage. Pin each Claim's identity, keep both speakers visible, and inspect the source proof. Revise the second participant in the first Claim. The draft names that child, the intended referent and role, and the applicable revisions. On confirmation the authority checks parent, child and target. Success refreshes the affected Claim and returns its receipt where supported. A concurrent edit reopens the comparison with the draft intact. The second Claim, even with the same source and participant, has its own history. These are proposed interaction requirements over OP10–12. [Recovered repeated-participant example](../ontology/semantic-knowledge.md#statement)

**Review a possible duplicate across many records.** From a scoped search, select the two candidate identities. Inspect aliases, external identifiers, Claim roles, references in Documents, provenance and links that might point outside the workspace. Stage a survivor mapping, retain both, or defer. Preview the number and kind of affected records per owner and mark missing coverage. The local knowledge authority can accept validated semantic changes. A source Document owner must separately author any changed binding and manual Save controls its durability. Keep attribution and mappings inspectable even if one owner succeeds and another refuses. A retry should resume from recorded outcomes. A reversible bulk change across multiple authorities remains an open design problem. [Reconciliation](workspace-exchange.md) · [Authority boundaries](text-graph-authority.md)

### Responsibilities across interfaces

| Entry point | What the researcher brings and what the surface owns |
|---|---|
| Scry / Linked Entity References | Scry starts from a command, query or selected wording and can resolve a referent. Link Entity Reference authors a binding. The Linked Entity References list inventories existing occurrences and can reveal them in the current Document. CARDex can open the same referent or request verified source navigation. The Document owns a rebind. |
| Pivot / Gloss | Pivot inspects a referent in passage context and can open shared semantic forms. Gloss records a reading or local argument. Promoting an interpretation to a Claim requires an explicit decision about participants, attribution and evidence. |
| CARDex / Dossier | CARDex exposes broad record search, validated editing, reconciliation and query inspection. A proposed Dossier owns the curator's selection, order and commentary and can cite a live query or capture what a scholar saw. Its current CARDex tab is a placeholder. |
| Thesis / Dialectic | Thesis develops an identified Proposition. Dialectic explores material through conversation and suggestions. Both may inspect sources and propose semantic changes. Acceptance uses the owning operation and preserves authorship. |
| Cavern | Establishes vault scope and service availability. On a switch, each session must revalidate its targets and invalidate old reads. Cross-vault reconciliation is an explicit exchange decision. |

The reusable unit is the semantic operation with its owner, validation and recovery rules. Browse state, draft comparison, selected chart mark and argument layout belong to their respective surfaces. Open expensive detail or viewer queries on demand. A closed workbench cannot require a scan when a researcher types into an unrelated Document. [Phase III interaction traces](../atlas/knowledge/interactions.md) · [Evidence and locality workloads](../verification/knowledge-workloads.md)

## Glossary

- [Trait](../ontology/glossary.md#concept-trait) — CARDex counts distinct participated Claims whose typename is Trait.
- [Claim / Claim Qualifier](../ontology/glossary.md#concept-claim) — A Claim is an authored assertion. A Claim Qualifier connects that assertion with a qualifying Entity and its role.
- [Vault / Cavern / Space](../ontology/glossary.md#concept-vault) — A Vault establishes storage and knowledge scope. Cavern startup selects a folder and session. A Scroll Space is an authored arrangement with its own binding and history.
- [State owner](../ontology/glossary.md#term-authority) — The participant responsible for the authoritative version of a particular resource and for admitting changes to it.
- [Capability / permission](../ontology/glossary.md#concept-capability) — A capability makes an operation available for a target. Permission determines whether the current caller may invoke it.
- [Selection / caret](../ontology/glossary.md#concept-selection) — A selection records an anchor and head in an occurrence, including direction. A caret denotes the insertion boundary of a collapsed selection.
