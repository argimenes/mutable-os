---
id: INTERACTION-MUTABILITY-ATLAS
model: TRANSITION
source_revision: 4e74b83
entities: [INPUT, INPUTCTX, OCC, SEL, CMD, PROP]
nexus: [NP07, NP08]
structures: [DS11]
cadences: [CC04]
---
# Whose input is it, and what does the user intend?

A scholar selects “Flor.” in a letter and opens Scry to link it to Florence. The query field can hold “Firenze”, the result list can have Florence selected, and the letter can still have “Flor.” selected. Moving DOM focus between those controls must preserve the source, the direction of its selection and the intention to link the existing wording. Only confirmation at the source owner can create the Mention. [Scry qualification](../../docs/development/scry/SCRY_PROVISIONAL_CELLS_QUALIFICATION.md) · [Input ownership](../specifications/interaction-runtime.md#precedence)

## Recovered mechanisms

| Witness | What it establishes | Consequence for reconstruction |
|---|---|---|
| Gateway, bindings and handler audit | Document capture and the composed event path resolve the mounted occurrence and its input policy. Standoff text, a native field and a self-managed widget have different routes. Bindings have scopes, remapping, conflicts and chord cancellation. | Retain the direct text route. The gateway already contains editor-specific branches and optional completion callbacks. New contributions need an owned registration path so that adding a mode can stay local to the feature. [Architecture](../../docs/architecture/INPUT_COMMANDS_AND_KEYBINDINGS.md) · [Handler audit](../../docs/development/INPUT_HANDLER_AUDIT.md) · [Gateway](../../src/input/gateway.ts#L147) |
| Speedy Property extension | With the extension flag enabled, insertion examines Properties starting on the right neighbour and ending on the left neighbour. Matching boundaries move to the inserted Cell and their span ranges update. The helpers filter the master Property collection. | This is an augmenting operation on the ordinary insertion. Independent bold/italic intentions and explicit consent to extend a particular hyperlink are proposed refinements. The resident boundary arrays can identify candidates directly. [Insertion hook](../../src/library/original/modules/speedy/editor-new-2.js#L3107) · [Endpoint helpers](../../src/library/original/modules/speedy/editor-new-2.js#L3175) |
| Scry and specialist input | Scry captures a source, distinguishes an independent query and delegates Entity resolution to a single owner. The provisional path renders temporary delimiters and can commit the final phrase and reference together. CodeMirror checks composition, popup state, selection and boundaries before offering host navigation. | A child control can take input without inheriting the source's mutation authority. Retain the bookmark across that handoff and discard late replies. [Scry coordinator](../../src/features/autocomplete/index.tsx#L82) · [Provisional qualification](../../docs/development/scry/SCRY_PROVISIONAL_CELLS_QUALIFICATION.md) · [SDK boundary checks](../../src/input/code-mirror-input.test.ts) |
| Existing meanings of “mode” | A Block Mode can reside in the authored payload. A Caret Mode selects a session focus provider and visual effect. A binding preference may persist across sessions. | Preserve each under its existing owner. Selecting an input submode or toggling a typing intention does not by itself write a Block Mode, an annotation or a preference. [Block Modes](../../BLOCK_MODES_IMPLEMENTATION_REPORT.md) · [Caret Modes](../../src/runtime/caret-modes.ts) · [Binding preferences](../../src/input/bindings.ts) |

## Read an event at the right boundary

A physical keystroke, pointer contact or switch activation is an input source. The browser may deliver a key event, composition, text edit or accessible control action. A key-down is insufficient evidence of the string to insert. **DOM focus** identifies the native recipient. **Native behaviour** includes caret movement, selection, candidate choice and the default action of a control. The **logical interaction context** identifies the task, occurrence and intended operation. Its **logical selection** can remain in the source while the focused control has a selection of its own. **Input ownership** identifies who may interpret this event. **Mutation authority** identifies who may accept the resulting change to the resource.

For each event, establish the eligible surface from its route and live ownership. Honour modal boundaries, native fields, active composition and pointer capture. Consult the active local interpretation only for events it claims. Ordinary insertion can reach its local editor directly. A control can preserve the native default, consume an accepted action, decline within its scope or explicitly delegate a named intent to an eligible host. A declined SDK key may still belong to the SDK. Prevent the default only when an owner takes responsibility for replacing it. An accepted action that fails reports the failure once. [Desktop precedence and accessible controls](../specifications/interaction-runtime.md#precedence)

<a id="intentions"></a>
## Two kinds of intention

An **interpretive mode** selects the current meaning of an event. Enter can choose a Scry candidate, accept an IME candidate or insert a paragraph, depending on its owner. An **augmenting mode** adds a consequence to an otherwise ordinary operation. Bold and italic can each extend an annotation over the same insertion. The directed selection, its input owner and its active augmentations belong to a particular interaction environment. A second occurrence of the same Block can have different intentions.

| Situation | Proposed policy and durable result |
|---|---|
| Slash command | Enter at an eligible editable source on a recognised trigger. Capture the invocation range and intended command. Within the chooser, arrows select a row and Enter invokes one eligible action. An argument chooser may become a child. Escape from that child returns to the command with its arguments intact. At the root, cancel provisional command input under its declared literal policy. Preserve unsupported literal input. Recheck the source before consuming authored invocation text. [Current command path](../../src/features/autocomplete/index.tsx#L126) · [Literal and stale cases](../../src/application/scry-passage-navigation.test.tsx) |
| Bold and italic extension | Arm each style independently at a collapsed caret. An accepted insertion creates or extends the intended occurrences under their type and edge policies, together with the text in one history action. Turning italic off leaves bold armed. Cancelling before insertion creates no empty annotation. A query field receives neither augmentation. A new selection requires fresh applicability. |
| Explicit hyperlink extension | At a link edge, identify the precise occurrence, target and edge to extend. Inserting outside it stays ordinary unless explicitly armed. Bold and italic may coexist with a link extension. At a boundary between different targets require a choice. Disarm on caret departure, invalidated endpoint, source switch or explicit exit. Never guess a URL from an adjacent link. |
| Scry search → Entity selection | Keep source owner, directed range, revision, mention-versus-replacement policy and intended operation in the parent. The child owns query text, candidate ID and pending replies. Back restores the parent's query and valid source. Accept in mention mode preserves source spelling and adds the chosen GUID. Square-bracket completion can substitute the canonical name. Under the qualified provisional policy, cancelling keeps deliberate phrase edits as plain text, removes temporary brackets and creates no reference. [Qualified exit rules](../../docs/development/scry/SCRY_PROVISIONAL_CELLS_QUALIFICATION.md) |
| Specialist Block | Enter CodeMirror on actual SDK focus. Preserve native navigation and affiliated completion controls. Offer a host edge-navigation action for a single collapsed caret at a verified boundary if the SDK is eligible to yield. Shift-selection, active completion and composition stay local. A remapped Save can be delegated once to the current Document. [CodeMirror adapter](../../src/input/code-mirror-input.ts) |
| IME composition | Pin the composing sink and its preimage. Give the platform its update and candidate keys. A supported session can preserve armed styles for final accepted text. Apply them once, without creating an annotation per provisional update. On cancellation remove the draft. If the source or owner becomes stale, stop or recover explicitly. Resuming another owner must never replay the prior composition into it. [Gateway composition handling](../../src/input/gateway.ts#L347) |
| Spatial manipulation | Pointer capture gives the gesture owner its move and release events. Keep origin, coordinate space and preview displacement local. Release at a valid destination proposes one placement mutation. Escape, lost capture or removed placement discards the preview. Provide a keyboard move/resize action and an accessible cancel path with the same authority and completion rules. [Pointer and touch contract](../specifications/interaction-runtime.md#precedence) |

## Hierarchy, concurrency and lifecycle

Harel’s 1987 statecharts add hierarchy, concurrency and communication to state-transition diagrams. Hierarchy expresses retaining an enclosing editor or search context while a child handles a narrower task. Orthogonal regions express independent intentions such as bold and italic. Their synchronising event here is the insertion the resource accepts. These diagrams specify observable behaviour and leave the runtime representation open. [Harel, *Statecharts: A Visual Formalism for Complex Systems*](https://www.sciencedirect.com/science/article/pii/0167642387900359)

```mermaid
stateDiagram-v2
    [*] --> Editing
    Editing --> Scry: invoke at source
    state Scry {
        [*] --> Query
        Query --> ChooseEntity: inspect candidates
        ChooseEntity --> Query: back
    }
    Scry --> Editing: accept or cancel at valid origin
    Scry --> Released: origin lost
    Editing --> Released: close occurrence
```

The chart shows interpretive ownership. In the enclosing editor, bold and italic each independently range over armed and disarmed. Opening Scry suspends their application to source typing. Text entered into its query changes only the query. Returning to a still-valid source can restore the prior intentions. A successful commit on behalf of Scry follows the selected Scry operation’s Property policy. The query’s keystrokes are never replayed as source typing.

| Transition | Responsibility and trust point |
|---|---|
| Enter / nest | Validate scope, host and required capability. Capture resource, occurrence generation, expected source revision, directed bookmark and intended operation. Install the child only once its binding and exit path are usable. Failed entry leaves the parent active. |
| Suspend / resume | Retain the parent and its compatible intentions. Pause its input and obsolete asynchronous work. On return recheck ownership, modal eligibility and source continuity. Map the bookmark only through a known accepted edit map. Request reselection if continuity is lost. |
| Accept / exit | The child proposes its operation using the captured source. Validate live permission and preimage at the resource owner. On success publish once, release the child and restore eligible focus. A retryable failure can keep the child open with a visible reason. |
| Cancel / invalidate | Cancel the deepest eligible owner first. Its declared draft policy determines whether deliberate text edits survive. Withdraw previews, release captures, cancel chords and reject late results. A closed mount, withdrawn provider, ambiguous range or revoked permission cannot silently retarget a pending action. |
| Delegate | Offer one named action to a specified owner, including its target and scope. The origin retains responsibility for unclaimed native input. Recheck live eligibility before invoking a retained binding. Never fall through to a second mutation after acceptance. |

For accessibility, expose mode name and relevant entry/exit actions in a discoverable control. Make chooser results and selection available to assistive technology, keep Tab and Escape behaviour predictable within the active widget, preserve keyboard equivalents for pointer-only gestures and restore focus to a live, meaningful control. If the original control was removed, use an eligible enclosing control and explicitly mark the source unresolved. Real platform IME candidate windows, dead keys, screen readers and touch capture loss require platform qualification. [Desktop verification](../verification/desktop-workloads.md)

### Verification at the inspected revision

At `4e74b83`, 86 tests passed across eight existing suites for remappable bindings, CodeMirror input, runtime and mounted Caret Modes, Scry passage navigation, provisional Cells and their integration, and selection gestures. These fixtures cover conditional delegation, stale sources, cancellation, native data retention and selected bounded-work checks. The proposed orthogonal style/link contract and nested SDK lifecycle still require qualification. [Bindings](../../src/input/bindings.test.ts) · [Mounted Caret Modes](../../src/rendering/caret-modes.test.tsx) · [Scry passage navigation](../../src/application/scry-passage-navigation.test.tsx) · [Provisional integration](../../src/features/autocomplete/provisional-integration.test.ts) · [Selection gestures](../../src/input/selection-gestures.test.ts)

[Interaction state and candidate Nexus Points](data-structure-passports.md#ds11) · [Transition cadence](coherence-cadence-passports.md#cc04) · [Prospective SDK](../specifications/sdk-interactions.md)

## Glossary

- [Nexus](../ontology/glossary.md#term-nexus) — An operation whose simplicity, correctness or cost disproportionately affects surrounding code.
- [Selection / caret](../ontology/glossary.md#concept-selection) — A selection records an anchor and head in an occurrence, including direction. A caret denotes the insertion boundary of a collapsed selection.
- [Command / Event](../ontology/glossary.md#concept-command) — A command requests an operation that an owner can refuse. An event reports input or something that occurred.
- [Qualification](../ontology/glossary.md#term-qualification) — Checks and evidence used to judge whether the stated requirements were met.
- [Placement / occurrence](../ontology/glossary.md#concept-placement) — A placement records participation in an authored arrangement. An occurrence is one appearance of content in a presentation and has its own mounting lifetime.
- [Endpoint affinity](../ontology/glossary.md#term-affinity) — The side of a gap an endpoint follows when text is inserted exactly there.
- [IME composition](../ontology/glossary.md#term-ime) — During input method editor composition, the browser or platform maintains a provisional sequence while the user chooses the intended text.
- [Model status](../ontology/glossary.md#term-model-status) — AS-IS identifies traced behaviour at a stated baseline, TO-BE describes a proposed design, and TRANSITION relates an existing mechanism to the outcome under review.
