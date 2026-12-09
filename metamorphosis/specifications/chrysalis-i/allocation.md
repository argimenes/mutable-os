---
id: CHR-REQUIREMENTS-ALLOCATION
model: TRANSITION
status: revised-for-review
---
# Chrysalis requirements allocation

**TRANSITION · 8 December 2026.** Read the old increment numbers in the middle column against J at repository revision `f677da79b7d0dd06a594de09bc704cf6e25f58af`. Multiple numbers indicate delivery across more than one gate. “Integration” refers to the old I6 evidence gate. The revised column names the first accountable increment and any remaining acceptance obligation. The requirement text, original M/R/O/C/X dispositions and detailed oracles remain in A. A contract-only allocation carries design and evidence obligations without scheduling a production implementation. [Requirement definitions](requirements.md) · [Current roadmap](roadmap.md) · [Verification protocols](experiments.md)

| Requirement | Previous allocation | Revised allocation | Dependency and consequence for acceptance |
|---|---|---|---|
| CI-F01 · Workspace and Window | I1 visible path, I2 restart | I1 baseline → I2 | Shell, placement and independent Workspace file. Commit drag once, cancel another, recover bounds and stacking. |
| CI-F02 · headless application | I1, I6 integration | I1 engine → I2 Save → I7 batch | Resolver and owner lease shared by Window and headless caller. Compare semantic bytes and inverses with zero headless mounts. |
| CI-F03 · construct/reconstruct | I2 | I2 | Coalesce owner loads for root, sibling and child. Publish a fully validated owner once and release a failed pending generation for retry. |
| CI-F04 · ownership, references and placement | I2 | I2 identity/round-trip → I3 structural move | Reciprocal roles and qualified IDs. Persist two refs to one target, reject cycles or second ownership. Simulate transfer invalidating the old address. General transfer stays deferred. |
| CI-F05 · independent clients | I2 | I1 lifecycle → I2 restart → I6 windowing | One authority, separate focus, width and composition. Close one client mid-IME while the peer remains usable. |
| CI-F06 · native edits | I1, I2 | I1 baseline → I2 | Native beforeinput and Document history. Qualify selection replacement, empty edges and directed deletion on the usable app path. |
| CI-F07 · movement and selection | I2 | I2 local → I3 domain traversal | Native wrapped-line arrows, Shift, Home/End and select-all remain local. Domain entry/exit has a separate destination and permission check. |
| CI-F08 · line breaks and clipboard | I2 | I2 | Real clipboard success/refusal and a checked selection lease. LF round-trips. Failed cut preserves the selected text. |
| CI-F09 · input and IME | I2 | I2 native → I4 arbitration | Composition remains provisional. Cancel produces zero commits, confirm one. Retest with competing modal registrations. |
| CI-F10 · four Standoff styles | I3 | I5 | I1 range authority plus typed segment commands. Qualify Bold, Italic, Red and Blue underlines, reassignment, rejection, removal and reopen. |
| CI-F11 · annotation affinity and exact history | I3 | I1-D single segment → I5 richer policies | Carry existing reference outcomes into multi-segment and point fixtures. Compare two clients and headless replay. |
| CI-F12 · Block Properties | I3 | I5 | Grouped Property values and persistent schemas. Verify H1/H2, background, text colour, font size and alignment in both clients. |
| CI-F13 · occurrence override | I3 | I2 Workspace envelope → I5 override authoring → I6 footprint | Store override with placement, resolve inheritance in the view, remove to reveal the live entity value. |
| CI-F14 · typed commands | I2 | I2 foundation → I4 contextual discovery | Bound describe/dispatch, typed arguments/results and owner checks for UI/headless parity. I4 adds overlapping handlers and mode-specific applicability. |
| CI-F15 · batch atomicity and peer recovery | I3, I6 | I5 atomic Property changes → I7 general batch and recovery | I1 revisions and ordered Delta. Fail the final precondition before publication. Replay duplicate/gapped delivery against a scoped recovery oracle. |
| CI-F16 · owner history | I2, I6 | I2 tokens/coalescence → I3 structure → I5 Properties → I7 batch | Preserve saved token, branch discard, exact order and qualified selection restoration even after the origin closes. |
| CI-F17 · overlapping geometry and lanes | I3 | I5 local drawing → I6 demand/eviction | Both providers share occurrence geometry. Check crossing interiors on resize, scroll, font change and release. |
| CI-F18 · manual Document Save | I2 | I2 | Verified opened filename and captured token. Confirm only the saved generation after replacement. Test edit during Save, failure and retry. |
| CI-F19 · independent Workspace restore | I2 | I2 | Separate owner, placements and locators. Preserve unresolved IDs and allow repair while unaffected Windows remain usable. |
| CI-F20 · independent extension and withdrawal | I5 | I3 composite → I4 binding → I5 complete three-type witness | I2 opaque round-trip, versioned registration and scoped lease. Cold reopen after withdrawal, edit an eligible sibling, reinstall and verify original values. |
| CI-F21 · Property ownership and multiple segments | I3 | I5 | Block-owned or Document-owned identity, stable Property/Segment IDs, Document transactions and per-Block subscriptions. Header changes reach distinct target Blocks. Local reanchoring stays local. [I5-A qualification](../../verification/i5/construction.md) |
| CI-F22 · intentional points (contract) | I3 | I5 | Explicit point and affinity grammar. Exercise both edges and EOF, including round-trip. Keep retirement of a consumed extent distinct. |
| CI-F23 · segment queries | I3 | I1-D intersection → I5 full query set | Extend Block and ID lookup to containment, ordered discontinuous segments, points and registered types. |
| CI-F24 · independent bracket/input binding | I5 | I4 modal claim → I5 bracket | One gateway winner, typed contextual action and cached fragments. Close mid-frame and recover ordinary editing. |
| CI-F25 · ephemeral layers | I5 | I4 minimal search witness → I5 bulk layers → I6 visible demand | Session/client ownership and revision guards. Bulk replacement, durable-ID following, stale rejection, zero authored history or file change. |
| CI-F26 · collective literal replacement | I6 | I7 | I2 resident routing and I5 anchor outcomes. Same engine in Node/browser. One reversible owner batch across visible and offscreen Blocks. |
| CI-F27 · windowed Blocks and text | I4 | I6 | I3 activation and I5 range queries. Bound mounts, Cells and handles by demand, overscan and input pins. Qualify cross-window select/copy/Undo. |
| CI-F28 · footprint and lines | I4, I5 | I5 shared local geometry → I6 retained footprints and lines | Bind validity to occurrence/width/font and generation. Independent tint reuses a measured line. Remount corrects estimates. |
| CI-F29 · local-folder adapter | I2, I6 | I2 → I7 headless batch integration | Verify actual replacement and fresh-process recovery. Frontend and backend must resolve the same resident owner. |
| CI-F30 · managed Text Ranges/Layers (contract) | Deferred contract | I5 design, I6 demand implications | Identity, reversible canonical participation and display-only generation. Production promotion, binding format and projections await separate selection. |
| CI-F31 · glyph substitution (contract) | Deferred contract | I5 composition design, I6 geometry dependency | Retain illuminated-initial and SVG-provider precedence, fallback, accessibility and delayed-result oracles. Production substitution deferred. |
| CI-F32 · syntax and diagnostic layers (contract) | Deferred contract | I5 layer design, I6 demand dependency | Versioned token coverage, independent diagnostics, invalidation and zero authored effects. Production parser integrations deferred. |
| CI-F33 · SemanticInput (contract) | Deferred contract | I4 service/input and I5 value contracts, future product | Private transient owner, independent history, permissions and stale async suppression. Retain compact/full host and twenty-field oracle. |

