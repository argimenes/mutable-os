# Semanticon authoring and realisation conventions

These lightweight conventions carry forward the earlier approved [authoring conventions](https://github.com/argimenes/mutable-os/blob/345410a91da67182234eaaaf89ff67ab6e26a2be/metamorphosis/semanticon/conventions.md) and [realisation method](https://github.com/argimenes/mutable-os/blob/345410a91da67182234eaaaf89ff67ab6e26a2be/metamorphosis/semanticon/workflow/realisation.md), reconciled with the [architectural lifecycle](../constitution/semantica.md) and the current integration commission.

## Author at the nearest meaningful capability

Give enduring architectural concerns their natural home. A reusable editorial capability belongs with the editor; a particular Instrument owns its additional interaction and lifetime. Use only files needed by the actual work.

| File | Purpose |
| --- | --- |
| `intent.md` | Enduring meaning, responsibilities, examples, questions and decisions. |
| `contract.xml` | Actual formal Semantica declarations or an explicit reference to shared governing contracts. Adopt through the existing revision mechanism. |
| `behaviour.alg.md` | Algorithmica for consequential procedural, temporal, computational or relational meaning, including units, owners and bounded work. |
| `presentation.stx` | Semantex where sufficiently established interface or interaction semantics need expression. |
| `scenarios.md` | Discriminating cases and linked actual evidence. Qualification has its own gate. |

For material user-facing feature design, author or reuse Semantex for precise presentation and interaction semantics and review it with Algorithmica before Human Approval II; if not needed, record why. Preserve actual scope and authority in the [approved feature-recovery addendum](../verification/algorithmica-refinement-i/Feature-Recovery-Semantex-Presentation-Addendum.smp).

Maintain the Semantex presentation of each Application, shared editor component and Instrument alongside its Chrysalis realisation. When a user-facing control, layout, interaction or conditional presentation changes, update its corresponding `presentation.stx` in the same increment. Create the Application presentation when absent, reflecting the actual visible structure and registered extension points. Link the owning implementation sites and the Instrument presentations they open. Identify structural notation that awaits compiler catalogue registration. The maintained [Flint](applications/flint/presentation.stx), [Document editor](editor/presentation.stx), [Entity Linking Window](instruments/entity-linking/presentation.stx) and [Cardex](applications/cardex/presentation.stx) presentations compose by reference where they share a component.

Use prose, XML, Algorithmica or Semantex according to meaning. An S-expression can express a useful relation or computation where it improves clarity. Compose with shared definitions, explicit dependencies and existing standoff relationships. Directory membership conveys navigation and authoring placement.

Apply the [Algorithmica balance gate](../semanticate/README.md#algorithmica-balance) to proposed and delivered changes. Keep purpose, rationale, evidence, simple statements and open choices readable in prose. Where a reader would have to infer consequential behaviour, prefer an existing algorithm or a precise local expression. For example, name which observation survives a query edit and which pending confirmation expires. Trace the cited operation through its real caller before relying on it.

Maintain one active formal expression per stable ID. Use the [adopted-source manifest](../semantica/register-sources.xml) and generated indexes. Reuse or relocate a declaration with its meaning intact. Preserve original source and evidence pins when adopting a successor or transferring source. Review semantic deltas separately from structural changes.

## Make intent, authority and evidence inspectable

State actual approval and scope. The earlier optional authoring markers remain available where helpful: REQUIRE for intended obligation, PROPOSE for a candidate, ASSUME for an unestablished premise, DELEGATE for a bounded choice, INVESTIGATE for a specific unknown, QUESTION/ANSWER for dialogue, DECISION for the actual human disposition, and SCENARIO for a discriminating case. Local IDs are useful when a reference requires them; established canonical IDs retain authority. Proportionate prose conveys the same distinctions.

Architecture can describe enduring semantic responsibility and consequential computation while allowing implementation-specific representations and policies. Link actual code and evidence at their own revisions. A historical observation can inform the next change; any new behavioural claim requires its own authorised qualification. Keep design gaps and deferred issues discoverable.

## Work from Architectural Code to realisation and back

Architectural Code expresses intent, contracts, behaviour, presentation and correspondence. Source Code realises them in a concrete language. Object Code is the applicable translated or built representation, where the technology uses one. Executing Code supplies observations from a particular admitted environment. Existing locations, relationships and evidence bind these in both directions.

1. The Human Architect and architectural assistant clarify meaning and resolve consequential uncertainty; record actual authorial dispositions.
2. The agent reconciles with existing architecture and evidence, then proposes only consequential design choices and economical algorithms under the existing review gates.
3. With design and construction authority, realise the approved architecture in the current stack. Explicit qualification authority governs behavioural checks. Record actual implementation and evidence at their pins.
4. Human Approval III accepts the reviewed result before authorised consolidation. Update the single maintained architectural source with approved deltas.

A separately authorised exploratory realisation may use a narrow disposable runnable specimen, with its question, substitutions, provenance, execution scope and observations recorded. Existing Ephemeral Cells, Inline Scry and ELW experiments remain at their own pins. Prototypes can explore a question using appropriate existing capabilities; their observations do not confer production adoption. Reserve tooling, formalisation or testing effort for demonstrated needs.

Use brief reference-bearing Semantications where practical, with architecture maintained in its enduring home. The existing [Semanticate gates](../semanticate/README.md) and [human legibility standard](../constitution/human-legibility.md) continue to govern.

Record the implementation disposition of each consequential accepted semantic revision in the [Implementation Register](../semantica/implementation-register.xml), including an explicit no-code-change or already-conforming disposition with applicable scoped evidence. Implementation Semantications identify the stable implementation ID and accepted governing revision. Link existing deferred, misunderstanding, source and qualification records. Scheduling and readiness do not confer execution or qualification authority, which remain governed by the existing human approval gates. Retain superseded revision-specific dispositions and evidence.

For consequential implementation contributions, apply targeted [Semantic Reconciliation](../../.agents/skills/semantic-reconciliation/SKILL.md) with the actual governing revision, affected home, independent source/evidence correspondence and applicable implementation ID. Propose the necessary architectural expression or correspondence change, or record why meaning is preserved. Semantic Delta Review and existing human approval gates govern adoption; code does not establish authoritative meaning by itself.

## Glossary

- [Revision](../ontology/glossary.md#term-revision) — an identifiable architectural or authored state.
- [Capability](../ontology/glossary.md#term-capability) — an operation contract with applicable authority.
- [Provisional realisation](../semantica/entities.xml#ProvisionalRealisation) — scoped exploration with separately governed adoption.
- [Witness](../ontology/glossary.md#term-witness) — evidence tied to a particular execution or source observation.
