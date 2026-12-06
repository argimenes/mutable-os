# Coverage by constituent entity

**Phase II review ledger.** A status applies only to the stated proposition. R means submitted for human review. A cites a human decision. I has traced evidence, D a draft with witnesses, F deliberate deferral, X an empirical comparison outstanding. N/A marks an operation outside the named contract. Uninvestigated remains available for genuinely unsurveyed areas. Broad coverage cells in the [parent matrix](specification-matrix.md) summarise evidence, not approval.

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
