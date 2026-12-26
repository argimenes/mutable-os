# Semanticate IV · Explicit Authorisation

`Semanticate-IV-draft` retains the namespace `urn:mutable:semanticate:1` and the existing exchange acts. It adds two records for decisions made during a commission. Requirements, observations, questions and evidence keep their existing Semantica meanings. [Semantica method](../constitution/semantica.md) · [Three-example exchange](../verification/semanticate-iv/review.smp)

## Human approval gates

1. **Human Approval I — Requirements.** The Architectural Assistant states its understanding in plain English and surfaces material uncertainty. The Human Architect confirms the interpretation and requirements before design. Codex Agent acknowledges the confirmed meaning in Semanticate, cites the decision and investigates actual behaviour.
2. **Human Approval II — Implementation design.** Codex Agent submits the proposed boundaries and contracts, algorithms, timelines, data residency, economic obligations and qualification plan. Use a proposal and review-request. Stop before construction until the Human Architect explicitly approves the design and the decision is conveyed in Semanticate. Ordinary local implementation choices remain with Codex Agent. Material changes to approved algorithms, data structures or residency, public contracts, identity, authority, scope or qualification require a fresh decision before proceeding.
3. **Human Approval III — Acceptance.** Review actual code independently against the approved meaning, engineering strategy and qualification evidence. Record material deviations and limitations. The Human Architect accepts the reviewed result before any authorised consolidation.

