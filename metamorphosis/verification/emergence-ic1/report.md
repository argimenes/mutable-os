# Emergence I-C1 — submission for architectural review

TEI dates and historical Trait references now survive native admission, editing, manual Save and cold reopen in the supported portable format. Across the same 5,141 corpus paths, editable admissions rose from **1,416 to 1,908**, with **zero lost admissions**. Both scholarly representations use existing public annotation and presentation contracts. The separate Application closure change exposes the reason for an existing host operation. The architect accepted I-B Final at `befe910e25a4ec03e0c609789a9fc8ca6cc5e6c7` on `semantica-prototypes`. I-C1 is submitted on that branch for its own review. [Decision register](../../decisions/register.md) · [Roadmap](../../specifications/chrysalis-i/roadmap.md) · [Semantica obligations](../../semantica/revisions/emergence-ic1.xml)

## Comparative census

| Delivery | Previously editable | Gained | Lost | Now editable | Still protected |
|---|---:|---:|---:|---:|---:|
| Accepted I-B baseline | 1,416 | — | — | 1,416 | 3,725 |
| TEI dates | 1,416 | 301 | 0 | 1,717 | 3,424 |
| Trait references, following dates | 1,717 | 191 | 0 | 1,908 | 3,233 |

Each pass used the inventory with SHA-256 `ce45e4fbf657a750d9b2eca1a1a6daa3c7ee5f31979b9a542e51abd4c319746b`. The comparator verifies each path's bytes and joins per-path verdicts. The inventory holds 4,899 distinct byte digests. The 492 gains also have 492 distinct digests. All gains were Landucci paths, which progressed from 1,340 to 1,641 to 1,832 of 2,026. Michelangelo remained at 71 of 236 and the other collections at five of 2,879. An admission is a verdict on one complete input. A source can contain many annotations or represent an earlier version of a work. [Transition ledger](evidence/progression.json) · [Comparator](../../chrysalis-i/qualification/emergence-ic1/compare-census.py) · [Baseline](evidence/baseline/admission-summary.json) · [Date stage](evidence/date/admission-summary.json) · [Combined stage](evidence/combined/admission-summary.json)

- Of 337 first refusals on dates, 301 became editable. The next refusal was a Trait on 26, a meta-relation on six, and admonition, dataPoint, domain or underline on one each.
- The 203 initial first refusals on Traits consequently grew to 229. Recovering Traits admitted 191. The remaining 38 exposed 25 meta-relations, six Standoff font sizes, two lexemes and one each of consolation, dataPoint, domain, lemma and TEI unit.
- In the combined inventory, 86 first refusals concern meta-relations, 82 concern Standoff font size and 2,504 concern unrecognised formats. Earlier nested Documents count toward the historical occurrence totals. Their existing format refusal still protects the original bytes. [Complete per-path decisions](evidence/combined/admission.jsonl.gz)

## What a reader and author can do

| Guarantee | TEI date | Historical Trait reference |
|---|---|---|
| Faithfully carried | Retains the Property ID, covered words and native Segment, original metadata, and distinction between a missing value, null and an empty string. The separate Time reference over “19th May” keeps its own identity. | Retains the identified attribution, namespace, original target spelling, metadata and extent. A missing catalogue leaves a valid reference usable. A malformed target refuses admission. |
| Interpreted | Recognises written year, month and day precision for a single supported `when`. Unknown qualifications, clock expressions and unusual lexical values survive with a diagnostic. Calendar, season and uncertainty rules remain unspecified by the surveyed attributes. | All 983 distinct referenced GUIDs identify historical Trait Claims. Resolution checks both the original ID and target family. An unavailable provider, an unresolved ID and an invalid reference produce distinct outcomes. |
| Presented | Registered ink marks the passage. Alt+Enter at the caret or Alt+click on it shows lexical precision or the retained qualification. The date pigment is a current edition choice. | Registered ink marks the passage. The same gestures inspect the attributed Claim, with its ID and catalogue label when available. Each mounted occurrence owns its reading. |
| Authorable | Editors can change the annotated passage, Undo and Redo, and manually save its anchored date. Dedicated creation and editing of date metadata in the Desktop remain unqualified. | The public writer can create and retarget a typed Trait Property, Undo and Redo, save and reopen without a catalogue. The Desktop provides passage editing and inspection. Graph authoring and a dedicated Trait picker remain outside this delivery. |
| Integrated | A consuming edition or SDK client can read the versioned Property through the public media reader. | An edition or independent client can supply an exact-ID reader. The bundled Desktop has an on-demand archive label reader. Full Claim participants and graph editing require a separate knowledge capability. |

