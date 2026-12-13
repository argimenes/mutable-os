# CARDex Standoff I clause ledger

Candidate executable `3b39867ee791b0d1dacb40e958a088c0563c4a3a`. The original evidence remains scoped to `a357c23159adfea00a0e1219d3c993b84d3da0a6`, with the mixed browser and native reservation failure preserved separately. The headings below use the adopted scenario IDs. An independently executed native control and a mounted journey each cover only their stated parts. [Original ledger](../README.md) · [Original adverse execution](../reservation-adverse.txt) · [Run record](executions.txt)

## Original eight scenarios

### CardexStandoff.ExactEnrolment

| Clause | Candidate observation and disposition |
| --- | --- |
| Given overlapping persisted Entity references, a second presentation, and an equal local ID in a different Cabinet or Document | **Observed.** Stock and generated select between two exact IDs with same-label referents. Stock later selects the mark through a transclusion. The A and B mounts both have `p1` in `Witness.ink`, with distinct Document owners, targets and Graph marks. [Stock](stock.json) · [Generated](generated-browser.json) · [Cabinets](cabinet-receipt.json) |
| Inspect and enrol one mark; equivalent retry; extent edit; Save, reopen and stale/wrong source enrolment | **Observed across witnesses.** Stock inspection leaves the table empty and only the chosen Property enrols. Native test *stock authorities conserve the enrolled mark …* performs equivalent retries, rejects a reader ticket and wrong Document, rebases the extent, saves and reopens, and rejects the superseded saved token. [Stock](stock.json) · [Focused TAP](focused.tap) |
| Stable exact mapping, no substitutions or collateral enrolment | **Observed.** Reopened native address resolves the original ID. Other overlaps remain distinct. Equal local IDs in A and B map to independent Graph records, and the retired A request cannot operate in B. An exact unknown lookup returns no enrolment. [Focused TAP](focused.tap) · [Cabinets](cabinet-receipt.json) |

### CardexStandoff.IndependentInterpretations

| Clause | Candidate observation and disposition |
| --- | --- |
| Saved Entity-reference mark and two distinct interpretations | **Observed.** Independent Claim IDs for *Independent interpretation* and *A competing reading* exist before assignment, and the authored target has its own exact Entity ID. [Stock](stock.json) |
| Stock attaches both, amends one, cancels a draft, and withdraws just one | **Observed.** The browser checks the canceled role, the revised role in SQLite and the peer relation UUID after withdrawal. The generated route executes the same controls. [Stock](stock.json) · [Generated](generated-browser.json) |
| Canonical direction and identity, unchanged Document, surviving peer and Claim | **Observed.** Native row checks cover mark owner, target, role, actor and revision. Browser bytes compare equal after Graph operations, and the removed relation's Claim and the peer relation survive. The native File generation is unchanged. [Focused TAP](focused.tap) · [Stock](stock.json) |

### CardexStandoff.EnrichedRebuild

| Clause | Candidate observation and disposition |
| --- | --- |
| Enrolled mark with two independent enrichments and an unenriched enrolled peer | **Observed.** Native fixture has two Claim relations and an independently enrolled unadorned peer. A third enrolled mark supplies a separate enriched-peer control. [Focused TAP](focused.tap) |
| Extent and target change, Save, explicit projection refresh, authored removal, Save and refresh; reopen CARDex and inspect both enrichments and exact navigation | **Partly observed.** The native test exercises both Saves, actual maintenance and a fresh Document read across rename. Stock and generated separately exercise mounted refresh, inspection and exact eligible navigation. A mounted CARDex reopen after actual authored withdrawal, with both enrichments still displayed, was untested. [Focused TAP](focused.tap) · [Stock](stock.json) · [Generated](generated-browser.json) |
| Withdrawn membership, same independently enriched object, relation IDs, roles, revision and attribution; peer and ordinary Save preserved | **Observed across witnesses.** Withdrawn observation removes authored-target membership, whole native relation rows compare equal and the unadorned peer remains byte-for-byte equal as a detached record. A stale provisional read cannot reinstall the old target. Navigation refusal and historical status have separate controls. [Focused TAP](focused.tap) |

### CardexStandoff.UnknownIsNotWithdrawn

| Clause | Candidate observation and disposition |
| --- | --- |
| Enrolled saved observation, independent enrichment and two readers | **Observed across witnesses.** Native refresh fixture over actual source and Claim relation supplies the saved and unavailable outcomes. Independent scoped reader retirement uses a separate two-consumer test. [Focused TAP](focused.tap) |
| Lose file access, try navigation, restore and then verify withdrawal | **Observed across witnesses.** The controller attempts navigation through its lending Edition, which refuses when the capture is absent. Moving/restoring the actual saved file changes refresh availability in the browser and native test. Native Save removes the Property and explicit maintenance verifies withdrawal. [Focused TAP](focused.tap) · [Stock](stock.json) · [Generated](generated-browser.json) |
| Unavailable remains uncertain; known absence differs; no fabricated current navigation; independent data and peers survive | **Observed.** Earlier native observation/association rows survive access failure and can still be verified after restoration. Capture labels declare their scope. Retirement of one reader and one writer is exercised separately, each with a surviving eligible peer. [Focused TAP](focused.tap) · [Stock](stock.json) |

