# ELW Refinement B · design for Human Approval II

Human Approval I: [CLT-I-ApprovalIII-ELW-RefinementB-ApprovalI](../cabinet-linked-text-i/approval-iii.smp), encompassing the full [authorial draft](../cabinet-linked-text-i/architectural-review-and-refinement-b-draft.smp). Accepted integration baseline: `35982d14edb7c12d93a95eeb0260155ce2127caa`. Cabinet Linked Text I qualified executable `fd1990018447808d0297d17f00e8b28de46c4b04`; published evidence review `acdf6a06c430805513b5c5334bea5ff2a767180b`. Design only. Related Stage 4 requirements inquiry uses the same accepted baseline in a separate review.

## Presentation

The [candidate Semantex](presentation.stx) refines the [accepted presentation](../../semanticon/instruments/entity-linking/presentation.stx) in the existing hosted Window. Representative compact layout, with examples of visible text:

```text
Entity Linking Window
Selected Text     [expand] [compress] [start ←] [start →]
                  Word ○   Character ●      Reset
the Emperor

Find Entity
[the Emperor                              ] [Create]
Scope  Cabinet ●  Opened Document ○
Field  Name ○  Linked Text ●  Alias ○
Match  Contains ●  Exact ○   Sort  By name ●  By date added ○
Order  Ascending ●  Descending ○   [Commands ▾]

2 Entities · 3 matching saved ranges · complete
┌─────────────────────────────────────┐
│ Augustus                            │  bold
│ First Roman emperor                 │  optional
│ the Emperor · Caesar …              │  optional
├─────────────────────────────────────┤
│ Napoleon                            │
│ the Emperor                         │
└─────────────────────────────────────┘
Selected Entity · Augustus · exact identity suffix
[Details] [Review Completion…] [Cancel] [Link]
```

Actual controls use accessible names Expand, Compress, Move start left and Move start right. Keep icon hit targets and focus indication at both existing responsive fits. Label and controls precede captured wording in the same source region. Radio group Word, Character follows the endpoint buttons, Character checked initially. Reset is disabled while following, enabled for independent query. Keep the Find Entity label associated with its input, with Create immediately adjacent to the input in its own flex/grid row. Input shrinks with the available width. Five existing search radio groups remain independent and in their current order. The Commands toggle exposes a pressed state and acts as the existing mode switch, showing the existing Enter designation and command navigation region only while active. Focus returns to the existing destination on entry/exit.

Candidate row has at most three actual visual line boxes (name bold, description if present, linked wording if present), each single-line ellipsised at narrow/long widths. Normal and compact fits use the same ordering and keyboard-operable button, without a second link affordance nested inside it. Omit empty optional lines. Join distinct original displayed wording in the existing example order with a compact separator. Show ellipsis for a clipped example and an honest continuation indicator when the count exceeds the bounded examples. Exact wording, underlying extent identities, counts, canonical matching forms including Alias origin, type, GUID, date (including unknown), saved titles/bindings and full provenance remain inspectable via Details. Result coverage/status and nomination identity remain visible outside the rows. The existing full-wording reads are explicit and cancellable. Date order, unknown-date handling and scope retain the accepted owner rules.

## Algorithmica · purpose and caller journey

Sources: [Workstation](../../chrysalis-i/mutable/providers/scry-workstation.mts), [saved demand](../../chrysalis-i/mutable/providers/scry-saved-linked-text.mts), [live demand](../../chrysalis-i/mutable/providers/scry-link-text.mts), [native contextual source](../../chrysalis-i/mutable/providers/flint-context-menu.mts), [authoring](../../chrysalis-i/mutable/providers/scry-operations.mts), [input](../../chrysalis-i/mutable/providers/scry-input.mts), [host fit](../../chrysalis-i/mutable/providers/scry-window.mts). Use existing public SDK/owner contracts and extension-local composition. No new SDK or Core API is proposed.

