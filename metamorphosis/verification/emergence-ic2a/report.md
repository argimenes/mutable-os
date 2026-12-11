# Emergence I-C2A architectural review

**Review candidate on `semantica-prototypes`.** The qualified executable is `c5b88d71c5ccd1b85d99251f63ea6abf19a481d7`. The architect accepted its I-C1 baseline, `d17df00fd1396256e074f2862799cff2e4a14f4c`, within the scope of the recorded qualification. The independent reviewer recommends I-C2A for acceptance. The decision belongs to the architect. [Decision register](../../decisions/register.md) · [Roadmap](../../specifications/chrysalis-i/roadmap.md) · [Signed independent review](independent-review.md)

**Seventy more historical paths opened for editing.** The digest-checked census rose from 1,908 to 1,978 admissions across 5,141 paths, with zero losses. On the Landucci entry for 8 February 1507, Flint presented the same authored words, “in Bolognia.”, at 15.2 CSS pixels in the Venetian reading and 13.6 in the contemporary reading. Enlarging one reading to 125% preserved the other reading, the native Text identity, the clean tab and the acknowledged file bytes. [Census transitions](evidence/admission-comparison.json) · [Two-window browser result](evidence/two-flint-readings.json)

![Two live Flint windows showing the same Landucci entry in Venetian and contemporary typography](evidence/two-flint-readings.png)

## Who owns the rendered size

| Decision | Owner and consequence |
|---|---|
| What was authored | The Document writer owns the header value, metadata, rank and identified Segment. Its public scalar ranges, history and Save contract carry typography through edits and reconstruction. |
| What the value means visually | A registered provider supplies a constant native declaration or resolves an immutable header. The boundary admits bold, italic, superscript and a finite positive relative scale. Undefined supplies no native contribution. A provider cannot address private runs through this contract. |
| Which size a run uses | The projection selects the greatest authored Property rank among covering sizes. At equal rank, the larger scale wins. This explicit tie rule works across live and saved identity domains. Bold and italic combine independently. Superscript applies its established 0.78 multiplier once after size selection. For example, 2em with superscript gives 1.56em. |
| When evaluation occurs | Mount, admission and an identified header change can require resolution. An immutable header shares its captured interpretation within that registration. An occurrence retains reverse membership and the effective declaration. Local text splices maintain coverage. Withdrawal removes only the contributing binding and reveals surviving declarations. |
| Which physical work follows | A native run implies potential text-metric effects and consumes no measured fragments. A drawn provider requests raw boxes or stroke lanes and declares paint or compositing. Lane allocation separately owns any change in reserved line space. Block effects retain their registered style, geometry and overlay invalidations. No renderer and a resolver returning no contribution have no visual effect. |
| Who can measure | A changed metric fences the affected Text occurrence, including later wrapped lines. The existing Frame Coordinator reconciles native writes, measures outstanding geometry demand and then paints. A valid paint-only update reuses measured boxes. Downstream Blocks move in native flow with their own local overlays. Theme switches invalidate the mounted Text occurrences belonging to that reading. Width and participating font-load changes use the established geometry authority. |

The equal-rank rule is a new presentation policy. The historical corpus contains one Standoff size per surveyed path and cannot adjudicate competing sizes. A raw header replacement that resolves to the same style adds zero native layout reads in the qualified scenario. A covered declaration may still need updating while a higher rank masks it, because its value must be current when the winner retires. [Renderer contract](../../chrysalis-i/html/standoff-rendering.ts) · [Run composition](../../chrysalis-i/html/text-projection.ts) · [Binding and damage](../../chrysalis-i/html/segment-presentation.ts) · [Semantica revision](../../semantica/revisions/emergence-ic2a.xml)

## Default typography, authored declarations and personal scale

The host stylesheet supplies the system fallback. A publisher can lend an in-memory preference reader and Cabinet, Workspace and Application theme defaults. From least to most specific, the named fallback is personal, Cabinet, Workspace, then Application. An explicit selection on one mounted reading supersedes that fallback. The named theme supplies inherited typography, paper, ink and annotation tokens. Existing Document and Block scopes express authored intentions through their registered Block Property cascade. A directly authored Block declaration or its resolved intrinsic heading size wins over theme defaults. The range-local size uses that inherited native size. [Occurrence policy](../../chrysalis-i/extensions/reading-typography.mts) · [Existing Block precedence](../../chrysalis-i/html/block-presentation.ts)