### CardexStandoff.InverseMeaning

| Clause | Candidate observation and disposition |
| --- | --- |
| Authored target A, mark with different referent enriched to A, unenrolled control and a same-label different Entity | **Observed.** The mounted paging population includes all four roles. The expected UUIDs are collected from explicit canonical commands before querying, with authored and enrichment overlap represented independently. [Mounted paging](inverse-browser.json) |
| Start from A, exercise both modes, page and select an exact result | **Observed.** Stock opens exact A, navigates three native pages in both directions and changes query mode. Separate stock and generated journeys select the returned Graph mark and navigate the actual lending Ink Edition. [Mounted paging](inverse-browser.json) · [Stock](stock.json) · [Generated](generated-browser.json) |
| Exact enrolled-only population; consistent keysets and viable exact navigation | **Observed.** Compare complete UUID sequences by mode and inspect actual query requests. Native plan controls use the authored and enrichment covering indexes. A bound Ink occurrence navigates the same exact mark. [Mounted paging](inverse-browser.json) · [Focused TAP](focused.tap) · [Stock](stock.json) |

### CardexStandoff.CopyAndTransclusion

| Clause | Candidate observation and disposition |
| --- | --- |
| Two presentations of one saved mark and an independent native duplicate | **Observed across witnesses.** Stock presents an authored source and a live bound receiving occurrence. Native readers expose the same saved authored ID, while the receiving independent copy has a different Document/Property address. [Stock](stock.json) · [Focused TAP](focused.tap) |
| Inspect both, enrol original and explicitly enrol independent duplicate | **Observed across witnesses.** The bound view resolves the original enrolment. The real native copy routes through the receiver, persists, is inspected and enrols as a distinct Graph ID. [Stock](stock.json) · [Focused TAP](focused.tap) |
| Original identity shared across bound presentations; duplicated semantic referent conserved with no inherited enrichment | **Observed.** Exact original Graph UUID survives the transclusion. Native copy retains the exact Entity value, with zero associations when first enrolled while the original retains its association. [Stock](stock.json) · [Focused TAP](focused.tap) |

### CardexStandoff.StaleIntentAndWriter

| Clause | Candidate observation and disposition |
| --- | --- |
| Two eligible consumers, exact selected mark and pending read or write | **Observed across witnesses.** Actual native read held in one controller and independent eligible peer resolves the same Graph ID. Separate writer-ticket and mounted two-Cabinet controls use an exact selected source and real declared Actor. [Focused TAP](focused.tap) · [Cabinets](cabinet-receipt.json) |
| Supersession, receiver-only retirement, Cabinet switch, obsolete relation revision, receipt recovery | **Observed.** Controller and browser hold actual results across replacement or retirement. Native relation revision refuses stale edits. Mounted switches cover unadmitted delivery and established outcome, and both tab and inverse entry discover the scoped pending request. [Focused TAP](focused.tap) · [Cabinets](cabinet-receipt.json) |
| Refusal of obsolete authority, fresh acquisition, exactly-once commitment and peer survival | **Observed.** The old root refuses the outgoing operation. The fresh A acquisition has a different ticket and root and receives the exact original receipt. B stays usable. Same-Cabinet writer release leaves a genuinely independent peer able to commit. [Cabinets](cabinet-receipt.json) · [Focused TAP](focused.tap) |

### CardexStandoff.RealisedInstrumentEconomy

| Clause | Candidate observation and disposition |
| --- | --- |
| Stock and isolated generated views using real authority and controlled growth | **Observed.** Browser routes share the controller and test zero and four unrelated open native Documents. Separate native indexed queries retain the exact matches with 40 unrelated enrolments. [Stock](stock.json) · [Growth](growth.json) · [Generated growth](generated-growth.json) · [Focused TAP](focused.tap) |
| Inspect, query, enrich, retire view with pending detached read, type, deterministic compile and invalid binding | **Observed.** Both routes enact the shared commands and retire the Standoff presentation during a real dependent record read. Compiler executes two identical translations and typed adverse cases. [Stock](stock.json) · [Generated](generated-browser.json) · [Compiler](compiler-test.txt) |
| Equivalent admitted work, stock isolation, measured unrelated cost and declared limits | **Observed within the measurement scopes.** Typing and scrolling each produce zero Knowledge requests, file reads and observed detail-subtree DOM mutations. Explicit refresh issues one observation and one dependent read. Native paging and stock build isolation are separate observations. No whole-application per-frame or IME counter is claimed. [Growth](growth.json) · [Generated growth](generated-growth.json) · [Mounted paging](inverse-browser.json) · [Stock isolation](stock-isolation.json) |

