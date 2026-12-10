# Flint ownership and vertical caret navigation

## Integrated diagnosis

At `0834fead`, a physical Down from the end of a one-character Flint paragraph left the caret in that paragraph at UTF-16 gap 1. Up from its start left it at gap 0. Chrome reported no exception. The foundation Document already declared a sequential navigation policy. Flint's edition builder called `createViews` without its optional solver, so the mounted text received no navigation broker. The topology laboratory supplied the solver explicitly, which explains its successful cross-Block tests on the same revision. [Before observation](evidence/flint-arrows-before.json) · [Integrated driver](../../chrysalis-i/qualification/authority-coherence/flint-navigation.mjs) · [Topology lab composition](../../chrysalis-i/host/desktop.mjs)

Wiring that solver revealed a second distinction. A scalar offset describes an authored text position. A desired visual column describes a physical X position on a shaped line. Copying a scalar offset between independently wrapped paragraphs lands on the wrong line or at the wrong column. The edition now supplies its scroll container and its owning registry's solver through the HTML SDK. Existing callers that request scalar-gap transfer retain that contract. [Edition composition](../../chrysalis-i/extensions/edition.mts) · [Mounted broker](../../chrysalis-i/html/navigation.ts)

## Responsibility and dependency map

| Responsibility at the control revision | Owner after correction | Authority, failure and retirement |
| --- | --- | --- |
| One Flint starter constructed chrome, maintained folder requests and reached every tab. | The provider composes a Window and a folder browser. The browser can list the selected Cabinet and offer a filename. | A per-folder ticket belongs to one mounted container. Abort, a superseding refresh or a detached container discards a late result. The browser has no access to the tab collection. [Window](../../chrysalis-i/mutable/providers/flint-window.mts) |
| The starter's local functions shared selected tab, leases, DOM and pending I/O. | The tab owner holds membership, current selection, unavailable routes, pending work and the revision used by discard guards. | A successful acquisition mounts a client obtained with this instance's grant. A failed mount releases it. A later user tab choice supersedes an outstanding open. Publishing the selected tab does not request host activation. Actual tab selection explicitly selects its context. [Tabs](../../chrysalis-i/mutable/providers/flint-tabs.mts) |
| Save and Adoption read the same closure as the file tree and all other tabs. | The file command receives the selected file handle, four tab operations and the participant's Save, Adoption and picker operations. | Adoption retains the acknowledged destination and source revision until native handover succeeds. A failed handover leaves the old occurrence available. Final closure matches the originating file handle by identity. [File commands](../../chrysalis-i/mutable/providers/flint-files.mts) |
| The startup closure interpreted restoration data and resource offers alongside layout and keyboard commands. | Pure decoders admit Flint's persisted state and resource offers. The provider binds commands and hands admitted restoration to the tab owner. | Unsupported state fails before resource acquisition. Missing routes remain recoverable through the canonical Workspace. The generic host treats Flint state as opaque. [State](../../chrysalis-i/mutable/providers/flint-state.mts) · [Composition](../../chrysalis-i/mutable/providers/flint.mts) |
| The topology specimen could activate a target. The primary edition did not install that collaboration. | The edition supplies navigation. The mounted view reconciler publishes ordered role membership, the solver resolves policy, and the occurrence broker activates each required ancestor. | The solver still checks ancestry and entry permission. Pending activation expires on new input, cancellation, retirement or changed path. Only the admitted, mounted destination can place the caret. [Role reconciliation](../../chrysalis-i/html/views.ts) · [Solver](../../chrysalis-i/navigation.ts) · [Broker](../../chrysalis-i/html/navigation.ts) |
| The native text gateway could offer a scalar boundary position without a visual-column contract. | Each Text occurrence tracks its own preferred X and last native gap. The existing geometry service provides current caret rectangles. | Pointer input, blur, composition or a different navigation intent ends continuity. The browser's shaped hit test chooses the destination gap. An obscured or unmeasurable target keeps its valid edge caret. [Gateway](../../chrysalis-i/html/gateway.ts) · [Visual column](../../chrysalis-i/html/vertical-caret.ts) |

