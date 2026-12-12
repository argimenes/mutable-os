# Semantex II-A — constructive declaration review

Executable `2144f6e38b5cc608702202a040f7507f98b58a01` follows the separate I-A baseline and evidence submission. It compiles the II-A LER and independent Exact Entity instrument with the same closed compiler. The original Semantex I specimen remains byte-preserved. Annex C resolves in the experimental inventory together with the original candidate and canonical III-C references. Its assertions have no production adoption. [I-A gate](ia-review.md) · [Preconstruction rules](iia-design.md) · [Annex C](../../../semantica/proposals/semantex-ia-iia-candidate.experimental.xml)

- `stx:state` emits a typed Solid accessor and setter for an occurrence. LER's filter and sort use the generated state while its matching and ordering policy remain domain-owned.
- `stx:observe` invokes the registered Knowledge commit observer through a reader declared in the catalogue. LER already has a demand-scoped edition membership coordinator. The two II-A specimens declare the smaller shared exact-inspection observer instead of translating that coordinator. This is the deviation from Annex D's example binding. The adapter shares the existing scoped subscription helper.
- `stx:resource` uses an explicit controller intent and trusted exact-record adapter. It reuses `latestQuery` for cancellation and obsolete delivery. It performs a real Graph read for an expanded detail or valid Entity UUID, independent of LER's qualified batched membership path. Pending, resolved, missing, retired, unavailable and changed delivery have distinct status text. There is no generated writer or ambiguous callback evaluation.

The compiler checks scope and policy, declaration cardinality and types, lexical bindings, registered role anchors and callback signatures. Generated TSX adds normal imports and factories. Unknown or circular paths through another declaration are refused by the closed controller/port grammar. TSX generation is deterministic and the generated sources type-check and compile through Solid. [LER declaration](LERIIA.stx) · [LER TSX](LERIIA.generated.tsx) · [LER trace](LERIIA.trace.json) · [Exact reader](ExactRecord.stx) · [Exact reader trace](ExactRecord.trace.json)

## Observed behaviour

The real Chrome control kept both instruments open on one Cabinet. It held a read of Florence until the independent Exact Entity window showed Siena, then released the old response. It separately closed that window during a held read and reopened with fresh state. The LER peer retained Florence, its filter and its Document. Four exact Entity requests reached the browser transport. This combines end-to-end transport evidence with a unit control whose detached provider deliberately completes despite cancellation. [Chrome witness](evidence/iia/browser.json) · [Adapter controls](evidence/iia/controls.tap)

The first Chrome variant threw `Context capability expired` on close. Sharing the scoped helper preserves SDK-owned automatic withdrawal and handles a standalone observer that retires during registration. A disposable source mutation omitted reentrant withdrawal and failed the exact cleanup oracle. A second removed the delivery guard from `latestQuery`, causing the stale result oracle to fail. The historical row-recovery adverse control belongs to the I-A submission. [First browser counterexample](evidence/iia/retirement-baseline.log) · [Withdrawal probe](evidence/iia/withdraw-adverse.tap) · [Late-delivery probe](evidence/iia/delivery-adverse.tap)

The 64/512 II-A browser runs measured zero file requests and zero row changes through the comparable 12 edits. Each authoring lookup still requested one Entity. No unrelated row was recreated or had its contents updated. Existing Solid reordering still moves unrelated DOM nodes during the authoring workload. In the first 512 run, the witness timed out waiting for the initial qualified row. An isolated fresh run passed; the cause of the initial timeout is undetermined. [64 groups](evidence/iia/ler-64.json) · [512 groups](evidence/iia/ler-512.json) · [First 512 run](evidence/iia/first-512.log)

## Cost and review boundaries

The LER authoring specimen has 55 lines and 51 generated TSX lines. Exact Entity has 19 authored and 30 generated lines. The shared adapter is 90 lines, the compiler 479 and the catalogue 337. The 447-line LER controller remains materially larger than legacy LER. The declared factories replace two local signal declarations in this variant and share controlled observation and exact reads across two real consumers. This establishes a small reuse result, with additional tooling and catalogue overhead. It establishes no net authored complexity or productivity reduction.

The laboratory bundle measured 1,148,254 bytes, or 258,963 gzipped, including both new experimental instruments. Its size differs from the earlier separate lab composition. The two read requests are ordered by explicit barriers; the evidence supports delivery order and bounded work, with no user-perceived latency claim. [Build measurement](evidence/iia/bundle.json)

Fresh source review should follow `resolve_declarations` into each emitted factory and compare scopes at `observeKnowledgeCommits` and `readLatestExactRecord`. Then verify that LER membership and source-owned interpretation recovery remain inside the I-A path. No production LER replacement was submitted. Independent source review and architectural acceptance remain pending.

## Reproduction

Use the Node 22 and Python dependencies in the [laboratory README](README.md). Run `python3 primitives.test.py` in this directory. Run `node --conditions=browser --experimental-strip-types --test primitive-controls.test.mts` for the adapter probes. Build, then run the browser witness with `SEMANTEX_PRIMITIVES=1`. Use instrument name `LER · Semantex II-A` for the existing historical 64/512 browser workload.

## Glossary

- [Occurrence](../../../ontology/glossary.md#term-occurrence) — one mounted instrument and its owned local state.
- [Lifetime-scoped observation](../../../ontology/glossary.md#concept-lifetime-scoped-observation) — callback admission while the declared owner remains live.
- [Bounded work](../../../ontology/glossary.md#term-bounded-work) — measured work as unrelated reference groups grow.
