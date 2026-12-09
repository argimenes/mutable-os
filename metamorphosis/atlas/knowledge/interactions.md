# Knowledge interaction Atlas

**UX · L3–L5 · interaction model.** A researcher may begin with a word, a record, a question or a particular source. At every handoff carry enough context to identify what is selected, which owner can change it, and how to recover if that selection is stale. [Operation catalogue](../../specifications/semantic-operations.md) · [Authority matrix](../../specifications/text-graph-authority.md)

<a id="scry"></a>
### Scry · discover a command or bind source wording

**AS-IS.** The source editor owns the selected text, caret and provisional boundaries. The anchored interaction owns its query, candidate and review selection. Slash opens command discovery, including Entity resolution, Document links and saved passage search where available. The bounded invocation recogniser supports @ for an Entity. In the spaced-colon grammar the left side supplies Mention wording, the right an independent query, with @ for session scope, # for Document scope and + for explicit creation. Candidate ranking uses identity, name, alias discovery, frequency and recency according to scope. A result identifying a referent and a hit identifying a passage have different commit actions. [A62](../../archaeology/reference-anchors/INDEX.md#a62)

Square brackets choose canonical replacement and binding. Round brackets preserve literal enclosed wording, including whitespace. Invocation captures the selection, the next word or an empty insertion point. A person can move either boundary, edit a query without changing the selection, resume following the source, navigate candidates with the keyboard and review multiple source occurrences before binding. Control+A enters reviewed annotation in the interaction. Cancelling releases provisional markers. Confirming rechecks source, overlaps and selected GUID, then commits one Document Undo unit. Alias creation is a separate canonical action. Switching owners or receiving a late search result cannot author a binding for the old selection. [A62](../../archaeology/reference-anchors/INDEX.md#a62)

```mermaid
flowchart LR
 S["Capture source"] --> Q["Choose command or Entity mode"]
 Q --> L["Search names and aliases"]
 L --> B["Choose referent and wording policy"]
 B --> R["Review one or several live occurrences"]
 R -->|valid| D["Document transaction and Undo"]
 R -->|cancel or stale| X["dismiss or reacquire source"]
```

<a id="cardex"></a>
### CARDex · inspect records and edit selected knowledge

A table query owns text/regex, sort, filters, paging and selected identity. Local editor focus stays within the active control. Global count sorting requires the right unit and query scope. An invalid or excessive regex has an error/termination path. Selecting an Entity opens Identity, Documents, Mentions, Claims and Relationships. The Dossier tab reserves a place for future curation. Detail panes fetch on demand, filter by context, edit canonical data and expose selected linked sources. Document rows, joined occurrences and standalone associations answer different questions. Rename/alias edits, creation of Claims and directed Relationships, and confirmed soft deletion/restoration alter canonical records. Revising a local draft or opening a tab alone does not. Preserve the user's query after a conflict and reload identified records for comparison. Verify current source before focusing a highlight. [A64](../../archaeology/reference-anchors/INDEX.md#a64)

```mermaid
flowchart LR
 F["Table query, filters and sort"] --> I["Select Entity GUID"]
 I --> T["Open a detail tab"]
 T -->|Mentions or Documents| S["verify source and navigate"]
 T -->|Claim or Relationship| E["edit draft and validate revision"]
 E --> K["canonical write and refreshed detail"]
 I -->|retire or restore| R["inspect dependencies and confirm"]
```

<a id="pivot"></a>
### Pivot · inspect or edit at an anchored occurrence

Alt-click a Mention, invoke the contextual command or use the keyboard shortcut (Alt+Shift+P). Resolve the anchor to the source occurrence and Entity. The anchored face summarises available material. Expand a panel for Mentions, Claims, Traits, Relations or provenance. Navigation and panel geometry belong to the occurrence. A canonical edit belongs to its Entity/Claim/Relationship authority. Rebinding the selected Mention belongs to the source Document. Some panels reuse CARDex details and create records through those forms. Read or confirm the affected owner before releasing an anchor with pending work. Missing bindings, stale selection, inaccessible vault and changed evidence require recoverable status. Anchored drawing and pointer gestures do not define the semantic operations. [A65](../../archaeology/reference-anchors/INDEX.md#a65)

```mermaid
flowchart LR
 M["Mention under pointer or caret"] --> A["resolve local anchor"]
 A --> P["Pivot synopsis"] --> D["open one panel"]
 D -->|relink source| B["Document binding"]
 D -->|create or edit assertion| K["canonical service"]
 D -->|inspect evidence| N["verify and navigate"]
```

<a id="gloss"></a>
### Gloss · lightweight interpretation while reading

Select a passage and invoke Gloss through the command, toolbar or shortcut. The local composer owns raw input. The first colon separates a type label from its text. Starter types include entity, thesis, claim, counter-argument, evidence, premise and assumption. Preserve the author's wording, including unknown types. The authored definition and segment(s) attach to the Document. Selection disambiguates overlapping material. A local register, relationship authoring, argument explorer and graph view can connect or navigate Glosses. Unsaved work is visible to the owning editor. Changing a link or committing a Gloss uses Document history and manual Save. Cancel a draft or reselect a vanished target. Promoting an interpretation to a workspace Claim would require a deliberate authoring operation, chosen participants and passage proof. A prefix alone cannot establish that promotion. [A66](../../archaeology/reference-anchors/INDEX.md#a66)

```mermaid
flowchart LR
 S["Selected passage"] --> C["Gloss composer: type and wording"]
 C --> D["Document-scoped definition and segment"]
 D --> A["local argument links and graph"] --> S
 D -. deliberate promotion proposal .-> K["Claim and evidence review"]
```

<a id="ler"></a>
### Linked Entity References · inspect this Document's referents

The Document list opens from backlinks/Entity references. It observes authored reference membership and counts per Entity. A separate summary query can add workspace graph counts. Sort by name, local count or graph count. Hover/step through current occurrences with temporary range decorations and resolve the actual live range when revealing it. From a chosen occurrence inspect its context or invoke Pivot. Focus remains with the active list or source control according to action. Coalesce real membership changes. Offset-only typing does not justify rebuilding the inventory. Keep local results available when canonical summaries fail or coverage is incomplete. The similarly named **Link Entity Reference** authoring interface binds a source and is shared with Scry. [A63](../../archaeology/reference-anchors/INDEX.md#a63) · [A62](../../archaeology/reference-anchors/INDEX.md#a62)

```mermaid
flowchart LR
 D["Active Document properties"] --> I["inventory by referent"]
 K["workspace summary query"] --> L["list with separately scoped counts"]
 I --> L --> H["hover or step to current occurrence"]
 H --> P["source highlight and contextual inspection"]
```

<a id="fields"></a>
### Dynamic fields, micro-transclusions and templates · design investigation

A general authored field syntax or template engine for semantic projection was not verified. Consider the **illustrative notation only** `{{entity E / name}}` embedded in a catalogue template. The researcher selects an identified target and field, previews its current value and chooses live or snapshot. The Document would own the reference/placement or the inserted snapshot. The Entity would own its current name. A live micro-transclusion should subscribe to the addressed field only while required. A snapshot records the value and source revision at insertion. A missing target or unavailable field should show an unresolved reference with inspect/rebind actions. Preserve the template or token on export. Exact grammar, escaping, type checking, editability, copy and print semantics remain open. Present Scry syntax invokes commands and is a poor basis for inferring a durable template syntax. [Projections](../../specifications/semantic-operations.md#queries) · [Representation passports](../../ontology/resource-model.md)

```mermaid
flowchart LR
 T["Authored template or field reference"] --> R{"Target and field resolve?"}
 R -->|no| U["unresolved reference and repair"]
 R -->|yes| V["preview with revision"]
 V -->|live| L["view dependent on target field"]
 V -->|snapshot| S["authored copy with provenance"]
```

### Graph exploration and scholarly applications

| Entry, input owner and user intent | Read, action, persistence and navigation | Failure / limits |
|---|---|---|
| Select a node in a Flint or Gloss graph to inspect its neighbourhood. The graph owns focus, expansion and filter state. | Traverse selected relationships/argument links. Follow an identified node to detail or its source. Preserve direction, role, multiplicity and current scope. | Historical agent-neighbour views, current local graph views and SQL relationship queries have different coverage. Scroll Space cartography already samples owned structure and enriches selected resources with bounded ClaimEvidence queries. Proposed workspace-wide exploration needs bounded expansion, paging, cancellation and a visible frontier. A sampled graph cannot establish completeness. [A70](../../archaeology/reference-anchors/INDEX.md#a70) |
| Thesis begins from a selection or a Proposition draft. Its draft owns text/annotations. | Transfer supported selection material and preserve passage evidence. Authored Propositions are independently identifiable scholarly objects. Navigate to cited context when proof holds. | Validate transferred annotations and source version. Distinguish a Thesis Proposition from a Claim and from the originating selection. [A67](../../archaeology/reference-anchors/INDEX.md#a67) |
| Dialectic contribution or semantic review. Conversation owns turn context, the researcher owns acceptance. | Inspect structured suggestions in a conversation, choose source context and use supported semantic authoring actions. Retain the participant, contribution and source proof. | A provider response can be stale or unsupported. Ask for review or retain a draft. AI inference cannot establish authorship by the local researcher. [A67](../../archaeology/reference-anchors/INDEX.md#a67) · [Retrieval](../../archaeology/knowledge-persistence.md) |
| Dossier curator selects sources, Claims or Trails. Proposed Dossier owns a curated selection/order/commentary. | Inspect references and preserve provenance when assembling a package. A linked source can have its own lifecycle and licence. | Placeholder tab verified. Full membership, permissions, revision, export and recovery remain design work. [A64](../../archaeology/reference-anchors/INDEX.md#a64) · [Exchange](../../specifications/workspace-exchange.md) |

<a id="workflows"></a>
### A researcher goes from a passage to a contested attribution and back

```mermaid
sequenceDiagram
 participant D as Source Document
 participant S as Scry
 participant P as Pivot
 participant K as Semantic authority
 participant C as CARDex
 D->>S: Capture historical spelling and scope
 S->>D: Bind reviewed occurrences to Entity
 D->>P: Inspect one authored Mention
 P->>K: Inspect or create Claim through detail
 D-->>K: Supply verified source passage for evidence action
 C->>K: Browse Claims involving Entity
 C-->>D: Proposed handoff from inspected evidence to verified passage
```

1. Select “Mistress A.” in a letter. Search an alias in Scry while keeping those characters selected. Choose an Entity, review other occurrences and confirm preserve-wording binding. The source becomes dirty and Undo restores the prior annotations.
2. Open Pivot on one binding and inspect the Entity's Claims. Open Claim details to author an attribution. The statement receives its own identity. Cancelling a draft leaves existing bindings available.
3. Through a supported semantic authoring/service path attach evidence with the selected Block, hash, coordinate and extent. This step crosses authorities. The semantic service exposes evidence.attach. A user-facing attachment action in the shared Pivot/CARDex Claim form was not found. If the source is unsaved or has changed, identify which version is being cited before claiming an exact return path.
4. Inspect the Claim from CARDex, examine its roles and evidence, then resolve the citation to the current source. CARDex supports passage navigation from its Mentions tab. A direct navigation action on an inspected ClaimEvidence child remains a proposed handoff. If the saved proof describes an older version, show that evidence and offer review. A rival interpretation can become a second Claim citing the same passage.

**Second workflow.** A reader adds an evidence Gloss, connects it to a local premise, and explores the local argument. Later the researcher decides to share an attributed assertion. Choose explicit Claim roles, include the selected passage, preview package dependencies and preserve the local argument's provenance. The recipient compares the assertion with a local interpretation and deliberately retains both. The Gloss steps have implementation witnesses. General promotion and selective workspace reconciliation describe proposed handoffs. [Gloss](#gloss) · [Package review](../../specifications/workspace-exchange.md)

### Historical research and extended CARDex work

Compare two conflicting attributions, correct a single participant, or stage a cross-owner reconciliation in the proposed workbench. Trace how the available evidence qualifies a count or a point on a map before accepting it into a Dossier. [Workbench interactions](../../specifications/cardex-workbench.md#workbench) · [Historical query traces](research-instruments.md#queries)

## Glossary

- [Entity / Mention](../../ontology/glossary.md#concept-entity) — An Entity is an identified referent. A Mention is source evidence that particular wording or an authored range refers to it.
- [Claim / Claim Qualifier](../../ontology/glossary.md#concept-claim) — A Claim is an authored assertion. A Claim Qualifier connects that assertion with a qualifying Entity and its role.
- [Selection / caret](../../ontology/glossary.md#concept-selection) — A selection records an anchor and head in an occurrence, including direction. A caret denotes the insertion boundary of a collapsed selection.
- [Command](../../ontology/glossary.md#term-command) — A request to perform an operation.
- [Document](../../ontology/glossary.md#concept-document) — Identifiable authored content with a live revision, bindings and views.
- [Relationship](../../ontology/glossary.md#concept-relationship) — Explicit, scoped connection among referents.
- [Model status](../../ontology/glossary.md#term-model-status) — AS-IS identifies traced behaviour at a stated baseline, TO-BE describes a proposed design, and TRANSITION relates an existing mechanism to the outcome under review.
