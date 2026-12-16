# Native Document Loading I · Workspace restore timing recheck

**Finding.** The earlier 493 ms candidate delay did not recur consistently. The matched candidate finished 136.5 ms earlier, 0.9 ms later and 220.2 ms later across the three pairs. The slow candidate was already 132.5 ms behind before its first native route reservation. Its two native requests also took longer, but the full traces show slower Cabinet activation, Workspace preparation and Explorer enumeration in the same run. No single operation accounts for the original observation. Recommend advancing the loading candidate to independent acceptance review on the demonstrated work and preservation results. A restore correction would need a repeatable stage-specific difference. [Original result](qualification.md#family-1--cold-explorer-and-admitted-restore) · [Commission](restore-commission.smp) · [Raw observations](restore-recheck.json)

## Matched observations

The exact baseline was `2f1a458cdfa19d577324365b9f96beb16e81399d` and the exact candidate was `48f82f27c5016e001f9880a93f71d0c71907b907`. The earlier evidence and review heads were `6a0937691fa7117699c501388da731053bb82737` and `5050fdbfc5ad302294d908a973dd6d53a84f0a9b`. The detached worktrees built the stock bundles against the same installed dependencies. The respective `app.js` SHA-256 values were `42c4781c703de9f80f917756515ff673464508d29ecd6bd365f694f6a97f23dd` and `8e07ac731024ce1bafd2c1a9b4f0b2facb32cbbac11eea05020d543b33f7b97a`. The test used Apple arm64, macOS 27.2.1, Node 22.12.0 and headless Chrome 159.0.8154.59 at 1510 × 990. Each observation used a fresh browser context, stock host process, settings directory and disposable Cabinet copy. One Chromium process served the six sequential contexts. The restore boundary matches the original navigation through Cabinet-open notice, two restored tabs and visible Flint content. [Prior stock witness](../../chrysalis-i/qualification/native-document-loading-i/browser.mjs#L246) · [Restore-only probe](restore-probe/browser.mjs)

A stock setup opened and saved one Flint window with the two original Landucci routes and Large active. CARDex allowed first-use establishment to finish outside the clocks. All six copies agreed before and after on both native SHA-256 tokens, the 1,817-byte Workspace, the separate 540-byte Desktop arrangement and both native index heads with established coverage. The browser verified the hashes of the received native and system images and observed both matching content excerpts. The expanded Document had two Blocks and 7,223 source bytes. The primary Document had 200 Blocks and 167,472 bytes. Pair order was baseline then candidate, candidate then baseline, and baseline then candidate. One development start attempted to read the seed before preparation completed and exited before collecting timing. All six reported observations used the completed seed. [Fixture, exact hashes and all six samples](restore-recheck.json)

| Pair and execution order | Baseline overall proxy (ms) | Candidate overall proxy (ms) | Candidate minus baseline (ms) |
| --- | ---: | ---: | ---: |
| 1 · baseline, candidate | 579.6 | 443.1 | −136.5 |
| 2 · candidate, baseline | 444.0 | 445.0 | +0.9 |
| 3 · baseline, candidate | 433.6 | 653.8 | +220.2 |
| Median | 444.0 | 445.0 | +0.9 |

Deltas use the raw times before rounding. Each run made eight `/file` requests: identity read, choices, activation, two system reads, Explorer list and two native source requests. Each native route issued one actual full source read and one full transfer, with one host Document-producing JSON parse, one browser native admission and one browser reconstruction. The two native transfers totalled 174,695 source bytes, in 194,103 baseline or 194,483 candidate reply bytes. The two system images totalled 2,357 source bytes in 2,833 reply bytes on both. Browser Document-producing JSON parses were four on baseline and two on candidate. The extra baseline parses read the native images for the fidelity notice. The candidate used the native admission records. No fixture reads for establishment or index recovery appeared in the observed restore path. [Prior fidelity wrapper at the pinned baseline](https://github.com/argimenes/mutable-os/blob/2f1a458cdfa19d577324365b9f96beb16e81399d/metamorphosis/chrysalis-i/mutable/cabinet-persistence.mts#L56) · [Candidate fidelity](../../chrysalis-i/mutable/cabinet-persistence.mts#L46)

## Stage evidence and representation flow

| Boundary or elapsed span, range in ms over three runs | Baseline | Candidate |
| --- | ---: | ---: |
| Browser navigation to DOMContentLoaded | 119.6–165.9 | 120.6–126.0 |
| Node activation request, complete | 6.4–9.7 | 6.8–18.7 |
| Two complete Node system reads, summed | 2.67–3.23 | 2.40–5.81 |
| Browser navigation to arrangement reconciliation entry | 234.5–339.7 | 236.8–337.8 |
| Browser reconciliation entry to first route reservation | 20.8–39.9 | 21.5–51.1 |
| Node native source request, complete, Small / Large | 8.6–11.5 / 22.6–25.3 | 9.7–29.0 / 21.7–34.4 |
| Loopback request start to response end as seen by browser, Small / Large | 9.7–12.5 / 54.3–60.4 | 10.7–31.6 / 57.0–106.2 |
| Browser native admission entry to reconstruction entry, Small / Large | 1.9–2.0 / 8.6–11.2 | 2.0–4.4 / 8.8–11.5 |
| Browser reconstruction, Small / Large | 3.9–5.0 / 6.3–7.0 | 3.9–8.0 / 6.3–8.0 |
| Browser navigation to first visible Small / Large route proxy | 290.3–428.6 / 375.4–508.4 | 291.0–460.1 / 377.9–594.8 |

- **Shell preparation.** Activation supplies a verified Cabinet grant. Cabinet persistence awaits `openWorkspace` before requesting `desktop.json`. The Workspace read supplies the canonical graph and route evidence. Admission also validates and projects window, route and placement records before the Desktop image read. The separately decoded Desktop image supplies window arrangement and active state. The shell reconciles this against the canonical routes, hands the arrangement to the host and starts Flint. The observed Explorer list occurs after reconciliation and before the first native route reservation. [Shell activation](../../chrysalis-i/mutable/shell.mts#L117) · [Ordered system reads](../../chrysalis-i/mutable/cabinet-persistence.mts#L51) · [Workspace admission](../../chrysalis-i/application/workspace.mts#L189) · [Arrangement reconciliation](../../chrysalis-i/desktop/arrangement.mts#L53) · [Host restore](../../chrysalis-i/desktop/host.mts#L689)
- **Native acquisition and mounting.** Flint awaits each saved tab open in sequence. The Participant Resource Service reserves that route, and the Resolver checks residency before asking for its source. Complete Node spans run from HTTP request delivery to response finish. They include session/root checks, exact content read, decode, native profile/provider admission, managed observation and reply serialization. A browser request span also includes loopback delivery and browser handling. On arrival, the Resolver admits the browser representation, derives fidelity, reconstructs, returns a lease and revalidates the route for the occurrence. The per-route DOM marker observes the selected tab with mounted Text and the earlier overall proxy awaits both. [Sequential tab restore](../../chrysalis-i/mutable/providers/flint-tabs.mts#L329) · [Route reservation](../../chrysalis-i/mutable/route-ownership.mts#L79) · [Native dispatch](../../chrysalis-i/mutable/cabinet-service.mjs#L597) · [Checked source](../../chrysalis-i/mutable/cabinet-service.mjs#L112) · [Browser admission and reconstruction](../../chrysalis-i/application/resolver.mts#L223) · [Flint selection](../../chrysalis-i/mutable/providers/flint-tabs.mts#L117)

In pair 3, the gap from the Workspace response ending to the Desktop request starting was 37.2 ms on baseline and 84.2 ms on candidate. That interval contains browser response handling, Workspace admission and route projection, and any scheduling in between. It does not isolate validation CPU. Complete host activation and Explorer list were also slower in that pair, from 6.4 to 18.7 ms and 14.3 to 33.6 ms respectively. The native browser request spans rose by 21.9 ms for Small and 45.8 ms for Large. Their overlapping complete Node spans rose by 20.3 and 9.1 ms. The candidate's individual file-read awaits were 0.15–0.41 ms in that run. The observed differences begin before native acquisition and extend through distinct stages. The trace supplies neither a stable candidate penalty nor a cause for the original 493 ms sample. [Pair 3 trace](restore-recheck.json)

Node uses a monotonic request clock. Browser marks and Network timings use navigation as origin. The overall proxy uses the automation process clock. Do not add the Node spans to the browser request spans or combine absolute stamps from different origins. The trace includes debugging, a DOM observer and loopback overhead. It does not isolate host CPU, validation CPU, transport alone, physical paint or perceived latency. Three pairs do not establish equivalence or a general bound. The original qualification remains pinned to the earlier witness and timing. [Host probe](restore-probe/host.mjs) · [Earlier result](qualification.md)

## Replay and disposition

Build both exact checkouts with `npm --prefix <checkout>/metamorphosis/chrysalis-i run build:mutable`. Use an assessment scratch directory with the two detached worktrees named `base` and `candidate`. From the review checkout, run `node --experimental-strip-types metamorphosis/verification/native-document-loading-i/restore-probe/browser.mjs <scratch> --prepare`, then repeat without `--prepare` to run the three pairs. The preparation creates the seed through stock UI. The probe is an external preload and browser debugger client. Both runtime source trees and their stock bundles remained as built. No repeat of the unchanged preservation suite was needed. [Qualification at the tested candidate](qualification.md) · [Atlas reconciliation update](implementation.md#workspace-restore-timing-reconciliation)

The probe syntax, both Semanticate exchanges, 76 documentation and artifact references, and recorded counters and content excerpts across all six restores passed the assessment checks.

No loading correction is proposed from these observations. A future recurrence with a repeatable delay localized to one stage would justify a scoped follow-up. Human Approval III remains pending.

## Glossary

- [Qualification](../../ontology/glossary.md#term-qualification) — Observations about a requirement at an exact executable.
- [Witness](../../ontology/glossary.md#term-witness) — Scoped execution evidence with a stated measuring boundary.
- [Occurrence](../../ontology/glossary.md#term-occurrence) — A mounted Flint presentation that borrows its own resource lease.
- [Workspace layout](../../ontology/glossary.md#term-workspace-layout) — The persisted presentation state, separate from canonical route membership.
