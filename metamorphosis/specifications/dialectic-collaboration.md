---
id: DIALECTIC-COLLABORATION
model: TRANSITION
status: proposed-for-review
baseline: 60c390d50f319464dc4f93b5054189c78af5c1c3
entities: [CONTRIBUTION, BLOCK, REF, PROPOSAL, OCC]
witnesses: [W44, W45, W46]
verification: [DCV01, DCV02, DCV03]
---
# Dialectic · the collaborative record

**Architectural direction.** A respondent should be able to reply to one passage in a comparison, cite a second contribution and propose a change to a third resource. Another scholar should later be able to recover who said what, what the respondent could see and which change was accepted. That is the capability to preserve when moving between a chronological list, a graph and an authored presentation. A Symposium is a useful scope for a collaborative record. An independently addressable contribution can live inside its Document; it requires neither a file of its own nor a permanently mounted node.

### What the current implementation establishes

| Witness at the recorded Mutable revision | Observation | Limit on the conclusion |
|---|---|---|
| [W44](../archaeology/witnesses.md#w44) · [Contribution, ReplyTarget and draftContribution](../../src/features/dialectic/model.ts#L3-L44) | A contribution is metadata on an identified native container Block. A new draft contains a text child. The model distinguishes human/AI participants, draft/receiving/committed state, ordinal, reply targets, selected context and additional discursive references. A target can identify a contribution, child Block, range, semantic definition or scoped Entity. | An ordinal orders contributions. It cannot identify a contribution in a reference, prove causation or designate its only parent. Storage inside a conversation Document does not establish standalone ownership of every target. |
| [W45](../archaeology/witnesses.md#w45) · [Scoped source identities](../../src/features/dialectic/dcp/identities.ts#L5-L14), [request](../../src/features/dialectic/dcp/exchange.ts#L57) and [DcpSources](../../src/features/dialectic/dcp/sources.ts#L26) | The host issues exchange-scoped handles and a vocabulary of permitted operations. Source reads distinguish complete, partial and unavailable material. The retained semantic workspace selects bounded context and reports coverage. | An identity, excerpt, search hit or old provider conversation does not grant current write authority. A heuristic selection is insufficient evidence that the entire corpus was searched. [Workspace qualification](../../docs/development/DCP_SEMANTIC_WORKSPACE_QUALIFICATION.md) |
| [W46](../archaeology/witnesses.md#w46) · [Conversation controller, response preparation and admission](../../src/features/dialectic/controller.ts#L431-L493) | In the prepared-response path the host rechecks the source session, generation and source validity. It records participant, primary reply, additional references, consumed context, exchange and tool trail. It admits supported children, definitions and annotations through the local transaction. Other paths include incremental native receiving and scoped semantic refresh. | Recording an AI turn can already admit negotiated native authoring. A general reviewer-controlled, multi-owner mutation package is a proposed extension. Current preparation rejects populated continuation suggestions and defers promotion recommendations. [Preparation checks](../../src/features/dialectic/dcp/exchange.ts#L103-L114) · [Semantic refresh scope](../../src/features/dialectic/dcp/semantic-refresh.ts#L21) |

A DCP capability description is scoped to an exchange. If access changes between discovery and acceptance, the target owner rechecks the proposal while preserving its identity and attribution. [Capability resolution and authorisation](../atlas/capability-independence.md#resolution)

### Proposed contract independent of presentation

**First-party protocol extension.** Give a new authorable Block, Property or instrument a bounded description of the existing owner operation, its typed input, capabilities and evidence requirements. A negotiated DCP adapter translates a proposed change into that operation. The local owner checks actual target and permission, records acceptance and preserves actor attribution. Executable SDK contributions are installed by the development environment. A collaborator can invoke or compose admitted resource operations under its grant. A received declaration cannot install an interpreter or grant the collaborator its privileges. [Proposal exercise](../atlas/extension-first-exercises.md#e09) · [Shared admission decision](../decisions/register.md#ext-rev-05)

| Record or reference | Identity, owner and behaviour on change |
|---|---|
| Conversation and contribution | The local conversation authority admits a participant's contribution with a durable scoped identity, attribution and ordering information. A contribution owns an ordered composition of Blocks, which may include a table, comparison or nested layout. It can also refer to externally owned Blocks. A second occurrence renders the same contribution. A later correction or dissent should cite the earlier contribution or identify the revision it supersedes. |
| Links between contributions and sources | A reply identifies its intended target. A citation identifies a contribution, Block, passage or workspace resource, including version and coordinate proof where required. An argumentative relationship such as “challenges” is a separate authored assertion. A contribution may address several sources, share a target with others or have no reply parent. Simultaneous contributions can branch. Chronological order and reply depth are independent readings. |
| Attribution and evidence | Distinguish the contributing participant, human or AI, the author of quoted material, the provider/model where recorded, and the person accepting a later operation. Keep original attribution across import. An incoming participant label is a reported origin; verification of identity and rights is a local decision. |
| Context and authority | On an explicit Ask, assemble the primary target, deliberately selected context and eligible bounded retrieval results under the active workspace's disclosure policy. Record the effective source versions, excerpts actually supplied, their origins, retrieval limits and missing or truncated inputs. Distinguish selected, supplied and subsequently read material. Bind write eligibility to the current operation, target and revision. Retain an unavailable historical reference with its stated evidence. |
| Proposals and acceptance | A proposal identifies the origin contribution and exchange, intended operation, target owner, expected versions, dependencies and anticipated effect. Separate accepting a contribution into the dialogue from accepting its proposed effect on an external resource. Local owners revalidate selected operations, record the accepting actor and return outcomes. Dependent operations travel together or remain visibly blocked. Rejection and deferral remain review decisions with an intact original contribution. |
| Capture, persistence and release | A draft preview or streamed partial response needs an explicit state. An interrupted exchange must expose which content the host actually committed and what remains provisional. Closing a viewer releases rendering and requests. Ordinary Document editing follows manual Save. The current submission-specific serial save helper distinguishes an in-memory contribution from successful persistence. [Submission behaviour](../../src/features/dialectic/submission-save.ts#L6) · [Engineering requirements](../constitution/engineering-requirements.md) |

### Worked review · a Folio passage becomes evidence in a Dossier

A researcher selects a passage in a Folio source and asks an AI to compare two readings. The request includes that passage and an earlier contribution; the rest of the publication stays outside the supplied context. The response contains a two-column Block composition, a citation and two proposed operations: add a commentary entry to Dossier, and create a canonical Claim using the passage as evidence. The curator can admit the response as attributed discussion, accept the Dossier entry and defer the Claim. The entry must cite the contribution or passage directly if it is to stand independently. If it depends on the proposed Claim ID, offer to revise the entry or defer the dependent pair.

For asynchronous exchange, the sender selects the contributions, referenced versions, proposals and permitted excerpts to include. Declare omitted dependencies and preserve origin IDs. The recipient previews the package offline, maps known origins into its local scope, and resolves the cited passage against its own edition. A changed transcription yields a visible stale-source outcome. It must not silently relocate the citation using similar wording. If the Dossier change succeeds but the Claim owner refuses, the decision record carries the separate outcomes. An exact retry recovers the successful receipt and rechecks outstanding work. Returning a receipt or a dissent adds attributable history. Transport, clocks, screen coordinates and expired model handles do not confer authority. [Selective exchange and reconciliation](workspace-exchange.md) · [Addressability](resource-addressability.md) · [Dossier authorities](dossier.md)

```mermaid
sequenceDiagram
 actor H as Researcher
 participant D as Dialogue owner
 participant A as AI participant
 participant R as Recipient curator
 participant O as Resource owner
 H->>D: Select passage and earlier contribution
 D->>A: Provide bounded context and current capabilities
 A-->>D: Return composite response, references and proposed effects
 D->>D: Validate and record attributable contribution
 D-->>R: Exchange selected record, proof and dependencies
 R->>O: Accept independent Dossier entry at expected revision
 O-->>R: Receipt or conflict
 R->>R: Defer Claim and preserve its origin
```

### Minimum useful authoring surface

Begin with a conventional node-link view, an ordered contribution list and a focused Block reader/editor. Select a node to read its full composition. Select a passage to reply or cite. Show edge kind, attribution, context coverage and proposal state in an inspector. Offer ordinary buttons and keyboard actions for the same operations as pointer gestures. The graph can occupy a bounded viewport or an infinite canvas. Panning, laying out nodes, hiding an edge kind or switching to the list must preserve the record and its editing rights. [Shared graph presentation](shared-graph-presentation.md)

The earlier investigative brief preserves a temporal map, creative carousel, application wireframe and guided sequence comparison. Sequence authoring can carry scholarly meaning: retain steps, references and order, and offer ordinary next/previous or list reading before considering animated transitions. A contribution containing an authored carousel still owns its composition. Its containing dialogue need not adopt carousel navigation. [Original brief and four visual studies](../../docs/development/dialectic/DIALECTIC_FEATURE_BRIEF.zip) · [Sequence model](../../src/features/dialectic/sequences.ts)

### Acceptance witnesses for future reconstruction

- **DCV01 · Switch representations.** Create a human contribution with a table and two source references. Add independent replies from two participants. Reorder the canvas, open the chronological list, then reopen the record from storage. Compare contribution and child IDs, source versions, reply targets, ordering and attribution. Only the chosen arrangement should have changed.
- **DCV02 · Interrupt an exchange.** Supply one passage, truncate another and make an unrelated source unavailable. Change the first passage while the AI responds. Verify the recorded context, the stale-target outcome and the disposition of partial work. A new exchange must receive fresh authority. Idle graph viewers perform no context assembly during typing.
- **DCV03 · Exchange and accept selectively.** Send the Folio example to a second workspace. Test an independent entry, an entry dependent on the deferred Claim, a revoked grant and a repeated delivery after a partial success. Inspect the surviving contribution, per-owner decisions and receipts. No global Undo or all-owner transaction is assumed.

These are proposed acceptance conditions. The investigation used source and prior qualification records. No live provider or reconstructed workflow was exercised.

## Glossary

- [Dossier](../ontology/glossary.md#concept-dossier) — The early archaeology treats a Dossier as a candidate collection of research material. The later proposal gives it an authored composition, navigation and revision of its own.
- [Block](../ontology/glossary.md#concept-block) — Compositional unit encapsulating content, intrinsic behaviour and presentation, with shared infrastructure available through contracts.
- [Folio](../ontology/glossary.md#term-folio) — A series of source-reading experiments.
- [Claim / Claim Qualifier](../ontology/glossary.md#concept-claim) — A Claim is an authored assertion. A Claim Qualifier connects that assertion with a qualifying Entity and its role.
- [Transaction](../ontology/glossary.md#concept-transaction) — A set of validated changes with an atomic publication boundary.
- [Capability / permission](../ontology/glossary.md#concept-capability) — A capability makes an operation available for a target. Permission determines whether the current caller may invoke it.
- [Model status](../ontology/glossary.md#term-model-status) — AS-IS identifies traced behaviour at a stated baseline, TO-BE describes a proposed design, and TRANSITION relates an existing mechanism to the outcome under review.
