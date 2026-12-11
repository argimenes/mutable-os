# Emergence III-A.1 — Capability and Readiness Integrity

Executable candidate `c00e2bfd9a7fac4b2c166e71da4f63ce12d99d37` is submitted for architectural review. The four architect-supplied assertions and eight scenarios extend the III-A obligations. All eight have named executable witnesses. Semantica V is a separate offline experiment with its own proposal, structural qualification and adoption recommendation. [Adopted revision](../../semantica/revisions/emergence-iii-a1.xml) · [Semantica V experiment](../semantica-v/report.md)

## SDK and resource authority

The ordinary Service factory boundary now admits a checked factory only under the capability key for which the SDK created it. Graph, Identification and Agents use the checked path. Ordinary calls, nested operations, retained callbacks and asynchronous delivery follow the acquired lifetime. Provider diagnostics and exposed cancellation reasons are detached data. An operation that has already entered remains responsible for any authoritative effects it attempts after an await.

The composition root admits the Document adapter by exact factory, definition, capability and named resource authority. This is the sole authority-managed adapter. A pending Document negotiation can inspect media and prepare a route. ResourceService checks its lifetime at route admission. Once the native client has been delivered, its exact identity, conditional Save and retirement derive from its Application and resource authority. The real adapter witness withdraws the Gateway while native storage, listing and picker results are pending. It also checks the surviving dirty client, conflict detection, replacement and independent release. [Guarded operations](../../chrysalis-i/desktop/capabilities.mts) · [Document adapter](../../chrysalis-i/mutable/document-gateway.mts) · [Document scenario](evidence/focused.tap#L211)

A required dependency now means a port successfully opened and validated under its actual governing lifetimes. The admission ledger records the precise provider generation and narrower acquisition and authority lifetimes. A caught opening failure establishes no readiness. Presenter callbacks run before publication, so a re-entrant observer cannot see a temporary ready state. Optional dependencies retain their existing policy. The implementation found no current requirement for a separate availability-only dependency.

Accepted shutdown releases the boot coordinator even when an active starter remains pending. The host continues to own late disposal and rejection handling. A close veto preserves eligible work. A replacement generation requires fresh acquisition. Delivery refusal after an established authoritative mutation preserves the original outcome and attribution. [Admission and publication](../../chrysalis-i/desktop/service-admission.mts) · [Boot coordinator](../../chrysalis-i/desktop/service-boot.mts)

## Qualification

| Scenario | Observable boundary |
|---|---|
| `Service.RawFactoryBoundary` | Self-declared raw and mismatched-key factories are refused. Retained and nested operations are scoped. Callbacks in Maps and Sets cease to deliver, and diagnostics carry no original executable reference. |
| `Service.AuthorityManagedAdapterIdentity` | Real production Document adapter with controlled storage. Native lease identity, dirty state and conditional Save survive the other negotiation's retirement. The pending acquisition cannot add a route or deliver a client. |
| `Service.RequiredNonGrantPortFailure` | A caught opening failure and an invalid port both prevent readiness. A successful port allows readiness while the independent Service stays available in every run. |
| `Service.RequiredAcquisitionLifetimeLoss` | Ending the narrower acquisition blocks dependent delivery and new invocation. The provider, peer and dependent Application retain their own lifetimes. |
| `Service.ReadinessAdmissionRace` | Retirement during opening, validation and a re-entrant presenter callback refuses publication. The existing delayed provider-retirement witness also runs in the focused suite. |
| `Service.NonCooperativeBootCancellation` | The coordinator settles before the deliberately stalled starter. The two runs then return or reject the starter to test cleanup and containment. |
| `Service.VetoedBootCancellation` | A vetoed shutdown preserves the starter's eligibility for later readiness. |
| `Service.ComposedRetirementAndOutcome` | Before-commit retirement prevents installation. After-commit retirement suppresses delivery and preserves original attribution. The peer and replacement remain eligible through separate borrows. |

The earlier supplementary baseline retains six failing witnesses and one passing veto control. Four additional guard witnesses reproduce failures at `800854d4`, whose native negotiation also produced an unclaimed Workspace route. The corresponding final tests pass. The exact `Service.DependencyFailure` witness also runs separately against the executable candidate. It starts the broken provider, verifies the actual required dependant never starts and distinguishes the independent healthy and cyclic branches. The canonical record now binds the scenario to that named witness and retains previous records. [Primary baseline](evidence/baseline.tap) · [Guard counterexamples](evidence/boundary-baseline.tap) · [Native route counterexample](../semantica-v/evidence/document-route-baseline.tap) · [Focused tests](evidence/focused.tap) · [DependencyFailure witness](evidence/dependency-failure.tap) · [Canonical change review](evidence/change-review.md)

All eight mutation probes passed their clean controls and failed their named witness after one deliberate change in a disposable Git archive. The probes exercise raw factory admission, capability-key binding, required opening, narrower lifetime, generation identity, peer preservation, boot cancellation and outcome integrity. The last mutation deliberately removes established attribution from the composed fixture's commit ledger. Production Profile receipt recovery is separately exercised by Chrome. [Mutation probes](evidence/mutation-probes.json) · [Production receipts](evidence/profiles.json)

## Design inspection

The public contextual guard supplied the ordinary invocation and delivery boundary. Service readiness required host support because extensions cannot establish a checked provider generation or publish the host's dependency ledger. The admission module owns that ledger and factory validation. ApplicationHost retains registration, instance lifecycle, provider selection and shutdown. The boot pass owns scheduling and has no authority over native resources. [Atlas passports](../../atlas/coherence-cadence-passports.md#resident-service-admission-and-document-negotiation)

The independent reader traced a native route left behind by a withdrawn negotiation, a checked factory accepted under a different key, raw abort reasons and collection callbacks that survived withdrawal. All four were reproduced before repair and rechecked against the subsequent runtime. The sampled file was `service-boot.mts`, index `0x800854d4 % 19 = 4` in the sorted changed runtime files. The reader predicted that cancellation would settle coordination while leaving late disposition to the host. The cancellation race and the resolve/reject witness match that division. [Independent review](evidence/independent-review.md)

The first hardened candidate refused LER's live iterator on the highlight path. LER now sends the property IDs from the single focused or hovered row to the existing decoration path. The existing bounded-work comparison exercises the real browser and catches the original refusal. The work is scoped to a highlight gesture and its row. [Browser counterexample](evidence/ler-highlight-counterexample.md) · [LER caller](../../chrysalis-i/mutable/ler.mjs)

## Regression and work bounds

TypeScript, 62 focused tests, 404 Chrysalis tests and 147 SQLite tests passed. Chrome exercised a disposable Research Cabinet copy, independent Applications, Workspace route retirement, Profile receipt recovery and explicit reference interpretation. The Research Cabinet runner stalled during teardown after emitting results. Rerunning the unchanged witness with Chrome diagnostic logging completed successfully and returned identical results. Four original Research Cabinet files retained matching SHA-256 fingerprints and file presence across qualification. [Regression summary](evidence/regressions.txt) · [Research Cabinet](evidence/research.json) · [Teardown observation](evidence/research-teardown.txt) · [Independent Applications](evidence/independent.json) · [Workspace routes](evidence/routes.json) · [Profiles](evidence/profiles.json) · [Explicit interpretation](evidence/explicit.json)

At both 64 and 512 unrelated LER groups, 12 ordinary edits incurred zero file requests and zero LER row changes. Four authoring lookups each fetched one Entity, and no unrelated row was recreated or updated. These work counts match III-A at both sizes. The workload measures browser work rather than user-perceived latency. [64 groups](evidence/ler-64.json) · [512 groups](evidence/ler-512.json) · [III-A comparison](../emergence-iii-a/report.md#regression-and-performance)

Run the named startup and mutation witnesses from the repository root:

```sh
node --experimental-strip-types --test --test-concurrency=1 metamorphosis/chrysalis-i/qualification/emergence-iii-a1/*.test.mjs
python3 metamorphosis/chrysalis-i/qualification/emergence-iii-a1/mutation-probes.py c00e2bfd
python3 metamorphosis/semantica/generate_pilot.py --check
python3 metamorphosis/semantica/validate_pilot.py
```

The checked boundary governs authority supplied through SDK capabilities in one process. Provider-owned work can continue until it settles, and writers enforce authoritative commitment and receipt admission. The composed Service witness qualifies an attributed outcome in an isolated ledger. The change review identifies adjacent domain scenarios with earlier or missing scenario-specific evidence. III-B retains the full Graph and Document production qualification programme.

## Glossary

- [Resident Service](../../ontology/glossary.md#concept-resident-service) — an Application that independently provides operations for a host-admitted generation.
- [Admission](../../ontology/glossary.md#term-admission) — an owner's decision to accept an operation under its governing conditions.
- [Lease](../../ontology/glossary.md#term-lease) — here the native client identity whose authority persists for its own resource lifetime.
- [Qualification](../../ontology/glossary.md#term-qualification) — scoped evidence for behaviour at an identified revision.