## Final six scenarios

### CardexStandoffFinal.SwitchBeforeAdmission

| Clause | Candidate observation and disposition |
| --- | --- |
| Two real mounted Cabinets, equal local ID, same labels, separate writers and known A state | **Observed.** Temporary A and B each contain `Witness.ink` and Property `p1`. Owners, Cabinet addresses and target UUIDs differ. The pending A association has a real operation UUID and Actor participation. SQLite starts with A's enrolled mark and no relation for that write. [Cabinets](cabinet-receipt.json) |
| Hold before admission; switch B, forward original request, return A; retire only one eligible receiver separately | **Observed.** Playwright holds the HTTP request **before forwarding to the real native service**, then lets that exact request reach the retired root. A separate native reader and writer-ticket lifetime control discriminates individual retirement. The mounted driver did not pause a native operation between its first ingress check and the SQLite transaction. [Cabinets](cabinet-receipt.json) · [Focused TAP](focused.tap) |
| No commitment or contamination; fresh A can only inspect prior outcome, independent peer survives, bytes remain intact | **Observed.** Independently query both stores and the ledger. The retired command is refused and the fresh A receipt-only command reports canonical absence. B can enrol using its own target and the peer can independently write. Bare local identities grant no authority. [Cabinets](cabinet-receipt.json) · [Focused TAP](focused.tap) |

### CardexStandoffFinal.SwitchAfterCommitBeforeAcknowledgement

| Clause | Candidate observation and disposition |
| --- | --- |
| A canonical commitment independently observed before acknowledgement arrives; equal-label/ID B | **Observed.** Browser interception fetches the original native reply but holds it. SQLite relation, audit receipt and declared Actor are read before B opens. B has its own enrolled `p1` and same-label target. [Cabinets](cabinet-receipt.json) |
| Switch, use B, re-enter A, recover same request and origin and repeat | **Observed.** B commits its own relation under a different declared Actor while the original response is held. On return to A, the actual inverse entry surfaces uncertainty. Its recovery sends the same change and origin under fresh root, ticket and participation. Repeating that exact fresh receipt lookup returns the same UUID. A separate same-occurrence run loses acknowledgement and recovers through the button. [Cabinets](cabinet-receipt.json) |
| Exactly one original effect; no obsolete publication or B replay; no source precondition or accidental Save | **Observed across witnesses.** The driver releases the late original success after A's new receiver confirms the outcome, then checks exact A/B rows, audit results and native bytes. A direct native enrolment-receipt control recovers after the original file path has disappeared. That missing-file replay is native evidence rather than a mounted enrolment-recovery journey. [Cabinets](cabinet-receipt.json) · [Focused TAP](focused.tap) |

### CardexStandoffFinal.OverlappingObservationDelivery

| Clause | Candidate observation and disposition |
| --- | --- |
| Real enrolled mark, independent Claim, native source and held refresh or detail read | **Observed.** The focused test attaches a real Claim and holds actual outcomes on the shared controller. Both mounted views hold a real dependent record read before retirement. [Focused TAP](focused.tap) · [Stock](stock.json) · [Generated](generated-browser.json) |
| Reverse delivery in both directions; older failure; intervening replacement, retirement, saved generation change | **Observed across witnesses.** The focused controller delivers an older saved result after unavailable, an older unavailable result and a real writer refusal after newer success, and an older dependent record after verified withdrawal. It exercises selection replacement and disposal. The native generation witness holds the real host image after verification, saves a different referent and refuses old installation. The browser independently parks and restores the real source and retires with a native read pending. All reverse-delivery permutations were exercised at the shared controller boundary, with a mounted retirement witness. [Focused TAP](focused.tap) · [Stock](stock.json) · [Generated](generated-browser.json) |
| Latest display only; no stale installation, inferred withdrawal, fabricated navigation or enrichment rewrite; counted work and adverse control | **Observed.** Eleven explicit native refreshes in the controller workload, with one eligible Edition navigation and a refusal when no eligible location exists. Canonical generation and whole relation rows are compared after maintenance. The adverse baseline installs an older successful observation over a newer unavailable result. [Focused TAP](focused.tap) · [Pinned adverse TAP](coherence-pinned.adverse.tap) |

### CardexStandoffFinal.StalePaginationRetirement