The source audits found 739 date occurrences on 709 paths and 2,236 Trait occurrences on 610 paths. Six complete date specimens cover overlapping Time, partial dates, clock syntax and editorial irregularities. A complete Landucci footnote contains two separately identified attributions, “Milanese” and “cardinal”, alongside four Entity references. Independent comparisons read original inclusive scalar indices and compared the selected words, native half-open extents, identity, metadata and persisted values. The date reviewer reopened ten date Properties from the six originals. The Trait reviewer matched the source GUIDs to the archived Claim table and checked same-label counterexamples. [Date specimens and comparisons](dates.md) · [Trait specimen and comparisons](traits.md)

## Extension cost ledger

| Capability | Existing SDK reused | Extension changes | SDK changes | Core changes | Justification | Qualification |
|---|---|---|---|---|---|---|
| TEI date | Versioned Property registration, detached data, scalar anchors, manual persistence and registered drawing | Media converter, vocabulary, lexical reader and retained media/edition decoration | Extension package exports the reader. Foundation SDK unchanged. | None | A written date has its own identity and precision even when a Time reference covers the same words. | [Originals, cold reopen, boundary edits and three adverse controls](dates.md) |
| Trait reference | Header value validation, stable Properties and Segments, semantic writer, replay, persistence and drawing | Media vocabulary, typed validator and reader, conversion, occurrence-local decoration | Extension package exports typed interpretation. Foundation SDK unchanged. | None | The target identifies an attribution whose label may also name a different Claim, Entity or Concept. | [Independent graph join, malformed targets, authoring, Save and work probes](traits.md) |
| Explicit scholarly inspection and archival resolution | Edition text surface, local hit testing, extension reader injection and occurrence lifetime | Edition gestures and dialog, optional reader configuration, build-time projection of 1,136 archival Claim labels, static asset serving and Desktop composition. Flint passes edition services through. | Media exports the archive-reader factory. Optional edition reader interface. Foundation SDK unchanged. | None | The archive supplies labels on demand. Opening and typing need only local Document state. | [Two real Flint occurrences](evidence/inspection-browser.json) · [Failure and retirement review](inspection-review.md) |
| Explicit Application closure with unavailable memberships | Host approval and retirement, Flint's restoration inventory and dirty-content guard, existing Workspace publication | Flint explains which consequence needs consent. The Desktop title-bar control identifies explicit Application closure. | Optional second argument to the existing Application guard supplies close, shutdown or withdrawal intent. Existing one-argument providers remain valid. | Desktop host passes its existing operation reason at the guard call. No new lifecycle state. | Only explicit abandonment calls for a notice about forgetting unavailable members. Presentation release and suspension retain their own meanings. | [Five cold sessions, headless provider and byte comparisons](application-closure.md) |

## Preservation and independent review

The registered intentions and scenarios preceded translation. Independent reviewers compared real archived sources to the public native interpretation and persisted bytes. Their adverse controls detected invented date precision, lost punctuation, shifted extents and substitution of a same-label referent. Review also found a missing cold date diagnostic, entry into a second lookup after synchronous surface retirement, and a provider getter escaping error containment. Each has a reproducer and passing correction. The canonical registers retain earlier contrary evidence alongside the reviewed outcomes. Reviewers examined function contracts, the host and Flint ownership boundary, edition lifetime and the failure boundary for independently supplied data. [Revision](../../semantica/revisions/emergence-ic1.xml) · [Source anchors](../../semantica/locations.xml) · [Qualified evidence](../../semantica/evidence.xml) · [Inspector review](inspection-review.md)