| Requirement | Previous allocation | Revised allocation | Dependency and consequence for acceptance |
|---|---|---|---|
| CI-N01 · locality | I1, I6 integration | I1 baseline, every changed path I2–I9 | Hold affected scope fixed. Count unrelated reads, scans, snapshots, writes, service calls and DOM changes through queue drain. |
| CI-N02 · immediate feedback and shared reads | I4, I6 integration, I1-D baseline | I2 input regression → I5 geometry → I6 demand | Retain compact prefix and inspector bounds. Coalesce invalidated local geometry. Confirm caret in input turn. |
| CI-N03 · Unicode | I2, I6 integration | I2 → I5/I6 regression | Qualified native grapheme gestures, logical scalar offsets, directed selection and exact saved spelling across providers and windows. |
| CI-N04 · offline/failure | I2, I6 integration | I2 | Real filesystem and validated staging. Corrupt, duplicate-ID and newer files remain recoverable with original bytes. |
| CI-N05 · cold/warm scale | I6 integration | I1-C/D evidence → I6 targeted qualification | Retain sizes 1k–1M, sparse/dense, headless/one/two occurrences, heap and teardown. Reuse existing extreme browser data. Record coverage gaps if a changed invariant needs fresh evidence. |
| CI-N06 · end-to-end audit | I5, I6 integration | I2 typed Save path, then every new boundary | Native/independent imports, owning writer, failure and cleanup. Demonstrate provider replacement with unchanged core. |
| CI-N07 · demand bounds | I4, I6 integration | I6 | Fixed viewport, pins, overscan and varied Block/character counts. Measure realistic scrolling and offscreen edits. Qualify large logical reach with bounded mounted work. |
| CI-N08 · differential replay | I5, I6 integration | I1-D baseline → I3/I5/I6 applicable cases → I7 batch | Fixed-seed reference for text, topology, IDs, points, inverse, cold reopen, viewport and ephemeral exclusion as each contract arrives. |

