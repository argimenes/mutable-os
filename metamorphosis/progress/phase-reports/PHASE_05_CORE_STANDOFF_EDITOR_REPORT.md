---
id: PHASE-05-CORE-STANDOFF-EDITOR
model: TRANSITION
status: submitted-for-human-review
baseline: 95334c710313e41ccee6e4f91810ba9bca2fcc73
design_intentions: [DIR-021]
decisions: [ADR-001, ADR-002, ADR-003, ADR-005, ADR-008, ADR-009, ADR-010]
questions: [Q45, Q46, Q47]
relationships:
  - {from: BLOCK, role: supplies-revision-to, to: MATERIAL, cardinality: "0..*"}
  - {from: MATERIAL, role: owns-resident-sequence-of, to: CELL, cardinality: "0..*"}
  - {from: OCC, role: owns-geometry-of, to: GEOM, cardinality: "0..1"}
  - {from: PROP, role: binds-covered-endpoints-in, to: MATERIAL, cardinality: "0..*"}
verification: [ET01, ET02, ET03, ET04, ET05, ET06, ET07, ET08, ET09, ET10, EW01, EW02, EW03, EW04, EW05, EW06, EW07, EW08, EW09, EW10]
---
# Phase V · Core text, Cell and standoff mechanics

**Submitted for human architectural review.** The human architect approved the supplementary Folio investigation and authorised this documentary phase. Its central finding is visible in a single insertion. Type X between b and c in a marked passage. The original b and c Cells can still delimit it. The covered text has changed, its underline may wrap onto a new line, and its identification as a name may need review. Each consequence has a different owner and cost. [Character-level trace](../../atlas/microarchitecture/core-mutation-traces.md#et01) · [Authority and directive](../../constitution/phase-v-directive.md)

## What to preserve and what to change

| Finding | Consequence for reconstruction |
|---|---|
| Historical Speedy tied an ordered chain of character SPANs to direct endpoints, the native caret and previous/current geometry. Deletion nevertheless filtered the property collection and geometry refresh could sweep the mounted editor. | Preserve direct neighbour and endpoint access, overlapping annotations and reusable measurements. Use local inverse membership, actual coverage dependencies and occurrence-local layout generations. [Comparative archaeology](../../archaeology/core-editor-lineage.md) |
| The later imperative editor creates Cells by code point but records the Undo removal length using UTF-16. The compact path corrects important coordinate distinctions, can skip disjoint annotations and can still move a suffix or enumerate surviving properties. | Declare coordinate units at every interface and measure actual work. Keep editable character identity resident. New storage and public interval choices remain proposed. [Cell and coordinate specifications](../../specifications/core-editor.md) |
| The native renderer, CodeMirror and Quill support different character addresses and selections. Current tests include a shared resident identity across native mounts and stale composition rejection in a specialist mount. | Share the Block revision, accepted edits and proof. Keep carets, preedit, Cells when required, DOM/SVG and geometry local. A read-only projection may use no Cells. [Occurrence and specialist contracts](../../specifications/core-editor-occurrences.md) |
| Existing span and Ghost operations already distinguish an ordinary deletion from reviewed correction or explicit preservation. Folio retains source evidence independently of the editable counterpart. | New work concerns explicit type policies, grouping across Blocks, and independent structural, textual and semantic validity. A preserved historical excerpt does not confer a current semantic endorsement. [Deletion trace](../../atlas/microarchitecture/core-mutation-traces.md#et03) · [Source correction](../../atlas/microarchitecture/core-mutation-traces.md#et09) |

## Review the operation semantics

The proposed baseline specifies all **19 operations** with admission, algorithm, affected and untouched state, postconditions, selection, geometry, semantics, notifications, history, failures, cost and a verification case. Ordinary insertion, deletion, directional deletion, replacement and plain paste share a splice rule. Structured paste, split, merge, text move and Block move specify identity and ownership effects separately. Property creation, removal, bound and attribute changes, point creation and restoration distinguish authored records from temporary presentation. These are reviewable specifications; the current implementation does not claim every proposed behaviour. [Operation contracts and three mapping algorithms](../../specifications/core-editor-operations.md)

| Review decision | Recommendation | What would discriminate |
|---|---|---|
| ADR-008 · coordinate convention | Scalar logical units, half-open ranges, tagged points, extended grapheme editing and explicit historical adapters. | Undo one astral character; edit decomposed and RTL text; convert UTF-16 PDF and code-point OCR offsets at the same cited version. [Q45](../open-questions.md#q45) |
| ADR-009 · scholarly span survival | Block-local segments, finite affinity/consumption policies, separately owned cross-Block grouping and three validity assessments. | Split a cited translation, consume an entire mention and detach a Ghost; compare current meaning, old proof and recovered identities. [Q46](../open-questions.md#q46) |
| ADR-010 · occurrence contract | Independent native or specialist representations, revision-qualified change/recovery and reusable local geometry. | Keep a backward selection while a peer types, cancel stale IME and rewrap the middle of an unchanged-endpoint range. [Q47](../open-questions.md#q47) |

## Deliverable map

| Directive deliverables | Review entry |
|---|---|
| 1–2, 22 · origins and comparative source witnesses | [Academic Codex configuration, three historical editor variants, mapped original, imperative Cell and current consumers](../../archaeology/core-editor-lineage.md) · [Source anchors A106–115](../../archaeology/reference-anchors/INDEX.md#a106) |
| 3–7, 23 · Cell, SPAN, coordinates, standoff, affinity and formal anatomy | [Six invariants, UML cardinalities, dependency diagram, Unicode specimens and edge table](../../specifications/core-editor.md) · [Entity passports](../../ontology/entity-catalogue.md#cell) |
| 8–10 · operations, algorithms and worked examples | [ED01–19](../../specifications/core-editor-operations.md) · [Ten mutation traces including visible Cell/SPAN anatomy](../../atlas/microarchitecture/core-mutation-traces.md) |
| 11–14, 18–19 · selection, input, IME, geometry, SVG, occurrences and specialist editing | [Handoffs, interaction state machine, peer delivery sequence, geometry spaces and invalidation table](../../specifications/core-editor-occurrences.md) |
| 15–17 · scholarly validity, Folio and Ghost | [Property-type policies](../../specifications/core-editor.md) · [Ghost restoration](../../specifications/core-editor-operations.md#ed19) · [OCR and linguistic examples](../../atlas/microarchitecture/core-mutation-traces.md#et09) |
| 20–21 · complexity and future workloads | [Work factors, historical measurements and EW01–10](../../verification/core-editor-workloads.md) |
| 24–26 · decisions, progress, metadata and changes | [Decision register](../../decisions/register.md#phase-v-authority) · [Maturity](../entity-coverage.md#phase-v) · [File changelog](../../CHANGELOG.md) |

## Verification and scope of evidence

Source observations use Mutable revision `95334c710313e41ccee6e4f91810ba9bca2fcc73`; academic paths identify the local archived sources and their RequireJS bindings. The mapped original was hash-compared across both trees. Nine existing Vitest suites were run against the unchanged editor: graphemes, resident Cells, cross-text editing, annotation commands, split performance, CodeMirror model and controller, clipboard, and compact production rendering. **106 tests passed**. This covers existing behaviour, including specific bounded-work assertions. The ten traces and ten workload families define future acceptance of the reconstruction. OS IME, assistive technology, interactive timing and the new scholarly policies need their own verification. [Source witnesses](../../archaeology/core-editor-lineage.md) · [Measured history and future workloads](../../verification/core-editor-workloads.md)

**Documentary validation.** All 92 Atlas Markdown documents were reachable from the index. All 2,974 local links resolved and all 97 Mermaid diagrams rendered. The Atlas catalogue parsed the new models, all 19 operation schemas and ten trace anchors were checked, and the changelog matched eight added and fifteen updated Markdown files. The archived Phase V directive is byte-identical to the supplied text.

**Handoff.** Phase VI owns full transaction ordering, history retention, cross-owner acceptance and recovery beyond local revision checks. Phase VII owns composition and advanced Ghost presentation. Phase VIII owns measured geometry strategy, advanced rendering and level of detail. Phase IX owns durable encodings, indexing, retrieval and recovery. Phase V ends at this architectural review. [Investigation programme](../investigation-programme.md)

**Subsequent architectural clarification.** The default containment query scans the resident Text Block’s master Property collection against current boundary Cell indexes. Exact boundary lookup uses the Cell’s inverse arrays. The revised contract gives a suffix sweep for character indexes and encoding offsets, with examples where only one coordinate changes. [Containment contract](../../specifications/core-editor.md#containment) · [Review record](../../decisions/register.md#property-containment)

## Glossary

- [Ghost](../../ontology/glossary.md#concept-ghost) — Retired text or material with source provenance and optional anchors.
- [Character / Cell / SPAN](../../ontology/glossary.md#concept-character) — A character in authored text, its working Cell identity, or its mounted DOM representation, according to the layer.
- [Standoff](../../ontology/glossary.md#term-standoff) — Storing an annotation separately from its source text and tying it to a range or point.
- [Folio](../../ontology/glossary.md#term-folio) — A series of source-reading experiments.
- [UTF-16 code unit](../../ontology/glossary.md#term-utf16-unit) — The 16-bit unit used by JavaScript strings and DOM text offsets.
- [Endpoint affinity](../../ontology/glossary.md#term-affinity) — The side of a gap an endpoint follows when text is inserted exactly there.
- [IME composition](../../ontology/glossary.md#term-ime) — During input method editor composition, the browser or platform maintains a provisional sequence while the user chooses the intended text.
- [Model status](../../ontology/glossary.md#term-model-status) — AS-IS identifies traced behaviour at a stated baseline, TO-BE describes a proposed design, and TRANSITION relates an existing mechanism to the outcome under review.
