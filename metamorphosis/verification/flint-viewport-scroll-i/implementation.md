# Flint Viewport Scroll I · Implementation walkthrough

The approved change preserves the physical wrapper of every still-wanted Block during demand-only reconciliation. It also preserves an eligible reading edge after genuine preceding layout displacement while the pane is idle. The sibling role still owns authored order. The native scroller defines the visible area, and explicit navigation can still reveal a logical child through the existing presenter. [Approved construction](construction.smp) · [Viewport assertion](../../semantica/revisions/viewport-i.xml#ViewportWholeBlockPresentation)

## From browser input to the window

1. A native scroll or an existing input-pin transition queues this viewport's Measure. ResizeObserver uses the same queue and supplies mounted height samples to the role's prefix directory. Measure reads the pane, the role origin and one rectangle per mounted wrapper. It gives the first live visible wrapper a pane-relative edge and includes all intersecting wrappers in the next demand. A viewport looking into an estimated gap can use the role origin for provisional demand. Focus, selection endpoints, composition, pointer origin, an explicit reveal and a dormant pane's reading position also retain their existing pins. [Viewport controller](../../chrysalis-i/html/block-viewport.ts)
2. Layout uses the actual reading. When the sampled scroll coordinate, pane size or geometry version changed, it takes one fresh scoped observation. It discards the sampled offer and uses current geometry. An authored topology publication invalidates the old reading and old queued order. The live anchor supplies a local coordinate for the extent lookup, and the actual visible wrappers stay wanted independently of that lookup. [Frame cadence](../../chrysalis-i/html/frame-coordinator.ts)
3. Layout visits the bounded wanted order. It keys a spacer by the following wanted row, or by the role end. It reserves new or growing footprint and inserts entering wrappers at their final boundary before their views register live DOM ranges. Afterward it retires outgoing occurrences and removes or shrinks obsolete footprint. Retained wrappers stay in place for leading, terminal and interior gap changes. Authored reorder can still move a retained wrapper into sibling order, and the relationship release phase still retires departed occurrences before another parent mounts them. [Child wrapper caller](../../chrysalis-i/html/views.ts)
4. Each mounted role owns its gap elements, last requested spacer heights, input pins and one bounded geometry reading. The next frame observes actual displacement after a footprint change. Closing releases observers, listeners and child views. There are no extra input subscriptions, timers or persistent telemetry. [Ownership and teardown](../../chrysalis-i/html/block-viewport.ts)

## Why the idle correction happens once

Suppose the reading edge belongs to p4 and p3 above it grows by 81 CSS pixels. The browser can expose p4 at its displaced edge before ResizeObserver publishes p3's new height. Comparing two bounded DOM observations allows Layout to confirm both the source and the remaining shift. The same occurrence must still be visible, and current scroll position, pane size and role origin must agree with the pre-change reading. A change in those conditions hands demand back to actual browser geometry. A current anchor that remained at its old edge needs zero correction.

After a successful write, a fresh Measure samples the actual scroll position. It has no previous correction to replay. A clamped write leaves demand at the observed offset. The extent directory uses ResizeObserver samples for spacer estimates. Its prefix delta is independent of how much the browser already moved the anchor. Spacer height comparisons use the last number requested rather than the CSSOM serialization, whose rounding could repeatedly schedule the same layout.

## Preservation and cost

The additional geometry work follows mounted rows and applicable pins. Resize samples and scroll lookup use the existing logarithmic extent operations. Topology publication retains its existing sibling-directory rebuild; scroll, selection within the same row and ordinary typing do not rebuild it. Same-row input without a size change adds no viewport geometry work. A height change uses the existing observer and bounded cadence. The viewport does not acquire writer, persistence, Cabinet or Graph authority. The focused witness records DOM mutations and visual edges; it does not measure perceived latency on a physical trackpad. Split panes have independent readings, mounted views and pins. [Bounded checks](qualification.md)

**Green flag.** Both stock reversals survived suppressing the corrective write. Holding the terminal spacer at its existing boundary removed both. This counterfactual kept the repair in viewport placement and left gesture timing with the browser. [Pinned causal evidence](investigation.md)

## Glossary

- [Viewport](../../ontology/glossary.md#term-viewport) — One mounted pane's visible interval in CSS pixels from its inner top.
- [Occurrence](../../ontology/glossary.md#term-occurrence) — The exact live wrapper and registered child view in that pane.
- [Bounded work](../../ontology/glossary.md#term-bounded-work) — Work tied to current mounted demand, input pins and received height samples.
- [Release phase](../../ontology/glossary.md#term-release-phase) — The relationship publication step retiring departed occurrences before remount elsewhere.
