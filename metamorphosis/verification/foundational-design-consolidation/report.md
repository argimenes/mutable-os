# Chrysalis I · Foundational Design Consolidation

**9 December 2026.** The candidate starts at `4db9aa6f17e42bf0e0af0dd1760a4beae7cd7450`. **Ready for human acceptance review.** At implementation revision `67fdfc5a`, all **122 Node tests** passed, compared with **88** on the baseline. Strict compilation includes the executing application modules. A separate reviewer, working without an implementation walkthrough, challenged the integrated contracts and verified the last subscription-lifetime repairs. Explicit human acceptance is outstanding, and the feature freeze remains in force. [Regression](regression.md) · [Independent acceptance review](acceptance-review.md)

A Document now exists as an editing and persistence authority from the moment its root is admitted. A headless client can add the first Text Block, retire the last one, undo or redo a structural change, save the result and reopen it. The registered topology still determines whether a particular arrangement is valid. The application follows the same owner for revision, history and manual save throughout those transitions. [Public headless and cold-load witness](../../chrysalis-i/test/application-authority.test.mjs)

The most consequential change is what a subscriber may safely read. A compound split installs both its text and graph changes, stamps the affected records, advances history and establishes dirty state before delivering its first event. Its temporary detail expires after the final synchronous observer. A listener failure leaves the committed receipt intact. An unexpected internal installation fault seals the affected owner, propagates a terminal error and permits explicit discard and cold recovery from confirmed storage. [Timeline and failure model](architecture.md) · [Transaction tests](../../chrysalis-i/test/owner-transaction.test.mjs)

History now owns the obligation to keep a retired node restorable. An undo or redo can recover the original editor, reference and surviving Cell identities. Eviction or branch divergence can permanently release an inactive node. Closing the owner revokes active and retained handles before terminal callbacks. Runtime disposal seals sibling owners first. A dependent projection that its consumer keeps after disposal releases its source. [Graph investigation](graph.md) · [Independent consumer review](independent-consumer.md)

## Review package

| Deliverable | Where to inspect it |
|---|---|
| AS-IS analysis, alternatives and before/after diagrams | [Investigation](investigation.md) · [Architecture](architecture.md) |
| Owner, graph and persistence state topology | [Data structure and nexus passports](../../atlas/data-structure-passports.md#chrysalis-state-topology) · [Coherence cadences](../../atlas/coherence-cadence-passports.md#cc08) · [Actor leases](application.md) |
| Architectural decisions, public contracts and behavioural corrections | [Decisions](decisions.md) · [Decision register](../../decisions/register.md) |
| Semantic and application SDK, providers, consumers, commands and lifecycle | [Developer guide](../../chrysalis-i/SDK-GUIDE.md) · [SDK and presentation qualification](sdk-presentation.md) |
| Correctness, deterministic work, paired timings, failures and reruns | [Regression report](regression.md) · [Raw evidence](evidence/) · [Run the saved comparison](verify-evidence.mjs) |
| Mandatory and deferred findings and suitability for later increments | [Findings and dispositions](findings.md) · [I5–I9 assessment](sdk-presentation.md) |
| Independent challenge | [Consumer and callback probes](independent-consumer.md) · [Independent journal oracle](../../chrysalis-i/test/document-journal-oracle.test.mjs) · [Structural oracle](check-graph-retention.mjs) · [Fresh acceptance review](acceptance-review.md) |

## Acceptance evidence

| Requirement | Executed witness and remaining boundary |
|---|---|
| Independent Document authority, revision management, coherent commit, DF01 and DF02 | Compared public calls on the baseline and candidate. Inside the first mixed subscriber the root and new child now report the current relationship revision. Content edits to either cohort update the same writer-owned field. The old candidate allowed late detail and missed the inactive close callback. Both corrected outcomes are asserted. [Controlled comparison](graph.md) |
| Orchestration, history, graph state and admission | One revision guard and finaliser cover local commands, structural changes and replay. The graph owns reciprocal membership and the journal owns stack movement, payload accounting and restoration holds. Invalid settings, malformed scalar data, conflicting graph roles and hostile changing input fields exercise rejection. Independent oracles exercise history divergence and resource release. [Graph tests](../../chrysalis-i/test/document-graph.test.mjs) · [Reversible edit values](../../chrysalis-i/core/document-edit.ts) |
| SDK design, extension substitution, Cell identity and numeric units | Public admission records, installed capabilities, writer primitives, published values, target ports and diagnostics live in named domains. Independent providers exercise the contracts. Compile fixtures exercise mixed scalar/UTF-16 units. Cell identity is projection-local and headless content remains allocation-independent. [Guide](../../chrysalis-i/SDK-GUIDE.md) |
| Restricted authority, checked application, commands, navigation and managed input lifetime | The restricted Editor exposes an explicit list. Registration, discovery, availability and execution are separate. A captured invocation rechecks authority and source lifetime. Static checks cover executing application code and the JS storage adapter. A withdrawn nested lookup closes its menu and preview resources. Browser tests exercise native composition, directed selection and focus. [Application review](application.md) · [Host and SDK tests](sdk-presentation.md) |
| Significant signatures, captured state and operational costs | The source and consumer reviews trace writer, planner, resolver, restricted lease, native input and menu closures. Protected work was measured against unrelated Blocks, Properties, large replacements and multiple occurrences. Finite history eviction can shift an array and long edits can reindex leaf-directory suffixes. [Signature decisions](decisions.md) · [Measurements](regression.md) |
| Architectural correspondence and future use | The Constitution now specifies the first and last legal observations. DOC, NP03, CC01/CC08 and DS07–09 point to the implemented transaction and retirement boundaries. The glossary distinguishes the owner authority and a replay hold. The capability ledger, persistence specification and roadmap give concrete witnesses and retain the future feature gate. [Entity passport](../../ontology/entity-catalogue.md#doc) · [Capability ledger](../../atlas/capability-ledger.md) · [Roadmap](../../specifications/chrysalis-i/roadmap.md) |

## Limits of the submission

The current wire format preserves a combined durable Block revision. It cannot reconstruct separate pre-restart content and relationship mutation histories. The owner guard covers one Document. Typing benchmarks bound measured work on this machine. They do not establish end-user latency for other hardware or displays. Folio endpoint identity and independent mounts, Atlas reload/error ordering, multiline source highlighting, threshold calibration and historic browser startup intermittency retain their explicit dispositions. Multi-owner recovery and I5–I9 product features remain later work. [Findings](findings.md) · [Roadmap assessment](sdk-presentation.md)

## Glossary

- [Document authority](../../ontology/glossary.md#term-document-authority) — The root-owned live port for one Document’s transactions, revision and history.
- [Replay hold](../../ontology/glossary.md#term-replay-hold) — The obligation to retain a member while an entry can restore it.
- [Qualification](../../ontology/glossary.md#term-qualification) — Evidence for a specified guarantee under a named workload.
