# Native Document Loading I · construction qualification

The tested executable is `48f82f27c5016e001f9880a93f71d0c71907b907`. The baseline is `2f1a458cdfa19d577324365b9f96beb16e81399d`. The same stock witness ran on separate disposable Cabinets on arm64 macOS 27.2.1, Node 22.12.0 and headless Chrome 159.0.8154.59. The baseline worktree received the witness only. The witness waits for first-use Cabinet establishment through CARDex, then measures cold browser residency. It reads and reports fixture hashes, actual host content reads, decoded reply lengths and browser work. [Approved construction](construction.smp) · [Witness](../../chrysalis-i/qualification/native-document-loading-i/browser.mjs) · [Host instrumentation](../../chrysalis-i/qualification/native-document-loading-i/host-witness.mjs) · [Baseline run](baseline-stock.json) · [Candidate run](candidate-stock.json)

## Family 1 · Cold Explorer and admitted restore

| Stock case | Host full reads | Full source bytes | Reply bytes for this filename | Browser Document parses / admissions / runtimes |
| --- | ---: | ---: | ---: | ---: |
| Explorer, expanded Landucci, 2 Blocks | 2 → 1 | 14,446 → 7,223 | 16,382 → 8,348 | 5 / 3 / 2 → 1 / 1 / 1 |
| Explorer, primary Landucci, 200 Blocks | 2 → 1 | 334,944 → 167,472 | 371,956 → 186,135 | 5 / 3 / 2 → 1 / 1 / 1 |
| Workspace restore, both admitted routes | 2 → 2 | 174,695 → 174,695 | 194,103 → 194,483 | 4 / 2 / 2 → 2 / 2 / 2 |

Each restored route returned the exact SHA-256 of its fixture in one full reply and produced one admitted browser Document and runtime. Cold opens had one independent host Document-producing parse per source on both executables. The candidate host performs this parse in checked native admission and hands the result to existing index machinery. The stock signed-zero fixture kept its existing protected dialog. Its candidate refusal sent a 107-byte diagnostic and zero source bytes. Portable input still opened a distinct working copy after one 5,668-byte transfer. Runtime fidelity remains derived from the admitted native records. The Save witness compared the native owner/root and every Standoff header's ID, type, value and metadata. Existing media and date-fidelity controls supplied additional opaque-value coverage. [Source and fixture traces](candidate-stock.json) · [Media and fidelity cases](focused-regressions.tap)

| Sampled duration in ms | Full host read await | Browser JSON decode | Browser reconstruction | First-visible DOM proxy |
| --- | ---: | ---: | ---: | ---: |
| Explorer, expanded | 0.49 → 0.40 | 1.2 → 0.2 | 7.4 → 8.2 | 233.7 → 216.0 |
| Explorer, primary | 6.46 → 2.98 | 6.3 → 0.9 | 20.7 → 14.0 | 266.9 → 209.1 |
| Workspace restore, both | 3.22 → 1.89 | 2.0 → 1.1 | 16.9 → 18.6 | 941.7 → 1,434.7 |
| Resident Explorer, expanded | 0.23 → 0 | 0.4 → 0 | 1.1 → 0 | 109.0 → 81.6 |

The candidate host's JSON decode samples for cold expanded and primary were 0.39 and 1.96 ms. The baseline's were 0.22 and 2.70 ms. Host read-await sums measure software calls. The browser probe counts native profile entries and runtime returns. It times JSON decoding and reconstruction. The total time for lexical and profile validation was not isolated. The DOM proxy includes automated clicks, instrumented browser execution and, for restore, Desktop startup and both tabs. The paired runs shared a machine. This is one observation per case. Restore's proxy was longer despite fewer browser parses. No physical disk, complete retained heap, independent end-to-end transport or perceived latency measurements were made. [Raw samples](baseline-stock.json) · [Raw candidate samples](candidate-stock.json)

## Family 2 · Resident, concurrent and addressed access