| Obligation | Owning decision site | Discriminating witness |
|---|---|---|
| ScholarlyDateFidelity | [Public date reader](../../chrysalis-i/media/tei-date.mjs) and [admission](../../chrysalis-i/media/convert.mjs) | [Source-to-native comparison](evidence/date-fidelity.json) · [Adverse controls](evidence/date-defects.json) |
| TraitReferentIntegrity | [Typed resolver](../../chrysalis-i/media/trait-reference.mjs) and [provider registration](../../chrysalis-i/media/legacy-providers.mjs) | [Archived identities](evidence/trait-inventory.json) · [Cold replay](evidence/trait-fidelity.json) · [Wrong-target controls](evidence/trait-defects.json) |
| ScholarlyInspectionContinuity | [Occurrence-owned dialog](../../chrysalis-i/extensions/edition-scholarly-inspection.mjs) | [Earlier failures](evidence/inspection-lifetime-before.tap) · [Passing cases](evidence/inspection-lifetime-after.tap) · [Real browser retirement](evidence/trait-dialog-lifetime.json) |
| UnavailableMembershipNotice | [Flint guard](../../chrysalis-i/mutable/providers/flint-tabs.mts) and [Desktop host](../../chrysalis-i/desktop/host.mts) | [Cancel, discard, suspension, explicit Workspace publication and cold restoration](evidence/closure/desktop.json) |

Sixteen unrelated committed scalar insertions invoked the date reader zero times at both one and 64 date ranges. With one and 256 unrelated Trait marks, the same workload performed zero Trait validations, interpretations, catalogue lookups or storage stages. The explicit inspection control entered each relevant operation. In Chrome, two Flint windows shared one catalogue load on inspection, retained four Trait paths and made zero file or catalogue requests during typing. [Date work](evidence/date-work.json) · [Trait work](evidence/trait-work.json) · [Browser inspection](evidence/inspection-browser.json)

The paired Michelangelo Flint journey retained 259 ink paths, performed zero native Range reads on hover and recorded zero file requests or unrelated row mutations across 12 inputs on both revisions. Reduced-motion rendering suppressed animation. Independent pane widths, multiline ink, Cardex-to-LER updates and coordinated Undo/Redo passed. Mount through first ink measured 560 ms at baseline and 430 ms at submission. Median driver round-trip per input measured 2.16 and 1.41 ms respectively. These single headless sessions describe the measured runs. They cannot establish a latency trend. The native browser also checked IME commit, Undo, retained DOM identity and zero full text or mark reads in the reported workloads. [Baseline Flint](evidence/baseline/reading.json) · [Submission Flint](evidence/reading.json) · [Native editor](evidence/native-browser.json)

The package suite passed all 398 tests, including the independent inspection regressions. The sovereignty qualification passed all 94 targeted tests. Independent Desktop restart, route admission, edition and storage journeys completed. The five-session closure witness distinguishes a clean ordinary close from one that relinquishes unavailable memberships. Closing alone issued zero file requests in the measured intervals. Files remained byte-identical, and only an authorised Workspace publication changed the next acknowledged arrangement. [Package suite](evidence/suite.tap) · [Sovereignty suite](evidence/architecture.tap) · [Independent Desktop](evidence/independent-desktop-result.json) · [Routes](evidence/route-browser.json) · [Storage](evidence/storage.json) · [Closure review](application-closure.md)

## Next architectural decision

The existing run renderer cannot express a per-Property relative text size that participates in native shaping. The I-C2 reconnaissance found 266 Standoff size marks. In 186 sources, the range and Block descriptors even share an ID. Applying both could compound a historical setting. The admission case identifies the existing owner of native runs, the minimum proposed public surface, the unresolved historical precedence and the qualification needed for reflow, caret, selection, IME and separate mounted occurrences. I-C2 construction and subsequent capability work await architectural review. [Typography admission case](typography.md)

## Reproduction

From the repository root, verify the semantic registers and the three committed census stages with the commands below. The individual reviews link their before/after runs, original specimens and focused reproduction drivers.

```sh
python3 -B metamorphosis/semantica/validate_pilot.py
python3 -B metamorphosis/chrysalis-i/qualification/emergence-ic1/compare-census.py
cd metamorphosis/chrysalis-i
npm run check
npm test
sh qualification/sovereignty/qualify.sh /tmp/emergence-ic1-review
```

## Glossary

- [Property](../../ontology/glossary.md#term-property) — an identified authored annotation. Its header owns the payload and metadata.
- [Segment](../../ontology/glossary.md#term-segment) — a Property's identified extent within one Block, measured here in half-open Unicode scalar gaps.
- [Trait](../../ontology/glossary.md#concept-trait) — a Claim attributing a characteristic to a subject. A historical text reference carries the Claim's identifier.
- [Occurrence](../../ontology/glossary.md#term-occurrence) — one mounted presentation with its own selection, geometry and lifetime.
