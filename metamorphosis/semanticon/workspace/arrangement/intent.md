# Workspace arrangement · Context, restoration and publication

Status: approved existing architecture through EXEGESIS-I-008; maintained declaration placement accepted under [SEMANTICON-INTEGRATION-I-006](../../../verification/semanticon-integration-i-005/acceptance.md). [Formal contract](contract.xml), [behaviour](behaviour.alg.md), [cases](scenarios.md). Prior accepted baseline `c9b83358f76d5aaf6d849d889b4917152b9bd0e4`.

## Intent and division of authority

The approved [Application Sovereignty](../../../constitution/application-sovereignty.md) wording is:

> In applicable arrangement persistence, the host preserves instance and definition identity, applicable placement and restoration references to admitted Workspace routes. Canonical route membership belongs to the Workspace authority.

The [ApplicationBlock](../../../ontology/domain-foundations.md#1-document-block-and-composition) owns meaningful Application state and chooses its persistent aspects independently of incidental runtime machinery and presentation context. A chosen meaningful contextual preference may address an admitted route or specific occurrence context. Native authored Document state, the Application's private state, canonical Workspace membership, host arrangement references and live occurrence state retain their independent owners and lifetimes. The host can preserve a detached opaque provider record during temporary provider absence; restoration needs fresh eligible authority.

| Owner | State and operations |
| --- | --- |
| Workspace authority | Canonical qualified route membership, explicit admission/removal, captured Workspace image and acknowledged storage revision. |
| Host arrangement | Definition and enduring instance identity, applicable optional placement, selected focus/context/depth and restoration references to admitted routes; capture, reconcile and restore under current owner. |
| Application | Chosen meaningful private state; encode/decode, restore and capture eligible preferences. Actual Flint state represents stored mounted tab routes, prior or current scroll and optional active route. Unresolved membership inventory is distinct. |
| Mounted presentation | Current Window/DOM/pane occurrence, geometry, focus, selection and transient gesture. Retire or restore in independent lifetime; live grants and native leases are renewed under actual admission. |
| Cabinet persistence coordinator and actual storage authorities | Queued explicit arrangement publication, captured images and conditional receipts, independent Workspace and Desktop checkpoints. |

No universal arrangement format or mandatory Window follows from Application identity. Actual Window bounds, when applicable, are desktop-relative CSS pixels; depth is unitless. Flint's captured tab vertical scroll is occurrence-local CSS pixels, default zero on decode, with optional active route. It does not encode the full caret, native selection or every pane. Application meaningful state can survive its previous occurrence. The exact domain foundation and W-Q2 preserve Application discretion and best-effort economical retention of meaningful prior preferences during temporary unavailability. The current capture of successfully mounted tabs can lose private state of an unresolved tab while canonical membership survives.

## Operations and governing dependences

- [ArrangementPublication](../../../semantica/entities.xml#ArrangementPublication) and [WorkspaceBeforeDesktop](contract.xml#WorkspaceBeforeDesktop) govern explicit queued capture and the local order of Workspace then conditional Desktop replacement. Each storage receipt and predecessor belongs to its own actual authority; a Workspace success and Desktop failure can diverge.
- [CanonicalRouteOwnership](../../../semantica/entities.xml#CanonicalRouteOwnership), [WorkspaceMembershipLifecycle](../../../semantica/entities.xml#WorkspaceMembershipLifecycle) and [resource routes](../resource-routes/intent.md) supply canonical membership and eligibility. Stored host restoration references are reconciled against the actual admitted Workspace inventory before acquisitions. Eligible stored pending binding admission precedes arrangement capture.
- [Application lifecycle](../../applications/application-lifecycle/intent.md) owns eligible closure, dirty-final-participant consent, unavailable membership and optional presentation. Live activation, grant and focus lifetimes follow their respective authorities.
- [Native Save](../../persistence/native-save/intent.md) governs actual captured file checkpoint and independent save acknowledgement, including changed authored content during a write. [Cabinet storage](../../persistence/cabinet-storage/intent.md) governs actual binding and conditional receipt/recovery. [Knowledge](../../persistence/knowledge/intent.md) and [saved-source index](../../persistence/saved-source-index/intent.md) independently own authored Graph/Audit and derived coverage. The I-004 conditional derived predecessor remains applicable to derived publication.
- [ConditionalReplacementAcknowledgement](../../../semantica/revisions/emergence-ib-final.xml#ConditionalReplacementAcknowledgement) determines sufficient receipt or exact read-back and ambiguous outcome. Apply to each actual storage authority. No global arrangement/file/Graph/index transaction.
- [Approved restore and notice outcomes](../../../verification/semantica-flow-consolidation-i/commission.smp) and [deferred work](../../../semantica/deferred.md) preserve DW-048 independent saved-Document acquisition from Explorer enumeration, DW-049 saved active usable Document priority and DW-050 independent native Save notice. Their implementation, fallback/readiness/focus, command busy/close and qualification design remain separately pending.

[Approved I-008](../../../verification/exegesis-i/application-workspace-presentation/acceptance.md) settles host restoration references versus canonical membership. The [prior review A6–A8](../../../verification/exegesis-i/application-workspace-presentation/authorial-review.md) records current serial restore, independent native/file/arrangement outcomes and presentation scope. The actual source/evidence and preserved deferrals are indexed in the [integration review](../../../verification/semanticon-integration-i-005/integration-review.md).

## Related investigation

[Desktop Background Recovery I · Human Approval I](../../../verification/desktop-background-recovery-i/design-revision-i.smp#M1) assigns the remembered choice to the local Profile and runtime playback to the Desktop. Independent Window movement expresses arrangement intent. [Design Revision I](../../../verification/desktop-background-recovery-i/README.md) leaves player admission separate. Existing arrangement, restoration and route contracts remain unchanged.

## Glossary

- [Application](../../../ontology/glossary.md#concept-application) — independent participant with meaningful state and lifetime.
- [Viewport](../../../ontology/glossary.md#term-viewport) — visible part of a mounted presentation.
- [Binding](../../../ontology/glossary.md#term-binding) — native pinned name and acknowledged token.
- [Lease](../../../ontology/glossary.md#term-lease) — revocable live resource authority.
