# Input ownership, commands and notifications

**INPUT · L2–L5 · TRANSITION.** One protocol must let handlers agree who may act. Ordinary character insertion needs the identified local editing authority and correct immediate feedback. It need not visit every layer that can register a shortcut. [Formal entities](../ontology/runtime-passports.md#inputctx) · [Existing gateway](../archaeology/reference-anchors/INDEX.md#a09)

<a id="precedence"></a>
### Context and contract for one action

The context includes active workspace and eligible Window, app session, host, Block occurrence, embedded control, current mode, composition or pointer lease and selected material. Visual focus is a cue, DOM focus is the native recipient, logical focus identifies the user's working origin, and command context supplies its target. A selection has its own owner. Input delivery and authority to mutate must each be established. Example: an arrow inside Scry's query input can move the native caret while the bookmark still identifies source text. A selected Entity does not authorise changing the Document.

**TO-BE protocol.** Accept means a handler takes responsibility for this action. Consume means stop further routing when warranted. Preserve-native leaves the default behaviour intact. Decline ends this offer; the context determines whether another scope may be offered the action. Delegate explicitly hands a named eligible intent to another owner. Override requires a declared scope and exception, such as an eligible workspace-modal restriction. A handler can resolve a shortcut into CMD without moving text input into the command path. If an accepted command fails, report failure once. Retrying another handler could repeat an already-committed operation. Exact outcome names and system-reserved overrides remain open.

**TO-BE · input and modal state.**

```mermaid
stateDiagram-v2
 [*] --> Available
 Available --> Local: eligible focused occurrence
 Local --> Composing: start composition
 Composing --> Local: end or cancel at same owner
 Local --> Delegated: explicit eligible host action
 Delegated --> Local: handled or reported failure
 Local --> Available: release or owner invalid
 Composing --> Available: owner destroyed and composition cancelled
```

```mermaid
stateDiagram-v2
 [*] --> Unrestricted
 Unrestricted --> OwnerModal: open owner dialog
 Unrestricted --> WorkspaceModal: open workspace dialog
 OwnerModal --> OwnerModal: push or pop nested dialog
 OwnerModal --> WorkspaceModal: workspace dialog above owner
 WorkspaceModal --> OwnerModal: valid owner modal remains
 WorkspaceModal --> Unrestricted: release final modal
 OwnerModal --> Unrestricted: release final owner dialog
```

| Input conflict and guard | Accepted owner and allowed fallback | Verification and unresolved policy |
|---|---|---|
| Plain typing / beforeinput, IME or dead key inside native text, SDK or a query field | Native/SDK composition stays with its current sink. A committed text operation goes once to the resource owner. Browser editing in an ordinary input remains local. | Open a modal or close the origin mid-composition. Avoid duplicate insertion and parent shortcuts. Full OS/assistive matrix remains open. |
| Global shortcut while a modal is active | Check modality before unrelated Window actions. Modal navigation/dismissal is local. Browser/OS-reserved input may never be delivered. | A nested dialog returns focus to the previous eligible owner. Human policy needed for which environment shortcuts can pre-empt it. |
| CodeMirror arrows, completion popup, remapped Save | SDK owns navigation and active popup. Delegate Save only if allowed, current and outside composition. A single collapsed selection at an actual edge may request an adjacent editable Block. | Two selections, Shift+arrow or active autocomplete must preserve local handling. Failure after accepted Save gets one error. [W10](../archaeology/witnesses.md#w10) |
| Editor mode versus binding in parent | Offer the mode only for its interaction and current source. If declined, follow declared eligible scopes. Scope release cancels pending chords. | Scry boundary keys affect the source only when its editor owns them. Query-field editing remains native. [W14](../archaeology/witnesses.md#w14) |
| Pointer/mouse/touch, resize, selection or app gesture | Hit-test local eligible surface under modal constraints. Pointer capture owns the gesture until commit, cancellation or capture loss. Touch scrolling and assistive activation can use platform behaviour. | Keyboard movement/resizing must invoke equivalent intent. On blur/capture loss discard preview. Multi-touch arbitration across nested surfaces remains open. [W04](../archaeology/witnesses.md#w04) |
| Drag/drop and clipboard | Source provides data; drop or paste destination validates type, permission and still-current selection. Native control/SDK copy can remain native. | Stale paste after switch must not insert at a replacement caret. A rejected drop leaves the previous composition intact. |
| Context menu / command palette / toolbar / screen reader | Build applicable actions for a captured target. The control owns navigation. Command authority rechecks eligibility when invoked by keyboard, pointer or accessibility action. | Cancel leaves source selected where still valid. Menu focus must not redirect the operation to the toolbar itself. |
| App gesture inside an embedded view | Use approved host delegation or stay inside local control. Mere bubbling is insufficient evidence of permission. | Check iframe boundaries, passive mode, protected source and disabled provider. Native/platform limits require explicit fallback. |

### Entering a submode

Keep the logical source in the enclosing occurrence while a popup takes DOM focus and input ownership. Resolve a child’s bindings at entry. Recheck the source on acceptance or return. A mode can change how Enter is interpreted, while independent authoring intentions can add bold and italic to an ordinary insertion. [Interaction model and lifecycle](../atlas/interaction-mutability.md) · [SDK contribution contracts](sdk-interactions.md)

### Embedded editor and history boundaries

**AS-IS · CodeMirror with the input adapter.** Capture resolves actual event path and current mount. SDK focus, completion state, current generation, editability and composition determine whether host actions are eligible. The standoff CodeMirror controller bridges accepted logical changes to canonical state and reconciles other SDK occurrences. It associates selections with canonical history changes. The current standoff CodeMirror UI explicitly routes history.undo and history.redo to its editor repository. That identifies the concrete receiver. It does not establish a private per-Block undo stack or that every interleaved repository operation belongs to the focused Block. Choosing the intended Undo target after another Document or occurrence commits remains a Phase VI decision. [CodeMirror history adapter](../../src/features/standoff-code-mirror/ui.ts)

The embedding contract admits SDK-specific editing without requiring the source model to retain CodeMirror state. [W10](../archaeology/witnesses.md#w10) · [W17](../archaeology/witnesses.md#w17)

```mermaid
sequenceDiagram
 participant U as User
 participant E as SDK occurrence
 participant I as Scoped input adapter
 participant D as Document authority
 U->>E: Enter Block and focus SDK
 E->>I: Engage current mount
 U->>E: Compose or edit locally
 E->>D: Commit one admitted logical edit
 D-->>E: Revision and scoped history result
 U->>E: Arrow at collapsed boundary
 E->>I: Offer navigation if no composition or popup
 I-->>U: Focus eligible adjacent Block or stay local
```

**TO-BE activation contract.** Registering a mount does not grab focus. Engage after actual focus, keep affiliated SDK popup input local, disengage on valid transfer, dispose on unmount. A return request uses a validated surrounding bookmark or a current adjacent target. It cannot revive an unmounted SDK. Native standoff input commits through the Document and maintains its own selection. Quill translates supported SVG editing through a focus sink and offers native editing for unsupported composition. Verify keyboard access, text direction and native IME separately for all three. [W18](../archaeology/witnesses.md#w18)

```mermaid
stateDiagram-v2
 [*] --> Registered
 Registered --> Engaged: verified native focus
 Engaged --> Auxiliary: affiliated SDK popup
 Auxiliary --> Engaged: popup closes and owner current
 Engaged --> Registered: boundary transfer or blur
 Auxiliary --> Registered: owner loses eligibility
 Registered --> Released: unmount
 Engaged --> Released: unmount and cancel
```

| Undo/Redo context | Responsibility and admission |
|---|---|
| Native text or structural Block edit | Owning Document history reverses an accepted transaction. Restore source selection where supported. Keep other Documents independent. |
| Embedded editor | Resolve the focused owner's declared history action. The standoff CodeMirror bridge reconciles canonical changes. SDK-local transient query/selection states may follow local controls. Never apply both SDK and Document Undo for one request. |
| App or layout | Space layout and app drafts may have their own history. Minimise/reveal and temporary focus are presentation actions. Name the affected context before accepting Undo. |
| Semantic record | Canonical service validates record and aggregate revisions. Audited recovery or compensation differs from Document Undo. A Scry-created Entity may survive undoing its source Mention. |
| Cross-resource, workspace or AI change | Guard each affected authority. An accepted AI Document edit participates in the relevant Document history, with origin recorded where appropriate. A suggestion or failed import has no accepted edit to undo. Grouping, compensation and redo after intervening edits return in Phase VI. |

<a id="commands"></a>
### Commands, operations and event contracts

A physical event carries input. A gesture groups events over time. A shortcut maps eligible input to an intent. A command exposes a named action with context. An operation applies domain rules. A mutation is an accepted change of authoritative state. A query reads. A notification reports a change already made. These distinctions describe responsibilities. A local command can call its operation directly and an ordinary edit can invoke a bounded resource operation without global command lookup. [W11](../archaeology/witnesses.md#w11) · [W12](../archaeology/witnesses.md#w12)

**TO-BE · command dependency view.**

```mermaid
flowchart LR
 G["Key or gesture"] -->|eligible binding| C["CMD with target and arguments"]
 M["Menu, palette or contextual control"] -->|same intent| C
 A["Authorised AI or programmatic caller"] -->|scoped request| O["Resource or semantic operation"]
 C -->|validate and invoke| O
 O -->|committed change| N["Scoped notification"]
 Q["Query"] -->|read| V["Result with scope and freshness"]
```

The following contract IDs identify reviewable behaviour. Existing command IDs are shown where applicable; proposed logical commands need no global registration. Current CommandRegistry checks ID uniqueness, lifecycle permit, authoring permission and target-specific preconditions. Validation at execution remains essential for asynchronous paths. [W12](../archaeology/witnesses.md#w12)

| Contract, entry and target | Inputs, capability and precondition | Authority, result, failure and recovery |
|---|---|---|
| <a id="c01"></a>C01 · window.minimize, titlebar/menu → WIN | Current generation, permitted owner and presentation. | Changes visibility and focus eligibility; preserves dirty Document. Restore presentation through lifecycle, independent of Document Undo. |
| <a id="c02"></a>C02 · Scry capture or dismiss, shortcut/inline → occurrence | Writable supported text for binding, valid selection or word, current mode and generation. | Interaction owns query, marker and dismissal. Cancel releases local state. A stale origin cannot restore focus or mutate text. |
| <a id="c03"></a>C03 · navigate to cited passage, detail/reader → REF | Scoped identity, proof, coordinate, available host and read permission. | Read and present verified source or return historical, ambiguous, unavailable or forbidden. Selection changes only. Universal direct evidence action is proposed. |
| <a id="c04"></a>C04 · discover Entity, Scry/Pivot → knowledge query | Scope, name/alias or filter, current generation and query service. | Read-only result; ignore stale or aborted reply. Failure or partial coverage is visible. |
| <a id="c05"></a>C05 · bind Mention, Scry/LER → source Document | Reviewed range(s), wording policy, Entity identity and current write authority. | Commit one local Undo unit. Dirty Document, changed reference membership. Stale selection/target prevents commit. New Entity creation is independently attributable. |
| <a id="c06"></a>C06 · create/modify Claim, Pivot/CARDex → semantic authority | Typed fields, participants, actor/operation context and expected affected revisions. | Canonical result or conflict. Preserve receipt, report failure, recover at record authority. Dismissing a panel is independent. |
| <a id="c07"></a>C07 · transfer a retained Document presentation, Switch → two hosts | Source lease, compatible target, reservation and guards. | Validate and attach or roll back; preserve source history. A separate cross-Document Block move mutates both owners and needs an explicit future atomicity/Undo policy. |
| <a id="c08"></a>C08 · restore arrangement or change workspace → desktop | Valid descriptor, scope, admission checks, guards and current restore generation. | Reconstruct eligible views, report unavailable ones, cancel stale work. It cannot silently save a dirty Document. |
| <a id="c09"></a>C09 · delegated AI edit → Document or semantic record | Named grant, target, base revision, proposed change and attribution. Check scope/revocation at acceptance. | Stage/reject or admit through normal authority with history/receipt. Stale proposal returns for review. No synthetic input event required. |
| <a id="c10"></a>C10 · document.save, keyboard/menu → active Document | Resolve opened filename, correct host/resource, write permission and current binding. | Persist Mutable JSON on explicit Save. Failed Save remains dirty and reports the cause. Save itself creates no new text edit. [Save evidence](../archaeology/reference-anchors/INDEX.md#a24) |

**AS-IS event mechanisms.** InputGateway routes actionable input; ModelEventBus publishes beforeChange, afterChange and textChanged to category subscribers and isolates handler errors. AnnotationRangeEvents supports occurrence-and-range-keyed watches and uses indexed boundaries for caret transitions. LeafGateway routes supported navigation between specific endpoints. Window focus/registry changes, semantic mutations and local view invalidations have different payloads and owners. Neither a single mandatory event bus nor a guaranteed total order across services follows. [W13](../archaeology/witnesses.md#w13) · [Leaf gateway](../../src/runtime/leaf-events.ts)

**TO-BE notification contract.** Commit at the authoritative owner before reporting success; label pre-change observations explicitly. Deliver to live subscribers of affected scope, coalesce equivalent invalidations only where semantics permit, and allow listeners to ignore duplicate/stale revisions. Handle listener failure separately from command failure. A listener initiating another mutation must submit a new validated operation; prevent echoing peer updates back into their origin. Release subscriptions on owner teardown and guard pending callbacks by generation. Verify a nested write, duplicate result, listener exception and subscriber disposal during delivery. An ordinary keystroke must not wake unrelated windows or rebuild a backlink inventory. [Bounded-work checks](../verification/desktop-workloads.md)

## Glossary

- [Command](../ontology/glossary.md#term-command) — A request to perform an operation.
- [Document](../ontology/glossary.md#concept-document) — Identifiable authored content with a live revision, bindings and views.
- [Selection / caret](../ontology/glossary.md#concept-selection) — A selection records an anchor and head in an occurrence, including direction. A caret denotes the insertion boundary of a collapsed selection.
- [Capability / permission](../ontology/glossary.md#concept-capability) — A capability makes an operation available for a target. Permission determines whether the current caller may invoke it.
- [Standoff](../ontology/glossary.md#term-standoff) — Storing an annotation separately from its source text and tying it to a range or point.
- [Entity / Mention](../ontology/glossary.md#concept-entity) — An Entity is an identified referent. A Mention is source evidence that particular wording or an authored range refers to it.
- [IME composition](../ontology/glossary.md#term-ime) — During input method editor composition, the browser or platform maintains a provisional sequence while the user chooses the intended text.
- [Model status](../ontology/glossary.md#term-model-status) — AS-IS identifies traced behaviour at a stated baseline, TO-BE describes a proposed design, and TRANSITION relates an existing mechanism to the outcome under review.