The second Explorer tab over the live small Document took one addressed handle check and a 20-byte reply. Full host reads fell from one to zero, transferred native bytes from 7,223 to zero, browser Document parses from three to zero, and runtime constructions from one to zero. The same exact generation with a changed modification time required one checked full fallback with zero browser admissions or constructions. The next offer used the renewed metadata proof. Each of the two changed-binding controls returned exact host evidence and Flint refused the new tab. One was a different saved generation under the same owner and the other a different owner. The existing dirty authoring remained visible. [Candidate stock trace](candidate-stock.json)

The deterministic Resolver control held one pending native source, joined two independently issued leases across caller withdrawal and observed one shared epoch and fidelity derivation. Closing a sibling kept the other readable. Closing the last pin removed lookup and fidelity access. A fresh open yielded a new epoch. Both exact conflicts preserved the acknowledged token and dirty text. A delayed metadata response after confirmed final discard could not revive the retired slot or replace its new epoch. The existing saved Block and detached-view controls verified generation and coverage without mounting a live Document, and the addressed row trace stayed at one descriptor, two pages and three headers with either 0 or 128 unrelated Blocks. [Concurrent and discard controls](../../chrysalis-i/qualification/native-document-loading-i/residency.test.mjs) · [Exact saved Block](../../chrysalis-i/test/identity-realignment.test.mjs#L176) · [Addressed locality](../../chrysalis-i/test/independent-block-retrieval.test.mjs#L136)

## Family 3 · Save, publication and reopen

Both runs installed the same 242,974 bytes with token `d80f38105a0ffa3547b81ae0802d36c044b031de657e4d5eff6c1439daabc157`. The manual Save receipt came from one `replace`, followed by two independent `system-write` operations for the shell. One predecessor read compared the existing generation. An independent SQLite read reached the exact generation using the existing publisher, with zero full reads of the installed source during publication. A newer edit was discarded after the captured Save, leaving the exact token on disk. A subsequent stock Workspace restore returned that token. Independently authored Graph data survived. The existing adverse Save, index outage and interrupted-publication controls exercised file receipt, partial coverage, targeted recovery and Graph preservation separately. The stock CARDex witness independently preserved exact mark selection, Graph enrichment and source bytes. [Stock Save trace](candidate-stock.json) · [Stock CARDex result](cardex-stock.json) · [Existing Save-to-CARDex evidence](../native-index-persistence-i/acceptance.md) · [Focused regressions](focused-regressions.tap)

## Assurance and replay

The construction was source-reviewed against the three authorised families. The important decision sites are the checked host observation, final browser admission, slot/token comparison before lease issuance, final unpublication and conditional acknowledgement. The route regression for same-Cabinet reactivation caught an over-broad development cancellation check. The tested implementation scopes that additional check to fresh filename offers. Browser harness development also identified initial establishment and Workspace parsing as distinct operations. Final stock counts exclude establishment by waiting for its original coverage before the runs, and separately count native Document profile entries. No qualification family or approved boundary changed. [Actual walkthrough and Atlas reconciliation](implementation.md)

Run the stock witness with `npm --prefix metamorphosis/chrysalis-i run build:mutable` then `LOADING_WITNESS_REVISION=$(git rev-parse HEAD) node --experimental-strip-types metamorphosis/chrysalis-i/qualification/native-document-loading-i/browser.mjs`. To replay the baseline, apply only the witness and host preload to the separate baseline worktree, build, then pass `--baseline`. [Focused check commands and results](checks.txt)

## Glossary

- [Binding](../../ontology/glossary.md#term-binding) — The addressed file association and its acknowledged generation.
- [Epoch](../../ontology/glossary.md#term-epoch) — One reconstructed runtime's lifetime.
- [Qualification](../../ontology/glossary.md#term-qualification) — Scoped observations pinned to an exact executable.
- [Witness](../../ontology/glossary.md#term-witness) — The observation that supports one qualified claim.
