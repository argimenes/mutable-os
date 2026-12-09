# Architectural witness workflows

**L3–L5 · interaction, authority and lifetime.** Each workflow tests the same desktop model at a different boundary. [Anatomy regions](desktop-anatomy.md) · [Command contracts](../specifications/interaction-runtime.md#commands) · [Source witnesses](../archaeology/witnesses.md)

<a id="scry"></a>
### Editor → Scry → editor

**AS-IS sequence for the preserved-wording path, with explicit failure branches.** Selecting a candidate identifies a proposed referent. Acceptance still requires a valid source and permission to write. Search focus and selection ownership can move independently.

```mermaid
sequenceDiagram
 actor U as Reader
 participant O as Source occurrence
 participant I as Scoped input and bindings
 participant S as Scry or LER surface
 participant K as Knowledge service
 participant D as Document authority
 U->>O: Select wording and invoke linking
 O->>I: Resolve eligible owner and invocation
 I->>S: Capture source bookmark and wording policy
 S->>K: Search independent query with generation
 K-->>S: Identified candidates
 alt Source, owner or request stale
 S-->>U: Discard reply, dismiss or reacquire
 else Current and accepted
 U->>S: Choose Entity and review occurrences
 S->>D: Verify source and bind exact target
 D-->>O: Publish committed annotation and dirty state
 S->>O: Dismiss and request validated return focus
 end
```

| Stage | Owner and transition | Required input, output and failure witness |
|---|---|---|
| 1 · input ownership | INPUTCTX on source occurrence | Resolve native path, owner and modal scope. Preserve SDK/native input if occupied or composing. [W10](../archaeology/witnesses.md#w10) |
| 2 · invocation intent | Source mode | Round brackets request preserve-wording linking; command entry may explicitly open Entity linking. Literal punctuation outside recognised context stays text. [A62](../archaeology/reference-anchors/INDEX.md#a62) · [W14](../archaeology/witnesses.md#w14) |
| 3 · command resolution | INPUT/binding or local recogniser | Check allowed mode and target. Capture once. A bracket recogniser need not manufacture a global command. [W11](../archaeology/witnesses.md#w11) |
| 4 · selection capture | SEL at origin | Capture selected phrase, next word or empty boundary with Block/occurrence context and revision. Reject unsupported cross-Block or protected capture. [W14](../archaeology/witnesses.md#w14) |
| 5 · context preservation | Scry session | Keep current bookmark, literal wording, range and selected policy; query edits cannot replace captured text. Invalid source forces reacquisition. [W14](../archaeology/witnesses.md#w14) · [Source validation](../../src/features/autocomplete/index.tsx) |
| 6 · presentation | Surface lease and host | Open anchored panel under correct owner, allocate local provisional markers where applicable. On mount failure leave source reachable. [W14](../archaeology/witnesses.md#w14) |
| 7 · focus transfer | Focus service, overlay and query control | Source or query can own keyboard input as appropriate. Keep logical source while DOM focus moves. A newer owner can invalidate pending restoration. [W15](../archaeology/witnesses.md#w15) |
| 8 · knowledge query | Scry session requests knowledge reader | Query names/aliases in scoped service. New request replaces old generation. Service failure is recoverable, no Document write. [W14](../archaeology/witnesses.md#w14) |
| 9 · response | Current session/generation | Accept only live, un-aborted result. Ignore an old result after typing, closure, minimise or app change. [W14](../archaeology/witnesses.md#w14) |
| 10 · Entity selection | Researcher and interaction | Select GUID and review affected occurrences. A rename may change the label; if retired/unavailable, revalidate eligibility and offer reselection. This is a required race witness, not a proven guarantee of every UI path. [A56](../archaeology/reference-anchors/INDEX.md#a56) · [W14](../archaeology/witnesses.md#w14) |
| 11 · binding | Scry/LER delegates C05 | Require current source text, target and admissible overlaps. Batch acceptance uses reviewed occurrences. No implicit creation of an alias. [A62](../archaeology/reference-anchors/INDEX.md#a62) · [W14](../archaeology/witnesses.md#w14) |
| 12 · local mutation authority | Document transaction | Apply accepted annotation, and canonical replacement only under the corresponding explicit policy. One Undo unit. Stale or invalid batch cannot partially bind unnoticed. [W14](../archaeology/witnesses.md#w14) |
| 13 · text–graph integration | Source publishes changed membership | Dirty Document owns live Mention; workspace saved summaries may lag until manual Save/index. Preserve independent Entity identity. [A63](../archaeology/reference-anchors/INDEX.md#a63) · [W13](../archaeology/witnesses.md#w13) |
| 14 · presentation update | Active occurrence / affected dependants | Reveal the new annotation with valid occurrence-local geometry. Do not rebuild unrelated views. [A22](../archaeology/reference-anchors/INDEX.md#a22) · [W16](../archaeology/witnesses.md#w16) |
| 15 · dismissal | Scry owns release | Cancel requests, dispose provisional state, transient bindings and surface. Dismissal after commit does not reverse the accepted write. [W14](../archaeology/witnesses.md#w14) |
| 16 · return context | Current eligible host | Restore caret/selection and focus only for the valid original occurrence. If closed or switched, honour newer focus or explicitly reopen the source. [W03](../archaeology/witnesses.md#w03) · [W15](../archaeology/witnesses.md#w15) |

**Cancellation and source edits.** The inspected provisional path validates view, content, placement, inline revision, a connected eligible mount and composition state. Cancelling a link can still finish deliberate edits made to the source phrase without creating a Mention. A conflicting draft can prompt the researcher to copy the phrase before discarding it. On the commit path, a queued focus callback separately checks mount visibility and content identity. Preventing any late focus theft after a later user action is a review requirement. These are different promises from rolling back an entire editing session. [Scry capture, validation, finishDraft, cancel and restore](../../src/features/autocomplete/index.tsx)

**TO-BE focus state.** Logical anchors retain sufficient source proof while native focus may move. The current overlay can hold DOM elements/ranges; persisting or retaining those after owner release would violate the target lifetime contract. Existing occurrence and generation guards supply a better boundary. [Overlay evidence](../archaeology/witnesses.md#w15)

```mermaid
stateDiagram-v2
 [*] --> Editing
 Editing --> Captured: capture logical selection
 Captured --> Searching: focus query or controls
 Searching --> Searching: newer query generation
 Searching --> Validating: choose candidate
 Validating --> Returning: commit or cancel
 Validating --> Invalid: source proof lost
 Searching --> Invalid: origin closed or switched
 Returning --> Editing: eligible owner accepts focus
 Returning --> Released: another owner has focus
 Invalid --> Released: release and offer reacquisition
```

<a id="complements"></a>
### Six complementary workflows

| Workflow and status | What happens from entry to exit | Falsifying case and diagram |
|---|---|---|
| A · CodeMirror · AS-IS plus return contract | User engages SDK occurrence, composes locally, commits through resource bridge, navigates at a qualifying boundary and restores surrounding editor focus. SDK state can differ across occurrences at the same source revision. | With popup active or selection noncollapsed, parent navigation must not fire. A single Undo must not act twice. [Embedded sequence](../specifications/interaction-runtime.md) · [W17](../archaeology/witnesses.md#w17) |
| B · Pivot · AS-IS entry/mutation, TO-BE robust restoration | A linked Mention supplies anchor and referent. Claims panel opens shared detail. Editing a Claim targets its canonical revision; relinking targets the source Document. Dismiss panel and resume reading where still valid. | If Claim changes during draft, report conflict. Closing the originating Window cannot roll back an accepted canonical write or steal focus. [W20](../archaeology/witnesses.md#w20) |
| C · Flint/Scroll · TRANSITION | Open the same Document in both hosts or explicitly request a transfer. Shell switches eligible active owner, preserving Document identity and each view's context. | Destination refuses after preparation. Origin remains reachable. Typing in Scroll never requires invisible Flint. [Switch sequence](../specifications/desktop-runtime.md#hosts) · [W08](../archaeology/witnesses.md#w08) |
| D · CARDex → source · TO-BE with current partial paths | Resolve evidence child to identified source version. Verify against saved or live authority, select compatible host, recheck range and reveal using temporary decorations. | Reused path or dirty divergent passage gives historical/unresolved status. Current Mentions navigation and Claim evidence inspection are separate actions. [Navigation sequence](../specifications/resource-addressability.md) · [W19](../archaeology/witnesses.md#w19) |
| E · minimise / restore · TRANSITION | Mark owner ineligible for editing, suspend hidden work or release paper, retain needed session and dirty resource, then revalidate generation before remounting. | Restore after original Window generation was released. No stale bookmark may revive the old mount. [Lifecycle sequence](../specifications/desktop-runtime.md#win) · [W21](../archaeology/witnesses.md#w21) |
| F · invited AI · TO-BE | Proposal includes resource, action, base revision, scope and attribution. Local authority checks grant and current state at execution. Declined proposal has no authored effect. | Human edits, revokes grant or closes view during proposal. Show a fresh diff or reject; record accepted actor, source proof and undo/receipt at the appropriate owner. [W22](../archaeology/witnesses.md#w22) |

**TRANSITION · Pivot.** Canonical writes do not take their revision or authority from the panel's geometry.

```mermaid
sequenceDiagram
 actor U as Reader
 participant M as Mention occurrence
 participant P as Pivot
 participant K as Canonical authority
 U->>M: Invoke Pivot on bound Mention
 M->>P: Anchor, target Entity and context
 P->>K: Read Claim and current revision
 U->>P: Change expression or create assertion
 P->>K: Submit scoped intent and revision if editing
 K-->>P: Accepted receipt or conflict
 P-->>M: Dismiss and validate return target
```

**TO-BE · locally authorised AI.** Suggestion, delegated execution and acceptance are separate events. Scope can restrict reading as well as writing. An external provider can stop without blocking ordinary editing.

```mermaid
sequenceDiagram
 actor H as Human
 participant A as AI
 participant L as Local operation authority
 participant V as Affected views
 H->>A: Grant bounded task or request suggestion
 A->>L: Propose edit with resource scope and base revision
 opt Review required
 L->>H: Show attributed diff and source proof
 H-->>L: Accept or decline
 end
 L->>L: Recheck grant, revocation and current revision
 alt Admitted
 L-->>V: One accepted change and scoped notification
 else Stale or denied
 L-->>A: Reject or request refreshed proposal
 end
```

For accepted Document edits, preserve Document history and manual Save. For canonical knowledge, use current revision and operation receipt. Detailed multi-operation Undo, revocation races and authorisation of autonomous changes require human review. [Earlier collaboration decision](../decisions/register.md#adr-005)

## Glossary

- [Witness](../ontology/glossary.md#term-witness) — In the archaeology records, a witness states what a cited artifact demonstrates and where that inference stops.
- [Command](../ontology/glossary.md#term-command) — A request to perform an operation.
- [Entity / Mention](../ontology/glossary.md#concept-entity) — An Entity is an identified referent. A Mention is source evidence that particular wording or an authored range refers to it.
- [Placement / occurrence](../ontology/glossary.md#concept-placement) — A placement records participation in an authored arrangement. An occurrence is one appearance of content in a presentation and has its own mounting lifetime.
- [Claim / Claim Qualifier](../ontology/glossary.md#concept-claim) — A Claim is an authored assertion. A Claim Qualifier connects that assertion with a qualifying Entity and its role.
- [Document](../ontology/glossary.md#concept-document) — Identifiable authored content with a live revision, bindings and views.
- [Model status](../ontology/glossary.md#term-model-status) — AS-IS identifies traced behaviour at a stated baseline, TO-BE describes a proposed design, and TRANSITION relates an existing mechanism to the outcome under review.