**Explicit qualification authorisation** remains required. Present the methods, extent, deliverables and exclusions before commissioning qualification. Record the decision using `qualification-authorisation`. The Human Architect may approve qualification alongside the design and must state that approval explicitly. Return changes to its approved scope for decision. [Design disclosure](../constitution/human-legibility.md#pre-implementation-algorithm-disclosure)

When a new confirmed requirement supersedes part of an approved design, record the semantic delta and the affected construction and qualification. Pause that portion for focused Human Approval II. Prior approval still governs independent work that can proceed safely without assuming the changed decision. Keep prior evidence at its actual scope. [Semantic Delta Review](../constitution/semantica.md#semantic-delta-review)

Assess whether a requirement is already met before proposing changes. Return material ambiguity or scope conflicts to the architect and continue independently authorised work. Consider existing evidence before proposing new tests. A coverage gap outside the approved plan stays a coverage gap until separately commissioned.

At the requirements gate, distinguish an **established fact** supported by evidence, an **authorised requirement** backed by a human decision or adopted contract, an **inference** drawn from premises and a **proposal** for evaluation. For an inference that would affect domain meaning, scope, public contracts, ownership, lifetime, Core or substantial complexity, cite the premises, test a plausible counterexample and identify material alternatives. Obtain human disposition when the inference needs authority. Record it using existing observations, assessments, proposals and authority elements. Ordinary local judgement remains within the approved scope. [Semantic Non-Entailment](../constitution/principles.md#semantic-non-entailment)

When a recommendation, limit or investigation is consciously postponed, reconcile it in the [Deferred Work Register](../semantica/deferred.md). Reuse existing stable IDs where they fit, record the originating evidence and reconsideration trigger, and cite the relevant IDs in commissions and reviews. The register records a handover. Execution requires its own authority.

### Algorithmica balance

Alongside disclosure of consequential normative assumptions, [review the balance of Algorithmica and natural language](../verification/algorithmica-balance-gate-i/commission.smp#Governance) **before recommending or requesting the relevant human approval**. Apply this to design communications, proposed and delivered Semanticon changes, subsequent revisions and implementation-review returns. Revisit the affected meaning and dependencies on revision. Use the ordinary Semanticate assessment and review-request mechanisms.

Each AI also reports its own consequential normative assumptions, including exclusions, non-implications and protected effects where relevant. Separate human decisions, observations and proposals. Return unsettled meaning for human disposition.

- **Implementing AI (Codex Agent)** supplies evidence with exact locations and its own assessment of the proposal or delivery, including correspondence with actual owners and callers.
- **Architect AI (Architectural Assistant)** assesses its own design expression and independently examines the submission and evidence. Report concrete opportunities, remaining gaps and a recommendation to the Human Architect.
- **Human Architect** reviews the balance and decides. Record the reply as given with the existing approval or amendment decision. Neither AI can settle this on the human's behalf. All existing approval and qualification boundaries remain in force.

Where there is no material algorithmic content, each AI explicitly reports “not applicable” with a brief reason. Otherwise, cover the [review evidence](../verification/algorithmica-balance-gate-i/commission.smp#ReviewEvidence) proportionately in each report.

1. Locate the material algorithms, including reuse. Check that cited operations and primitives supply the promised behaviour.
2. Explain what the prose contributes, such as intent, normative meaning, history or rationale.
3. Pinpoint operational prose where structure would materially improve independent construction. Explain why and propose a translation where practicable. Distinguish faithful re-expression, clarification needing evidence and substantive design change.
4. Justify residual prose and surface unresolved choices and assumptions the translation reveals. Refer consequential new rules for human disposition before adopting them.
5. Identify gaps and recommend approval, amendment, further articulation or retention of prose as warranted.

Could another implementer reconstruct the behaviour without inventing a consequential rule? Consider inputs and results, identity and units, branches and bounds, ownership and state, interacting obligations, order and atomic effects, suspension, invalidation, refusal and recovery where they matter. Prefer decomposition and verified references. These are review lenses. No syntax, quota, automated threshold or additional approval stage follows.

## Review delivery

Codex Agent owns its review commits. Before submitting for Human Approval II, commit and push the authorised design and documentation to the designated review branch. Cite the exact pushed commit and accessible source-linked artifacts. After explicitly approved construction and qualification, commit and push the authorised executable and evidence before requesting Human Approval III. Cite the exact tested executable, evidence and review revisions as applicable. Keep unrelated working-tree changes outside the review commit. Merge, tag, consolidate or deploy only with the applicable authorisation. A review commit supplies material for a decision. The decision itself still needs explicit human approval. Accepted Chrysalis and Semantica work returns to `semantica-chrysalis`, the authoritative integration trunk. Explicit acceptance of a stable publication snapshot governs promotion to `main`. Archive and retire completed temporary refs and worktrees under the project working conventions after their exact source and evidence are secured.

## Chat exchanges

Every prompt prepared for Codex Agent in VS Code Chat and every Codex Agent response uses Semanticate in the chat itself. Use the existing namespace, acts, stable IDs and references for commissions, approvals conveyed by the architectural assistant, acknowledgement, interpretation, questions, progress, findings and review. Put the plain-English requirements reading inside an interpretation act. Record informal human instructions and decisions faithfully and apply the existing approval gates. Tool logs, source code and product documentation keep their ordinary formats.

## Assessment disposition

`semanticate:assessment` uses an `id`, an `inResponseTo` reference to the proposed obligation or its commission, and one `disposition` value. Its `obligation` names what is being assessed and its `basis` explains the assessment briefly. Existing `bind` and `witness` references may identify applicable Semantica records and prior evidence. Identify the revision and locator when they matter to the observation.

| Disposition | Meaning |
| --- | --- |
| `already-satisfied` | Preserve the existing implementation. State the basis and cite available evidence. |
| `change-needed` | An approved feature or established deficiency justifies a change. Work stays within the authorised requirements and qualification scope. |
| `investigate` | Establish the facts before proposing implementation. State the unresolved question and seek approval if investigating it would exceed the current scope. |
| `deferred` | No work on this obligation is currently authorised. |

An assessment records the assistant's judgement. Authority to act comes from the approved commission and human decisions.

The Flint Viewport Scroll I investigation is a green-flag exemplar of `investigate`. Both reversals persisted with corrective writes suppressed. Stable terminal spacer placement eliminated both, pointing to retained-wrapper placement as the repair boundary. [Causal investigation](../verification/flint-viewport-scroll-i/investigation.md) · [Accepted scope](../verification/flint-viewport-scroll-i/acceptance.md)

## Qualification authorisation

`semanticate:qualification-authorisation` uses an `id`, an `inResponseTo` reference to the approved plan or commission, and `approvedBy="HumanArchitect"`. Record the actual human decision and its locator in `authority`, then state the approved `methods`, `scope`, `deliverables` and `exclusions`. The sender of the containing exchange identifies who recorded the decision. A proposal awaiting approval stays in the existing proposal or review-request act. Record authorisation only when the human decision can be cited.

## Glossary

- [Architectural Mandate](../ontology/glossary.md#principle-architectural-mandate) — human authority for consequential architectural work.
- [Semantic Non-Entailment](../ontology/glossary.md#principle-semantic-non-entailment) — the requirement for independent grounds when inferring semantic relationships from shared characteristics.
- [Qualification](../ontology/glossary.md#term-qualification) — evidence gathered within an approved scope to judge a stated obligation.
