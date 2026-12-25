# Pivot III · Traits in Flint

**IMP-I-023 · Submitted for independent review and Human Approval III.** [Cardinal](evidence/cardinal.png) · [Shelf](evidence/shelf.png) · [Mounted observations and requests](evidence/mounted.jsonl) · [Source walkthrough](walkthrough.md) · [Semantex](presentation.stx)

## Try the distinction

In the disposable **Florentine correspondence** Cabinet, open **Workshop journal.ink** in Flint. Right-click **Landucci** in “I heard Landucci describe the two painters.” Choose **Unfold Pivot**. Open Mentions, then Claims. Press Enter on **Traits** beside Claims. Inspect the two **Meticulous in their work** rows in turn. Scroll down inside the panel to compare the evidence. Narrow Flint using its resize handle. **Open this Entity in CARDex** goes to Luca Landucci. Return to Flint and close Pivot.

## Authority and recovery

- Accepted integration `f566bc8344427d0b4c86d796ad4a4e15440ae0f0` includes [Pivot II acceptance](../pivot-ii/acceptance.md). The [design](design.md) at `a2e6b69a7ea49576a38c30a0c27f21a9a346f27d` was two documentary commits ahead, zero behind. [Approval II](approval-ii.smp#PIVOT-III-Human-Approval-II) at `fbc496582b9b2bf885ed8dc911b5817d7de5714f` authorises P1–P3. [Q1](approval-ii.smp#Q1) separately authorises one mounted journey and ordinary checks.
- At `727baaca18b4c68f66667552dc55180d0a19f80b`, the [baseline](evidence/baseline.log) reached the editable Mention and found only Claims. Application, host and SQLite sources matched integration. Build and run the witness at that revision to reproduce the missing disclosure.
- **Tested executable and witness** `815c774dcf8e9ebec807cea2824cd8da29d170b9`. [TypeScript and application build](evidence/checks.log) passed. Node 22.12.0, Chrome 159.0.8154.113. From `metamorphosis/chrysalis-i`, run `npm run check`, `npm run build:mutable`, then `PIVOT_EVIDENCE="$(mktemp -d)" node --experimental-strip-types qualification/pivot-iii/browser.mjs`. For play use `node --experimental-strip-types qualification/pivot-iii/browser.mjs --serve` and the private local URL it prints. Each launch seeds fresh identities and saved excerpts in a separate temporary Cabinet and local profile. [Fixture and witness](../../chrysalis-i/qualification/pivot-iii/browser.mjs).

## Decision ledger and observed Q1

| Approved decision | Result on the tested revision |
| --- | --- |
| P1 · Five perspectives on four edges | Both west controls started folded. Claims showed one ordinary Claim. Enter on Traits removed Claims rows. On refit both names fit, Traits stayed expanded and focused, and the exact detail and Mentions summary nodes survived. The original editable “n” remained hit-testable with Property p1, Segment 1 and scalar tracking. Zero monitored Graph requests during refit. |
| P1 · Invocation-local state | Space returned to Claims with applied AccordingTo and separate unapplied Subject text. Old Trait rows and detail disappeared. Enter reopened Traits from First with zero scroll and no detail. Two Pivot Traits page requests in all, one per disclosure, neither with a continuation. |
| P2 · Distinct statements and actual roles | Claims omitted Traits on ordinary and filtered pages. Luca Landucci supplied attribution on both Traits and also a witness qualifier on the second. He was never their Subject. Both rows showed Meticulous. No eager detail. Two explicit Claim inspections returned distinct IDs, the actual recording Actor and separate saved quotations below. |
| P3 · Original Entity only | Explicit navigation admitted the original Cabinet and Entity ID in CARDex and displayed Luca Landucci. Its own connected reads followed. No Claim inspection at handoff, no monitored Graph writes in the journey. Pivot dismissed. |

| Trait ID in this run | Subjects | Quotation |
| --- | --- | --- |
| `c456285f-fdcc-4e77-91a5-d2f6ed5da9fa` | Andrea del Verrocchio | Andrea worked with great care. |
| `74a99e9c-3d33-4410-8163-59eb6443527a` | Andrea del Verrocchio and Leonardo da Vinci | Both Andrea and Leonardo were meticulous. |

The second record appeared once despite two Landucci incidences. “Here” is a separate chip on each matching role, adjacent in raw text content. The request log covers browser Knowledge POSTs from disclosure through dismissal, excluding fixture creation. It measures demand at that boundary only. Mentions showed partial saved coverage. Q1 checks preservation of that sibling observation.

## Corrections and limits

The same journey exposed two issues. At `1716629a0c5e45c25cc37fb1c004ebbbbddbbcf1` the [865 px target](evidence/refit-865.log) still allowed cardinal fit with east folded. At `6425c4c43d58c740c939381fb97f089299f54b36` a 750 px target reached the shelf and [lost focus](evidence/refit-focus.log). A diagnostic replay located the blur at transient hiding. The local fix at `ef3b3df28275e0deae8825c5fb382ee322bf96c1` and final nullable Window guard restore focus only during immediate eligible refit. The original focus assertion passed. No change to the fit algorithm or expansion policy.

Q1 used one short mark, two Traits on one page and one browser. Empty or refused reads, missing handlers, stale or partial detail, cursor expiry, multiple pages, collisions, cancellation races, long suspensions, other layouts, IME and performance were outside this observation. See [prior evidence](walkthrough.md#q1--separate-qualification-authority-requested) for unchanged behaviour. No separate owner programme.

## Semantic reconciliation and economy

Compared the reviewed design with the tested diff and actual callers. **Preserved** contextual identity, qualified independent reads, native manual Save and Application-owned navigation. **Realised** P1–P3 in two Pivot providers and local styles. The speaker who qualifies the same statement twice discriminates between incidence, characterisation and statement identity. **Implementation choices** include the title split, short IDs and short-lived focus recovery. No new normative assumption, outstanding deviation or architectural violation identified. SQLite remains the sole structured store. No Core, SDK, schema, authoring or Facta transition.

Legibility review followed the mounted controls to the page owner, exact detail guard and receiver. The fold, scope and current-binding checks are the breakpoints for withdrawal. The focus guard captures only the active element across an immediate refit. One active west page and optional detail bound residence. List rendering scans only the returned page for ID collisions. No new per-keystroke scan, snapshot, geometry observer, Graph read or persistence path. The [timeline](walkthrough.md) distinguishes response budgets from owner work.

Reused clean idle `/Users/iianneill/Documents/GitHub/mutable-accepted-integration` on `review/pivot-iii` for Codex construction and authorial play. Root, `atlas-viewer` and `metamorphosis/chrysalis-i` node_modules link to their counterparts in sibling `speedy-ts-reactive`. Preserve donor, build, temporary play Cabinet and active Pivot II specimen until safe supersession. Restore the integration checkout at authorised closure after checking live use and local artefacts. No new clone, worktree or dependency installation. [Six local Facta retirements](../facta-ii-workspace-reclamation/retirement.md) previously reported 2.69 GiB recovered, 6.59 to 9.29 GiB free. Recovery refs and experimental status preserved. No further reclamation.

[DW-054](../../semantica/deferred.md#dw-054-pivot-historical-authoring) retains fuller authoring and a possible dedicated Trait receiver. DW-052 remains open, DW-053 fulfilled within accepted read scope, DW-055, DW-057 and DW-066 unchanged. Independent acceptance and consolidation remain separate decisions. Folio recovery would need a separate commission after consolidation.

## Glossary

A [Trait](../../ontology/glossary.md#concept-trait) is an independently identified characterisation. A [Cabinet](../../ontology/glossary.md#concept-cabinet) scopes the local data. A [qualification](../../ontology/glossary.md#term-qualification) reports only what the named observation exercised.
