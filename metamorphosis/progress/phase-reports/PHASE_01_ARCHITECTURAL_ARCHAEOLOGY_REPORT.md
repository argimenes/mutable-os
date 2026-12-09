# Phase I · Architectural Archaeology and Atlas Foundation

**Project Metamorphosis · 6 December 2026 · Submitted for architectural review**  
Mutable baseline `083d72d17a093c6d55eadc866f629d03f70e6ca7`

**Subsequent review.** The human architect approved Phase I subject to refinements in the [Phase II directive](../../constitution/phase-ii-directive.md). The questions and proposed next step below are the historical submission. [Current decisions](../../decisions/register.md) · [Phase II report](PHASE_02_IDENTITY_OWNERSHIP_AND_ONTOLOGY_REPORT.md)

## Executive summary

Mutable already demonstrates its central architectural idea in a working authoring scenario. An author can edit a Document in Scroll with Flint closed, open the same material in Flint, and save the Document and the Space arrangement independently. The Document supplies text and meaning, the Space supplies placement, and each mounted occurrence supplies its own selection and geometry. Those lifetimes give the reconstruction a concrete starting point. [Application lifecycle qualification](../../../MUTABLE_APPLICATION_INDEPENDENCE_AND_LIFECYCLE_REPORT.md) · [Desktop map](../../atlas/macroarchitecture/desktop.md)

The standoff editor supplies a second test of that principle. A native file can preserve text and annotation ranges compactly, a mounted editor can use stable character Cells, and two views can address the same character through different SPANs. The historical design explains the value of precise addressability. Later qualifications show where memory, endpoint maintenance and rendering costs move when the representation changes. [Text map](../../atlas/microarchitecture/text.md) · [Historical lessons](../../archaeology/historical-lessons.md)

**First review decision requested:** identify the objects whose identity must survive opening another view, moving material, copying it, saving and reopening it. In particular, distinguish a durable annotation or reference target from a character identity needed only during editing. That answer constrains text storage, host restoration and interchange without choosing an implementation technology. [Decision register](../open-questions.md)

## Concise reading order

1. Start with the two [ecosystem maps](../../atlas/ecosystem/context.md) and the [Document–knowledge relationship map](../../atlas/macroarchitecture/objects.md).
2. Follow an author across the [desktop and host boundary](../../atlas/macroarchitecture/desktop.md) and into the [input routing sequences](../../atlas/macroarchitecture/input.md).
3. Read the [coordinate specimen](../../atlas/microarchitecture/text.md), the [replacement table and Ghost case](../../atlas/microarchitecture/mutation.md), then the [geometry map](../../atlas/microarchitecture/rendering.md).
4. Review the [coverage matrix](../specification-matrix.md), [open decisions](../open-questions.md) and [sequenced investigation programme](../investigation-programme.md). Use the [source anchors](../../archaeology/reference-anchors/INDEX.md) to challenge a particular claim.

## Major discoveries and transition judgements

| AS-IS finding | Preserve | Reconsider or investigate |
|---|---|---|
| A desktop icon can invoke an application command, a context chooser or a placeholder. Open, Switch, detach and restore have different lifetime effects. | Independent launch, reversible handoff, explicit focus ownership, modal guards and separate Save destinations. | Require evidence of a host contract before calling a feature an application. Review per-app relaunch and multi-window policy. [Application inventory](../../archaeology/feature-inventory.md) |
| Native capture listeners, mount-specific interceptors and self-managed SDKs coexist. CodeMirror can accept an explicit Save binding while Quill's SVG surface rejects IME and directs the author to native editing. | One owner for each input, direction-aware selection, explicit delegation and cancellation on stale mounts. | The gateway already knows about several domain features. Specify decline, native fallback and accepted failure before consolidating listeners. [Input traces](../../atlas/macroarchitecture/input.md) |
| A code point, grapheme, UTF-16 offset and a screen Cell can each be described as a “character”. Thesis converts native inclusive Cells to half-open UTF-16 SQL ranges. | Name units and intervals at boundaries. Exercise actual round-trips. | Determine which APIs need which coordinates and where character identity must persist. [Coordinate specimen](../../atlas/microarchitecture/text.md) |
| Replacing all covered text can remove an ordinary annotation, retain a durable passage over the replacement, or keep a Ghost point at the cut. Unwrite deliberately preserves clipped properties and source provenance. | Keep these cases observable across Undo, capture, clone and remount. | Review property-specific semantics before proposing a single endpoint algorithm. [Mutation map](../../atlas/microarchitecture/mutation.md) |
| Historical Speedy compared retained geometry. Current renderers also reuse range fragments and unchanged SVG shapes, yet five visible related Portals measurably increased layout work. | Occurrence-local validity, retained character DOM, and explicit measures of unrelated work. | Scope measurement to reflow dependencies. Document any whole-paragraph pass and its cost. [Measured evidence](../../archaeology/historical-lessons.md) |
| Document-derived mentions, authored Entities and Claims, and spatial links have different authorities. A collection member can disappear while its source remains. | Explicit logical/occurrence targets, role-bearing graph records, provenance and scoped failure outcomes. | Test proposed shared operations against a Spread, a Ghost and a reference collection. Clarify Dossier ownership with a real use case. [Material Grammar](../../specifications/material-grammar.md) |