Personal magnification applies to the entire passage and its local SVG after the authored proportions are resolved. This also scales explicit pixel sizes. A preference source is read on mount and has no writer, participant identifier or storage dependency. The current Flint commands select Venetian or contemporary typography, enlarge a passage, or restore the contextual theme at 100%. The default Desktop appearance continues until a policy is selected. [Flint commands](../../chrysalis-i/mutable/providers/flint.mts) · [Scholarly edition mount](../../chrysalis-i/extensions/edition.mts)

Venetian supplies warm paper, local Palatino-family fallbacks, rubricated headings and semantic ink colours. Contemporary uses the local system sans family. Both declare role-based footnote and note proportions for participating semantic presenters. The corpus witness qualifies the authored size range. It does not infer a footnote or editorial role from a size or colour. Neither package fetches a font. [Venetian provider](../../chrysalis-i/extensions/typography/venetian.mts) · [Contemporary provider](../../chrysalis-i/extensions/typography/contemporary.mts)

## Presentation asset contracts

A drawing provider declares its stylesheet on the HTML view registry. Live and retrieved roots acquire the same versioned asset through their rendering environment. Browser Document ownership allows independent registries to share one installed style element. The environment constrains drawing rules to the local SVG drawing subtree using native CSS scopes. Typography scopes have separate boundaries so a nested drawing registration can still inherit the parent's reading policy. Equal asset IDs must agree on scope and content. Lexical ID order resolves stylesheet source-order ties. Native selector specificity, inline authored styles and the regular CSS cascade still apply. Providers own the names of their rules and tokens. These are cooperation contracts for trusted extensions. [Installation and release](../../chrysalis-i/html/presentation-styles.ts) · [Independent CSS oracle](evidence/stylesheet-oracle.json)

Static registry declarations apply to later mounts. Each mount releases its leases. In a 256-consumer run there was one stylesheet insertion, zero head mutations during the first 255 retirements and one final removal. Compound theme selection acquires both required leases before publishing its choice. Conflicting contents roll back the provisional acquisition. Native scope and the existing editable DOM avoid a shadow boundary around the passage. [Fan-out counts](evidence/asset-fanout.json) · [Earlier conflict](evidence/stylesheet-conflict-before.log) · [Corrected Chrome outcomes](evidence/stylesheet-oracle.json)

## Historical fidelity and scholarly interpretation

The original exporter selected whole-line Standoff records, copied their IDs and payloads into Block descriptors, and retained the original ranges. All 186 same-ID pairs and 63 of the 72 different-ID pairs could be joined to an initial same-ID export by Block identity, text, extent and payload. Nine paired nested DTO paths lack verified lineage. The converter keeps both carriers as distinct native records in their respective ownership domains. The Standoff range controls presentation. The passive Block Property preserves its source row and the range link. The range retains source type, ID, value presence, lexical value, original inclusive extent and a separately identified native Segment. New text outside that Segment remains outside the size instruction. [Exporter and independent source audit](independent-review.md) · [Historical carrier records](evidence/historical-size.json)

A same-ID whole-line pair must agree on payload and metadata. A distinct-ID, matching line followed by a carriage return receives an explicit possible-mirror disposition. Other ambiguous pair shapes or multiple candidate Block carriers retain their protection. A null retains its exact range and produces an advisory on native reopen. The 260 original 0.8em payloads, four 2em payloads and two nulls agree with the registered size reader. Some source Documents containing a supported payload still have unqualified structures. [Source payload check](evidence/source-sizes.json) · [Admission and adverse cases](../../chrysalis-i/test/relative-typography.test.mjs)

Of the 82 paths previously refused first on Standoff size, 70 became editable and 12 reached another refusal. Four reached meta-relation references, three grief, and one each salute, belief, highlight, named agent and subject. The complete pass leaves 3,163 protected paths. [Per-path verdicts](evidence/admission.jsonl.gz) · [Changed reasons](evidence/admission-comparison.json)

