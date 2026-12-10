# Semantica v0.2 — assertion-oriented pilot

**Experimental, not a ratified language or architectural proof.** Baseline: `f78e4e84fe246f5262562087985384c2f5452db3`, branch `semantica-pilot`. The eight annotated source blobs and prior entity catalogue were matched to the GitHub objects at this commit. The design responds to Astra's 10 December 2026 `SEMANTICA_I_ONTOLOGICAL_QUALIFICATION.md` (the supplied report; evidence references to `report` refer to that document). No executable TypeScript or existing human comments have been changed.

## Representation

- `vocabulary.xml`: concept kinds, site roles, relation predicates and meanings, evidence semantics.
- `entities.xml`: domain entities, preserving the v0.1 IDs and refining definitions where the report identified conflations.
- `assertions.xml`: first-class requirements, observations and one unresolved architectural question. Scope, trigger, outcome, exceptions and conditional ordering live here.
- `relationships.xml`: canonical directed edges, including concept-to-concept relationships, and an explicit partial-coverage register. Inverse predicates are derived, not stored again.
- `evidence.xml`: revision-pinned observations and reported test scenarios, including a historical failure. These are Astra's reported observations unless explicitly identified as source comparison; not newly executed by the v0.2 author.
- `locations.xml`: generated source locations and fingerprints for the bounded pilot; not a second hand-maintained architecture catalogue. The fingerprint includes original comments and code, excluding only Semantica annotation lines. A changed code file or moved site needs review and a regenerated locator, not a silent hash update.
- `validate_pilot.py`: lightweight Python 3 standard-library check; no runtime dependency, indexer, proof engine or compiler.

## Authoring rules

Use `concept:`, `assertion:`, `anchor:` and `evidence:` references in the relevant typed spaces. A site has its own durable ID and one or more role bindings. A relationship is not proof. Keep the ordinary human-readable documentation adjacent to the implementation. A site comment attaches to the next significant syntax/decision site, ignoring intervening ordinary comments; statement groups may contribute to an assertion without individually proving it. IDs survive equivalent movement, but changes to a predicate or scope invalidate earlier evidence until reviewed. Splits and merges require explicit migration. Inline bindings and concept-level relations describe different endpoints; store the same directed edge only once.

For example, `<site id="route.release-generation-guard" checks="assertion:StaleReleaseIsolation"/>` locates a decision; the assertion specifies exactly which release and successor are meant. The distinct `CurrentReleaseCleanup` assertion covers the eligible current release path. The `before` element expresses conditional order within the same scoped occurrence when both events happen, not an unconditional sequence or liveness guarantee. `when` and `ensures` contain precise controlled prose, not machine-executable expressions. `writes` and `calls` mean possible effects or calls, not unconditional behavior or proof. `governs` records normative governance, not compliance.

A requirement is not weakened by contradictory evidence. Evidence is attached to individual assertions, at the stated revision and workload; a passing test does not prove universal conformance. Questions remain unresolved until adjudicated. Missing evidence or coverage is unknown, not evidence of absence or failure. No claim that all writers or consumers have been found. In particular, some host lifecycle and geometry-consumer sites are outside the slice. The Workspace removal-order discrepancy is recorded, not fixed.

## Run the structural checks

From the repository root:

```sh
python3 metamorphosis/semantica/validate_pilot.py
```

The checker validates XML inventory, typed reference namespaces and role/predicate endpoints, unique directed relationships, declared vocabulary and source locators/fingerprints for the **eight selected files**. It is deliberately not a general parser of XML embedded in arbitrary TypeScript syntax. It does not evaluate prose, infer all effects, verify test truth or establish behavior. Ordinary Git/TypeScript checks and independent behavioral qualification remain necessary.

## Next experimental gate

Use `EXPERIMENT_II.md` with fresh readers, preserving the same pinned source revision. The reader-facing tasks must not be supplied alongside the separate evaluator key until outputs are collected. Do not treat the v0.2 document set as a complete system graph. No production code changes or compiler construction belong to this experiment. Only after the comparative results should we proceed to a symbolic transformation, explicitly preserving the scoped assertions and their witness obligations.
