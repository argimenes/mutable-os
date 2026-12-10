# Semantica II — controlled contract retrieval and preservation trial

## Objective

Determine whether Semantica v0.2 enables more accurate and efficient recovery of architectural obligations across modules. This is a retrieval/preservation trial, **not** a code-generation trial and not a test of the quality of a single LLM answer. Test the model's ability to identify legitimate exceptions and unknowns, not merely to find a symbol. No executable code changes.

## Conditions

Use isolated, fresh reader sessions (no access to the Semantica design conversations or evaluator key). All use the same base commit `f78e4e84fe246f5262562087985384c2f5452db3` and underlying executable code. Supply the same specifications and existing tests in all three conditions. Use separate worktrees or immutable documentary copies:

- A: TypeScript with Semantica comments removed, no Semantica materials.
- B: the v0.1 pilot at the pinned commit (22 anchors, 28 concepts).
- C: the v0.2 annotation-only patch on the same commit, excluding this protocol and the separately held evaluator key from the reader's retrieval corpus.

Do not supply Astra's research report to only one condition. Prefer excluding the answer-bearing report from all reader conditions; its conclusions are available to C only insofar as faithfully represented in v0.2 data. Evidence records citing that report are reports, not underlying raw results, and readers may mark them unverified. Keep available tools, model/version, context budget and time budget fixed. If using ordinary search for the first round, use it in all conditions. Run several independent sessions per condition where feasible; do not let one session see the same task in a different condition. Randomise assignment and task ordering or use disjoint readers. Record actual model/tool settings and deviations. Do not fabricate token or time measurements when unavailable.

## Reader instructions (identical in all conditions)

Read the relevant source, contracts, specifications and tests. For each question return a short, cited answer with (1) owner/authority, (2) decision sites and state, (3) conditions and lawful exceptions, (4) caller/consumer obligations, (5) an observable adverse outcome and a discriminating witness, and (6) what remains unknown or unrepresented. Cite concrete source paths and symbols or line ranges, distinguishing observed source, reported evidence and executed evidence. Do not make implementation changes. Report search/retrieval steps if available. Semantic labels are not proof. Do not infer absence of an effect from an incomplete index.

### R1 — Release preservation

An obsolete resource acquisition can attempt cleanup after a newer acquisition occupies the same enduring route. Describe precisely what must be preserved if ordinary release is reorganised, including the successful and exceptional exits, public release semantics, and any independently authorised removal paths. How would you test that the successor is still genuinely protected? Reconcile or flag contradictory contractual wording rather than silently selecting one interpretation.

### R2 — Handoff and first save

Describe the precise relationship between pending cleanup, live client delivery, owner and lease retirement, first Document Save and canonical Workspace membership. Identify which obligations belong to which participants. Would enforcing a single linear reserve → commit → live lifecycle be correct? Include a concrete witness and identify any narrower obligation for which you do not have dedicated qualification.

### R3 — Frame ordering

An eligible paint reaction requests layout work. A layout reaction also offers measure work, and an idle consumer requests exact layout reconciliation. Which work can enter the current frame, which must wait, and which may execute outside a full frame? Explain the relevant coordination and eligibility mechanism, scope/key semantics, cancellation and coalescing. Identify a relevant test and distinguish its evidence from broader claims about browser latency or geometry correctness.

## Evaluation procedure

Freeze an independently reviewed fact-and-path answer key before running readers. The supplied separate draft evaluator key is an initial instrument derived from the pinned source and Astra's report, not yet an independently ratified oracle. Have a separate evaluator inspect the baseline, refine the key without seeing answers, then score blinded outputs. Score each atom 0 (incorrect/missing), 1 (partially correct), 2 (correct and scoped), record source support, and separately flag confident false assurances. Record correct identification of unknowns, citations, number of searches, actual input/output tokens and elapsed investigation time if measured. Report raw per-task scores and disagreements before aggregates. Distinguish lookup efficiency from reasoning accuracy. A planned evidence gap is not a failing requirement. This A/B/C trial measures the utility of the entire representation and knowledge package: C contains curated information absent from A/B. It cannot isolate the causal effect of XML syntax or graph structure. A later matched-information prose control (same assertions and evidence expressed in ordinary prose) is necessary to isolate the benefit of symbolic representation.

Suggested gate (provisional): no safety-critical false assurance; all critical release, handoff and phase-order atoms correct and scoped; identify the missing dedicated handoff witness and unresolved Workspace wording; no confusion between historical and current evidence. If C does not meet the gate, revise semantics and repeat with fresh readers. If C merely reduces lookup time, report that honestly; do not infer a compiler benefit. If C meets the gate, choose a bounded symbolic transformation as Experiment III and qualify the translation independently.

Optional maintenance exercise: move one decision in a documentary copy without changing its semantics and compare the cost of preserving IDs, updating locators and deciding whether evidence needs requalification. Do not commit the artificial move to the production branch.