The scholarly extension registers versioned date readers. At authorship, the explicit annotation binding, Document default, Cabinet default and system lexical reader have decreasing precedence. The selected ID is stored in annotation metadata. An unbound historical assertion retains I-C1's lexical reading. Cabinet relocation, theme selection and a missing reader cannot replace a durable binding. Two independently bound files with identical lexical dates were moved into a third Cabinet with a different creation default and cold-opened. Withdrawing the selected provider reported unavailability and preserved the payload. There is no calendar conversion claim. [Date catalogue](../../chrysalis-i/media/tei-date.mjs) · [Cross-Cabinet witness](evidence/independent-focused.tap)

Flint registers the semantic command `edition.inspect` and binds Alt+Enter through the Desktop command router. A focused passage can consume the gesture first. Native composition retains the keystroke. A named button and Alt+click share the occurrence's inspection operation. No keyboard capture listener remains in the edition. A throwing or retiring provider cannot write a late date result. [Arbitration result](evidence/inspection-arbitration.json) · [Lifecycle tests](evidence/resolver-lifetime-after.tap)

## Extension cost ledger

| Delivered capability | Contracts reused and extension work | Public or foundational change | Independent qualification |
|---|---|---|---|
| Value-dependent relative typography | Versioned Standoff registrations, immutable headers, scalar Segments and native runs. The scholarly provider interprets historical units. | HTML renderer gains a validated resolver and relative scale. The run projection owns deterministic composition. The occurrence compares metric consequences and reuses the original frame authority. | Independent size provider, old static styles, reversed installation order, browser-shaped bidi paragraph, downstream caret and font completion. [Native oracle](evidence/native-style-oracle.json) |
| Historical recovery | Portable converter, annotation and Block registrations, fidelity notes, manual Save. The exporter relationship stays in scholarly media. | One range meaning and one passive historical Block meaning in the extension. Existing Document, history and file schemas suffice. | Historical exporter, all-path census, originals, protected adverse pairs and cold reopening. [Independent review](independent-review.md) |
| Scoped stylesheet ownership | Root lifetimes, existing environment and native CSS scopes. Scholarly ink and each typography package own their rules. | HTML registry offers static drawing asset registration. The rendering environment owns installation, eligibility and shared release. | Independent live and saved consumers, mismatched scope getters, asset content conflicts and 256 mounts. [Stylesheet oracle](evidence/stylesheet-oracle.json) |
| Reading policy and two themes | Flint commands, edition mounts and occurrence invalidation. The edition owns its theme catalogue and replaceable preference source. | Edition selection and scale handles. No new Document writer or persistent Profile service. | Two Flint Windows, different widths, offline font stacks, selection, platform IME and file comparison. [Two readings](evidence/two-flint-readings.json) |
| Date conventions and inspection | Authored metadata, registered scholarly extension, optional readers, existing input gateway and Application command scope. | Extension-local catalogue, binding helper and named Flint operation. No foundational command or calendrical service. | Conflicting Cabinet defaults, unavailable provider, scoped gesture delegation and keyboard activation. [Date and input checks](evidence/independent-focused.tap) · [Browser input](evidence/inspection-arbitration.json) |

## Qualification and outstanding decisions

Three failures were recorded against I-C1 before implementation. Its renderer rejected the resolver, overlapping superscript produced 0.78em where the new composition requires 1.56em, and a paired Landucci entry was protected. The independent reviewer later reproduced stale text after a resolver committed during mount, a date-reader result escaping its failure boundary, partial stylesheet installation and repeated reads of provider-owned fields. The corrected implementation passed the retained adverse controls. The review traces a randomly selected source contract, release paths and measured work. [Baseline TAP](evidence/baseline.tap) · [Review findings and corrections](independent-review.md)

| Workload | I-C1 | I-C2A |
|---|---:|---:|
| Michelangelo Flint inputs | 12 | 12 |
| File requests and unrelated Explorer row mutations while typing | 0 / 0 | 0 / 0 |
| Retained ink paths / native Range reads on hover | 259 / 0 | 259 / 0 |
| Pane widths in CSS pixels | 842, 554 | 842, 554 |
| Mount through first ink | 621 ms | 510 ms |
| Median input driver round trip | 1.13 ms | 1.55 ms |

