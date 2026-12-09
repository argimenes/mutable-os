---
id: FIRST-PARTY-CONSTRUCTION-EXERCISES
model: TO-BE
status: proposed-for-review
---
# Ten first-party construction exercises

These are counterfactual design exercises for Astra. The declarations are pseudocode. Names describe required behaviour and carry no SDK or wire-format commitment. Each exercise identifies the inherited contracts, the changes Astra would have to make, and the first observable failure that would disqualify the design. [Audit matrix](extension-first-audit.md) · [Requirements traces](../verification/requirements-readiness.md) · [Review](../progress/phase-reports/EXTENSION_FIRST_ARCHITECTURAL_REVIEW_REPORT.md)

<a id="e01"></a>
## E01 · Specialise an editable verse line

Preserve the authored verse type and source numbering while inheriting native text, standoff, caret, composition and local Undo.

```text
block verse-line@1 uses native-text@1; continuation = copy-approved-fields; join = refuse
```

| Construction question | Proposed answer |
|---|---|
| New capability or declaration | Qualified headless representation and structural-operation policy for this authored type. Keep the default text editor implementation. |
| Structures, interactions and mutation authority | DS01, DS03, DS04, DS07. The Block owner applies the same validated splice as prose. Enter may create a sibling only with a defined continuation policy for every affected authored field. A selected-range Enter must preflight before deleting anything. |
| Activation, persistence and absence | Bind representation at decode and editor at mount. Save the original typename and one inline authority. The maintained resident plain-text field and Cell references follow the ordinary text contract. Opening with the view absent must recover qualified inline text or report unsupported editing. |
| Change surface and preserved components | Change family qualification in headless codec/construction, operation gates and feature binding. Reuse Cell linking, geometry, history and ordinary editor implementation unchanged. An authored Block Mode suffices when a new identity is unnecessary. |
| Upgrade or incompatible replacement | Reopen an older numbered line with the new binding. Test both an understood attribute and an unknown one. Unsupported continuation must be refused even when local typing remains qualified. |
| Conformance case and open limit | Round-trip a numbered line with emoji, overlapping ranges and unknown metadata. Local typing survives disable/reopen. A join or split with unresolved lineage refuses without loss. Headless wire compatibility and safe structural continuation are open. |

