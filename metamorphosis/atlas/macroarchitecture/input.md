# Who owns this input?

**Phase IV refinement.** [Precedence and command contracts](../../specifications/interaction-runtime.md) · [Editor → Scry → editor](../interaction-workflows.md#scry) · [Interaction hot path](../../verification/desktop-workloads.md).

### Map 5a · Resolve intent in a focused window

**TO-BE · interactional and behavioural · L1–L4.** Scope is routing one native event to an owner. The arrows describe questions, independent of listener installation order. The [document gateway](../../archaeology/reference-anchors/INDEX.md#a09), [SDK boundaries](../../archaeology/reference-anchors/INDEX.md#a10) and [Quill adapter](../../archaeology/reference-anchors/INDEX.md#a12) motivate the proposal. Precedence among workspace-modal commands, palettes and browser-reserved keys needs review.

```mermaid
flowchart TD
    Event["Native event and composed path"] --> INPUT["INPUT · resolve boundary and modal scope"]
    INPUT --> WIN["WIN / HOST · eligible window and view"]
    WIN --> Owner["Focused mount, auxiliary surface or native control"]
    Owner -->|owns local editing or composition| Native["Native or embedded behaviour"]
    Owner -->|offers a scoped command| Command["Eligible binding in mode, block, app or shell"]
    Owner -->|declines with no host delegation| Native
    Command -->|accepted mutation| TX["TX · validated change"]
    Command -->|declined| Fallback["Next permitted scope or browser default"]
```

Declining a shortcut inside a self-managed editor can return control to its SDK. It does not give the parent permission to interpret the same event as a paragraph edit. Distinguish decline within a permitted scope, explicit delegation, consumption and an event already accepted whose operation failed. Only the owner may suppress native default when warranted. On activation, cancel obsolete chords and selections. Resolve native focus and actual event path again after asynchronous waits. [Embedded adapter](../../archaeology/reference-anchors/INDEX.md#a11)

### Map 5b · Save from a CodeMirror occurrence

**AS-IS · interactional · L2–L5.** Scope is an engaged, self-managed CodeMirror mount offering document.save. The browser owns composition. The example assumes an allowed binding and a current host. OS-level IME coverage remains incomplete in the cited qualification. [Adapter](../../archaeology/reference-anchors/INDEX.md#a11) · [Ownership report](../../../EDITOR_INPUT_OWNERSHIP_IMPLEMENTATION.md)

```mermaid
sequenceDiagram
    participant B as Browser
    participant I as INPUT · capture
    participant E as CodeMirror
    participant H as HOST · bindings
    participant S as STORE · Save
    B->>I: Key at editor
    I-->>E: Recognise SDK boundary
    E->>E: Check focus, chord<br/>and composition
    alt Eligible explicit Save
        E->>H: Dispatch once
        H->>S: Save Document
    else Local key or composing
        E-->>B: Use native path
    end
```

### Map 5c · Composition at a Quill SVG focus sink

**AS-IS · interactional and presentational · L2–L5.** Scope is composition on the SVG surface. Quill intercepts input and has a narrower script/input repertoire than native editing. Accessibility of the fallback across platforms is open. [SVG input](../../archaeology/reference-anchors/INDEX.md#a12) · [Capture interceptor](../../archaeology/reference-anchors/INDEX.md#a09)

```mermaid
sequenceDiagram
    participant B as Browser
    participant I as INPUT · capture
    participant Q as Quill SVG
    participant A as Author
    B->>I: Composition starts
    I->>Q: Offer to mount
    Q-->>A: Offer native editing for IME
    Q-->>I: Consumed
    I-->>B: Stop propagation<br/>if handled
```

| Input class | AS-IS lead | TO-BE question or invariant |
|---|---|---|
| Key, chord, palette, context menu | Bindings, mount guards, command registry, block menu | Resolve availability for this owner, let a declined action continue only through allowed scopes. Keep native controls usable. |
| beforeinput, IME, selection | Gateway, self-managed mount, selection service | Pin the editing target during composition. Commit once or cancel if the target changed. Preserve direction and native caret. |
| Pointer, touch, drag/drop | Selection gestures, Scroll trackpad, material edge controls | Claim a gesture for its lifetime. Define capture loss, multi-touch, cancellation, keyboard equivalents and drop target generation. |
| Clipboard | Gateway, Mutable interchange, embedded adapter | Local copy may stay native. For an asynchronous paste, revalidate occurrence and selection before commit. |
| Auxiliary UI | Affiliated SDK root, modal ownership and view activation | A completion popup can retain the owning editor context. An unrelated text field needs its own native behaviour. |

**TRANSITION.** Preserve the tested mount boundary and command remapping. Move feature-specific routing decisions behind explicit scoped offers only when precedence and cancellation tests cover them. Route Save by the active resource. A universal dispatcher that imports each application would reproduce the gateway's current coupling. [Review Q3](../../progress/open-questions.md#q3)

**Passports** · [INPUT](../../ontology/entity-catalogue.md#input) · [SEL](../../ontology/entity-catalogue.md#sel) · [HOST](../../ontology/entity-catalogue.md#host)

## Glossary

- [Command / Event](../../ontology/glossary.md#concept-command) — A command requests an operation that an owner can refuse. An event reports input or something that occurred.
- [Selection / caret](../../ontology/glossary.md#concept-selection) — A selection records an anchor and head in an occurrence, including direction. A caret denotes the insertion boundary of a collapsed selection.
- [Surface / Face](../../ontology/glossary.md#concept-surface) — A surface presents material. A face is a selectable side of a reversible presentation; a managed runtime surface can instead be a dialog or tool.
- [Document](../../ontology/glossary.md#concept-document) — Identifiable authored content with a live revision, bindings and views.
- [Block](../../ontology/glossary.md#concept-block) — Compositional unit encapsulating content, intrinsic behaviour and presentation, with shared infrastructure available through contracts.
- [Occurrence](../../ontology/glossary.md#term-occurrence) — One appearance of a Block or passage in a particular presentation.
- [IME composition](../../ontology/glossary.md#term-ime) — During input method editor composition, the browser or platform maintains a provisional sequence while the user chooses the intended text.
- [Model status](../../ontology/glossary.md#term-model-status) — AS-IS identifies traced behaviour at a stated baseline, TO-BE describes a proposed design, and TRANSITION relates an existing mechanism to the outcome under review.
