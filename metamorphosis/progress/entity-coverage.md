# Coverage by constituent entity

**Constituent review ledger.** A status applies only to the stated proposition. R means submitted for human review. A cites a human decision. I has traced evidence, D a draft with witnesses, F deliberate deferral, X an empirical comparison outstanding. N/A marks an operation outside the named contract. Uninvestigated remains available for genuinely unsurveyed areas. Broad coverage cells in the [parent matrix](specification-matrix.md) summarise evidence, not approval.

<a id="document"></a>
### DOC → BLOCK → VIEW

| Constituent and scale | Dimension | State and exact scope | Exit witness or remaining question |
|---|---|---|---|
| RESOURCE / DOC, L1 | Informational, temporal | A · resource independence only ([ADR-002](../decisions/register.md#adr-002)) | D · identity after cross-vault transfer, restore collision and copy ([matrix](../ontology/identity-lifecycle.md)). |
| BLOCK / CAP, L2 | Structural, extensibility | A · sovereignty and compatible-host principle ([ADR-003](../decisions/register.md#adr-003)). R · levels of support. | Compare a Spread in Flint and Folio with one unavailable adapter. [Hosting](../specifications/block-sovereignty.md) |
| PLACE / OCC / VIEW / HOST, L2–3 | Informational, presentational | D · roles, scoped cardinalities and counterexamples | Transfer a retained view, then create two occurrences of one placement at different widths. [Ontology](../ontology/resource-model.md#representations) |
| REV / SYNC, L3–5 | Behavioural, interactional, temporal | R · logical outcomes in five scenarios. F · protocol selection | Overlapping stale writes, gap recovery, peer selection and Undo. [Scenarios](../specifications/block-synchronisation.md) |
| STORE, L3 | Informational, operational | I · manual Save and compatible wire evidence. D · source validity and pinned history | Save one dirty Document and reopen one copy, independently of its Space. [Lifecycle](../ontology/identity-lifecycle.md) |

<a id="text"></a>
### BLOCK → TEXT and its constituents

| Constituent and scale | Dimension | State and exact scope | Next discriminating check |
|---|---|---|---|
| STREAM representation, L3 | Informational | D · compact and expanded logical text paths | Restore embedded units, points and unknowns at the same revision. |
| Character semantics, L4 | Informational, behavioural | R · explicit coordinate examples. F · final wire convention | Decomposed accent, surrogate boundary, ZWJ, newline and bidi. |
| MATERIAL / CELL lifecycle, L3–4 | Temporal, operational | A · transient Cell identity and role only. X · cost of sharing versus independence | Compare two local endpoint bindings against optional shared structures. N/A · persistent Cell identifiers. |
| SEL / caret, L3–5 | Interactional | I · native and SDK evidence. D · local selection after peer edit | Noncollapsed backwards selection, IME and focus transfer. |
| TX / mutation, L3–5 | Behavioural | D · insert/delete/replace. I · split/merge evidence. F · complete operation catalogue | Specify IDs for split/join plus grouped rollback. |
| PROP / RANGE, L3–6 | Temporal, informational | D · ordinary extent and point cases. R · coordinate alternatives | Check deletion of either endpoint and complete consumption of a typed range. |
| VIEW / SPAN, L3–4 | Presentational | I · existing DOM address path. D · local representation alternatives | SVG or plain HTML resolves range without a native editing mount. |
| GEOM, L3–5 | Operational, performance | X · compare invalidation breadth, visible peers and cache validity | Stale proxy after font load, unchanged SVG on unrelated changes. |
| SYNC, L3–5 | Interactional, performance | D · apply logical edit or scoped reacquisition. X · measured alternatives | A delayed search hit and a peer with a missed revision. |
| STORE / annotation serialisation, L4 | Informational | I · current formats. F · reconstruction codec | Evict all Cells, reopen, compare complete authored properties and affinity. |

[Character contracts](../specifications/text-materialisation.md) · [Range operations](../atlas/microarchitecture/mutation.md) · [Cost evidence plan](../verification/evidence-plan.md#locality)

<a id="other"></a>
### Other branches from OS

| Parent → child | Coverage at this phase | Finer evidence or open boundary |
|---|---|---|
| SHELL → WIN / HOST / INPUT | I · window ownership and input guards. D · compatible host interaction. | [Input sequences](../atlas/macroarchitecture/input.md) · [Q2–Q3](open-questions.md#q2) |
| SEM → ENTITY / CLAIM / Mention | I · current authority. D · identity across operations. | [Semantic relationships](../atlas/macroarchitecture/objects.md) · [Q7](open-questions.md#q7) |
| MAT → Portal / Waypoint / Trail / Dossier | I · definition/target distinction. D · logical versus placement-bound lifecycle. F · Dossier ownership. | [Composition](../specifications/material-grammar.md) · [Q9](open-questions.md#q9) |
| EXT → CAP / application presentation | I · registered presentations and limitations. R · capability study. | [Capability investigation](../specifications/block-sovereignty.md#dependencies) · [Q10](open-questions.md#q10) |

<a id="knowledge"></a>
### SEM → semantic concepts, operations and interfaces

I records an observation at the source baseline, D a candidate behavioural contract, R a submitted decision, F an open implementation choice and X a future experiment. A points only to an explicit human decision. Depth applies to the named witness.

| Constituent and depth | Maturity by proposition | Review witness |
|---|---|---|
| WG / SEM · L1–3 | A · interconnected logical workspace. I · heterogeneous storage and partial representations. F · reconstruction ownership. | Follow Document, Trail, Waypoint, passage and assertion across independently persisted records. [Workspace graph](../atlas/knowledge/INDEX.md) |
| ENTITY / CLASS · L3–5 | I · IDs, alias origins, constrained type updates and retirement. D · merge comparison. F · equivalence or redirect semantics and type hierarchy. | Two historical homonyms and a deleted referent in a cited passage. [Classification](../ontology/semantic-knowledge.md#classification) |
| MENTION · L3–5 | I · authored reference and separately derived counts. D · move/copy/retire witnesses. F · cross-owner redirect. | Shift a range without changing membership, then rebind it from Pivot. [Text–graph scenarios](../specifications/text-graph-authority.md) |
| CLAIM / PARTICIPANT · L3–5 | I · independent statement identity, revision and ordered, repeatable incidences. D · correction versus independent assertion. | One person fills two roles. Unlink one, then inspect the intact statement. [Claims](../ontology/semantic-knowledge.md#statement) |
| QUALIFIER / TRAIT · L4–5 | I · persisted roles, type checks and historical forms. F · general trait inheritance or implication. | Attribute opposite Traits to different observers and dates. [Traits](../ontology/semantic-knowledge.md#trait) |
| TIME · L4–5 | I · Entity extension, raw interval components and uncertainty fields. F · normalisation policy. | Preserve “late in the winter after the siege” through exchange with no invented date. [Time](../ontology/semantic-knowledge.md#time) |
| DATASET / DATAPOINT / DIMENSION / MEMBERSHIP · L4–5 | I · typed authored value, ordered dimensions and independent set membership. F · comparability, direct evidence and aggregation rules. | Place one observation in two sets, then compare different historical units. [Quantity](../ontology/semantic-knowledge.md#quantity) |
| REL · L3–5 | I · directed, identified edges and legacy incidence. D · selective lossless conversion. F · temporal qualification on edges. | Keep a parallel edge, a self-link and a dated MetaRelation distinguishable. [Relationships](../ontology/semantic-knowledge.md#relationship) |
| SOURCE / EVIDENCE · L3–5 | I · ClaimEvidence identity, source hash and coordinates. D · stale citation after move. F · durable citation of unsaved material. | Change the cited passage and show what remains attributable. [Evidence](../ontology/semantic-knowledge.md#evidence) |
| OP / UX · L3–5 | I · Scry, CARDex, Pivot, Gloss, reference list, Thesis and Dialectic paths. D · cross-interface handoffs. F · general fields, Dossier ownership, evidence attachment UX. | Inspect a Claim in Pivot, identify the service that attaches evidence and distinguish the available navigation actions. [Operations](../specifications/semantic-operations.md) · [Interaction traces](../atlas/knowledge/interactions.md) |
| Queries, cartography and retrieval · L3–5 | I · bounded neighbourhood queries, verified saved passages and controlled embedding. D · candidate GraphRAG context. X · cost as unrelated data grows. | Follow one cited assertion under partial indexing and a dirty source. [Persistence](../archaeology/knowledge-persistence.md) |
| EXCHANGE · L3–5 | A · primary asynchronous collaboration model. I · single-Document Ink boundary. D · wider subgraphs, reconciliation and optional AI workflow. F · format, closure, cross-owner recovery and grants. | Import a Trail that references a disputed Claim and a dirty existing Document. [Exchange](../specifications/workspace-exchange.md) |
| PERF · L3–6 | A · local-first responsiveness ambition. I · historical measurements. X · matched tasks, locality and service release under growth. | Hold the typed passage fixed and vary dormant capabilities independently. [Workloads](../verification/knowledge-workloads.md) |

<a id="runtime"></a>
### SHELL → window, application, host and interaction infrastructure

| Constituent | Maturity and constraint | Witness or unresolved case |
|---|---|---|
| SHELL / APP discovery · L1–3 | I · launch entries and registration. D · declarative admission with explicit unavailability. | Reuse instance versus create a second one. [W06–W07](../archaeology/witnesses.md#w06) |
| WIN identity, stacking and focus · L2–5 | I · generation, pinned bands, observed focus and MRU. D · independent state models. | A stale cleanup after ID reuse, or a raised inactive Window. [Window contract](../specifications/desktop-runtime.md#win) |
| WIN geometry, visibility, modal and restore · L3–5 | I · gesture preview, guarded close, descriptor bounds, scoped surfaces. F · durable draft and focus policy. | Maximise, minimise, close dialog, restore with a new owner. [W03–W05](../archaeology/witnesses.md#w03) |
| APPSESSION registration / activation / suspension · L2–5 | I · application presentations and retained-session witnesses. D · minimum lifecycle roles. X · cold startup and last-owner release. | Session outlasts a paper, or unavailable provider blocks admission. [Runtime](../specifications/desktop-runtime.md#apps) |
| HOST / CAP / BLOCK · L3–5 | A · Block Sovereignty and resource independence only. I · feature gates and transfer limits. D · negotiated availability. | Missing occupant, failed live transfer and exact-source Return after reconstruction. [Hosting](../specifications/desktop-runtime.md#hosts) |
| INPUT / INPUTCTX / SEL · L3–5 | I · boundary detection and scoped actions. D · override protocol, focus return. F · system exceptions, touch and full IME/accessibility policy. | An SDK popup and modal compete with a workspace shortcut. [Precedence](../specifications/interaction-runtime.md#precedence) |
| Embedded editor / history · L4–5 | I · CodeMirror, native and SVG paths. D · history ownership checks. F · mixed multi-resource Undo. | One key in composing SDK changes no unrelated Document. [W10](../archaeology/witnesses.md#w10) · [W17–W18](../archaeology/witnesses.md#w17) |
| CMD / NOTICE · L3–5 | I · execution-time permits, keyed and broad delivery. D · scoped notification and recovery. | Reentrant write, stale subscriber, failed accepted command. [Contracts](../specifications/interaction-runtime.md#commands) |
| REF / resource navigation · L3–5 | I · individual resolvers and source navigation. D · host-neutral outcome and proof. F · locator grammar, collision policy. | Follow evidence to a moved, dirty or historically pinned source. [Navigation](../specifications/resource-addressability.md) |
| Workflows / review / performance · L3–6 | I · historical measurements. D · witness and reverse trace conventions. X · matched desktop workloads and end-to-end human feedback. | Compare input as independent apps and minimised windows grow. [Verification traces](../verification/runtime-traces.md) |

<a id="academic"></a>
### Academic Codex and CARDex · Phase III-B supplement

| Constituent | Maturity and scope | Remaining case |
|---|---|---|
| SEM / CLAIM / TRAIT / REL / TIME | I · static AC domain, forms, role writers and queries compared with MU identities. D · historically attributable conversions. | Disputed attribution with time and evidence. [HX01–HX06](../archaeology/academic-codex-sources.md#hx01) · [Q29](open-questions.md#q29) |
| CARDex · APPSESSION and semantic drafts | I · separate form, child, evidence and service coverage. D · multi-record workbench and cross-owner review. | Edit one role when its Claim changed; recover a partial reconciliation. [Workbench](../specifications/cardex-workbench.md) · [Q32](open-questions.md#q32) |
| SQUERY / SRESULT / SPROJECTION / SVIEWER | I · historical specialised evaluations and clients. D · identifiable definitions, captured evaluations, viewer requirements and source return. | Compare a differently scoped rerun with an attributable original. [Instruments](../atlas/knowledge/research-instruments.md) · [Q30–31](open-questions.md#q30) |
| Linguistic analysis / standoff / source | I · active import, POS inspection, overlap and dependency readers. F · representation and policy for accepted analysis. | A changed tokenizer invalidates a dependency while the Mention still resolves. [Evidence](../atlas/knowledge/research-instruments.md#language) · [Q33](open-questions.md#q33) |
| Dossier / Document / Scroll hosting | D · compatible host can retain a reference or captured result. F · persistence, permissions and portable closure. | What can a recipient read offline after data changes? [Q34](open-questions.md#q34) |
| CELL / SPAN / PROP / GEOM | I · AC and MU archived editor fingerprint, endpoint and frame-based geometry paths. F · detailed Phase V investigation. X · runtime locality and correctness. | Count actual layout, property and unrelated work for a single edit. [Editor inventory](../archaeology/academic-speedy.md) |

Submission records the scope reviewed in source. Architectural approval and measured behaviour have separate evidence requirements.

<a id="dossier"></a>
### Dossier supplementary maturity

| Constituent and scope | State | What would advance it |
|---|---|---|
| Atlas interaction evidence · L1–4 | I · nine captured states, source anchors and W37–43. | Compare the same review task in a native Dossier. [Observed evidence](../atlas/dossier/atlas-witness.md) |
| DOSSIER / PLACE / DNAV / OCC · L2–5 | I · existing arrangements, tab views and host boundaries. D/R · proposed headless resource, ownership and entry model. | Demonstrate independent target survival, durable reopening and constrained host admission. [DV01–02](../verification/dossier-scenarios.md#dv01) |
| MutaQL / SQUERY / SRESULT / DINSTR / SVIEWER · L3–5 | D/R · serialisable meaning, bindings, coverage, shared evaluation and explicit captures. F · formal query syntax and execution/storage strategy. | Two projections explain one result before and after a corpus change. [DV03–04](../verification/dossier-scenarios.md#dv03) |
| Template / proposal / acceptance / import · L3–5 | D/R · declarative recipes, editable derivation and local acceptance. F · final interchange schema and compatibility policy. | Reconcile a changed template, an unauthorised AI action and an incomplete corpus import. [DV05](../verification/dossier-scenarios.md#dv05) · [DV07–08](../verification/dossier-scenarios.md#dv07) |
| Locality and inactive instruments · L4–6 | D · dependency and release obligations. X · unmeasured Dossier workloads. | Count mounted resources and query executions as unopened corpus size increases. [DV06](../verification/dossier-scenarios.md#dv06) |

<a id="collaboration"></a>
### Collaboration and graph presentation

| Constituent | Scope and maturity | Next evidence |
|---|---|---|
| CONTRIBUTION / BLOCK / REF | I · identified native composition, scoped source reads and current host admission. D/R · portability of contribution and reference evidence. | Reopen the same branched discussion in two views and resolve an old passage after its edition changes. [DCP witnesses and DCV01–02](../specifications/dialectic-collaboration.md) |
| PROPOSAL / acceptance | D/R · selective decisions, dependency handling and per-owner outcomes after asynchronous delivery. | Reconcile a repeated delivery with a successful entry, deferred Claim and revoked grant. [DCV03](../specifications/dialectic-collaboration.md) · [Q41](open-questions.md#q41) |
| Graph projection / arrangement | I · local semantic graph and Atlas neighbourhood. D/R · common navigation and domain-specific authoring boundary. X · initial interface usability and inactive-view cost. F · rendering technology. | Compare the same action across domains and distinguish a private pin from an authored placement. [GCV01–02](../specifications/shared-graph-presentation.md) |

<a id="folio"></a>
### Folio source correspondence

[FR1–FR9](../verification/pivot-iii/approval-iii-and-folio-recovery-i.smp#Approved-Folio-Normative-Decisions) govern [Folio Recovery I](../verification/folio-recovery-i/design.md). Distinguish the approved Spread, default comparison, general marginal topology and retained Threads from proposed materialisation. The following entries concern the separate earlier investigation. Snapshot and storage proposals do not override Cabinet-relative file media policy.

| Constituent | Scope and maturity | Discriminating evidence |
|---|---|---|
| Source acquisition / REF / DOC | I · digest-addressed PDF capture, IIIF snapshot/Canvas selectors, PDF runs and OCR derivatives. Existing publication import preserves a different subset. | [Source paths and limits](../specifications/folio-source-correspondence.md#evidence) |
| CORRESPONDENCE / Claim evidence | D/R · grouped, typed multi-source and multi-counterpart alignment, provenance and host-independent resolution. F · storage authority and exchange representation. | [FV01–02](../specifications/folio-source-correspondence.md#verification) · [Q43](open-questions.md#q43) |
| Re-extraction and reading | D/R · selective reconciliation and historical citation. X · scan quality, usability, reopened fidelity and inactive cost across formats. | [FV03–04](../specifications/folio-source-correspondence.md#verification) · [Q44](open-questions.md#q44) |

<a id="phase-v"></a>
### Core editor · Phase V maturity

| Constituents | Maturity and outstanding evidence |
|---|---|
| TEXT / MATERIAL / CELL / SPAN | A · Cells have resident lifetime; separate occurrences may use independent representations. I · original chain, imperative Cell and current resident/DOM lifetimes. D/R · scalar proposal, input unit conversions and release rules. [EI01–03](../specifications/core-editor.md) |
| PROP / RANGE / MUT / CORRESPONDENCE | I · numeric/resident mapping, existing reported historical and current regression evidence. D/R · ED01–19, finite policy choices, grouped segments and independent validity. X · cross-format, cross-host and review acceptance. [Operations](../specifications/core-editor-operations.md) · [Traces](../atlas/microarchitecture/core-mutation-traces.md) |
| SEL / GEOM / OCC | I · native addressing, SVG fragments, SDK admission and existing performance evidence. D/R · directed bookmark and revision-qualified fragment contract. X · OS IME, assistive technology and comparative locality. [Occurrence contract](../specifications/core-editor-occurrences.md) · [EW01–10](../verification/core-editor-workloads.md) |
| Folio / CORRESPONDENCE | A · supplementary investigation approved. The ownership and verification options in Q43–44 and the new editor decisions retain their own maturity. [Approval](../decisions/register.md#phase-v-authority) |

**Phase V containment clarification.** I · Speedy’s inclusive comparisons, the imperative Text Block’s master Property scan and current resident suffix maintenance. D · the combined position sweep and separate boundary/containment contracts. X · representative query cost and UTF-16-only write counts. [Evidence](../archaeology/core-editor-lineage.md#containment) · [Verification](../verification/core-editor-workloads.md#containment)

## Glossary

- [Trait](../ontology/glossary.md#concept-trait) — CARDex counts distinct participated Claims whose typename is Trait.
- [Entity / Mention](../ontology/glossary.md#concept-entity) — An Entity is an identified referent. A Mention is source evidence that particular wording or an authored range refers to it.
- [Waypoint / Trail](../ontology/glossary.md#concept-waypoint) — A Waypoint identifies a navigable target. A Trail orders stops that reference Waypoints and can carry notes between them.
- [Dossier](../ontology/glossary.md#concept-dossier) — The early archaeology treats a Dossier as a candidate collection of research material. The later proposal gives it an authored composition, navigation and revision of its own.
- [Character / Cell / SPAN](../ontology/glossary.md#concept-character) — A character in authored text, its working Cell identity, or its mounted DOM representation, according to the layer.
- [Folio](../ontology/glossary.md#term-folio) — A series of source-reading experiments.
- [IME composition](../ontology/glossary.md#term-ime) — During input method editor composition, the browser or platform maintains a provisional sequence while the user chooses the intended text.