| Requirement | Previous allocation | Revised allocation | Dependency and consequence for acceptance |
|---|---|---|---|
| CI-R01 · two-editor product affordance | Recommended after relevant gate | Recommended product affordance after I2 | Mandatory two-client conformance under F05/F11/F15 remains independent of a split-pane product control. |
| CI-R02 · cross-Block caret | Recommended after editor | I3 representative domains | Navigation is now a core qualification target. Structured split/join and cross-Block range policy retain separate decisions. |
| CI-R03 · basic resize (promoted to mandatory) | I2, I4 | I2 basic resize → I6 scroll-anchor qualification | Local reflow, persisted bounds, input continuity. Revisit viewport pins/footprints under eviction. |
| CI-R04 · horizontal/vertical Container | Recommended after editor | I3 qualifying candidate | Prove reciprocal roles, order, nested direction, inherited values when available in I5, and reopen in a second host. |
| CI-O01 · local Image | Optional | Candidate after I3, on demand | Qualify asset registration, intrinsic size and a missing-file placeholder. Another small Block can satisfy F20. |
| CI-O02 · context menu | Optional | Candidate after I4 | Consume command discovery, revalidate after focus changes, preserve keyboard access. |
| CI-X01 · richer Blocks/tools | Excluded from original minimum | I3 bounded Grid/TabRow, I7 transclusion | Preserve remaining exclusions for full Table, nested lists, YouTube and elaborate menus unless separately selected. I2 persists unresolved reference edges. |
| CI-X02 · database and automatic or distributed persistence | Excluded | I2 file scope, I8 separate graph authority | Database-backed Document saves, background saves, Markdown sidecars, CRDT/OT, distributed consensus, production security and cross-restart history stay outside the Chrysalis editor slice. |
| CI-X03 · extended interoperability | Excluded | Deferred beyond assigned phases | Logical-order preservation and qualified native bidi gestures remain. Full visual bidi, distributed multi-owner atomicity and wholesale legacy conversion need separate evidence and authority. |

## Experimental and integrated gates

CX01–02 retain I1-C/D results. I5 adds the new point and multi-segment cases. CX03–04 cover I2 native/peer fidelity and I6 viewport consequences. CX05 covers I5 lanes and I6 reflow. CX06–07 qualify I2 storage and history, then later inverse cases. CX08 spans I3/I5 withdrawal. CX09 is I2 lifecycle. CX10 spans I5 shared reads and I6 invalidation. CX11 belongs to I6. CX12 spans I5 layers and I6 demand. CX13 is I7 collective replacement. CX14 spans I4 binding, I5 rendering and I6 lines. CX15–17 remain future witnesses of F31–33. The original product gate combines cold-restart editing in I2 with styled output in I5. The architectural gate follows ownership, failure and locality through I7. The extension gate combines I5’s external three-type witness with I6’s demand-specific line proof. [Experiment definitions and acceptance oracles](experiments.md)

I3 qualifies CI-F04 for same-owner movement between opted-in owned roles and CI-F07 for scoped domain traversal in horizontal writing. The registered gate and occurrence focus target are available to I4. Cross-owner transfer and general structural authoring retain their later gates. [Source, walkthroughs and tests](../../chrysalis-i/I3.md)

## Glossary

- [Correctness oracle](../../ontology/glossary.md#term-oracle) — An independent way to compute an expected result, such as applying scalar edits to a plain array.
- [Viewport](../../ontology/glossary.md#term-viewport) — The visible area of a mounted presentation.
- [Text gap](../../ontology/glossary.md#term-text-gap) — A boundary between scalars, including the two ends of the text.
- [Registration](../../ontology/glossary.md#term-registration) — A particular listener or extension entry installed with an owner.
- [Block](../../ontology/glossary.md#concept-block) — Compositional unit encapsulating content, intrinsic behaviour and presentation, with shared infrastructure available through contracts.
- [Endpoint affinity](../../ontology/glossary.md#term-affinity) — The side of a gap an endpoint follows when text is inserted exactly there.
- [IME composition](../../ontology/glossary.md#term-ime) — During input method editor composition, the browser or platform maintains a provisional sequence while the user chooses the intended text.
- [Model status](../../ontology/glossary.md#term-model-status) — AS-IS identifies traced behaviour at a stated baseline, TO-BE describes a proposed design, and TRANSITION relates an existing mechanism to the outcome under review.
- [Ephemeral Property layer](../../ontology/glossary.md#term-property-layer) — A proposed SDK lease groups temporary highlights, tokens or other annotation effects for a client or Document session.
