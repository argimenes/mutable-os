# Chrysalis I final foundational acceptance report

**9 December 2026 · Candidate `c64c472f60e104fa613360e9fe9a8880f328c4b5` meets the engineering acceptance conditions.** A fresh reader extracted that exact revision, passed strict compilation and all **125 tests**, and traced both corrected contracts. The implementation is submitted to the human architect for explicit acceptance as the next baseline. Feature work can resume on that decision. [Independent committed-candidate review](evidence/final-reader.md)

| Acceptance item | Disposition |
|---|---|
| A provider could admit a paragraph, allow its last scalar to be deleted, then refuse to reopen it | Reproduced on the control by the implementer and by a separate reader. Creation and restoration now pass only frozen configuration to the provider. The writer admits text, including an empty draft, on its own representation rules. Both core and application routes are qualified. [Contract](validation.md) · [Independent save and reopen](provider-review.md) |
| A captured interaction could expire while the host was authorizing it | The prior ordering allowed cancellation without a version change. Final admission now observes the captured lifetime after authorization. Tests cover occurrence and result cancellation, lease release, withdrawal, a reentrant peer edit, and a live captured target. [Invocation qualification](invocation.md) |
| Future transactions spanning Text Blocks | An independent trace moved an annotated passage on paper. One owner and one journal suffice. I5/I7 must make both deltas accessible before the first callback and persist the segment’s new Block as well as its endpoints. The exercise found no foundational incompatibility. [Design and worked example](multi-block.md) |
| Historical release evidence | All 164 entries match the earlier declared review tree. One report changed in packaging. Git identifies the edit that added the manifest link and measured dispatch times. The original evidence is preserved. [Independent comparison](evidence-review.md) |
| Unavailable providers and other deferred findings | I5 owns the recovery decision for unavailable views, behaviours, semantic interpretation, mutation capability and incompatible representations. Semantic registrations are static, unknown types currently refuse admission, and individual view providers lack a withdrawal handle. [Findings register](findings.md) · [Roadmap](../../specifications/chrysalis-i/roadmap.md) |

## Executed qualification

| Check | Result |
|---|---|
| Application, semantic core, independent SDK consumers | The control passed 122/122. The candidate passed 125/125, with all previous assertions preserved. The three added regressions cover provider settings and reconstruction, cancellation inside the grant, and reentrant grant outcomes. Strict TypeScript and the headless consumer boundary passed. [Control](evidence/baseline-tests.log) · [Candidate](evidence/candidate-tests.log) · [Compiler](evidence/check.log) |
| Resource lifetime | The five-entry retention oracle ran 360 transitions and observed 131 exactly-once editor closures. A cross-layer consumer exercised a restricted lease, bounded Cell reads, save and cold recovery. [Oracle](evidence/retention.log) · [Consumer](evidence/cross-layer.log) |
| Mounted and integration journeys | Native and hybrid editing, I2 folder-backed desktop with cold restart, I3 topology, I4 interactions, Atlas unit and browser journeys, and the root client/server build passed. The independent reader separately ran the I2 browser journey. [Native](evidence/native.log) · [Hybrid](evidence/hybrid.log) · [I2](evidence/i2.log) · [I3](evidence/i3.log) · [I4](evidence/i4.log) · [Atlas](evidence/atlas-browser.log) · [Build](evidence/root-build.log) |
| Historical and bounded-work comparisons | The 12-row semantic grid, I1-C walkthroughs, representations, 400 differential commands, 16 Cell rows and 40 I1-D rows passed their deterministic comparisons. Five dense pairs preserved matched work. The unchanged real Flint fixture restored the original after 12 samples with zero measured snapshots, status reads, vault-row reads, service requests and worker starts. [Comparisons](evidence/comparison.log) · [Dense pairs](evidence/dense.json) · [Flint](evidence/flint/results.json) |

The provider settings regression counted zero validator calls across deletion, Undo, Redo and Save. The three mutations incurred zero graph lookups, full-text reads, mark reads or segment visits on the cached editor. Existing typing tests grew unrelated Block and subscriber counts without adding unrelated work. The only new provider check operates on configuration during Block admission. [Provider test](../../chrysalis-i/test/i2.test.mjs) · [Isolation test](../../chrysalis-i/test/owner-transaction.test.mjs)

On Node 22.12.0 and an Apple M1, control/candidate medians per 2,000 one-character commands were 3.164/3.189 ms through a cached editor and 3.179/3.126 ms through a direct Resource. The two-signal tool benchmark includes a fresh capture and edit on each iteration. Its medians were 4.403/6.191 ms per 500 requests, approximately **3.6 µs additional per captured tool request** in this run. Both versions performed one Block lookup per tool request and zero full-text or mark reads. Ordinary editor dispatch constructs no signal. These elapsed times are local samples. [Editor and Resource timings](evidence/dispatch.json) · [Captured-tool timings](evidence/captured.json) · [Tool driver](measure-captured-invocation.mjs)

The first integrated test run exposed a fixture with an invalid empty foundation root and a changed exception phrase. The fixture now starts with the required child, and the implementation retains the prior refusal wording with a settings-specific explanation. The first Flint run timed out during a browser evaluation. The same 12-sample workload completed on retry. Historical Folio geometry qualification remains dated evidence because those engines and their dependencies were unaffected. [Flint timeout](evidence/flint-first.log) · [Completed run](evidence/flint/results.json) · [Prior integration scope](../foundational-design-consolidation/regression.md)

## Candidate correspondence and reproduction

The manifest names the immutable source candidate, the later commit containing its complete evidence package, and the package’s full Git tree. Its blob list includes the entire trial package, the preceding manifest’s selected paths, the changed specifications and all new acceptance records through the package commit. The final envelope adds only the manifest. Run the following in a repository checkout or extracted submission to verify every listed byte. [Release manifest](release-manifest.json) · [Verifier](verify-release.py)

```sh
python3 metamorphosis/verification/final-foundational-acceptance/verify-release.py
```

From `metamorphosis/chrysalis-i`, run `npm run check`, `npm test`, `npm run test:browser`, and the I2, I3 and I4 browser scripts from the package manifest. Run the I1-C and I1-D Node drivers with type stripping and exposed GC. The recorded comparisons use the preceding candidate’s saved deterministic observations. The paired dispatch and dense drivers take separate control and candidate directories, as does the new captured-tool driver. Establish the control at `1a4752b6` using the same dependencies and Node version. [Package scripts](../../chrysalis-i/package.json) · [Preceding drivers and instructions](../foundational-design-consolidation/regression.md)

## Glossary

- [Qualification](../../ontology/glossary.md#term-qualification) — Executed evidence for a named engineering guarantee.
- [Admission](../../ontology/glossary.md#term-admission) — The owner’s decision to accept a representation or operation before exposing its effects.
