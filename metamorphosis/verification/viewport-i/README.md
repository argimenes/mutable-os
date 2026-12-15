# Viewport I · Whole-Block demand in stock Flint

The Human Architect approved the Viewport I requirements and its three-witness browser budget. The exact Transclusion III executable `a61601c28d8b31745a72fa30901573c6b04b9295` and evidence `7b7050c3f05a1e1b696a31454a2adb55b631455f` were consolidated through `4234ee4386988c482500d837c58660e94093f8cf`. Accepted `main` and the annotated `transclusion-iii` milestone identify `7146d9f29971340a62a63de849bf948a67e59ed4`. DW-027 is closed for the accepted mounted ordinary Text Echo. Viewport I was tested at `c9ce226fbd8148748bd2fae82e5f71c63f8e0cfe` and is submitted on `review/viewport-i-whole-block`. [Commission](commission.smp) · [Transclusion III acceptance](../transclusion-iii/acceptance.md) · [Semanticate review](review.smp)

## Presentation and logical access

Stock Flint opts its native Document root content role into a viewport per presentation. A role directory keeps native Block order, and CSS-pixel estimates give unmounted rows a provisional scroll footprint. ResizeObserver samples mounted wrappers. The shared frame coordinator updates only sampled extents and reconciles the next viewport window. The local estimate starts at 44 CSS pixels per row, with 180 pixels of overscan beyond each viewport edge. These are provisional policies for ordinary Flint paragraphs. The window also retains focused or composing rows, selection endpoints, a pointer origin during active selection and a pending explicit reveal. Each hoisted root child uses its registered view and existing lifetime. If it owns a nested composition, its internal view mounts whole. [Assessment and historical flow](design.md) · [Viewport controller](../../chrysalis-i/html/block-viewport.ts) · [Root role integration](../../chrysalis-i/html/views.ts)

The existing navigation broker still resolves native logical topology. Its root activation gate hoists a demanded child before the native caret receiver acts. An explicit edition query can read an offscreen native Text and reveal it on navigation. Document-wide passage and mention reads use a logical inventory where viewport demand is installed. Geometry is available for live occurrences through the existing Text path. The Document continues to own its authoring, Standoff, history, dirty state and saved images. Unhoisting a Text Echo closes its dependent occurrence and offer. A later hoist checks current source access through the accepted Transclusion Gateway. [Logical access and exact reveal](../../chrysalis-i/extensions/edition.mts) · [Instrument reads](../../chrysalis-i/extensions/edition-context.mts) · [Echo lifetime](../transclusion-iii/README.md)

## Three qualified witnesses

Chrome 159.0.8154.59 ran the stock Flint and Document Gateway composition headlessly with real layout and browser input, a 1140 × 570 CSS-pixel browser viewport and disposable native storage. The baseline mounted every logical Block in both files. Its ordinary wheel turn neither mounted nor retired a row. [Baseline browser result](baseline-browser.txt)

| Witness | Candidate observation |
| --- | --- |
| V-I-1 · Demand and work | Documents with 64 and 128 logical Blocks both settled at 10 mounted views initially. After a 760 CSS-pixel wheel request both had 15 mounted views. A MutationObserver recorded 15 newly attached wrappers, 10 detached and zero wrappers both attached and detached in each observed scroll. The unrelated logical population doubled with no increase in the measured view changes. |
| V-I-2 · Navigation and authoring | An actual ArrowRight moved from p26 to p27, which had no DOM before transfer. Chrome reported a backward selection from UTF-16 gap 2 to gap 0. Native replacement and Undo restored the expected text. p27 stayed mounted and focused during passive scrolling. A native edit to absent p90 appeared when its view hoisted. |
| V-I-3 · Presentation lifetime | Scrolling out p22 removed its DOM and its registered Standoff Range. p23's old Echo connection retired. A source edit during its absence dirtied the source only. Returning created a fresh connection, showed current source text and re-created the authored range on the new occurrence. Both receiving Block identities and the exact binding survived, with receiver revision 0, unchanged history and a clean dirty flag. |

The scroll witness counts DOM wrapper changes, not latency or every layout read. Initial native loading and row-directory construction still follow logical population. Ordinary viewport updates read the scrollport and role origin and use prefix lookup and samples from mounted rows. Ordinary edits retain the existing native delta and geometry paths. The known height of an absent row is a coarse footprint, including after width or content changes until it remeasures. Exact input and Standoff mapping use the mounted view. The qualification covers the existing Block-local editing and directed selection contract. It does not measure long nested compositions, actual IME on multiple browser engines, partial Text shaping or split panes. [Candidate browser observations](candidate-browser.txt) · [Bounded work and known limits](design.md)

Seventeen selected regressions passed, including the mounted Echo suite, saved reference continuity, native selection, Drawer region behavior, frame and geometry lifetime, and ordinary-input work bounds. TypeScript, the stock Mutable build and Semantica validation passed. The Transclusion III CARDex and route-admission issues remain separately documented. [Regression TAP](regressions.tap) · [Known issues](../transclusion-iii/README.md#three-qualified-witnesses)

## Review and roadmap

The review trace follows one logical role update into its viewport directory, a browser scroll into one measured window, and disposal into the existing child view and Echo release. Focus transfer supplies a current occurrence before querying exact caret geometry. No Core, wire or permission contract changed. The Loom roadmap records Viewport I as submitted. Split View I follows under separate authorisation. DW-028 retains wider Echo authoring and DW-029 retains intra-Block virtualisation. [Roadmap](../../specifications/chrysalis-i/roadmap.md#loom-presentation-waypoints) · [Deferred Work Register](../../semantica/deferred.md)

## Reproduction

```sh
node metamorphosis/chrysalis-i/qualification/viewport-i/browser.mjs
node --experimental-strip-types --disable-warning=ExperimentalWarning --test \
  --test-name-pattern='^(Flint Echo|same-Document Flint binding|stock native reconstitution|non-presented read lease|a native Block binding persists|a provisional descendant|moving between adjacent mounted paragraphs|ordinary input visits|typing and header publication|provider withdrawal, rebinding|synchronous reconciliation|ordinary headless edits|the original region|ordinary movement|a binding reader retires|withdrawal and mount retirement)' \
  metamorphosis/chrysalis-i/test/{mounted-transclusion,saved-transclusion,semantic-realignment-completion,semantic-realignment,native-selection-contract,flint-navigation-work,i4,semantic-authority,frame-coordinator,annotation-drawer,route-admission-observation,edition-ink-observation}.test.mjs
npm --prefix metamorphosis/chrysalis-i run check
npm --prefix metamorphosis/chrysalis-i run build:mutable
PYTHONDONTWRITEBYTECODE=1 python3 metamorphosis/semantica/generate_pilot.py --check
PYTHONDONTWRITEBYTECODE=1 python3 metamorphosis/semantica/validate_pilot.py
```

## Glossary

- [Viewport](../../ontology/glossary.md#term-viewport) — The visible CSS-pixel area of one Flint scrollport.
- [Occurrence](../../ontology/glossary.md#term-occurrence) — One independently mounted view with its own input and geometry.
- [Standoff](../../ontology/glossary.md#term-standoff) — Authored annotation addressed independently from the Text DOM.
- [Text gap](../../ontology/glossary.md#term-text-gap) — Source position measured from the Block's start in Unicode scalars. The browser maps it to UTF-16 units in its Text runs.
