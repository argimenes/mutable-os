# Annotation Editing I · Construction review

The stock Ink Annotation Drawer is ready for independent review on `feature/annotation-editing-i`. The qualified executable is `13a4ef3ca701dbafc3f9510d3ec647cb952f6aae`. Its parent is the approved design `541cddca6d5d80dab1711f0373c76cab90421e20`, which includes accepted trunk `0638e3e20d3d0059bd2e7da9347b388e75ccf68d`. The review revision rebuilds to the same JavaScript bytes and the same CSS rules. In Flint, open an editable Ink Text view, place the caret in a mark or at an eligible gap, and use **Annotations…** or **Command+/** on macOS. The implementation uses **Control+/** on other platforms. [Commission](commission.smp) · [Semantic delta](reconciliation.md) · [Reciprocal response](review.smp)

## Stock Drawer

| Approved witness | Observed in stock Ink |
| --- | --- |
| Visual presentation | The normally placed Drawer had a compact strip of styled labels and one action row, with selected state distinct from intrinsic styling. In a narrow viewport it docked inside Flint. The Text scrollport had the same measured height with the dock open and closed. [Normal placement](annotation-drawer.png) · [Docked placement](annotation-drawer-docked.png) |
| Original region and focus | A newly encountered overlapping mark joined the strip without extending the invocation region. The original outer gap remained eligible. One further gap in the same Block, crossing into another Block, leaving a bare-caret invocation, and Escape each closed the Drawer. After moving Bold beyond the stationary caret, further commands still addressed Bold. |
| Exact authoring and persistence | Character steps, an adjacent whole word, a real Shift-click and the labelled start action reached the expected native ranges. Ordinary movement refused a saved endpoint inside a decomposed character. Explicit character-gap entry retargeted it. Moving a shared annotation's second segment preserved the first. The stock note provider created a zero-width link to an existing same-Page note. Native Undo and Redo restored the tested extents. Manual Save and cold reopening preserved the note anchor. The saved wire data retained the exact point gap and affinity. |
| Native field | A native IME composition sequence kept the colour field and Drawer open. Explicit Apply changed the authored colour. |

An early mounted run exposed a focus error. A Bold edit rebuilt source runs, and the native selection restore could move focus from the Drawer to Text. The next command then targeted Italic at the same caret. The source projection now restores DOM selection only when its Text already owns focus or focus is unclaimed. The focused regression observes no selection write while another control holds focus. The mounted sequence verifies the exact selection through repeated range changes. [Text run tests](../../chrysalis-i/test/text-run-projection.test.mjs) · [Mounted witness](../../chrysalis-i/qualification/annotation-editing-i/browser.mjs)

## Provider presentation and actions

The mounted label strip showed actual Bold and Italic styles and the themed Entity Reference SVG underline. The stock note provider supplied the dagger override. The registered Red mark used its plain label. The runner verified that the same Bold label node survived caret movement within its original invocation region. The detached label receives a caption and bounded visual inputs. It uses the existing constant native runs and scholarly stroke function. Provider installation changes and label retirement are scoped to the current strip. The presentation has no authored writer, lease or retrieval handle. [Semantex](../../chrysalis-i/mutable/annotation-drawer/AnnotationDrawer.stx) · [Label contract and view](../../chrysalis-i/mutable/annotation-drawer/annotation-drawer-contracts.mts) · [Composition](../../chrysalis-i/mutable/annotation-drawer/annotation-drawer-views.tsx)

Scry selected an admitted Entity and updated only the original reference after the caret moved to a second reference. The original extent and the second reference remained intact. A second Scry request refused the update after the original Text revision changed. CARDex independently opened the updated Entity. The stock provider binds asynchronous selection to the source owner and epoch, exact header, applicable segment and source revision, then checks current admission at delivery. [Stock provider](../../chrysalis-i/mutable/annotation-drawer/providers.mts) · [Mounted witness](../../chrysalis-i/qualification/annotation-editing-i/browser.mjs)

## DW-012 character-view demand

Chrome 158.0.8127.108 ran the same mounted Ink path with temporary counters. The fixture held a 10,560-scalar ASCII Text Block and 12 overlapping labels. Closed and open traversals used the same 16 native caret stops inside the relevant region. The closed Drawer at the candidate revision is the paired control. The accepted foundation's prior measurements remain available. [Cell Semantics II performance](../cell-semantics-ii/performance.md)

| Activity | Acquisitions | Character-reader editor reads | Cached TextBuffer returns | Full text assemblies | Segmentations | Elapsed |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| Closed, 16 caret stops | 0 | 0 | 0 | 0 | 0 | 250.1 ms |
| Closed, one text insertion | 0 | 0 | 0 | 0 | 0 | 48.4 ms |
| Open, 16 caret stops | 0 | 0 | 0 | 0 | 0 | 243.5 ms |
| Open, two explicit character moves | 2 | 2 | 1 | 1 | 1 | 127.2 ms |
| Open, a splice inside the original region, then dismissal | 0 | 0 | 0 | 0 | 0 | — |

The candidate requests the character view when an explicit boundary operation needs it. The observed caret following used indexed local Standoff reads. In two consecutive explicit operations the existing character table served the second request, and the TextBuffer returned its cached string. The measured path gives no basis for adding caching or changing the SDK. Keep the concern recorded for reconsideration if passive acquisition is introduced or representative explicit-edit demand changes. [Deferred Work Register](../../semantica/deferred.md)

To reproduce, use a disposable copy of the stock build. Initialise `globalThis.__aeiWork` with five zero-valued fields. Count `acquisitions` and `editorReads` immediately before `editor.read()` in `readCharacterStandoff`, and `segmentations` at entry to `segmentBlockCharacters`. Count `assemblies` on the cache-miss branch of `TextBuffer.readWholeText` and `cachedReads` on the cache-hit branch. Run the mounted witness with `AEI_MEASURE=1`. The buffer counters cover reads during each fixture interval. The reported elapsed values include frame pacing, browser automation and settling. They establish neither typing latency nor a statistically meaningful difference between the two traversals. The relevant splice was counted through dismissal without a timing sample.

## Review scope

- Passed TypeScript, 41 focused Node checks, Semantica validation and generated Semantex verification. The focused checks used Node 22.12.0. The mounted results and screenshots used the uninstrumented stock build in one headless Chrome installation on macOS and a disposable Cabinet. The fixture covers selected Unicode and provider cases.
- Human legibility was checked at the source decision sites. The controller owns the open occurrence, its subscriptions, its local fields and exact edit target. The placement adapter requests existing fragment geometry. The provider owns typed admission and delegated request semantics. The character view and native writer own coordinate conversion and mutation. Closed presentation installs no Drawer-specific caret or geometry observer. The work table shows when the controller acquires the character view.
- The accepted route-observer teardown defect remains [DW-013](../../semantica/deferred.md). It remains outside this qualification. The focus error discovered during this commission was fixed and retested.
- Recommend independent acceptance of the candidate within the approved six witness groups. [DW-011](../../semantica/deferred.md) records candidate fulfilment and awaits that assessment. This is a local review branch. Integration and the milestone await independent acceptance.

## Glossary

- [Occurrence](../../ontology/glossary.md#term-occurrence) — the mounted Text instance the Drawer belongs to.
- [Text gap](../../ontology/glossary.md#term-text-gap) — a boundary in one Block. Ordinary Drawer inputs count logical characters from the beginning of the Block. The measurement fixture counts Unicode scalars.
- [Affinity](../../ontology/glossary.md#term-affinity) — which side of an insertion a coincident authored point follows.
- [Bounded-work check](../../ontology/glossary.md#term-bounded-work) — an observation of work charged to an action, such as a text assembly or segmentation request.
