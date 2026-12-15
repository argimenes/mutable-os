# Semanticate IV · Explicit Authorisation

`Semanticate-IV-draft` retains the namespace `urn:mutable:semanticate:1` and the existing exchange acts. It adds two records for decisions made during a commission. Requirements, observations, questions and evidence keep their existing Semantica meanings. [Semantica method](../constitution/semantica.md) · [Three-example exchange](../verification/semanticate-iv/review.smp)

## Human approval gates

1. **Requirements.** The assistant states its understanding of the architect's requirements in plain English, including any material uncertainty. Architectural design starts after the Human Architect explicitly confirms that understanding. Use the existing interpretation and acknowledgement acts to record the exchange and cite the human decision.
2. **Qualification.** Before commissioning qualification work, present the proposed methods, extent, deliverables and exclusions. Record the Human Architect's explicit approval of that plan using `qualification-authorisation`. Carry out the approved work. Return material scope changes for human approval before either party proceeds with them.

Assess whether a requirement is already met before proposing changes. Return material ambiguity or scope conflicts to the architect and continue independently authorised work. Consider existing evidence before proposing new tests. A coverage gap outside the approved plan stays a coverage gap until separately commissioned.

At the requirements gate, distinguish an **established fact** supported by evidence, an **authorised requirement** backed by a human decision or adopted contract, an **inference** drawn from premises and a **proposal** for evaluation. For an inference that would affect domain meaning, scope, public contracts, ownership, lifetime, Core or substantial complexity, cite the premises, test a plausible counterexample and identify material alternatives. Obtain human disposition when the inference needs authority. Record it using existing observations, assessments, proposals and authority elements. Ordinary local judgement remains within the approved scope. [Semantic Non-Entailment](../constitution/principles.md#semantic-non-entailment)

When a recommendation, limit or investigation is consciously postponed, reconcile it in the [Deferred Work Register](../semantica/deferred.md). Reuse existing stable IDs where they fit, record the originating evidence and reconsideration trigger, and cite the relevant IDs in commissions and reviews. The register records a handover. Execution requires its own authority.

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

## Qualification authorisation

`semanticate:qualification-authorisation` uses an `id`, an `inResponseTo` reference to the approved plan or commission, and `approvedBy="HumanArchitect"`. Record the actual human decision and its locator in `authority`, then state the approved `methods`, `scope`, `deliverables` and `exclusions`. The sender of the containing exchange identifies who recorded the decision. A proposal awaiting approval stays in the existing proposal or review-request act. Record authorisation only when the human decision can be cited.

## Glossary

- [Architectural Mandate](../ontology/glossary.md#principle-architectural-mandate) — human authority for consequential architectural work.
- [Semantic Non-Entailment](../ontology/glossary.md#principle-semantic-non-entailment) — the requirement for independent grounds when inferring semantic relationships from shared characteristics.
- [Qualification](../ontology/glossary.md#term-qualification) — evidence gathered within an approved scope to judge a stated obligation.
