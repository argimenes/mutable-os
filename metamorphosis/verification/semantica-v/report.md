# Semantica V · Architectural Generics

**Experimental.** This work uses the architect’s proposal against baseline 8334ad30. It preserves three pattern definitions, seven specialisations and one authored composition. The experimental reader validates them against the canonical Semantica inventory and emits a separate candidate register. III-A.1 obligations are adopted separately through the ordinary revision mechanism. [Proposal](../../semantica/proposals/semantica-v-architectural-generics.experimental.xml) · [III-A.1 normative revision](../../semantica/revisions/emergence-iii-a1.xml)

## Grammar and interpretation

| Declaration | Structural interpretation and refusal |
|---|---|
| Pattern, role and obligation | Each named role has cardinality 1 or 1..*. A finite set of operational phases applies to obligations. Role placeholders in prose resolve to declared roles. Identities and placeholders must be valid and unique in their respective contexts. |
| Specialisation and binding | A specialisation binds all required roles to canonical concept references with an optional local aspect. An aspect identifies the role in this use without introducing an alias in the canonical inventory. Repeated references with different aspects are legitimate. An identical binding cannot stand for an additional role occupant. |
| Phases | Specialisations may narrow the set of phases. Individual bindings may name their applicable phases. Every used role must remain bound in each applicable obligation phase. The Knowledge read specialisation omits commitment and attaches the individual request lifetime to invocation and delivery. |
| Scenario template and candidate witness | Substitution gives each obligation and scenario a stable identity within its specialisation. Explicit realisation and witness links point to existing canonical assertions and scenarios. Every generated scenario starts unqualified, even when an existing scenario has behavioural evidence. |
| Composition | An inclusion binds a local alias to a known specialisation. Only specialisations can be included. They depend on patterns, so the grammar rules out cyclic composition. Joins use declared role endpoints with a common concept anchor. They record stated intent for an instance. Each derived clause points to an included obligation or an explicitly required canonical concept. |
| Preservation | A preservation element identifies a role or a named observation, the aspect to preserve, and its limiting condition. A pattern’s `aspect` and `condition` prose can reference declared roles. Substitution uses the same role and phase checks as obligation prose. An authored composition records its preservation prose literally. |
| Experimental boundary | Unknown attributes and elements, unresolved references, duplicate declarations, incompatible cardinalities, invalid phase coverage and malformed joins fail before generation. The canonical adopter still accepts revision documents through its existing grammar. |

The architect’s role syntax, obligation text and composition remain intact. The phase attributes give the Knowledge read distinction a structural representation. The Application reference now uses the existing ontology meaning declared in the canonical concept register. The extra Document witness records a limited experiment result and leaves the broad template unqualified. Independent review found unresolved placeholders in preservation prose. The adverse controls preserve the failures for an undeclared role, malformed syntax and a declared role that failed to substitute. [Preservation controls before correction](evidence/preservation-baseline.txt)

## Pattern comparison and engineering result

| Instance of Independent Consumer Lifetime | What is shared | What retirement must preserve | What the final consumer or owner can change |
|---|---|---|---|
| Resident Service capabilities | One ready provider generation serves separate Application borrows. | Retiring one borrow stops its invocation and delivery while other eligible borrowers and the resident provider remain available. | Provider retirement comes from the host’s independent lifecycle and required dependants. [Service scenarios](../../semantica/revisions/resident-gateways-symbiosis-i.xml) |
| Coalesced Graph read | Individual read interests share pending physical retrieval for eligible identities. | A cancelled waiter loses delivery and work required by other waiters survives. | The last interest can end a physical read where supported. The Graph Gateway remains resident. [Graph focused evidence](../resident-services/evidence/focused.tap) |
| Native Document session | Two clients hold distinct native leases with a shared writer epoch. | Closing one lease or retiring Gateway negotiation must preserve already admitted, independently eligible native clients. | Native ownership and dirty-last-owner rules govern disposition. Existing native clients can retain conditional Save during Gateway replacement. [Document witness](../../chrysalis-i/qualification/emergence-iii-a1/document-generics.test.mjs) |

The comparison exposed a gap made visible by keeping negotiation and native lease lifetimes separate. The earlier Document coverage exercised a surviving dirty lease and a fresh refusal after Gateway withdrawal. It left asynchronous results already in flight as an open case. The new witness gates the actual Gateway’s native acquisition, file listing and picker behind three controllable transport results. On baseline `8334ad30`, native acquisition rejected and released its undelivered client, while both file decisions were delivered after withdrawal. The first repair refused all three. Independent review then moved the controlled pause from media inspection to the native resolver’s storage read. Against `800854d4` the tightened witness exposed a Workspace route and a native client created for the negotiation even though the Gateway ultimately rejected it. The final runtime candidate `c00e2bfd` refuses all three results and leaves the pending acquisition without a route or client. An already admitted dirty client retains its exact object identity for duplication through the replacement provider. A surviving native client can save and receives a conflict when an intervening writer changes the storage token. Closing its owning Application retires its individual lease. This witness uses the real resolver, Gateway and resource authority with an isolated in-memory Cabinet transport. [Baseline witness](evidence/document-baseline.tap) · [Late route counterexample](evidence/document-route-baseline.tap) · [Candidate focused TAP](../emergence-iii-a1/evidence/focused.tap)