The observed timings describe two headless Chrome sessions on this machine. They do not establish a user-visible latency trend. The work counters distinguish the architectural changes. With one and 64 size Properties, twelve committed characters caused zero unrelated resolutions. Equivalent size and paint-only changes caused zero additional layout reads. A real offline font load changed a downstream reference width from 57.30 px to 72 px, with matching recovered ink and caret coordinates. Reduced motion suppressed the reveal animation. The native workload recorded zero full-text and mark-list reads during the measured edits. [Before](evidence/flint-before.json) · [After](evidence/flint-after.json) · [Geometry and work](evidence/native-style-oracle.json) · [Native editing](evidence/native-browser.json)

The package passed 404 tests. The sovereignty gate passed 94 scoped tests and the independent browser, storage and Desktop journeys. The production witness committed platform IME text inside the recovered size, checked peer visibility and Undo, then used manual Save and a fresh Cabinet host. Browser qualification covers Chromium 158.0.8127.108. Other engines and installed fonts can produce different line breaks. [Package suite](evidence/suite.tap) · [Sovereignty suite](evidence/architecture.tap) · [Independent Desktop](evidence/independent-desktop-result.json) · [Two-window witness](evidence/two-flint-readings.json)

**I-C2B proposal.** Start with independent selectors for UI and reading typography. Move a small set of existing paper, ink, semantic annotation and focus tokens into explicit, scoped families. Validate two independent Applications consuming the same token and one extension using a different local fallback. Optional material styles can then provide static treatments with a simpler alternative. The acceptance witness should compare authored styles and keyboard focus across independent selections, measure selection changes and check idle rendering and reduced motion.

**Identification I proposal.** A local settings owner can associate named Profiles with declared Actor IDs and supply the edition's existing preference reader. Profile switching should update only participating presentation contexts. A Session records the interval of participation. Applications retain their independent instance identity. An operational grant is a revocable capability with its own lifetime. Authentication would verify an identity claim. A local Actor declaration provides attribution without that verification. Contributions belong to their originating Actor, including AI or automated contributors. A later human approval is a distinct event. Qualify a switch with two Profiles, an existing contribution and a live Application grant before considering provenance construction in Identification II. [Registered distinctions](../../semantica/entities.xml) · [Roadmap](../../specifications/chrysalis-i/roadmap.md)

## Reproduction

Run the structural validator from the repository root. In `metamorphosis/chrysalis-i`, run `npm run check`, `npm test`, `npm run test:browser` and `sh qualification/sovereignty/qualify.sh /tmp/ic2a-gate`. After `npm run build:mutable`, the following drivers use the candidate's normal runtime and disposable Cabinets.

```sh
node --experimental-strip-types qualification/emergence-ic2a/flint-typography.mjs
node --experimental-strip-types qualification/emergence-ic2a/native-style-oracle.mjs
node --experimental-strip-types qualification/emergence-ic2a/stylesheet-oracle.mjs
node --experimental-strip-types qualification/emergence-ic2a/inspection-arbitration.mjs
node --experimental-strip-types --test qualification/emergence-ic2a/resolver-lifetime.mjs
node --experimental-strip-types qualification/emergence-ic2a/asset-fanout.mjs
node --experimental-strip-types qualification/emergence-ic2a/source-sizes.mjs
python3 -B qualification/emergence-ic2a/historical-size-oracle.py
node --experimental-strip-types qualification/emergence-ia/probe-corpus.mjs ../verification/emergence-ic2a/evidence
python3 -B qualification/emergence-ic2a/compare-admission.py
```

The historical lineage audit reads the adjacent `codex-data` checkout, including its archived Git objects. The whole-inventory census verifies the source digest at every path, including inventoried paths outside the repository. Chrome and the repository's installed package dependencies are required for browser reproduction.

## Glossary

- [Occurrence](../../ontology/glossary.md#term-occurrence) — one mounted reading with its own native projection, input and geometry.
- [Presentation effect](../../ontology/glossary.md#term-presentation-effect) — a contribution's possible effects on rendering, including text metrics.
- [Geometry dependency](../../ontology/glossary.md#term-geometry-dependency) — a consumer's need for valid measured input.
- [Property](../../ontology/glossary.md#term-property) — the authored instruction with its own identity and metadata.
- [Segment](../../ontology/glossary.md#term-segment) — an identified extent, expressed here as half-open scalar gaps in the source Block.