## Workspace and principal deliverables

| Location | Deliverables |
|---|---|
| Root and constitution | [Workspace home](../../README.md), [local working conventions](../../AGENTS.md), [verbatim mandate](../../constitution/foundational-directive.md), [principles](../../constitution/principles.md), [engineering requirements](../../constitution/engineering-requirements.md) |
| atlas | [Map index](../../atlas/INDEX.md) covers the nine requested topics. [Modelling conventions](../../atlas/modelling.md) define dimensions, magnification, perspectives, IDs, notation and revision policy. |
| ontology | [Provisional glossary](../../ontology/glossary.md) and [24 initial passports](../../ontology/entity-catalogue.md). The [object map](../../atlas/macroarchitecture/objects.md) documents relationships. |
| archaeology | [Archaeology index](../../archaeology/INDEX.md), [source inventory](../../archaeology/source-inventory.md), [feature inventory](../../archaeology/feature-inventory.md), [historical findings](../../archaeology/historical-lessons.md), [36 revision-pinned source anchors](../../archaeology/reference-anchors/INDEX.md) |
| specifications and verification | [Domain entry points](../../specifications/INDEX.md), [shared infrastructure boundaries](../../specifications/shared-infrastructure.md), [material comparisons](../../specifications/material-grammar.md), [verification witnesses and experiment proposals](../../verification/evidence-plan.md) |
| progress | [Maturity matrix](../specification-matrix.md), [architectural questions](../open-questions.md), [investigation sequence](../investigation-programme.md) and this report |

The workspace groups diagrams with their evidence and passports by stable ID. The specifications index points into these maps where a separate domain document would duplicate an initial contract. Experiments and decisions remain in the verification plan and question register until they generate independent records.

The documentary checks covered all 29 Markdown files. The mandate matches the attachment byte for byte, the relative links and named fragments resolve, and all ten Mermaid diagrams render with the repository's installed Mermaid distribution in Chromium. The coverage matrix is a Markdown table so readers can compare domains and dimensions directly.

## Evidence limits and proposed next phase

Phase I was a source and history investigation. The timing figures come from earlier recorded runs on named workloads. No product tests or performance experiments ran in this phase. Atlas diagrams describe scoped paths. Feature flags, historical compatibility paths, incomplete platform qualification and differing application maturity prevent treating these diagrams as exhaustive runtime traces. Accessibility, deployment, permission boundaries, real OS composition, cross-vault failure and large multi-view workloads need further investigation. The named future applications have differing evidence, ranging from a placeholder to a design mention. [Evidence and future tests](../../verification/evidence-plan.md) · [Feature inventory](../../archaeology/feature-inventory.md)

For the next phase, review a single annotated Document opened in two hosts, referenced in a Space, copied and reopened. Decide which IDs change, who owns each edit, which offsets travel and what happens when the source is unavailable. Record exceptions before attempting broader domain specifications. Phase I closes at this review point. [Proposed programme](../investigation-programme.md)

## Glossary

- [Ghost](../../ontology/glossary.md#concept-ghost) — Retired text or material with source provenance and optional anchors.
- [Character / Cell / SPAN](../../ontology/glossary.md#concept-character) — A character in authored text, its working Cell identity, or its mounted DOM representation, according to the layer.
- [UTF-16 code unit](../../ontology/glossary.md#term-utf16-unit) — The 16-bit unit used by JavaScript strings and DOM text offsets.
- [Vault / Cavern / Space](../../ontology/glossary.md#concept-vault) — A Vault establishes storage and knowledge scope. Cavern startup selects a folder and session. A Scroll Space is an authored arrangement with its own binding and history.
- [Mutable](../../ontology/glossary.md#term-mutable) — The authoring environment and SDK investigated by Project Metamorphosis.
- [Document](../../ontology/glossary.md#concept-document) — Identifiable authored content with a live revision, bindings and views.
- [IME composition](../../ontology/glossary.md#term-ime) — During input method editor composition, the browser or platform maintains a provisional sequence while the user chooses the intended text.
- [Model status](../../ontology/glossary.md#term-model-status) — AS-IS identifies traced behaviour at a stated baseline, TO-BE describes a proposed design, and TRANSITION relates an existing mechanism to the outcome under review.