| Clause | Candidate observation and disposition |
| --- | --- |
| Three real pages, distinct same-label IDs, unenrolled control, and authored/enriched overlap | **Observed.** Stock obtains 25 authored matches across three pages before two later authored enrolments, with an overlapping but distinct enriched set and an independently enrolled same-label peer. Fixture returns exact UUIDs. [Mounted paging](inverse-browser.json) |
| Back to first page under the same revision; membership changes; unavailable read; both stale directions; old result after new criteria; restart | **Observed across witnesses.** Browser inspects actual wire requests, changes enrolled membership, receives a real refusal, and explicitly restarts. It verifies the old controls disappear. Native controller attempts both commands after stale and proves zero further requests. The browser holds a real page from the prior mode and the controller holds one from a prior target. [Mounted paging](inverse-browser.json) · [Focused TAP](focused.tap) |
| Single revision; no tokenless continuation; stale, unavailable and empty distinct; correct sets and indexed plans | **Observed.** The outgoing first-page backward request retains the old revision without a cursor, both mixed-revision paths retire the entire session, and valid empty is separate from a revoked ticket. Exact final ordered UUIDs and indexed SQL plans use independent oracles. The pinned adverse TAP shows Previous exposed and issuing a tokenless continuation. [Mounted paging](inverse-browser.json) · [Focused TAP](focused.tap) · [Tokenless pinned adverse TAP](inverse-tokenless-pinned.adverse.tap) |

### CardexStandoffFinal.GeneratedOverlapAndReferentParity

| Clause | Candidate observation and disposition |
| --- | --- |
| Real shared controller, overlapping persisted marks, exact same-label referents and distinct Claims | **Observed.** Both real browsers start with separate overlaps and two distinct existing Claims. The generated button is identified within the Semantex-composed chooser and its DOM identity survives another selected choice. [Stock](stock.json) · [Generated](generated-browser.json) |
| Compile twice; reject wrong binding/key; select, open exact referent, return, edit and withdraw, navigate and observe unavailable; retire pending view | **Observed.** Compiler tests compare generated bytes and trace data in memory and reject three Standoff control cases. Browser exact-record inspection asserts the intended UUID, returns via inverse inquiry, operates on the Claim relation and observes actual unavailable and restored states. The Standoff presentation is retired with an actual response pending. [Compiler](compiler-test.txt) · [Stock](stock.json) · [Generated](generated-browser.json) |
| Constructive composition, equal admitted commands, preserved bytes and scoped refusal, declared remaining differences | **Observed in the supported paths.** Markup owns iteration, condition and binding. The adapter makes shared row accessors reactive and disposes them. Generated editing has different labels/layout, repeats evidence inside its Graph card and keeps disabled pagination controls visible. Stock has its own disclosure and transclusion was rerun on stock. Generated recovery and long paging were exercised through the shared controller and stock journeys, without a separate generated Cabinet-switch run. [Verbatim inspection](specimens.md) · [Generated](generated-browser.json) |

### CardexStandoffFinal.PreserveIntegratedEconomy

| Clause | Candidate observation and disposition |
| --- | --- |
| Pinned integrated tree, original executable, candidate, zero/four unrelated open Documents and indexed query controls | **Observed.** Revision roles and full-suite counts are in the report. Stock and generated each use matched disposable source fixtures at both populations. Indexed population control varies unrelated enrolments from zero to 40. [Report](README.md) · [Focused TAP](focused.tap) |
| Original and new witnesses, suites serially after browser, actual routes, compiler and isolation; separate typing, scroll, refresh and paging measurements | **Observed with the partial clauses above.** Full and focused TAP, browser lifetimes, growth logs, compiler checks, explicit refresh counts and actual continuation arguments are retained. Real Flint before/after profiling is a separate workload. [Commands](executions.txt) · [Chrysalis](chrysalis.tap) · [SQLite](sqlite.tap) · [Growth](growth.json) · [Generated growth](generated-growth.json) · [Mounted paging](inverse-browser.json) |
| Qualified original behaviour conserved, no unrelated transport/DOM work, migration/runtime isolation and appropriate evidence boundaries | **Observed in the recorded workloads.** Unchanged released checksums and migration 0015 bytes, no new runtime package, zero experiment inputs in rebuilt stock. Timings are headless observations. The older reservation failure and adverse comparisons remain visible. [Migration evidence](migrations.json) · [Stock isolation](stock-isolation.json) · [Report](README.md) |

## Glossary

- [Architectural scenario](../../../ontology/glossary.md#term-architectural-scenario) — identified conditions, trigger and guarantees examined as individual clauses.
- [Cabinet](../../../ontology/glossary.md#concept-cabinet) — independently activated directory and Graph authority.
- [Revision](../../../ontology/glossary.md#term-revision) — the opaque inverse query version and the separate relation versions for canonical amendments.
- [Occurrence](../../../ontology/glossary.md#term-occurrence) — a separately scoped mounted presentation.
- [Qualification](../../../ontology/glossary.md#term-qualification) — evidence about a named executable and workload.