| Action and purpose | Local operation and effects |
| --- | --- |
| Open the tool with captured Selected Text | Establish existing source lease and query/follow state. Choose Cabinet, Linked Text, Contains, By name, Ascending when saved reader is eligible. In a Cabinet context without that capability select Name visibly, disable Linked Text and explain its availability in Opened Document. The initial search uses the actual selected predicate. |
| Change Scope/Field | Retire old intent, demand and nomination as now. If the chosen Linked Text is unavailable upon scope change, visibly select Name and explain the reason before one new search. An available reader's failure, incomplete or changed observation remains its own reported outcome and Retry. The field remains an explicit user choice. |
| Adjust captured edge | Expand maps to end/next, Compress to end/previous, Move start left to start/previous, Move start right to start/next. Translate Character to grapheme and Word to word for existing source.adjust. On valid change replace capture and intent, invalidate consent/preview, update the existing source highlight and fit. On refusal retain previous capture and present existing status. Change only intended endpoint within eligible nonempty Block extent, using existing source boundary checks. In follow mode search only when wording changes; independently edited query stays independent. Unit change alone performs no search or mutation. |
| Reset query correspondence | Set following true; update query from current captured wording. Reuse existing follow transition and search only if wording differs; preserve both endpoints and all five filter selections. |
| Present candidate and inspect it | Project bounded current canonical record and current linked examples only. Deduplicate displayed original wording without merging extent identity or changing counts. Offer compact row, keep metadata and matching examples in existing Details. Use the exact observed selected row for matching forms and counts alongside the current exact validated record. Preserve explicit full-wording reads and their observation checks. |
| Click a row | Nominate its qualified record using existing cadence; check row identity against currently displayed page and settlement. No native or Graph write. |
| Double-click a row | On native dblclick of a still-mounted currently displayed exact row with current qualified nomination, eligible source, no pending load, draft or busy action, use the existing Link action on that exact target. First click(s) are nomination only. Require same current row and intent (including source capture), use existing link button eligibility and check the current settlement. The row nomination must identify the selected record itself, with no substituted recovery target. Reuse linkTarget and its synchronously reserved busy state, checkConsentObservation, canonical exact read, saved observation checks as applicable and the actual native writer. Detached/stale row, changed intent or refused source cannot adopt a new target; failure/recovery remains existing. No example destination, replacement or creation. |
| Create | Rename existing openDraft affordance; retain scoped creator acquisition, existing name/description fields, explicit submit, independent complete-scoped-zero shortcut, immutable creation receipt and uncertain acknowledgement recovery. |
| Commands | Compact pressed toggle selects existing mode. Retain existing local activation and designation, focus, Arrow and Space behaviour, explicit reviewed Complete and Link, Link on designated Enter, native editing, IME and Escape. |
| Close or settle | Existing dismiss retires search and source preview and restores eligible focus. Link effect has one existing native authorial transaction and follows ordinary Undo/Redo and manual Save. Creation remains independently recoverable. |

### State residency, timeline and economics

The owning Workstation already holds the captured range, current query/page, bounded example groups, settlement, intent, selection and recovery projection. Preserve these owners. A row is a view of at most the existing bounded examples and a bounded canonical record. Per-page rendering work tracks current page size and displayed text length. A local displayed-wording set, if needed, lives only during row projection. Metadata moves to Details from existing state, with current exact detail resolution and explicit bounded reads on demand. No enumeration of extra mentions, persistent cache, background search, duplicate native snapshot or new database representation.

On open or an effective query/filter change, existing request cancellation, scoped reader and page delivery remain the timeline. Fitting uses the existing CSS/host classification; eliminate the now-unneeded boundary disclosure and its layout observer. No geometry scan or extra per-editor-input event. A boundary adjustment affects the captured Block and existing preview; independent query adjustments incur no new search. A click changes local nomination; double-click enters one existing consent/effect path. The cost of ordinary editor typing and a closed ELW remains unchanged. Transport and persistence use the established CLT request, receipt and explicit Save boundaries. Qualification checks actual request counts, source operations and duplicate effect counters as well as pixels.

## Semantic correspondence and review disposition

The [accepted CLT contract and presentation](../cabinet-linked-text-i/acceptance.md) and [ELW A](../elw-refinement-a-integration-i/acceptance.md) establish retrieval, independent query, nomination, source authority and current evidence. The H1 approval changes initial field selection, row density, endpoint presentation, Reset/Create names and new explicit pointer consent. Semantic delta: refine presentation and add a deliberate authorial gesture; preserve existing owner and evidence obligations. A stale result that still has the same displayed name but is attached to a prior query must fail even though a fresh result bearing the name can link; repeated wording for two saved ranges may produce one displayed example line while Details retains both counts and identities. Scope fallback prevents a Name query presented as Linked Text. None of these requirements imply exhaustive retrieval, a new search field, a new writer, or a change to independent inline invocation. DW-058 is already linked to this work. IMP-I-006 remains accepted and closed. Any new material semantic or authority change returns to the existing gates.

Time Travelling Feature: retaining qualified identities, example records and authority independent of row formatting permits later presentations and Inline Entity Linking to reuse current capabilities without binding them to the Window's view state. After construction reconcile the actual delta with accepted Semanticon, apply Human Legibility to changed declarations/callers and return revision-pinned evidence. Adopt the scoped Semantex and behavioural assertions only through approved construction/review.

## Glossary

- [Entity](../../ontology/glossary.md#concept-entity) — qualified canonical referent; equality uses its Cabinet-scoped identity.
- [Text gap](../../ontology/glossary.md#term-text-gap) — zero-based native Block boundary in scalar space, end exclusive; Character motion uses legal grapheme boundaries.
- [Captured invocation](../../ontology/glossary.md#term-captured-invocation) — exact source extent and current owning occurrence/authority.
- [Bounded work](../../ontology/glossary.md#term-bounded-work) — actual processing, residency and transport attributable to intended demand.
