# Split View I · Independent Flint reading panes

The Human Architect approved Viewport I acceptance, the Split View I interpretation and the three-witness browser budget. Merge `a25e4bc9a0f46a2f57bab9bc78197c63ddc6507a` preserves Viewport I executable `c9ce226fbd8148748bd2fae82e5f71c63f8e0cfe` and evidence `f9eba376a23378f815f424de34148f275c2e5b3c`. Accepted `main` and annotated `viewport-i` identify `df5a22cd8fac200b931731c7f28149986e1b367a`. Split View I was tested at `08689e87534282a574933272c8eb641b4c6b25cc` and is submitted on `review/split-view-i-independent-panes`. [Commission](commission.smp) · [Viewport I acceptance](../viewport-i/acceptance.md) · [Semanticate review](review.smp)

## What Flint now does

Open a Document and use **Split view** in the Flint toolbar. **Split side by side** and **Split above and below** add a pane. Two panes use the chosen division, three use a two-by-two grid with the last pane spanning the bottom row, and four fill that grid. **Focus next pane** restores that pane's last eligible caret or directed selection without moving its scroll position. Native clicks still position the caret normally. **Close pane** takes effect while another pane remains. The existing **Close tab** governs the final presentation and dirty-close decision. [Flint controls](../../chrysalis-i/mutable/providers/flint.mts) · [Pane layout and lifetime](../../chrysalis-i/mutable/providers/flint-panes.mts)

The tab still acquires one native Document client. Each pane mounts the client's existing session into a different folio and publishes its own Edition capabilities when active. Viewport I owns the pane's whole-Block demand and geometry. A managed pane pins at most one last input root child for its dormant selection. Accepted splices rebase that selection's scalar endpoints in the native input gateway. Browser selection belongs to the active Text surface. Undo and Redo go through the existing shared writer. The pane's own mount release closes its resources and eligible dependent Echo connection. The existing arrangement record keeps the primary folio's scroll position. Pane layouts and dormant selections are transient. [Assessment and design](design.md) · [Session mounts](../../chrysalis-i/application/applications.mts) · [Native selection delivery](../../chrysalis-i/html/gateway.ts)

## Three qualified witnesses

Chrome 159.0.8154.59 ran actual stock Flint with real layout and browser input in a 1280 × 800 CSS-pixel viewport over a disposable 96-Block native Document. On the accepted baseline, Flint had one folio and lacked Split view controls. [Baseline browser evidence](baseline-browser.txt)

| Witness | Candidate observation |
| --- | --- |
| SV-I-1 · Shared authorship | Native text input in pane 1 reached both panes. Pane 2 recovered a backward selection after the insertion moved its anchor from 5 to 8 and its head from 2 to 5. Browser offsets use UTF-16 units, which coincide with scalar gaps in the fixture's ASCII text. Native keyboard Undo and Redo from pane 2 changed both views. A Bold action in pane 2 authored one Standoff range and appeared in both and in later mounted panes. The shared writer advanced to revision 4. The test observed one acquisition, one Workspace route, the same lease epoch, a dirty Document and zero Document writes. |
| SV-I-2 · Independent demand | At the sampled scroll the left pane held 14 Blocks and the right held 21 of 96, including the right pane's offscreen input pin. Left scroll stayed at 0 and its original occurrence remained mounted. ArrowRight from p54 raised the absent p55. Pane switching preserved browser focus ownership, a backward selection at p55 and independent folio positions. The recorded right scroll was 2,215 CSS pixels after navigation. |
| SV-I-3 · Independent retirement | Chrome measured both two-pane divisions. Flint reached four panes, then returned to one. Closing the selected pane detached its Text occurrence and preserved the original peer node. New panes showed current Text and Standoff. The authorial revision, oldest undoable revision, dirty flag, acquisition count, route count and Document write count stayed fixed during the pane-only operations. |

The work evidence is mounted Block counts and retained node identity at the stated observations. Layout changes can reflow the panes. Ordinary local edits still use the native delta and frame paths for eligible mounted views. Split View adds no full-Document rebuild or extra writer. The Chrome journey does not measure perceived latency, every registered Block type, long nested compositions or IME across browsers. Scoped Echo authority and independent peer retirement reuse the existing Transclusion III and Viewport I evidence. [Candidate browser evidence](candidate-browser.txt) · [Mounted Echo scope](../transclusion-iii/acceptance.md)

Seventeen selected regressions passed, including mounted Echoes, native selection, frame and occurrence release, saved bindings and ordinary-input work bounds. The existing Viewport I and route-admission Chrome journeys passed. TypeScript, the stock Mutable build and Semantica validation passed. The previously documented CARDex and Node route-admission failures retain their earlier disposition. [Regression TAP](regressions.tap) · [Known issues](../transclusion-iii/README.md#three-qualified-witnesses)

## Review and roadmap

The implementation trace separates tab acquisition, pane mount, native editing admission, and pane release. The first failure boundary is the native session mount, whose failure unwinds the new folio without selecting it. Normal pane release keeps the tab's lease and lets the existing child views retire themselves. The active Edition is the existing source of command and instrument context. The Loom roadmap records this candidate for review. DW-023 through DW-029 retain their prior dispositions. [Loom roadmap](../../specifications/chrysalis-i/roadmap.md#loom-presentation-waypoints) · [Deferred Work Register](../../semantica/deferred.md)

## Reproduction

```sh
node metamorphosis/chrysalis-i/qualification/split-view-i/browser.mjs
node metamorphosis/chrysalis-i/qualification/viewport-i/browser.mjs
node metamorphosis/chrysalis-i/qualification/route-admission/browser.mjs
node --experimental-strip-types --disable-warning=ExperimentalWarning --test \
  --test-name-pattern='^(Flint Echo|same-Document Flint binding|stock native reconstitution|non-presented read lease|a native Block binding persists|a provisional descendant|moving between adjacent mounted paragraphs|ordinary input visits|typing and header publication|provider withdrawal, rebinding|synchronous reconciliation|ordinary headless edits|the original region|ordinary movement|a binding reader retires|withdrawal and mount retirement)' \
  metamorphosis/chrysalis-i/test/{mounted-transclusion,saved-transclusion,semantic-realignment-completion,semantic-realignment,native-selection-contract,flint-navigation-work,i4,semantic-authority,frame-coordinator,annotation-drawer,route-admission-observation,edition-ink-observation}.test.mjs
npm --prefix metamorphosis/chrysalis-i run check
npm --prefix metamorphosis/chrysalis-i run build:mutable
PYTHONDONTWRITEBYTECODE=1 python3 metamorphosis/semantica/generate_pilot.py --check
PYTHONDONTWRITEBYTECODE=1 python3 metamorphosis/semantica/validate_pilot.py
```

## Glossary

- [Occurrence](../../ontology/glossary.md#term-occurrence) — One independently mounted representation with local input and geometry.
- [Viewport](../../ontology/glossary.md#term-viewport) — The visible CSS-pixel extent of one folio.
- [Lease](../../ontology/glossary.md#term-lease) — Revocable access to the native Document resident.
- [Text gap](../../ontology/glossary.md#term-text-gap) — A boundary in Unicode scalars from the Block's start. Browser selection positions use UTF-16 units.
