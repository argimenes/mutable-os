# I5 construction record

The human architect accepted foundational candidate `c64c472f60e104fa613360e9fe9a8880f328c4b5` on 9 December 2026. The independent review and regression artefacts are recorded in the [final foundational submission](../final-foundational-acceptance/report.md). Historical measurements refer to that source tree. DF14 belongs to I5-E. DF15 spans I5 semantic transfers and I7 collective text changes.

| Stage | Public capability and consumer | Qualification boundary |
|---|---|---|
| A · Semantic authority | One header for either ownership scope, identified segments and range or point anchors. Independent Block and fragment readers consume the same authored semantics. | Exercise admission, targeted publication, inverse, cold reconstruction, indexed queries and bounded edit work headlessly. |
| B · Block Properties | Register heading, background, text colour, font size and alignment. Two occurrences resolve the cascade and provenance independently. | Check identity-preserving group replacement, Workspace replay and inheritance. |
| C · Presentation | Registered Standoff styles and an external bracket share occurrence-local geometry. Rich search rows reuse the ordinary presentation port. | Compare crossing, coincident and wrapped fragments against fresh layout. |
| D · Interactions | Independent scoped layers and contextual actions borrow the I4 gateway. | Exercise stale generations, bulk replacement, input arbitration and disposal. |
| E · Extension qualification | Captioned-note provider and interactive laboratory exercise all three SDKs. | Cold reopen with the provider absent, edit a sibling, restore the provider and obtain independent review and human acceptance. |

Block ownership confines all of a Property's segments to its owning Block. Document ownership admits several targets under the same Document writer. Both scopes use the same segment and header vocabulary. Block Properties in stage B have a separate meaning and apply to the Block as a whole.

## I5-A delivery

**Implemented and qualified.** A Block- or Document-owned Property has one immutable header and identified, ordered segments. The existing Document writer admits all participants, installs their state, journals one inverse, and makes every target delta available before the first observer. A header update uses the distinct target index. Typing before surviving extents translates their shared endpoint handles without resolving headers. The public type, segment and Block queries expose the corresponding indexes. The runtime enables semantic authoring by default. [SDK example](../../chrysalis-i/SDK-GUIDE.md) · [State topology](../../atlas/data-structure-passports.md) · [Independent source and failure review](anchorage-review.md)

The two consumer exercises cover authoring and reading. The List command splits a crossing Document-owned range under its original header and Undo restores the original extent. Contextual Remove Annotation retires the selected header under the grants for each affected target. The saved-result reader presents a Block or fragment through the ordinary registered view, including overlapping highlights. The reader opens no Document. [Actor and cold-save qualification](persistence.md) · [Rich search result, code and Chrome evidence](independent-retrieval.md)

### Qualification at this stage

| Check | Observation |
|---|---|
| Strict package compilation and headless tests | The accepted candidate passed its 125 tests. The working source passed 167, including application and DOM integration, a no-DOM package compile, numeric anchorage comparisons, and exact replay. The independent package consumer preserved its bounded Cell reads and closed its projection. [Test output](../../chrysalis-i/qualification/i5/regression/runtime.tap) · [Consumer output](../../chrysalis-i/qualification/i5/regression/independent-consumer.log) |
| Participant isolation | One insertion and one two-Block header update gave the same deterministic work beside 1 and 2,048 unrelated annotated Blocks. Each case committed twice, delivered three Block callbacks and performed zero full-text, mark or semantic inventory reads. A shared header update requires one grant per distinct target. [Work and observation witnesses](../../chrysalis-i/test/semantic-authority.test.mjs) |
| Independent retrieval | A six-scalar fragment crossing a page boundary required six keyed reads. With 64 and 2,048 adjacent off-hit annotations in the same dense page, the requested fragment read the same five keys and bytes. Chrome painted two independent native ranges and disposed each result separately. [Read and presentation qualification](independent-retrieval.md) |
| Existing interaction surfaces | I1 native editing, I2 cold restart and Save races, I3 topology and I4 command/input journeys passed in Chrome. I2 observed zero unrelated Window mutations and zero typing file requests. [I1](../../chrysalis-i/qualification/i5/regression/i1-browser.json) · [I2](../../chrysalis-i/qualification/i5/regression/restart.json) · [I3](../../chrysalis-i/qualification/i5/regression/i3-browser.log) · [I4](../../chrysalis-i/qualification/i5/regression/i4-browser.log) |

**Cost comparison.** Node 22.12.0 on macOS arm64 exercised the accepted source and working tree. All 40 rows in the I1-D edit, intersection and replay driver matched the accepted deterministic results. The million-scalar, 512-annotation paired driver preserved every baseline work counter. Across five pairs of eight timed batches, median insert/delete/query time was 15.46 µs on the control and 16.00 µs on the candidate. Cached editor dispatch took 3.24/3.32 ms per 2,000 replacements and Resource dispatch took 3.19/3.30 ms. Both routes performed 32,000 measured transactions per side with zero whole-text or mark reads. These local elapsed-time samples include scheduling variability. [I1-D measurements](../../chrysalis-i/qualification/i5/regression/i1d-comparison.json) · [Dense measurements](../../chrysalis-i/qualification/i5/regression/dense.json) · [Application dispatch](../../chrysalis-i/qualification/i5/regression/dispatch.json)

