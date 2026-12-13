# CARDex Standoff I qualification

[CardexStandoffI](../../semantica/revisions/cardex-standoff-i.xml) governs this candidate. The accepted Realignment predecessor is [PR #16](https://github.com/argimenes/mutable-os/pull/16), integrated at `48e19840de43982fbd3f3491e6271afdd5c553b2` and annotated as [semantic-realignment-i](https://github.com/argimenes/mutable-os/tree/semantic-realignment-i). The merge tree and native reruns are recorded at that exact revision. [Integration record](integration.txt) · [Initial exchange](initial.smp)

Feature executable `a357c23159adfea00a0e1219d3c993b84d3da0a6`. Tests ran with Node 22.12.0 and Chrome 158.0.8127.108 on macOS arm64. The review overlay records evidence for this executable. Its base is the integrated tag.

| Scenario | Material observation | Limit |
| --- | --- | --- |
| ExactEnrolment | Stock chooses one of two overlapping marks, inspection writes nothing, and enrolment persists only its exact source address. Native controls reject a wrong owner and expired saved generation, and equivalent requests return the same Graph identity. [Stock](stock.json) · [Native](focused.tap) | A second Cabinet with the same mark ID was not traversed in this browser journey. Host Cabinet qualification and wrong-owner rejection are separate checks. |
| IndependentInterpretations | The stock view attaches two existing Claims, cancels a draft, amends one role, then withdraws only that relation. The target Claim and peer relation survive and native file bytes match. [Stock](stock.json) | These fixtures use outgoing Entity/Claim associations in the current Cabinet. |
| EnrichedRebuild | The native host observes extent and target changes, preserves the enriched Graph mark, distinguishes withdrawal after Save, and keeps the peer and relation identities. Retained relations compare equal, including revision and attribution. [Native](focused.tap) | Explicit maintenance is one enrolled mark at a time. The older saved-index rebuild has its own owner. |
| UnknownIsNotWithdrawn | The native file access failure reports unavailable, the exact saved source can be verified again, and a later observed withdrawal has separate status. The reader lifetime control preserves its eligible peer. [Native](focused.tap) | Exact navigation requires a currently mounted source occurrence. Open the source in Ink when it is outside the lending Edition. |
| InverseMeaning | Authored reference and enrichment queries select opposite mark sets for the same Entity. The browser navigates an exact live mark and the paged native query keeps three matching marks across 40 unrelated enrolments. A continuation reports a changed revision. [Stock](stock.json) · [Native](focused.tap) | Coverage is explicitly enrolled-only. An association inspection returns the first 32 and reports when other rows exist. |
| CopyAndTransclusion | A stock bound occurrence resolves to the original enrolled mark. An independent native duplicate conserves the authored referent and enrols under a separate Graph identity without inheriting enrichment. [Stock](stock.json) · [Native](focused.tap) | Access to enrolment still requires an acknowledged source binding. |
| StaleIntentAndWriter | A genuine read result is held across supersession and retirement; the older result cannot publish and its peer stays eligible. Relation revisions refuse stale edits. Reacquiring the Graph writer can recover an established receipt after the earlier ticket retires. [Native](focused.tap) | The test covers timed read delivery and separately established writer recovery. It does not combine a pending writer with a mounted switch across two Cabinets. |
| RealisedInstrumentEconomy | Stock and isolated generated CARDex use the shared controller and real ports. At zero and four unrelated open Documents, input caused zero new Knowledge requests and zero text DOM mutations in CARDex. Stock isolation and deterministic compilation passed. [Stock](stock.json) · [Growth](growth.json) · [Lab](lab.json) · [Isolation](stock-isolation.json) | Native inverse work and browser work are measured separately. The DOM observation scope is the CARDex detail pane. |

## Authority and inspection

The wire adapter resolves one live Standoff handle to its authored ID and back. The Edition lends that identity, the current eligible mark and an acknowledged binding when available. Explicit Graph enrolment first verifies the named native media and then commits through the existing Cabinet ledger. Migration 0015 separates the typed mark identity, outgoing relations and replaceable saved membership. An unavailable source returns uncertainty without touching the last observation. Dedicated Standoff writer tickets, Actor participation and relation revisions guard mutations. Indexed inverse modes read different relations and use a bounded keyset. Stock and generated views share the same intent, command and recovery state. [Verbatim decision sites](specimens.md)

The initial full-suite attempt overlapped Chrome writes and hit the existing Save reservation in the Realignment ClaimEvidence test. That case passed on a focused retry. The qualifying native run was serial after browser work. [Adverse attempt](reservation-adverse.txt)

The decisive installation breakpoints are the host file-generation recheck, the native ledger operation and the scoped saved-observation transaction. A fresh reviewer can follow all three from the public ticket dispatch. Ordinary document editing and scrolling do not call those paths. Browser typing and covering-index plans are separate work oracles. The added wire lookup consumes the original correspondence at cold admission and performs only explicit local handle resolution. No source state is captured for unrelated edits.

Potential follow-up coverage concerns the combined mounted Cabinet switch and uncertain acknowledgement. The canonical refusal and receipt recovery cases passed independently. The draft asks for review of the bounded capability and declared limits. [Review exchange](review.smp)

## Reproduction

Run from the repository root. Replaying the captured baseline means applying the focused test as an overlay to the integrated base. The first refusal is absence of a Standoff-specific writer grant. [Baseline TAP](baseline.tap)

```sh
node --experimental-strip-types --test --test-concurrency=1 metamorphosis/chrysalis-i/test/*.test.mjs
npm run pretest:sqlite
node --experimental-strip-types --test --test-concurrency=1 src/knowledge-sqlite/*.test.mjs
node --experimental-strip-types --test --test-concurrency=1 metamorphosis/chrysalis-i/test/{cardex-standoff,boundaries,standoff-persistence}.test.mjs src/knowledge-sqlite/schema.test.mjs
npm --prefix metamorphosis/chrysalis-i run check
npm --prefix metamorphosis/chrysalis-i run build:mutable
node --experimental-strip-types metamorphosis/chrysalis-i/qualification/cardex-standoff-i/browser.mjs
CARDEX_STANDOFF_GROWTH=1 node --experimental-strip-types metamorphosis/chrysalis-i/qualification/cardex-standoff-i/browser.mjs
node --experimental-strip-types metamorphosis/chrysalis-i/qualification/semantic-realignment-i/stock-browser.mjs
node --experimental-strip-types metamorphosis/chrysalis-i/qualification/sovereignty/independent-browser.mjs
(
  cd metamorphosis/chrysalis-i/experiments/semantex-i
  PYTHONDONTWRITEBYTECODE=1 python3 compiler.py --check
  PYTHONDONTWRITEBYTECODE=1 python3 compiler.test.py
  ../../node_modules/.bin/tsc -p tsconfig.json
  node build.mjs
)
CARDEX_STANDOFF_LAB=1 node --experimental-strip-types metamorphosis/chrysalis-i/qualification/cardex-standoff-i/browser.mjs
npm --prefix metamorphosis/chrysalis-i run build:mutable
PYTHONDONTWRITEBYTECODE=1 python3 metamorphosis/semantica/generate_pilot.py --check
PYTHONDONTWRITEBYTECODE=1 python3 metamorphosis/semantica/validate_pilot.py
PYTHONDONTWRITEBYTECODE=1 python3 metamorphosis/semantica/review_pilot.py 48e19840 a357c231
```

Stock isolation rebuilds the same esbuild entry as the stock build with a dependency metafile and write disabled. The output bytes are compared against the restored stock bundle. [Suite data](suites.txt)

## Glossary

- [Standoff Property](../../ontology/glossary.md#concept-standoff-property) — authored mark with a persisted Document-local ID.
- [Qualification](../../ontology/glossary.md#term-qualification) — observation scoped to a named executable and workload.
- [Cabinet](../../ontology/glossary.md#concept-cabinet) — local scope of the independent Graph and selected native files.
