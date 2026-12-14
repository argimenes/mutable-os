# Persistent Inquiry I qualification

The architect's **“Read and execute”** instruction adopted `CONSOLIDATION-PERSISTENT-INQUIRY-I-001` and its bounded plan. CARDex Standoff I was accepted through [PR #17](https://github.com/argimenes/mutable-os/pull/17) and tagged [cardex-standoff-i](https://github.com/argimenes/mutable-os/tree/cardex-standoff-i) at `3a6e3a7f3cb9d3f13da5476737db5930755f35ba`. That integration is the Inquiry translation base. It preserved Semanticate IV and the content qualified at Standoff `3b39867e`. The 430 Chrysalis and 148 SQLite passes in the Standoff record are historical. Inquiry executable `33a5787d2e6b763dce278e23044530dc9602a31f` is submitted for independent review in [draft PR #19](https://github.com/argimenes/mutable-os/pull/19). Its head contains the evidence overlay and derived trace metadata. [Combined response](review.smp) · [Adopted requirements](../../semantica/revisions/persistent-inquiry-i.xml)

## Observations

- The tests-only baseline refused the new Inquiry role. The focused native fixture upgrades an existing 0015 Cabinet, preserves its Entity and all fifteen checksums, distinguishes guest and declared Actor scope, and verifies canonical deduplication, rename, retry, definition collision and cross-scope refusal. It compares 27 exact GUIDs against a 12-row ordinary page, then verifies saved execution age/basis and history after reopen. A 1,001-match recording is refused while the ordinary Search and previous complete execution remain available. [Baseline](baseline.tap) · [Native cases](../../chrysalis-i/test/persistent-inquiry.test.mjs) · [Focused observations](native.txt)
- The actual stock journey used a disposable Cabinet. Typeahead created zero Queries. Search recorded 17 Entities without a naming step. Rename and an equivalent Enter submission reused the same Query, two exact same-label Entity IDs remained distinguishable, stored history and reciprocal navigation used zero writes, and explicit Refresh recorded a third execution. Ordinary unrelated Ink typing caused zero Query I/O, Knowledge requests and observed CARDex detail-subtree mutations. [Driver](../../chrysalis-i/qualification/persistent-inquiry-i/browser.mjs) · [Observation](browser.json)
- Native plans used `IX_Query_Definition` for duplicate lookup, the membership primary key for forward results, and `IX_QueryResultMember_Entity` for inverse reads. Migration 0016 adds three domain tables and one existing `SchemaInfo` entry. Transactional row triggers cover effective Entity, curated/imported alias, Claim, participant, qualifier, evidence and Relationship changes. Traits use the Claim records. Query-only writes, replay, rollback and derived alias maintenance preserve the durable token. The short-lived SQLite revision contract remains available. [Migration](../../../src/knowledge-sqlite/migrations/mutable/0016-persistent-inquiry.sql) · [Checksum record](migrations.txt)

The ordinary and recorded searches share `compileNativeEntitySearch`. The write reservation holds `return installInquiryExecution(db, context, query);` inside the canonical ledger. Its dependent members are installed with the execution and receipt. The read path starts inverse membership from `WHERE m.entityGuid=? AND m.executionGuid>?`, then qualifies the Query Actor and the exact Cabinet. Query views own isolated delivery scopes, and the provider releases a retiring ticket without revoking a peer. [Predicate](../../../src/knowledge-sqlite/cardex-query.mjs) · [Storage decision sites](../../../src/knowledge-sqlite/persistent-inquiry.mjs) · [Gateway](../../chrysalis-i/mutable/graph-gateway.mjs)

The explicit recording caps are 1,000 matches, 20,000 Entity rows and 40,000 alias rows. They bound synchronous work conservatively and were not calibrated for interactive latency. The synthetic fixture exercised result-count refusal. A recording budget refusal is retained in the canonical receipt and latest issuance. The history list displays successful executions. A research Cabinet copy, cross-Cabinet mounted retirement and external restoration were outside the observed scope. The existing scoped-ticket and latest-query witnesses inform the delivery design. No generated-view qualification was commissioned.

## Reproduce

Node 22.12.0 and Chrome 158.0.8127.108 on macOS arm64. The stock browser ran before the full suites, which ran serially. All 432 Chrysalis and 148 SQLite tests passed with zero skips. The earlier suite caught a host import that crossed the SQLite boundary. Command qualification now stays inside the existing foundation port, and the same boundary test passes. The evidence overlay regenerates four trace files solely to link the new scenario IDs. [Suite totals](suites.txt)

```sh
npm --prefix metamorphosis/chrysalis-i run check
npm --prefix metamorphosis/chrysalis-i run build:mutable
node --experimental-strip-types metamorphosis/chrysalis-i/qualification/persistent-inquiry-i/browser.mjs
node --experimental-strip-types --test --test-concurrency=1 metamorphosis/chrysalis-i/test/*.test.mjs
npm run pretest:sqlite
node --experimental-strip-types --test --test-concurrency=1 src/knowledge-sqlite/*.test.mjs
python3 metamorphosis/semantica/generate_pilot.py --check
python3 metamorphosis/semantica/validate_pilot.py
```

## Glossary

- [Qualification](../../ontology/glossary.md#term-qualification) — scoped observation at a stated executable.
- [Revision](../../ontology/glossary.md#term-revision) — persisted definition version or Knowledge basis as named.
- [Cabinet](../../ontology/glossary.md#concept-cabinet) — independent directory, authority and Graph lineage.
