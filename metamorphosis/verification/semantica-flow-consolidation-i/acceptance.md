# Semantica Flow consolidation · Acceptance and verification

**Human Approval III · 16 December 2026.** The Human Architect accepted the reviewed Representation Flow, Native Document Loading and Temporal Flow milestones. Temporal Flow acceptance includes the Save timeline correction. The orders and limits below describe this authorized integration. Human Approval I separately resumes the cache design. [Commission](commission.smp) · [Semanticate record](review.smp)

| Order | Retained review parent | Integration merge and annotated milestone |
| --- | --- | --- |
| 1. Representation Flow I | `9321121cd5df5b89f0ad06164734792308bd2aae` | `4402310eb040bb99cd31df48913c44a9919fef15` · `semantica-representation-flow-i` |
| 2. Native Document Loading I | `69b1f19f0fccaf4b5c6743d9817ea45d5e09f00a` | `2532845dba687bd5130fa5d09bfb1e1eafc131ca` · `native-document-loading-i` |
| 3. Temporal Flow I | `51085fb6114261e429f20ec3831bd6ef15f7c920` | `acfa99c1cfb85a6bfd7564f62355bd3b7cbc4385` · `semantica-temporal-flow-i` |

The three tags mark the shared accepted checkpoint with the corrected documentation. Each merge retains the exact review parent. Local and remote `main` started at `2f1a458cdfa19d577324365b9f96beb16e81399d`. The deferred register had two independent uses of DW-045. The Atlas keeps DW-045 for bulk LER. The controlled Representation Flow experiment now has DW-047, with its historical identifier retained on the immutable Native Loading review. This was the only merge conflict. Native Loading's source comparison returned only the Atlas README addition under Chrysalis; runtime and qualification source match `48f82f27c5016e001f9880a93f71d0c71907b907`. Original construction evidence remains `6a0937691fa7117699c501388da731053bb82737`. The suspended prefetch design at `a3a2f6c935e5a162b9c242d6070523d6b12a5a8c` remains a separate lineage. [Representation acceptance](../semantica-representation-flow-i/acceptance.md) · [Loading acceptance](../native-document-loading-i/acceptance.md) · [Temporal acceptance](../semantica-temporal-flow-i/acceptance.md)

## Adopted guidance and limits

Significant reviews use their existing walkthrough to explain semantic inputs and outputs, representation eligibility, temporal dependency and execution resources where those change the decision. The accepted Temporal Economy principle retains semantic prerequisites, actual control/data dependencies, observed ordering and evidenced resource constraints as separate claims. Neither worked example identifies a complete measured critical path or numerical slack. The six restore observations retain their exact fixture and pair evidence. A reduction from four to two browser Document parses and medians of 444 and 445 ms do not establish a latency trend or equivalence. [Human Legibility](../../constitution/human-legibility.md#architectural-timelines) · [Representation Flow](../../ontology/representation-flow.md#cost-order-and-review-prompts) · [Temporal Flow](../../ontology/temporal-flow.md#evidence-and-reliability) · [Coherence Cadences](../../constitution/coherence-cadences.md#coherence-cadences-and-complexity-compaction)

The Save timeline now follows the source from private temporary-file open/write/sync/close, then binding reservation, predecessor comparison, token computation and the awaited optional intent attempt. Final admission, installation, directory sync and cleanup precede the provider receipt. The synchronous corpus offer, browser checkpoint and later visible notice are distinct. The intent attempt remains an accepted recovery step. The three future design outcomes have separate entries [DW-048](../../semantica/deferred.md#dw-048-restore-explorer-independence), [DW-049](../../semantica/deferred.md#dw-049-restore-active-document-first) and [DW-050](../../semantica/deferred.md#dw-050-independent-native-save-acknowledgement). [Corrected trace](../semantica-temporal-flow-i/save-to-cardex.md#what-waits-for-what) · [Roadmap](../../specifications/metamorphic-interface/roadmap.md#separately-approved-future-outcomes)

## Qualification for integration

Reused the reviewed stock cold/resident results, exact-generation and dirty-work controls, 82 focused regressions, six matched Workspace restores, Atlas evidence and Temporal Flow retrospective evidence at their pinned revisions. Runtime identity made another behavioral suite or measurement campaign unnecessary. [Native Loading qualification](../native-document-loading-i/qualification.md) · [Restore witness](../native-document-loading-i/restore-recheck.md) · [Temporal evidence checks](../semantica-temporal-flow-i/checks.md)

The integration reran the stock build, both TypeScript checks, generated-register agreement, Semantica structural validation and its 24 focused tests. The generated registers agreed, structural validation checked 3,124 typed references, and 112 affected link references and two exchange XML files were checked. Review ancestry, Git integrity and the staged diff passed. The isolated checkout needed generated server declarations and a local dependency tree to pass the root TypeScript check. The initial missing-declaration and linked-dependency portability errors were tooling setup issues; no product source changed to address them.

```sh
npm --prefix metamorphosis/chrysalis-i run build:mutable
npm --prefix metamorphosis/chrysalis-i run check
npm run typecheck
PYTHONDONTWRITEBYTECODE=1 python3 metamorphosis/semantica/generate_pilot.py --check
PYTHONDONTWRITEBYTECODE=1 python3 metamorphosis/semantica/validate_pilot.py
PYTHONDONTWRITEBYTECODE=1 python3 -m unittest discover -s metamorphosis/semantica -p 'test_*.py'
git diff --exit-code 48f82f27c5016e001f9880a93f71d0c71907b907 -- metamorphosis/chrysalis-i ':(exclude)metamorphosis/chrysalis-i/README.md' src package.json package-lock.json
git fsck --connectivity-only --no-reflogs --no-dangling
git diff --cached --check
```

## Glossary

- [Qualification](../../ontology/glossary.md#term-qualification) — Evidence qualified by outcome, executable and scope.
- [Witness](../../ontology/glossary.md#term-witness) — A scoped observation supporting a claim.
- [Coherence cadence](../../ontology/glossary.md#term-coherence) — The occasion on which an observation must agree with its authority.