The real Flint driver entered and undid 12 characters in the Michelangelo letter in each run. Both checkouts have identical legacy editor and fixture bytes. The first pair, overlapping other work, observed median synchronous dispatch of 12.8/11.8 ms and frames of 28.6/69.7 ms. A sequential repeat observed 6.2/6.6 ms and 16.7/16.3 ms respectively. All four restored the source with zero snapshots, status reads, vault-row reads, service requests or worker starts. These measurements qualify the legacy workload separately from the Chrysalis writer. [First control](../../chrysalis-i/qualification/i5/regression/flint-control.json) · [First candidate](../../chrysalis-i/qualification/i5/regression/flint-candidate.json) · [Repeat control](../../chrysalis-i/qualification/i5/regression/flint-repeat-control.json) · [Repeat candidate](../../chrysalis-i/qualification/i5/regression/flint-repeat-candidate.json)

### Findings and boundaries

- A schema 1 single-range record retains its historical Block ownership. Schema 2 represents explicit ownership, identified points or ranges, current targets and authored ranks. An original opaque field that collides with a new reserved field survives migration. [Compatibility decisions](persistence.md)
- A Block-owned segment that would cross into a new Block refuses the split atomically. Retiring a Block carrying a Document-owned segment requires an explicit removal or reassignment first. Reversible retirement of a Block with its own Properties keeps those identities available for Undo.
- Rich retrieval covers text-bearing Blocks in explicitly indexed saved editions. The host publishes and pins an immutable edition. The current registered Text style paints ranges and exposes intentional points for inspection. Additional effects and occurrence-local shared geometry belong to stage C. [Storage and renderer limits](independent-retrieval.md)
- DF15's I5 contract is qualified for semantic transfers, current target persistence and scoped publication. Collective text replacement and general passage transfer remain I7 work. DF14 provider withdrawal, opaque preservation and restoration remain I5-E work. I5-B through I5-E and the human I5 acceptance decision are pending.

### Reproduction

From `metamorphosis/chrysalis-i` under Node 22, run `npm ci --include=optional`, `npm run check` and `npm test`. Run `node --experimental-strip-types test/independent-block-browser.mjs` for the rich-result Chrome exercise. The I1–I4 browser scripts are in the package manifest. An initial baseline archive lacked the repository-level TypeScript installation and the first local install selected an incompatible esbuild binary. The baseline rerun used the repository compiler. Installing the locked platform dependencies with Node 22 restored the ordinary host build, and the mounted journeys then passed without an environment override.

For the dense comparison, copy the historical [paired driver](../foundational-design-consolidation/compare-work.mjs) to a temporary directory and apply [the additional counter assertions](dense-counter-check.patch) there. Run it with `node --expose-gc --experimental-strip-types` and the absolute baseline and candidate repository roots. The patch keeps equality for every original counter and checks the three I5 counters independently. The [application driver](../foundational-design-consolidation/compare-application-dispatch.mjs) takes the two package directories. From the repository root, verify the measured source files with `shasum -a 256 -c metamorphosis/chrysalis-i/qualification/i5/sources.sha256`.

## Stage B submission and consolidated A checkpoint

The Stage A delivery above records the historical candidate. Its authored-order correction and new gate precede the Stage B construction. Stage B adds whole-Block authoring on text and structural Blocks, placement overrides under Workspace history, headless provenance and independently presented saved results. The independent consumer registers an editorial property through the public SDK. I5-C through I5-E and human architectural acceptance remain pending. [A–H delivery report](../i5-consolidation/delivery.md) · [Qualification and checksums](../i5-consolidation/qualification.md)

## I5-C · submitted candidate

The original I5-B comparison records remain historical. The source-only cascade correction and intrinsic admission gate precede construction of registered run/SVG presentation. I5-C adds shared frame scheduling, occurrence-local geometry, independently rendered saved text and public temporal consumers. The deliverable awaits independent review and human architectural assessment. I5-D, I5-E and I6 retain their separate authorisations. [Delivery and remaining concerns](../i5c/delivery.md) · [Qualification records](../i5c/qualification.md)

## Revised disposition for Emergence I

The final coherence candidate and the architect’s new sequence supersede earlier scheduling statements on this page. I5-D retains a narrow laboratory qualification and I5-E preservation moves into media interoperability. The roadmap preserves later work and its original outcomes. [Authoritative roadmap](../../specifications/chrysalis-i/roadmap.md)

## Glossary

- [Standoff Property](../../ontology/glossary.md#term-property) — an identified annotation with one semantic header and separately anchored extents.
- [Scalar gap](../../ontology/glossary.md#term-text-gap) — a boundary counted from the start of a target Block in Unicode scalars.