[Negative compatibility case](../../src/block-tree/minimal-type-compatibility.test.ts) · [Earlier specialisation study](../../SEMANTIC_TEXTBLOCK_SPECIALISATION_QUALIFICATION.md) · [EF02](extension-first-audit.md#ef02) · [EF04](extension-first-audit.md#ef04) · [EF06](extension-first-audit.md#ef06) · [EF16](extension-first-audit.md#ef16)

<a id="e02"></a>
## E02 · Implement an SVG Text Block occurrence

Offer shaped SVG typography over the same addressable text. Inherit native mutation semantics through a new presentation adapter.

```text
view svg-text@1 accepts native-text@1; provides read, selection-map; edit requires input-map
```

| Construction question | Proposed answer |
|---|---|
| New capability or declaration | A mapping between logical positions and shaped SVG fragments, with declared selection and input fidelity. |
| Structures, interactions and mutation authority | DS02, DS03, DS10. Map glyph clusters to declared text units and affinities. A committed IME edit returns through the text owner, then peers reconcile logical positions. Local glyph hit tests do not mutate content. |
| Activation, persistence and absence | Mount allocates fragment geometry and an input sink. Release frees handles and cancels composition safely. Persist authored typography if selected by the author. Ordinary text, bounds and citations survive withdrawal of SVG. |
| Change surface and preserved components | Change the occurrence adapter, shaping and accessibility fallback. Reuse splice, portable native content, standoff types and manual Save. A second codec or second editable string would create competing authority. |
| Upgrade or incompatible replacement | Replace the shaper while keeping text revision fixed. Invalidate the mount geometry and remap selection by logical position before accepting input. |
| Conformance case and open limit | Compare ligatures, bidi, non-BMP text and a multiline annotation with a second native occurrence. Where exact caret mapping or accessible composition fails, offer the native editor and keep the same resource. Cross-script parity remains unverified. |

[Quill SVG input](../../src/features/quill/input.ts) · [Shaping and rendering](../../src/features/quill/svg-glyphs.ts) · [EF02](extension-first-audit.md#ef02) · [EF04](extension-first-audit.md#ef04) · [EF07](extension-first-audit.md#ef07) · [EF08](extension-first-audit.md#ef08) · [EF09](extension-first-audit.md#ef09) · [EF16](extension-first-audit.md#ef16)

<a id="e03"></a>
## E03 · Encode an uncertain expansion

A scholar marks an abbreviation, records an expansion, confidence and source, and allows a second scholar to disagree at the same range.

```text
standoff uncertain-expansion@1: range = source-segment; value = reading, actor, evidence; on-consumed = review
```

| Construction question | Proposed answer |
|---|---|
| New capability or declaration | The scholarly reading schema, consuming-range policy and optional inspector. Existing generic standoff admission can carry the instance. |
| Structures, interactions and mutation authority | DS01, DS03, DS07. Reuse scoped range and annotation admission. The new type supplies its value constraints and boundary policy. A selected range or keyboard-accessible inspector can author it. A separate Claim requires a separate attributable operation. |
| Activation, persistence and absence | Activate the editor on demand. Save the type, reading, attribution, proof and recoverable extent. On release keep the semantic annotation. Refuse a dependent destructive edit if an unavailable policy makes preservation ambiguous. |
| Change surface and preserved components | Add a Standoff definition, explicit validator and optional inspector. Keep Block Property registry, Cell sequence, search ranks and Claim store unchanged. |
| Upgrade or incompatible replacement | Preserve the original reading if a newer vocabulary introduces more specific confidence categories. Conversion is an explicit editorial act. |
| Conformance case and open limit | Create two competing expansions at identical bounds. Disable the inspector, edit beside the range, Undo, reopen and recover both. Decide whether fully consumed evidence should detach or retain a grouped historical anchor. |

[Nonvisual annotation pilot](../../src/rendering/minimal-type-extensibility.test.tsx) · [Annotation operations](../specifications/core-editor-operations.md) · [EF02](extension-first-audit.md#ef02) · [EF03](extension-first-audit.md#ef03) · [EF08](extension-first-audit.md#ef08) · [EF10](extension-first-audit.md#ef10) · [EF11](extension-first-audit.md#ef11) · [EF16](extension-first-audit.md#ef16)

<a id="e04"></a>
## E04 · Add a Block-level review disposition

Attach multiple attributed reviews to a Block, preserving each reviewer’s conclusion and order. Reuse ordered Block Property instances.

```text
block-property review@1: value = reviewer, decision, supporting-ref; multiplicity = many
```

| Construction question | Proposed answer |
|---|---|
| New capability or declaration | An attributed review vocabulary with repeatable ordered instances and an optional interpretation of their collective status. |
| Structures, interactions and mutation authority | DS03, DS04, DS07. Append or amend the identified review through its Block owner. A menu opens the inspector for that instance. A status badge can summarise according to an explicit policy. |
| Activation, persistence and absence | Load definitions without running a validator; activate an interpreter when requested. Save IDs, values, attributes and order. On withdrawal expose retained values or unknown-type status. Version changes require compatible validation or an explicit conversion. |
| Change surface and preserved components | Add the definition, review command and optional display. Leave standoff endpoint rebasing, the base Block class and existing alignment precedence untouched. |
| Upgrade or incompatible replacement | A later interpreter using a different scale preserves original decisions and labels the interpretation version. Older readers retain unfamiliar values. |
| Conformance case and open limit | Two reviewers give opposed decisions. Remove the display, reorder unrelated Properties, restore it and inspect both original records. A multicentre editorial approval workflow could require new authority beyond this local review field. |

[Block Property definitions](../../src/properties/block-property-definitions.ts) · [Repeated alignment qualification](../../MINIMAL_TYPE_EXTENSIBILITY_IMPLEMENTATION_REPORT.md) · [EF03](extension-first-audit.md#ef03) · [EF10](extension-first-audit.md#ef10) · [EF16](extension-first-audit.md#ef16)

<a id="e05"></a>
## E05 · Arm an annotation and enter a candidate picker

Extend one intended hyperlink while bold and italic remain independently armed. Open an Entity picker and return to the original selection.

```text
mode extend-link(target,edge); child choose-target(sourceBookmark); augment on accepted source insertion
```

| Construction question | Proposed answer |
|---|---|
| New capability or declaration | A local augmenter that identifies the exact link edge and a child chooser that can return to the same bookmark. |
| Structures, interactions and mutation authority | DS01, DS11. Reuse resident boundary references, the active mode frame and the ordinary accepted splice. The child owns query input. On confirmation recheck occurrence generation, range, target and permission. Apply text and applicable endpoint changes in one owner action. |
| Activation, persistence and absence | Bind on entry. Suspend the parent while the picker owns input; ignore late results after release. Save only accepted text/Properties. Withdrawal disarms the link. Provisional selection and IME input stay local. |
| Change surface and preserved components | Add the type-specific augmenter, child picker and binding, plus a scoped mode seam where missing. Preserve the global key handler, ordinary insert path and other editors. |
| Upgrade or incompatible replacement | Changing a binding cancels an in-flight invocation under its old owner. The next gesture resolves the new binding; previously authored links remain. |
| Conformance case and open limit | Escape the picker, revoke permission, replace the provider mid-query, and type in a second occurrence. Only the intended source may change. Test equivalent keyboard and accessible control paths. Rules for a stale but mappable composition remain provisional. |

[Scry provisional qualification](../../docs/development/scry/SCRY_PROVISIONAL_CELLS_QUALIFICATION.md) · [Interaction study](interaction-mutability.md) · [EF03](extension-first-audit.md#ef03) · [EF06](extension-first-audit.md#ef06) · [EF08](extension-first-audit.md#ef08) · [EF14](extension-first-audit.md#ef14) · [EF16](extension-first-audit.md#ef16)

<a id="e06"></a>
## E06 · Compose a Dossier instrument from MutaQL and a table

Count attributed Claims by cited source in a Dossier. Select a count to open exactly the contributing passages.

```text
instrument claims-by-source: question = Q@r; bind corpus from dossier; grain = claim-source; viewer = evidence-table
```

| Construction question | Proposed answer |
|---|---|
| New capability or declaration | A saved question and corpus binding. The example requires an explicit result grain and evidence contract if the selected evaluator cannot already supply them. |
| Structures, interactions and mutation authority | DS03, DS09, DS12. The curator owns question bindings, grouping and navigation. Evaluation reads disclosed Claim/source revisions. Selecting a row resolves proof. Capturing an answer is an explicit authored operation distinct from refreshing it. |
| Activation, persistence and absence | Activate evaluator on demand. Retain question, scope, parameters, grain, viewer choice, ordering and capture provenance. Without the engine show the binding or historical answer with its status. An unavailable source cannot count as zero. |
| Change surface and preserved components | Add a question and Dossier template. Reuse table, reference preview, revisioned result and read-only evaluator. Leave the Claim store, editor gateway and shell alone. |
| Upgrade or incompatible replacement | Change the evaluator’s grouping rules. Reject incompatible grain or label a new evaluation separately from a published capture. |
| Conformance case and open limit | Give two participants the same role, deny one source, change a Claim and refresh. Totals, grouping and drill-down must explain duplication and partial scope. Approval of aggregate disclosure and citable capture contents is open. |

[Academic viewer/query witnesses](knowledge/research-instruments.md) · [Atlas and instrument](dossier/atlas-witness.md) · [EF01](extension-first-audit.md#ef01) · [EF05](extension-first-audit.md#ef05) · [EF10](extension-first-audit.md#ef10) · [EF12](extension-first-audit.md#ef12) · [EF15](extension-first-audit.md#ef15) · [EF16](extension-first-audit.md#ef16)

<a id="e07"></a>
## E07 · Introduce a specialist collation viewer

Show divergent readings in aligned columns beside a manuscript region, using an existing correspondence result.

```text
viewer collation@1 accepts aligned-readings@1; requires ordered-witnesses, selectors; action = reveal-evidence
```

| Construction question | Proposed answer |
|---|---|
| New capability or declaration | A projection for aligned, ordered witness readings. Capabilities include navigation from each visible cell to its own source proof. |
| Structures, interactions and mutation authority | DS02, DS10, DS12. Reuse source resolution, per-occurrence geometry and result selection. The viewer reads results and requests navigation. An editorial correction returns as a separately admitted proposal to the transcription owner. |
| Activation, persistence and absence | Bind only to results with many-to-many selectors and named witnesses. Release images, mounts and callbacks. Persist an authored viewer preference or explicit juxtaposition under its owner. Without the viewer use labelled rows if the comparison can be preserved. |
| Change surface and preserved components | Add one compatible projection and its controls or an explicit adapter from an existing result. Leave the query planner, source acquisition and generic desktop unchanged. |
| Upgrade or incompatible replacement | Reject an older result missing witness and selector identities, or explicitly adapt it with retained provenance. An earlier capture stays readable. |
| Conformance case and open limit | Test one source line with two translations and a missing region. A generic viewer must not reduce that to one translation or imply identical coordinates. Ordering and vertical synchronisation precision remain viewer-specific. |

[Folio correspondence](../specifications/folio-source-correspondence.md) · [Shared presentation boundary](../specifications/shared-graph-presentation.md) · [EF07](extension-first-audit.md#ef07) · [EF11](extension-first-audit.md#ef11) · [EF12](extension-first-audit.md#ef12) · [EF16](extension-first-audit.md#ef16)

<a id="e08"></a>
## E08 · Replace an embedding provider

A local embedding model supplies semantic candidates alongside lexical search for the same permitted corpus.

```text
embedding local@2: model=M; dims=D; tokenizer=T; metric=cosine; external=false; accepts passage-batch
```

| Construction question | Proposed answer |
|---|---|
| New capability or declaration | An independent embedding adapter and compatible profile. Reuse an existing worker boundary and prove admission for its input and output shapes. |
| Structures, interactions and mutation authority | DS09, DS12. Reuse source extraction, text fingerprints, bounds, cancellations and admission of a currently verified search hit. Derived job results belong to the retrieval store. A query or rank change creates no annotation. |
| Activation, persistence and absence | Bind the provider and consent/profile on explicit indexing or query. Partition incompatible vectors. Resume invalidated batches only after rechecking source and policy. Persist profile-qualified derived vectors separately from native resources. Removal leaves lexical search and source text usable. |
| Change surface and preserved components | Add the adapter, its profile and conformance fixture. Reuse disclosure, index storage if compatible, and Scry/DCP source activation. Keep Document Save, Cell insertion and canonical graph independent. |
| Upgrade or incompatible replacement | Index under a fresh profile, keep lexical navigation available, disclose coverage, then retire obsolete vectors at the derived-store boundary. |
| Conformance case and open limit | Change dimensions under the same provider name, edit a source during indexing, then disable embeddings. Reject stale/mixed-profile results; report partial coverage and show lexical hits. Quality, latency and retention require representative comparison. |

[Embedding adapter](../../src/retrieval/provider.mjs) · [Passage provenance](../../src/retrieval/passages.mjs) · [Earlier live evidence](../../docs/development/NATIVE_VECTOR_SEARCH_RAG_MILESTONE_C_FINAL_ACCEPTANCE.md) · [EF13](extension-first-audit.md#ef13) · [EF14](extension-first-audit.md#ef14) · [EF15](extension-first-audit.md#ef15) · [EF16](extension-first-audit.md#ef16)

<a id="e09"></a>
## E09 · Expose the new scholarly annotation through DCP

An agent proposes an uncertain expansion from disclosed evidence. A scholar accepts just that annotation, leaving a competing proposed Claim pending.

```text
protocol propose-annotation@1 uses uncertain-expansion@1; target=exchange-handle; base=r; evidence=authorised-read
```

| Construction question | Proposed answer |
|---|---|
| New capability or declaration | A bounded, discoverable protocol description for the new local operation and, where required, a reviewable effect identity. |
| Structures, interactions and mutation authority | DS03, DS04, DS07, DS12. Reuse E03’s value constraints and target owner command. DCP negotiates schema and discloses a bounded description. The owner checks revision, actual permission and type support on acceptance. Store original contributor separately from accepting actor. |
| Activation, persistence and absence | Assemble context once per exchange, reissue scoped handles and expire them. Retain the contribution, proposed effects, dependencies and decisions as appropriate. Withdrawal leaves the proposal readable with an unavailable operation. |
| Change surface and preserved components | Add a protocol descriptor and mapping to the existing operation; add a message version only if needed. Keep admission, endpoints, corpus access and history out of provider adapters. |
| Upgrade or incompatible replacement | Negotiate operation/schema version. If the receiving side only understands the prior format, retain the proposal for review and refuse an unrepresentable mutation. |
| Conformance case and open limit | Deliver twice, revoke the grant, then accept an independent effect only. Denied effects create no mutation. Completed effects retain identity across retries. The multi-owner receipt/compensation contract is a human decision. |

[DCP exchange](../../src/features/dialectic/dcp/exchange.ts) · [Capability discovery](../../src/features/dialectic/dcp/capabilities.test.ts) · [EF01](extension-first-audit.md#ef01) · [EF03](extension-first-audit.md#ef03) · [EF06](extension-first-audit.md#ef06) · [EF10](extension-first-audit.md#ef10) · [EF13](extension-first-audit.md#ef13) · [EF14](extension-first-audit.md#ef14) · [EF15](extension-first-audit.md#ef15) · [EF16](extension-first-audit.md#ef16)

<a id="e10"></a>
## E10 · Assemble a manuscript review desk

A first-party research app opens a Dossier, manuscript reader, transcription editor and competing-Claims inspector. The same investigation can open in a simpler host.

```text
app manuscript-review: host two-pane; compose source-reader, native-editor, claims-by-source; export compare, cite
```

| Construction question | Proposed answer |
|---|---|
| New capability or declaration | The specialist arrangement, named roles, exported composite operations and session policy. The core needs no application-specific construction primitive. |
| Structures, interactions and mutation authority | DS03, DS05, DS10, DS12. Reuse Folio locators, E06’s instrument, E07’s viewer or compatible table, and CARDex operations. The app owns session navigation. Each resource owner admits its edits. Capturing the comparison adds a Dossier entry with references. |
| Activation, persistence and absence | Acquire only visible readers and requested services. Store authored role/ordering, citations and parameters in the Dossier. Store private viewport separately. Close or remove the application, reopen sources independently and restore a supported arrangement elsewhere. |
| Change surface and preserved components | Add app declaration, template, named composite exports and distinct commands for high-level workflow. Keep core editor, semantic service, lexical engine and native codecs untouched for this composition. |
| Upgrade or incompatible replacement | Reopen an edited investigation under a newer template. Preview changes to authored entries separately from private layout; require admission for each accepted change. |
| Conformance case and open limit | Repeat an Atlas-like route: browse hierarchy, preview evidence, open beside, change a private layout, close the app and follow the citation elsewhere. Detect unavailable viewers. General template reconciliation after independent user edits and cross-owner failures remain open. |

[Dossier scenarios](../verification/dossier-scenarios.md) · [Atlas routes](dossier/atlas-witness.md) · [Spread hosting](../specifications/block-sovereignty.md) · [EF01](extension-first-audit.md#ef01) · [EF04](extension-first-audit.md#ef04) · [EF05](extension-first-audit.md#ef05) · [EF09](extension-first-audit.md#ef09) · [EF11](extension-first-audit.md#ef11) · [EF12](extension-first-audit.md#ef12) · [EF14](extension-first-audit.md#ef14) · [EF15](extension-first-audit.md#ef15) · [EF16](extension-first-audit.md#ef16)

**Further exercise for E06 and E10.** Astra declares a cited Figure that accepts visual evidence, then introduces a manuscript plate that can participate by reference. Trace a valid placement, a stale target, a full slot, provider withdrawal and reopening. [Construction and contraction exercise](../specifications/relational-contracts.md#exercise)

## Glossary

- [Surface / Face](../ontology/glossary.md#concept-surface) — A surface presents material. A face is a selectable side of a reversible presentation; a managed runtime surface can instead be a dialog or tool.
- [Dossier](../ontology/glossary.md#concept-dossier) — The early archaeology treats a Dossier as a candidate collection of research material. The later proposal gives it an authored composition, navigation and revision of its own.
- [Capability](../ontology/glossary.md#term-capability) — A named behaviour or participation a type offers.
- [Claim / Claim Qualifier](../ontology/glossary.md#concept-claim) — A Claim is an authored assertion. A Claim Qualifier connects that assertion with a qualifying Entity and its role.
- [Text splice](../ontology/glossary.md#term-splice) — One replacement described by its starting gap, the removed text and the inserted text.
- [Admission](../ontology/glossary.md#term-admission) — The boundary at which an owner checks a requested change or declaration against its current constraints.
- [IME composition](../ontology/glossary.md#term-ime) — During input method editor composition, the browser or platform maintains a provisional sequence while the user chooses the intended text.
- [Model status](../ontology/glossary.md#term-model-status) — AS-IS identifies traced behaviour at a stated baseline, TO-BE describes a proposed design, and TRANSITION relates an existing mechanism to the outcome under review.