Tab closure, the discard-version check and release of all clients remain central to one instance because the decision depends on the whole closing group. The Window component cannot change the writer or install a canonical route. File publication cannot capture another instance's tab collection. The independent review traced a failed mount, a failed handover and normal retirement through these callers. [Independent source review](independent-review.md)

## Input, materialisation and bounded work

The browser shell offers a physical gesture to the Universal Input Gateway. An unclaimed plain arrow reaches the focused native Text gateway. A collapsed, unmodified caret can leave its Block only when the current and edge caret rectangles are on the same visual line, or the caret is already at the corresponding logical endpoint. Shift selections and composing input remain browser-owned. For a crossing, the owning registry resolves the next permitted child. The occurrence broker activates its ancestor gates, revalidates the path and focuses the resulting target. Each target converts the desired CSS-pixel X back to a native UTF-16 gap using the browser's shaped line. A short target can clip X, and an empty target accepts gap zero while preserving the preferred column for the next move. [Gateway](../../chrysalis-i/html/gateway.ts) · [Navigation solver](../../chrysalis-i/navigation.ts) · [Projection](../../chrysalis-i/html/vertical-caret.ts)

Mounted role reconciliation already enumerated its children to detect removals. Its membership map now records the existing child ordinal as its value. Navigation borrows that snapshot until the next reconciliation or unmount, so a boundary arrow visits candidates only until one admits entry. At both 16 and 8,192 siblings the adjacent traversal in each direction charged one ordinal lookup, one candidate read and zero role enumerations. The control releases the directory and verifies that the headless fallback again queries the authoritative role. [Work test](../../chrysalis-i/test/flint-navigation-work.test.mjs) · [Executed assertions](evidence/arrow-bounds.tap)

The integrated witness covers hard lines, soft wraps, motion in both directions, short and empty paragraphs, ragged lines, Document endpoints, native Shift selection and CDP-delivered provisional IME text. The retained 57.609375 CSS-pixel column returned after traversing a one-character paragraph and an empty paragraph. A real delayed Cabinet inspection also verifies that its eventual tab does not displace the user's later selection. The nested topology witness separately starts with an absent Grid, sends a vertical arrow and observes the ancestor gate materialise its destination Text. This exercises the current lazy-child contract. General viewport windowing remains an I6 roadmap item. [Integrated observations](evidence/flint-arrows-after.json) · [Gated browser witness](../../chrysalis-i/test/topology-browser.mjs) · [Nested browser result](evidence/structural-arrows.log) · [Roadmap](../../specifications/chrysalis-i/roadmap.md)

The same scholarly reading journey ran against the frozen control and revised production compositions. Both recorded zero native range reads during reference emphasis, zero file requests during the measured typing sequence and zero unrelated row mutations. The raw records include mount-to-first-ink time and individual input round trips. Browser timings reflect their runs and scheduling environment. [Control](evidence/before/reading.json) · [Revised reading](evidence/gate/sovereignty/reading.json) · [Flint typing measurements](evidence/gate/flint.json)

## Reproduction

From `metamorphosis/chrysalis-i` with locked dependencies and Chrome installed:

```sh
npm run check
npm run build:mutable
node --experimental-strip-types qualification/authority-coherence/flint-navigation.mjs
node --experimental-strip-types --test test/flint-navigation-work.test.mjs test/i3.test.mjs
npm run test:i3:browser
```

## Glossary

- [Occurrence](../../ontology/glossary.md#term-occurrence) — one mounted Block presentation with its own focus, selection and lifetime.
- [Soft wrap](../../ontology/glossary.md#term-soft-wrap) — a visual line break produced by shaping text to the available width.
- [Gate](../../ontology/glossary.md#term-gate) — an occurrence-owned operation that reveals a requested child for focus transfer.
- [Bounded work](../../ontology/glossary.md#term-bounded-work) — operation counts measured while unrelated input grows.
