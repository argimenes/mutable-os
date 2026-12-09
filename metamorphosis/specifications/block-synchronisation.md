# One Block, several occurrences

**TO-BE · endorsed direction, draft semantics.** BLOCK is the unit at which occurrences agree about logical content. In the diagrams “B” is the logical authority for this example. Its implementation owner is open. Arrows denote information becoming available or intent being considered. They do not prescribe events, observers, a central command bus, or a transport. For several Blocks admitted by one owner, publish their coherent result together. Across independent owners, declare dependencies, identify each accepted effect and report the recoverable outcome. Atomic acceptance of such a group requires a demonstrated common commit and recovery boundary. [Revision under review](../decisions/register.md#ext-rev-03) Each view retains its own input, selection and layout. [Intent](../constitution/design-intents.md#dir-004) · [Observed change shape](../archaeology/reference-anchors/INDEX.md#a38) · [Ontology](../ontology/resource-model.md#representations)

<a id="change"></a>
### Map II.4 · What a projection must be able to learn

**Informational / operational · L3–L4 · candidate information.** Scope is one accepted change and its dependent projections. No field schema is approved. Current repository changes can expose owner keys, optional compact splices, previous records and commit cause. The public reconstruction contract need not expose those internals. [A38](../archaeology/reference-anchors/INDEX.md#a38)

```mermaid
flowchart TD
    TX["TX · accepted logical change"] --> Target["BLOCK · target and revision relationship"]
    Target --> Text["STREAM · affected logical text and coordinates"]
    Target --> Anno["PROP · changed meaning, membership or extent"]
    Target --> Structure["PLACE · block properties and structural changes"]
    Text --> OCC["OCC · compare with revision already represented"]
    Anno --> OCC
    Structure --> OCC
    OCC --> Patch["Apply once or reacquire current state"]
```

| Candidate information | Why a consumer might need it | What would be too specific |
|---|---|---|
| Scoped Block identity, applicable base and resulting state | Detect late, duplicate or missing work. Distinguish material from a replacement with the same title. | A session node key or a native object pointer. |
| Text change and coordinate convention | Validate an old selection, patch one run, rebase endpoints and local caret. | A list of SPANs to remove. |
| Annotation and Block property changes | Distinguish shifted offsets from changed meaning, style, membership or protection. | Rebuilding the semantic graph on every revision. |
| Structural changes and group/cause where relevant | A split can change two Blocks, placements and selection in one authored act. Undo needs a coherent inverse. | Independent publication of a half-finished split. |
| Affected logical intervals or a request to reread | A view chooses cheap patch, delayed redraw or reacquisition. | Pixel rectangles from the initiating host. |

**Alternatives to compare.** An authority can expose a revisioned resource read, accept operations returning an outcome, or make accepted deltas available to consumers. A full read is useful at admission and after a gap, but copying a long paragraph into every peer for every letter can dominate typing. Deltas need ordering, compatible coordinates and recovery. A shared read can avoid copies yet still force each renderer to discover the edit. An ephemeral shared resident sequence is compatible only when a consumer can release it, use an alternative representation and recover solely from logical state.

<a id="scenario-a"></a>
### A · Edit in a Document, read in search

**Map II.5 · interactional / behavioural · L3–L5 · hypothesis.** This sequence concerns a live excerpt of an already matched Block. Whether the query still matches is a distinct search obligation. A saved-only result can instead identify its source generation. Current search source and revision-aware consumers are leads. Deferral policy is open. [Search source](../../src/runtime/canonical-search-source.ts) · [Fact provenance](../archaeology/reference-anchors/INDEX.md#a25)

```mermaid
sequenceDiagram
    participant E as Editing OCC
    participant B as BLOCK
    participant S as Search VIEW
    E->>B: Replace selection against r7
    B-->>E: Accepted r8, one history change
    B-->>S: Relevant source changed
    S->>S: Mark excerpt based on r7 stale
    S->>B: Resolve current excerpt when needed
    B-->>S: Text and source revision
    S->>S: Patch plain text or remove obsolete hit
```

A visible live result may coalesce revisions if it checks the version before displaying or navigating. An offscreen or saved-only result can remain labelled with its source generation. Revalidate membership and range before acting on a stale hit. No editing Cells, focus lease or layout of unrelated results are needed.

<a id="scenario-b"></a>
### B · Two editable occurrences and a stale mutation

**Map II.6 · interactional / temporal · L3–L5 · hypothesis.** Both occurrences materialise their own text. B begins at r7 with “red fox”. L inserts “a ” at boundary 0. R had selected “fox” at [4,7) in r7. Neither editor addresses the other. Evidence includes two SDK states and stale IME checks. Rebase and Undo scope are open. [A42](../archaeology/reference-anchors/INDEX.md#a42) · [A43](../archaeology/reference-anchors/INDEX.md#a43) · [Mounted editor tests](../archaeology/reference-anchors/INDEX.md#a41)

```mermaid
sequenceDiagram
    participant L as Left OCC
    participant B as BLOCK
    participant R as Right OCC
    L->>B: Insert against r7
    B-->>L: Accepted r8
    R->>B: Replace selection based on r7
    B-->>R: Base differs, verify or reacquire
    R->>R: Map selection to r8 if justified
    R->>B: Confirm valid replacement
    B-->>R: Accepted r9
    B-->>L: Reconcile from r8 to r9
```

In r8 the unambiguous unchanged word is at [6,9). The right view can map its own anchor/head without acquiring left focus. An overlapping replacement, composition or missing position map can make replay unsafe. Retain the local draft for review or cancel provisional input with an explicit result. Concurrent intents must have an intelligible accepted ordering within the affected scope. No arrival-order winner or automatic merge has been selected.

Applying accepted content is a projection update. It creates zero new authored changes, dirty transitions or history entries. A sender acknowledges its own work without submitting it again. Ignore an already-represented revision; a gap requires a validated delta chain or a scoped read of B. Recheck target identity and mount generation after waiting. Before the view next accepts input, it must know which base the caret addresses.

**Undo witness.** After L inserts and R replaces, Undo in L could undo the most recent shared transaction, or undo L's still-applicable change selectively. These produce different text. Both require a new coherent authoritative result visible to both views and an explicit failure if the inverse is inapplicable. The initiating selection may be restored when still resolvable. The other view retains focus and maps its own caret. Do not assign each view an independent authoritative undo stream over the same Block.

<a id="scenario-c"></a>
### C · SVG renders a native edit

**Map II.7 · interactional / presentational · L3–L4 · hypothesis.** Scope is the transition from logical extents to SVG layout in a distinct coordinate space. Quill already derives effects and observes fonts. Support for editing particular scripts depends on the renderer. [SVG surface](../archaeology/reference-anchors/INDEX.md#a48) · [Input limits](../archaeology/reference-anchors/INDEX.md#a12)

```mermaid
sequenceDiagram
    participant E as Native OCC
    participant B as BLOCK
    participant V as SVG VIEW
    E->>B: Commit text or annotation edit
    B-->>V: Current logical text, extents and revision
    V->>V: Shape glyphs in local font and transform
    V->>V: Map logical intervals to visual fragments
    opt SVG supports this editing operation
        V->>B: Submit intent using mapped logical bounds
        B-->>V: Reconcile accepted result
    end
```

A read-only figure needs text, semantic intervals and layout inputs. An editable one additionally needs reversible hit testing, caret positions, permissions and an input owner. Ligatures and bidi fragments can make character-to-glyph mapping many-to-many. Stale font/transform evidence invalidates local geometry even at the same Block revision. Unsupported input can transfer to an eligible native editor after validating the target.

<a id="scenario-d"></a>
### D · Scroll paper at distant magnification

**Map II.8 · presentational / performance / temporal · L3–L5 · hypothesis.** Scope is one occurrence of B across zoom changes. Existing paperDetail has entry/exit bands for live, text and proxy modes. Cache validation is distinct from resource freshness. [A49](../archaeology/reference-anchors/INDEX.md#a49) · [A50](../archaeology/reference-anchors/INDEX.md#a50)

```mermaid
stateDiagram-v2
    [*] --> Proxy
    Proxy --> StaleProxy: Relevant Block or layout change
    StaleProxy --> Proxy: Visible demand rebuilds ink
    Proxy --> Reading: Zoom into readable text
    Reading --> Interactive: Editing admitted on current revision
    Interactive --> Reading: Input settled and focus released
    Reading --> Proxy: Zoom out past exit band
    Proxy --> [*]: Release occurrence
```

A proxy can retain lines or cached ink without Cells. At reveal, compare resource identity, represented revision, width, type style/font generation and local layout assumptions. Rebuild only affected visible output. Scale a valid local representation for camera-only changes when fidelity allows. Acquire interactive machinery on demand, resolve any logical bookmark at the current revision and remeasure locally. Pin engaged input through IME or pointer capture. Unrelated papers retain their own cache and revision.

<a id="scenario-e"></a>
### E · Source lifetime, reference validity and pinned history

**Map II.9 · behavioural / temporal · L2–L5 · hypothesis.** Scope is a live reference binding. Unload ends availability, removing one placement ends that route, and deleting authored material ends its live target. A verified restore may make a binding valid again. Cross-owner moves and archival promises remain open. [External descriptors](../../src/block-tree/external-reference.ts) · [Portal definition](../archaeology/reference-anchors/INDEX.md#a51) · [Resource identity](../archaeology/reference-anchors/INDEX.md#a37)

```mermaid
stateDiagram-v2
    [*] --> Resolved
    Resolved --> Resolved: Move verified resource, follow identity
    Resolved --> MissingRoute: Bound placement removed
    Resolved --> Unloaded: Last live resource lease released
    Resolved --> Deleted: Source deletion confirmed
    Unloaded --> Resolved: Verify target on reopen
    MissingRoute --> Resolved: Original route restored or explicit rebind
    Deleted --> Resolved: Restore verified original identity
    Unloaded --> Unavailable: Source inaccessible or ambiguous
    Unavailable --> Resolved: Resolve and verify
    Deleted --> [*]: Remove reference itself
```

<a id="resource-occurrence-lifetimes"></a>
### Map II.9b · Why closing a host and deleting a Block have different effects

**TO-BE · temporal / behavioural · L2–L4.** Read these two state machines independently. A resource in the clean or dirty state may have zero, one or several mounted occurrences. A retained occurrence may have an unresolved target. Resource retention after the final dirty host closes, and guarantees for historical recovery, require human policy. [Document Save](../archaeology/reference-anchors/INDEX.md#a24) · [Window lifetime](../archaeology/reference-anchors/INDEX.md#a02) · [Resource scope](../archaeology/reference-anchors/INDEX.md#a37)

```mermaid
stateDiagram-v2
    state "DOC / BLOCK · resource" as Resource {
        [*] --> Stored
        Stored --> Clean: Open verified generation
        Clean --> Dirty: Author commits
        Dirty --> Clean: Explicit save succeeds for current version
        Dirty --> Dirty: Save fails or newer edits remain
        Clean --> Stored: Unload
        Clean --> Retired: Author deletes target
        Dirty --> Retired: Confirm authorised deletion
        Retired --> Dirty: Restore verified original
    }
    state "OCC · presentation" as Occurrence {
        [*] --> Resolving
        Resolving --> Shown: Verified source available
        Shown --> Dormant: Hide or defer
        Dormant --> Shown: Revalidate on reveal
        Shown --> Orphaned: Target or bound route lost
        Orphaned --> Resolving: Explicit retry or restore
        Shown --> [*]: Release host
        Dormant --> [*]: Release host
    }
```

The resource track describes an existing saved Document and an authored target within it. Deleting a Block is a new structural version of its owning Document, which becomes dirty until explicitly saved. “Retired” signifies the target's live availability after deletion; archival retention is a separate choice. Closing the last dirty occurrence must preserve a recoverable authoring session or complete an explicit save/discard decision before releasing the only working state.

| What was retained | After move, delete or restore |
|---|---|
| Live transclusion by identity | Follow a verified same-scope move. Release invalid input/geometry on delete. Display an unresolved target, rebind only on verified matching identity. |
| Placement-bound link | Can become orphaned even while B remains live elsewhere. Preserve the descriptor; selecting an alternative occurrence needs declared fallback or author choice. |
| Pinned historical projection | Continue reading the identified version while retained evidence is available. A newer live revision cannot silently replace it. Report expired history explicitly. |
| Snapshot or excerpt captured by value | Display captured content with source/version provenance. Source deletion changes navigation availability. |
| Independent copy | Owns its own content and history with remapped identities. Later changes to the original have no direct effect. |

An occurrence may unmount while its resource remains dirty and recoverable. Conversely a visible frame can outlive the live target it represents. A source returning at the old filename with different identity is a failed rebind. A queued write from the old generation must fail even if a replacement mount looks identical. [Identity matrix](../ontology/identity-lifecycle.md) · [Locality checks](../verification/evidence-plan.md#locality) · [Unresolved policies](../progress/open-questions.md#q12)

<a id="presentation-timing"></a>
### Phase VI handoff · publish the mutation before drawing the result

The authority makes each accepted operation, revision, inverse, affected Block and logical change map available in order. An occurrence can acknowledge revision continuity and invalidate its own dirty spans before measuring a single SPAN. It may combine successive presentation changes for one frame while preserving every accepted history and selection consequence. A revision gap triggers scoped reconciliation. A hidden occurrence can mark geometry stale until reveal. Measured rectangles, frame completion and an inactive peer’s acknowledgement are outside the commit’s prerequisites.

For a Phase VI acceptance case, pause presentation callbacks, perform two accepted edits and an Undo, then release the callbacks. Verify canonical ordering and inverse records, immediately correct active text and mapped selections, and a peer rendering the final revision once with its own geometry. Repeat after unmounting the peer. Late work from its old generation must be discarded. [Occurrence-local frame sequence](core-editor-occurrences.md#frame-pass)

Phase VI should trace which participants can reuse the validated splice: the Block owner updates its text field, history retains the removed slice, and each interested occurrence receives the affected map. Record repeated validation, repeated preimage reads and work triggered for unrelated owners. In the paused-frame scenario, inspect the first subscriber at every publication. A veto must emit no accepted change. A peer that misses one delivery must detect the revision gap before applying a later map. Compare separated and coordinated maintenance on the same edits, preserving each accepted revision in both traces. [Accepted text mutation passport](../atlas/coherence-cadence-passports.md#cc01)

## Glossary

- [Block](../ontology/glossary.md#concept-block) — Compositional unit encapsulating content, intrinsic behaviour and presentation, with shared infrastructure available through contracts.
- [Placement / occurrence](../ontology/glossary.md#concept-placement) — A placement records participation in an authored arrangement. An occurrence is one appearance of content in a presentation and has its own mounting lifetime.
- [Selection / caret](../ontology/glossary.md#concept-selection) — A selection records an anchor and head in an occurrence, including direction. A caret denotes the insertion boundary of a collapsed selection.
- [Projection](../ontology/glossary.md#concept-projection) — A representation derived from a specified source for a view or other consumer. A saved fact projection also records the evidence behind the derivation.
- [Text splice](../ontology/glossary.md#term-splice) — One replacement described by its starting gap, the removed text and the inserted text.
- [Character / Cell / SPAN](../ontology/glossary.md#concept-character) — A character in authored text, its working Cell identity, or its mounted DOM representation, according to the layer.
- [IME composition](../ontology/glossary.md#term-ime) — During input method editor composition, the browser or platform maintains a provisional sequence while the user chooses the intended text.
- [Model status](../ontology/glossary.md#term-model-status) — AS-IS identifies traced behaviour at a stated baseline, TO-BE describes a proposed design, and TRANSITION relates an existing mechanism to the outcome under review.
