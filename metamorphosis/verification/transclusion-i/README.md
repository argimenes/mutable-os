# Transclusion I · Candidate for independent review

Identity Realignment II was accepted at `dbf78f57f6a61e6b7b08e87fcd5ae347d58003e3` on `main`, annotated `identity-realignment-ii`. Merge `e36ce4fa189a560833be099933955d72e551c750` preserves the reviewed evidence tree at `8f0789a7fadc14227e9ea15b60e2ac1380bfb6a4` and the tested executable at `077486c0c412e417ac46dcc45d6593a23589c37a`. DW-015 closed for the supported native Save As slice.

The Human Architect's “Agreed. Let's do this from now on and also create the next Semantication.” approved resident Transclusion I, persistence by reference and the standing deferred-work practice. This candidate is submitted on `review/transclusion-i-resident-echo`. The executable and fixtures were tested at `5b8f57b1b70a872cf5057f7871eb3ae9d031d48a`. The branch tip carries this report, evidence and the reciprocal review. [Identity Realignment II acceptance](../identity-realignment-ii/acceptance.md) · [Commission](commission.smp) · [Semanticate review](review.smp)

## Acquire a headless Echo

The trusted local composition creates a Gateway from its live Workspace, native Resolver and session lifetime. It provides actual resource routes admitted for the supplied live leases in that Workspace. The Workspace checks the exact lease used for each route, including its current qualified Document root and location. The Resolver also checks its original issued lease against both resident slot indices. A restored route record by itself supplies no live participation. This slice uses routes explicitly admitted for the live leases. It can run with zero Windows or placements. [Workspace admission](../../chrysalis-i/application/workspace.mts#L489) · [Resolver verification](../../chrysalis-i/application/resolver.mts#L337)

```ts
const gateway = workspace.createTransclusionGateway(resolver, {
  lifetime: workspaceLifetime.signal,
  cabinetScope,
});
const delegation = gateway.offerOriginator({
  source: { lease: sourceLease, route: sourceRoute },
  target: originatorRef,
});
const echo = gateway.connectEcho(delegation.offer, {
  receiver: { lease: receivingLease, route: receivingRoute },
  binding: receivingBindingRef,
});
const subscription = echo.observe(delta => consumeCommittedDelta(delta));
echo.dispatch({ kind: 'replace', start: 0, end: 0, text: 'A' }, subscription.initial.revision);
subscription.unsubscribe();
echo.close();
```

The source holder keeps the delegation controller and lends the opaque offer. The receiver owns the Echo and its subscriptions. The offer fixes the qualified source Text and its native lease epoch. Read-write is requested by default. Explicit read-only requests and sources without a native edit grant yield read-only access. A supplied binding is optional. When present its active receiving root placement, Cabinet scope and qualified target must agree with the offer. Cross-Document access uses the same issuing Workspace and already-resident native leases. The Gateway opens no file during acquisition. [Typed contracts and admission](../../chrysalis-i/application/transclusion.mts)

## Source delivery and authority

`observe` reads initial Text and scoped Standoff at the same native revision and subscribes in the same synchronous call. It then forwards the source Text's immutable committed deltas, including relevant semantic changes and source Undo/Redo. A receiver can query the current Standoff by native scalar coordinates. The Echo retains a connection identity and access to the source ports. The source writer owns all authored content, history and revision. [Observation](../../chrysalis-i/application/transclusion.mts#L258) · [Native Block publication](../../chrysalis-i/core/block-publication.ts#L59)

The implemented intentions are Text replacement at scalar gaps and creation of a Block-owned Standoff property with one range or point on the Originator. The native command and semantic paths check revision, original actor grant and target before installing. The offer's optional policy runs at final admission. Its controller can downgrade all dependent connections to read-only or retire the offer. Source or receiving lease expiry, source or receiving binding retirement, loss of admitted route, and Workspace lifetime expiry terminate the affected access. Opening the Document again cannot revive the old offer. Closing one Echo releases only that connection. [Lease adaptor](../../chrysalis-i/application/lease.mts#L478) · [Delegated dispatch](../../chrysalis-i/application/transclusion.mts#L280)

Editing an Originator in Document B through an Echo in Document A advances B's native revision, history and dirty state. The witness first saves A's receiving binding, then verifies that A's revision, saved bytes and clean status are retained during writes to B. The same-Document witness charges the one shared Document. Source approval or refusal creates no receiving authored content. [Three public witnesses](../../chrysalis-i/test/transclusion.test.mjs)

## Persistence and deferrals

`EchoPersistenceByReference` is the approved normative assertion. A saved receiver keeps the dependent binding ID, qualified source, placement and receiving-owned configuration. The Originator is persisted by value under its own writer. Loss of a live source may leave the authored binding unresolved. The live Echo's connection identity, session handles and subscriptions are separate from persistence. The approved rooted same-Document Text case uses the existing structural binding provider and refuses a binding as the source of another binding. Flint's existing mounted borrowing and detach/unlink behavior were retained. The native headless witness saves an existing receiving-owned reference. Full persistent Echo reconstitution and inverse discovery were not exercised. [Normative assertion](../../semantica/revisions/transclusion-i.xml) · [Binding address and command](../../chrysalis-i/extensions/block-binding.mts)

| Deferred work | Reconsideration |
|---|---|
| DW-023 · Durable Cabinet editions and reference-only Echo reconstitution, exact unloaded-Originator resolution and inverse discovery | An authorised Transclusion II commission defines persistence, resolution and rebuild. |
| DW-024 · Freshness cost of exact saved lookup | Transclusion II or representative repeated demand provides a measurement workload. |
| DW-025 · Optional derived presentation cache for unavailable Originators | A concrete unavailable-source presentation use warrants a separate decision about freshness and availability. |
| DW-026 · Emancipation | A separate commission authorises the inverse transfer's identity, authority and history semantics. |

DW-020, DW-021 and DW-022 remain recorded. Commission preparation and review now cite the applicable stable deferred-work IDs and their triggers. [Deferred Work Register](../../semantica/deferred.md) · [Semanticate workflow](../../semanticate/README.md#human-approval-gates)

## Qualification and cost

| Witness | Observed on the candidate |
|---|---|
| Headless propagation | Two dependent Echoes followed initial text and Standoff, accepted updates and source Undo/Redo. Closing one left the other and source live. The existing source work counters recorded zero extra Text or mark reads during the observed replacement and delivery. |
| Delegated cross-Document editing | A Text replacement and scoped Standoff creation each committed once to the same resident Originator. Both Echoes saw the results, A remained clean after its binding Save, and B's native history and dirty state recorded the edit. |
| Refusal and retirement | Policy refusal and stale revision preserved source state. An actor grant refusal and a downgrade during admission refused writes. Reading continued until source closure. Foreign Workspace participation refused, and reopening at a different epoch left the old Echo retired. |

All three fixtures failed at the missing Workspace Gateway on the baseline. They passed with ten selected existing native binding, detach, lease, semantic and bounded-work checks on Node 22.12.0. TypeScript and Semantica validation passed. The baseline TAP normalises scratch paths and trailing whitespace. [Baseline TAP](baseline.tap) · [Candidate TAP](candidate.tap)

The implementation adds one Application-layer connection module, a narrow adaptor to existing leases, exact route participation and a small binding eligibility change. The native writer, edit algorithms, residency machinery, Cabinet and stock Flint renderer are reused. Per accepted source edit, work is direct native delta delivery and exact lifetime checks for active dependents. The explicit initial observation reads one source Text and its local semantic hits. Five active Echoes is an expected usage scale, not a limit. Scope inspection covered route verification, final source admission and terminal cleanup. No constitutional blocker surfaced in the exercised slice. This candidate has headless Text coverage. Mounted integration, binding reconstruction, unloaded Originator authoring, unowned Originator authoring, arbitrary subtrees and larger Standoff editing surfaces remain outside it. [Design](design.md) · [Existing semantic binding behavior](../semantic-realignment-i/README.md)

## Reproduction

```sh
node --experimental-strip-types --disable-warning=ExperimentalWarning --test \
  --test-name-pattern='^(headless same-Document Echoes|resident cross-Document Echo edits|source policy can refuse|a native Block binding persists|non-presented read lease|a final writer discard|detach preserves|lease closure ends|retiring the initial editor|final authorization observes|both ownership scopes|typing and header publication|ordinary input visits)' \
  metamorphosis/chrysalis-i/test/{transclusion,semantic-realignment,semantic-realignment-completion,application-authority,i4,semantic-authority}.test.mjs
npm --prefix metamorphosis/chrysalis-i run check
PYTHONDONTWRITEBYTECODE=1 python3 metamorphosis/semantica/generate_pilot.py --check
PYTHONDONTWRITEBYTECODE=1 python3 metamorphosis/semantica/validate_pilot.py
```

## Glossary

- [Originator](../../ontology/glossary.md#term-originator) — An already-authored Block followed by a dependent connection.
- [Echo](../../ontology/glossary.md#term-echo) — Live dependent access to an Originator.
- [Lease](../../ontology/glossary.md#term-lease) — Revocable access to a native resident.
- [Epoch](../../ontology/glossary.md#term-epoch) — Identity of a given native load.
- [Scalar gap](../../ontology/glossary.md#term-text-gap) — Offset between Unicode scalars from the start of the source Text.
