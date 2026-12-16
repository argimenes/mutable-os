# Semantic Triangulation and Architectural Mandate

**Architectural direction agreed in conversation on 12 December 2026; wording prepared for repository reconciliation.** This directive concerns human and AI contributors alike. It supplies conceptual and engineering governance, not a new runtime subsystem. The original architect is the authority on product intent. Established security, correctness, data integrity and admitted contracts remain obligatory.

Read alongside the [domain foundations](../ontology/domain-foundations.md), [intellectual history](../history/intellectual-history.md), [constitution](principles.md), [Semantica method](semantica.md), and [Conservation and Temporal Opportunity](conservation-and-temporal-opportunity.md).

## 1. Principle of Semantic Triangulation

**No single perspective upon a concept exhausts its meaning, and agreement upon terminology does not establish agreement upon understanding.**

A contributor's interpretation is influenced by prior experience, intellectual traditions, conventional practices, familiar metaphors and often unexamined assumptions. Those assumptions can be excellent in another project yet inappropriate to Mutable. A small misunderstanding at a conceptual nexus can become an architectural violation once formalised in Semantica, implemented, and reinforced by otherwise excellent regression tests.

Inspired by I. A. Richards' practice of Multiple Definition and his study of misunderstanding and its remedies, triangulation deliberately approaches a concept from different directions. Semantic parallax is the difference between interpretations made perceptible by changing the angle of inquiry. Questioning is the principal instrument; documentation preserves discoveries rather than replacing dialogue.

Before formalising a consequential interpretation of a foundational concept, an AI contributor should:

- Explain its understanding and the assumptions or analogies imported from elsewhere. Distinguish established facts, authorised requirements, inferences and proposals at the existing requirements gate. Check each consequential inference against independent premises and a plausible counterexample. [Semantic Non-Entailment](principles.md#semantic-non-entailment) · [Requirements gate](../semanticate/README.md#human-approval-gates)
- Approach the concept through discriminating questions about purpose, nature, operation, history, relationships, boundaries, counterexamples and the user's expected experience. Use the perspectives that expose the real ambiguity, not a compulsory questionnaire.
- Explain what architectural decisions would change under alternative interpretations. Ask the human architect to resolve material uncertainty before constructing obligations on that premise. Do not manufacture questions when meaning is already adequately established.
- Preserve the agreed distinction and rationale at the relevant conceptual or decision site. Record evidenced misunderstandings with those authority links in the Register of Misunderstandings. Keep conjecture and preventive counterexamples distinct from observed cases. [Register of Misunderstandings](../semantica/misunderstandings.xml)

The architect also has a reciprocal responsibility to communicate the reasons and experience behind decisions that may otherwise be tacit. AI contributors should actively help elicit that knowledge. No contributor is presumed infallible; the architect's authority over the product does not eliminate the value of a contributor's reasoned challenge.

**Before testing software against our understanding, test our understanding against one another.**

### A practical witness: reference versus foreign key

A conventional database analogy led a contributor to infer that unavailable Entity targets compromised Document validity. In Mutable, a reference is an authored mark, much like a hyperlink in a Word document. The exact Entity identity must be captured faithfully at creation or explicit reassignment. Subsequent target unavailability does not invalidate the Document, impede editing or Save, or change the mark. Graph-side canonical integrity within its own authority is a distinct matter. This distinction is already recognised by [Emergence II-B Final](../semantica/revisions/emergence-iib-final.xml).

A single counterfactual would have exposed the misunderstanding: *May the user save a Document whose Entity reference no longer resolves?* Yes. The prior interpretation must not return under a new label such as referential verification, reconciliation, provenance or freshness.

## 2. Principle of Architectural Mandate

**The ability to justify an architectural mechanism does not, by itself, confer authority to introduce it.**

When an AI contributor infers a need for a non-trivial amount of new cross-cutting machinery, it must bring the human architect into the loop before undertaking that investment or elevating the inference into a normative assertion. This is particularly important for traceability, authorisation, replayability, verification, auditing, persistence, synchronisation, recovery and other far-reaching obligations. A good practice in another context is not an automatic requirement here.

The contributor should give the concrete present problem, assumptions and relevant use cases; why existing contracts or a smaller solution are insufficient; complexity, dependencies, maintenance and opportunity costs; what is actually risked by deferring the work; and how it serves the architect's vision. The architect may authorise, narrow, defer or reject it. In a review distinguish an established obligation, a violation of it, a present risk, and a proposed new obligation. Never label the last a blocking architectural defect merely because it is appealing or customary.

This is not a veto on ordinary engineering judgement, proportionate tests, isolated defect fixes or obligations already agreed. Raise genuine risks immediately; do not conceal or defer a present security or integrity failure. The principle does not waive the existing rule that only the human architect may authorise Provisional Realisation. Nor does it require a new permission service, audit ledger, ceremony, policy engine, mandatory form or universal test suite for conceptual questions.

### A practical witness: attribution versus replay

Lightweight authorship metadata on an authored Block or Standoff Property (e.g. `author: <ActorId>`) supports identification of a contributor. Optional context may distinguish proposal origin from approving participant when that distinction is useful. This does not automatically require immutable audit histories, a provenance graph, durable approval commands, persistence receipts or cross-restart idempotence. The present live-review one-shot guard and its eligibility checks are still meaningful requirements. A durable replay mechanism needs an actual durable/replayable workflow and separate mandate. Ordinary Document editing must not be invalidated by an unresolvable author reference. This record establishes intent, not permission to construct any of those features in the documentation-only increment.

## 3. The relationship to Semantica and qualification

For consequential domain work, resolve meaning and mandate before specification. Follow the Semantica lifecycle from resolving and specifying meaning through test design, design disclosure, translation, qualification and enrichment. Obtain the applicable human decisions at the [Semanticate gates](../semanticate/README.md#human-approval-gates). During **Resolve**, triangulate ambiguities; before **Specify**, obtain mandate for substantial new obligations. The human architect's intended meaning, with architect-reviewed or architect-authored Semantica, precedes construction. Tests distinguish the approved interpretation from plausible wrong alternatives. Passing a test only establishes its scoped observation; it cannot establish the correctness of the premise it encodes.

The [conceptual triangulation record](../ontology/domain-foundations.md) supplies known examples and unanswered questions. Do not transform all of them into executable tests or require a formal revision for every edit. Use existing scenarios, ordinary prose and native tests proportionately when a relevant change is authorised. The [reconciled Semantica revision](../semantica/revisions/semantic-foundations.xml) records the conceptual obligations. The unchanged [source specimen](../semantica/proposals/semantic-foundations.experimental.xml) and its [disposition](../verification/semantic-foundations/review.md#semantica-disposition) preserve how the current expressions were derived.

No previously qualified behaviour is disqualified merely by the existence of this document. If inspection reveals a contradiction, name it precisely, show the source, explain its consequence, and distinguish clarification from proposed code remediation. Seek the architect's disposition for unresolved policy or substantial scope. Preserve production/experimental separation.

## Glossary

- [Semantic Triangulation](../ontology/glossary.md#concept-semantic-triangulation) — exposing consequential differences of interpretation through complementary questions.
- [Architectural Mandate](../ontology/glossary.md#principle-architectural-mandate) — human authority over substantial inferred engineering investments.
- [Document](../ontology/glossary.md#concept-document), [Standoff Property](../ontology/glossary.md#concept-standoff-property), [Entity](../ontology/glossary.md#concept-entity): the domain concepts implicated in the reference misunderstanding.
- [Architectural scenario](../ontology/glossary.md#term-architectural-scenario): a discriminating observation of an established obligation, not proof that the obligation is the correct interpretation.