Conjunctive Eligibility makes the missed delivery check explicit. Independent Consumer Lifetime protects the peer’s native lease. Generation-Scoped Authority forbids treating a retired negotiation as the replacement’s authority. The Service, Graph and Document cases each use their existing runtime implementation. The comparison provided a useful additional adverse control. Other clauses largely restate already understood requirements in a reusable form.

## Composition and preservation

The experiment materialises RequiredServiceRetirementAcrossCommit with three independently traced clauses. The architect authored these clauses. The generator performs structural substitution and preserves the links to pattern obligations. The executable composed witness separately exercises retirement before commitment and after commitment before delivery, peer survival, and fresh acquisition after replacement. [Composed scenario](../../semantica/revisions/emergence-iii-a1.xml) · [Canonical evidence ledger](../../semantica/evidence.xml)

| Permitted change | Condition | Observation to preserve |
|---|---|---|
| Retire an acquisition | Another independently eligible consumer continues to hold its interest. | The peer remains eligible and can receive the shared result. |
| Retire a required acquisition | The upstream provider and peer client remain eligible. | Upstream readiness and independently eligible work survive activation of a successor. |
| Replace the provider generation | An old acquisition belonged to the retired generation. | The old acquisition remains retired and a new borrow needs admission. |
| Cancel ordinary delivery | The underlying authoritative outcome committed before retirement. | The installed outcome and original attribution persist. Any allowed recovery uses its own admission contract. |
| Cancel boot | Runtime shutdown passes existing retirement checks. | Existing dirty-state decisions and ownership safeguards remain authoritative. This is covered by the separate III-A.1 boot requirements. |

The earlier Profile witness tests an actual canonical receipt. The composed Service fixture isolates the architectural before/after commitment boundary. Domain receipt recovery and cross-domain provenance retain their own qualification requirements.

## Reproduction and bounded impact

From the repository root:

```sh
python3 -m unittest discover -s metamorphosis/semantica -p 'test_architectural_generics.py'
python3 metamorphosis/semantica/architectural_generics.py validate
python3 metamorphosis/semantica/architectural_generics.py instantiate
python3 metamorphosis/semantica/architectural_generics.py impact ConjunctiveEligibility.PhaseEligibility
node --experimental-strip-types --test metamorphosis/chrysalis-i/qualification/emergence-iii-a1/document-generics.test.mjs
```

For one selected obligation the impact report follows explicit specialisation and composition sources, then canonical assertions named by realisation or requirement, their linked scenarios, implementation anchors and evidence. The offline command reads the canonical scenario and evidence registers once and each declared locator file once. It uses the existing annotation parser and limits its output to records with direct links. The result keeps structural dependencies, authored composition and evidence leads visible. An original evidence record retains its tested revision. The trial adds no work to the application runtime. [Candidate register](evidence/instantiated.experimental.xml) · [Projected working set](evidence/impact.md) · [Tool qualification](evidence/language-tests.txt)

The recorded selection, `ConjunctiveEligibility.PhaseEligibility`, reaches two of the seven specialisations, one of the three authored composition clauses, ten canonical scenarios and seven implementation anchors. The explicit readiness requirement and exact witness links stay visible in that projection. The 24 structural and register tests passed, and repeated generation reproduced the checked-in candidate and impact report.

The independent reader sampled `architectural_generics_impact.py`, index `0xb9c4e86f % 3 = 1` from the sorted experimental Python files. Given the selection and projection contracts, the reader predicted that `CommitAndDeliverySeparation` would appear while `AffectedReadinessOnly` would remain outside the selected clause set. The actual output matched that prediction and retained the original evidence revisions. The reader also reproduced the invalid preservation role before repair and verified its refusal afterward. [Independent test counterexample](evidence/preservation-baseline.txt)

## Recommendation

Retain the grammar as an offline experimental profile. Reuse it where several implementations expose a meaningful work or lifetime distinction, or where an intersection generates a new adverse control. The trial found a practical delivery omission and made its peer-preservation boundary visible. Lower maintenance cost across repeated architectural changes remains to be measured. Further adoption should measure how often proposed bindings uncover an additional test and compare the time to identify an affected working set with the existing change review.

The proposal is the authoring authority. The canonical registers supply read-only concept identities and evidence. The candidate register and impact report are disposable projections. Significant refusal points are the closed grammar check, typed reference resolution, complete phase binding and explicit composition source resolution. Each decision is scoped to the proposed document and the bounded current register snapshot.

## Glossary

- [Architectural scenario](../../ontology/glossary.md#term-architectural-scenario) — a stable set of conditions and observable outcomes for qualification.
- [Capability](../../ontology/glossary.md#term-capability) — explicitly granted behaviour with its own admission and lifetime.
- [Lease](../../ontology/glossary.md#term-lease) — one client's native resource authority, distinct from Gateway negotiation.
- [Qualification](../../ontology/glossary.md#term-qualification) — evidence for a scoped architectural guarantee at an identified revision.
