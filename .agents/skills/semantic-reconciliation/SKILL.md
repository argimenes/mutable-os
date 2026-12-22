---
name: semantic-reconciliation
description: Review explicitly supplied consequential Mutable implementation diffs against accepted Semanticon meaning and propose scoped correspondence or architecture changes. Explicitly invoked review skill for targeted diff reconciliation rather than routine edits or repository-wide audits.
---

# Semantic reconciliation

**Adopted pilot.** Use only within an explicit reconciliation review. This skill confers no authority to adopt, construct or qualify changes. Follow [AGENTS](../../../AGENTS.md), [Semantic Delta Review](../../../metamorphosis/constitution/semantica.md#semantic-delta-review), [Architectural Mandate and Semantic Triangulation](../../../metamorphosis/constitution/semantic-triangulation.md), [Reuse Before Reinvention](../../../metamorphosis/constitution/principles.md#reuse-before-reinvention) and the [existing human approval gates](../../../metamorphosis/semanticate/README.md#human-approval-gates). Apply proportionate rigour. Preserve the contributor's working changes and review only the supplied scope.

## Establish the evidence boundary

- Take the explicit base/head commits or exact supplied working diff, known contributor intention or question, changed paths and applicable implementation IDs. Pin the actual accepted semantic revision independently of the code baseline. When necessary for consequential meaning, request clarification of intent, scope or governing decision. Routine equivalent edits require no architectural ceremony.
- Use targeted read-only diff and source inspection. For a pinned comparison, inspect `git diff --name-status <base> <head>` and the relevant `git diff <base> <head> -- <paths>` without changing checkout. For a supplied working diff, preserve staged, unstaged and supplied untracked content and identify its actual provenance. Read only the necessary neighbouring callers, callees, owning state, identities, admission and failure boundaries, related tests and work units. Never reset, stash, execute code, run tests or modify the working diff as part of this review.
- Follow the [Semanticon entry](../../../metamorphosis/semanticon/README.md), applicable intent/contract/Algorithmica/scenarios, [adopted-source manifest](../../../metamorphosis/semantica/register-sources.xml), [locations](../../../metamorphosis/semantica/locations.xml) and [evidence](../../../metamorphosis/semantica/evidence.xml) at their actual pins. Follow cross-home authority where affected. Reuse the [Implementation Register](../../../metamorphosis/semantica/implementation-register.xml) as adopted scheduling and evidence correspondence, with no execution authority. Independently consult the [Deferred Work Register](../../../metamorphosis/semantica/deferred.md) and [MI](../../../metamorphosis/semantica/misunderstandings.xml) where relevant. A source observation, earlier witness or register readiness supplies no new authority.

## Classify each material change

Compare prior/current authoritative meaning, actual changed implementation and the contributor's intention. Classify by evidence, keeping the semantic-delta labels from Semantic Delta Review independent of the implementation category. Use one proportionate discriminating case for each material change; consider identity, authority, lifetime, refusal, uncertainty and affected work where relevant. An incomplete diff or unresolved intention can leave the classification uncertain.

| Classification | Review disposition |
| --- | --- |
| Cosmetic or behaviour-preserving refactor | Existing contract and economically relevant caller behaviour preserved. Give a no-architecture-change rationale. Propose correspondence maintenance only if a meaningful locator actually moved. |
| Realised approved obligation | Link exact accepted requirement revision and implementation ID, actual code revision and evidence scope. Assess any remaining approval/qualification gate before proposing a status update. |
| Optimisation or changed concrete representation preserving semantics | Record materialisation/source correspondence and necessary computational description only where warranted. Check actual cost, residency and failure effects; significant design departure requires existing review. |
| Genuine algorithmic/design innovation or semantic delta | Propose precise before/after expression in nearest governing Syntagma, using existing imports and contracts. Apply Semantic Delta Review to affected intent, contract, Algorithmica and scenarios, including cross-home impacts and economics. For actual material UI design include precise Semantex or explain why unnecessary, per accepted [addendum](../../../metamorphosis/verification/algorithmica-refinement-i/Feature-Recovery-Semantex-Presentation-Addendum.smp). Seek applicable human approval before adopting or constructing. |
| Contradiction or violation | Raise a **red flag / blocking architectural violation** for the affected adoption. Cite exact governing clause, actual changed decision site and concrete user consequence even if existing tests pass. Preserve facts, material uncertainty and proper authorial authority. Propose correction or a distinct approved decision. Never legitimise a violation by rewriting accepted Semanticon to match the implementation. |

## Return the scoped review

Use the established [Semanticate exchanges](../../../metamorphosis/semanticate/README.md#chat-exchanges) for architectural-assistant/agent exchanges and ordinary English for the Human Architect. Include actual base/head or supplied diff provenance, accepted governing revision and affected paths/homes; the classified change and before/after meaning, reasoned proposed patch or no-change disposition; cross-home impacts, affected work and one discriminating case; actual evidence and limits; and the applicable gate/decision. Distinguish accepted architecture, actual materialisation, proposed architecture and scoped qualification. Propose Implementation Register disposition/evidence updates, MI or deferred maintenance only where their existing authority and evidence warrant it. Do not adopt sources, advance a completed status, merge/publish adoption or execute the suggested code as part of reconciliation. A valid observation can lead to a proposal; explicit human approval governs architecture.

The [three controlled paper examples](../../../metamorphosis/verification/semantic-reconciliation-i/examples.md) illustrate expected decisions and their limits. They are review fixtures, not executable tests or evidence of general skill efficacy.

## Glossary

- [Revision](../../../metamorphosis/ontology/glossary.md#term-revision) — Identified accepted meaning or actual implementation state, pinned separately.
- [Qualification](../../../metamorphosis/ontology/glossary.md#term-qualification) — Assessment against authorised obligations with scoped evidence.
- [Witness](../../../metamorphosis/ontology/glossary.md#term-witness) — Attributed observation at its actual revision.
