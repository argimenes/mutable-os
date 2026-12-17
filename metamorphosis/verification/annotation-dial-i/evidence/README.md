# Annotation Dial I · Qualification evidence

OVID-I-003 authorised two stock browser witness families. The tested executable is `32932e8afb17c3dc59860bbf389d9511102915b9`, built in the separate review worktree. The accepted browser control is `d6343d78a57d83f366b990159323784869fd06ba`, built in a detached worktree. Both used Node 22.12.0, headless Chrome 159.0.8154.59, the stock desktop and disposable local Cabinets. [Reciprocal construction response](../construction-review.smp) · [Observed baseline](baseline.json) · [Observed candidate](stock.json) · [Asset and evidence fingerprints](provenance.json)

## Contextual authoring

The baseline offered Palette and had no Dial opener. The candidate opened the three-slot Dial from both the keyboard and a secondary pointer press over selected Text. The rendered ring centre was within one CSS pixel of a native collapsed Range at the backward selection head. The hold survived keyboard wraparound, pointer handover, neutral movement and native Bold reflow. Up/Down retained the current ring and choice. Bold wrapped the selected run from one line to two and changed existing SVG paths while the Dial held its position. Omitting an exact Italic contribution left the overlapping Italic visible. Temporary Bold omission returned the prior native metrics. Blue Underline omission left red strokes in place. Clearing exploration restored authored paths and spacing and Escape restored the exact backward selection and input focus. [Stock Bold preview](stock-preview.png)

Enter confirmed Bold once and stock Undo and Redo recovered the expected states. Cancelling a later preview preserved the Redo branch. Pointer confirmation on a fresh capture removed the exact blue Underline. The manual Save wrote the change and close/reopen restored it. Before confirmation, exploration left the dirty indicator, file bytes and observed non-GET request count unchanged. The reduced-motion run confirmed the authored action with the reveal animation disabled. [Observed candidate](stock.json)

## Coherence and economy

The split occurrence preserved its own ink during a preview. Independent pane scroll, viewport resize, competing Drawer, source revision through stock Undo, focus leaving and tab retirement each withdrew the Dial. Rapid replacement and Escape restored the invoking layout. The constrained head left a fitted rectangular menu with Palette available. Native composition and typing remained available on the peer. [Stock constrained fallback](stock-constrained.png)

After reopen, three authored red strokes used 33.3 px line spacing with a 1 px retained gutter. Temporary blue Underline raised those to 37.3 px and 5 px. On clear, each recorded red path and the prior spacing returned. A separate one-stroke fixture used tight line height to discriminate final-stroke omission. The effective blue SVG path disappeared and spacing fell from 29.85 px to 21.85 px, with the original spacing and path restored on Escape. Tightening line height was limited to that fixture. The approved native Bold metric witness changed existing paths across two lines and restored the prior paths and gutter. [Fixture and assertions](../../../chrysalis-i/qualification/annotation-dial-i/browser.mjs) · [Raw path and range observations](stock.json)

Closed-Dial observations cover three native characters in both the baseline and the candidate’s single-pane fixture. Both observed zero mounted Dials, zero non-GET requests, three page layouts and one style recalculation. Chrome's page-wide layout and style counters are in the raw records alongside these controls. They include ordinary editor and browser work in the observation interval and establish no latency or per-occurrence counter. [Baseline counters](baseline.json) · [Candidate counters](stock.json)

Source inspection traced one open Dial to one scoped input layer, one head demand, one latest requested effect and one installed effect. A private stroke uses the existing SVG owner. Lane preferences retain only displaced authored demands. Native reflow may invalidate the affected TextBlock’s demand set and may require a subsequent gutter settle. It does not run per closed-Dial keystroke. The interaction performs an exact formatting inventory on reveal and may read the invoking Block's character table once when previewing an addition. Confirmed edits keep normal writer costs. Preview has no path to Document mutation, owner history, Save, Graph/index dispatch, Cabinet scans, peer writes or full-Document snapshots. The browser witnessed no preview persistence or dirty transition and preserved Redo and peer presentation. Direct production renderer counters, internal Graph/index call counts, end-to-end keystroke latency and other engines were outside the measured observations. [Preview bridge](../../../chrysalis-i/html/segment-presentation.ts#L164) · [Occurrence geometry](../../../chrysalis-i/html/occurrence-geometry.ts#L200) · [Flint capture and dispatch](../../../chrysalis-i/mutable/providers/flint-context-menu.mts#L141)

## Review and reproduction

The stock build and Chrysalis type check passed. The 36 focused tests covered occurrence geometry, native run projection, frame coherence, Context Menu and Annotation Drawer. Semantica generation and validation agreed with source fingerprints and checked 3,144 references. The root reactive and server no-emit checks passed with TypeScript's `--preserveSymlinks` option. This review worktree links the shared dependencies. The default root check and legacy server build encountered the same `TS2742` declaration inference error for `createCavernLifecycle` across that symlink. The legacy server and project configuration have no diff from accepted main. The stock desktop build uses its own host and passed independently. [Focused transcript](focused.tap)

The implementation follows the revised scope. The renderer’s existing inspection carries the narrow capability directly from the live Text mount. The existing Context Menu lends input and retains its fallback. The geometry owner keeps an authored spacing floor and sparse lane preferences. The release path asks the current projection for measurements. CSSOM normalises the line-height spelling, so the renderer remembers the actual installed declaration when determining whether an external owner has changed it. When placement fails, the rectangular menu refits after its explanation appears. Both choices are local to the affected owners. [Construction walkthrough and History Modality](../construction.md) · [AS-BUILT Algorithmica](../construction-review.smp)

Human-legibility check followed the actual Flint caller through Text mount, Context Menu gateway, formatting decision, Layout/Measure/Paint and single writer dispatch. Breakpoints are capture, first placement, effect replacement, gutter installation, independent retirement and writer admission. Reviewed signatures keep the owner, authority, coordinates and explicit lifetime local. Case-sensitive source and glossary locators are checked against the review tree. The test uses bounded fixtures and has no production instrumentation. Independent acceptance and consolidation are pending. [Approved design](../design.md) · [Deferred Work Register](../../../semantica/deferred.md#dw-056-dial-concentric-disclosure)

From the tested worktree with its existing dependencies and Chrome installed:

```bash
npm --prefix metamorphosis/chrysalis-i run build:mutable
DIAL_ARTIFACTS=/tmp/dial-candidate node --experimental-strip-types \
  metamorphosis/chrysalis-i/qualification/annotation-dial-i/browser.mjs
```

Build the stock desktop in the detached accepted runtime worktree, then use the reviewed driver from the tested worktree:

```bash
DIAL_BASELINE_CHRYSALIS=/path/to/baseline/metamorphosis/chrysalis-i \
DIAL_ARTIFACTS=/tmp/dial-baseline node --experimental-strip-types \
  metamorphosis/chrysalis-i/qualification/annotation-dial-i/browser.mjs --baseline
```

## Glossary

- [Occurrence](../../../ontology/glossary.md#term-occurrence) is one native Text mount and its presentation lifetime.
- [Geometry demand](../../../ontology/glossary.md#term-geometry-demand) takes TextBlock-local scalar gaps through the mounted projection to local SVG coordinates. Viewport positions use CSS pixels from the viewport origin.
- [Bounded-work check](../../../ontology/glossary.md#term-bounded-work) measures the operation's work as input grows. This fixture witnesses a scoped interaction and closed typing at one size.
- [Qualification](../../../ontology/glossary.md#term-qualification) here means the authorised browser obligations and pinned observations.
