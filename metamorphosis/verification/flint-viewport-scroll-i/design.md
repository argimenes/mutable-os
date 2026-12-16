# Flint Viewport Scroll I · Focused repair design

**TO-BE for Human Approval II.** The reproduced wheel and Arrow Down jumps begin when viewport reconciliation moves a retained focused Text wrapper while reassigning a spacer. The spacer-only diagnostic held the existing trailing spacer in place and removed the reversal in the focused specimen. The proposed production change protects retained row order for viewport demand in general, including disjoint mounted ranges due to input pins. [Causal investigation](investigation.md) · [Commission](commission.smp)

## Recommendation

Keep the existing Frame Coordinator and extent directory. Make a spacer the movable element when viewport demand changes without a change to native sibling order. Give a gap a stable placement boundary at the next retained row or at the end of the role. Reuse its existing spacer when that boundary survives and update its height from the existing measured or estimated prefix extents. Mount incoming rows at their logical slot and retire outgoing rows as before. Retain the current authored reorder path when the relationship actually changes. This keeps the focused wrapper, its editable descendant and the native selection attached through a demand-only update. It also avoids a transient undersized scroll range when a retiring row can be replaced by a spacer before removal. [Current reconciliation](../../chrysalis-i/html/block-viewport.ts#L143) · [Native relationship and child mounts](../../chrysalis-i/html/views.ts#L410)

Existing corrective scroll writes have a separate job. If a Block preceding the visible reading anchor genuinely changes height, the same logical content should stay at the same visual offset when that anchor is still eligible. Retain that correction for a **currently visible, measured, retained row**. A spacer-only change whose replacement extent matches its outgoing materialisation needs no corrective write. A spacer at the top of the view still supplies a provisional demand position until a real row becomes visible. [Current measure and correction](../../chrysalis-i/html/block-viewport.ts#L212)

### Algorithm and timeline

```text
Measure in the pane that owns the scrollport.
    Read native scroll position and role origin.
    Use the existing extent directory to choose provisional demand.
    If the estimate resolves to a mounted visible row, verify its
      visible edge in this pane and retain its logical key and offset.
    Apply ResizeObserver samples to the sampled extents.
    Compute any proposed compensation from changes preceding that row.
    Keep demand for the observed interval and visible/input-pinned rows.

Reconcile in Layout while the owning scope and native sibling order agree.
    Match bounded gaps to the row following each gap or to the role end.
    Install the replacement footprint around entering or retiring rows.
    Keep every retained wrapper attached and in its existing relative order.
    Mount entering rows in their logical slots and release retired ones.
    Change gap elements and extents instead of moving retained rows
      to accommodate a reassigned gap.

Settle using current geometry.
    If the observed scroll position, sampled geometry generation or logical
      anchor is no longer current, skip compensation and request ordinary
      Measure from the scrollport's actual position.
    If the measured anchor is still current and preceding layout shifted it,
      apply only that displacement. Request ordinary Measure for the result.
    Discard the old correction after either outcome.
```

The pane owns measured heights, gap elements, its bounded demand window and existing input pins. The sibling role still owns native order. Only the actual browser scrollport defines the live viewport. Layout may first validate its existing scroll position and local geometry or order generation before mutating DOM. If validation fails, reconcile only the window supported by the current observation and request the normal measure phase for a fresh view. A verified correction can extend demand on the following Measure using the actual written or clamped position. A predicted scroll destination does not get to remove the row that is visibly supporting the current one. Reuse the scoped frame key and existing invalidation events. A single optional sample over mounted rows can resolve an eligible visible anchor when estimated prefixes disagree. No extra native-input, typing, or gesture subscription is needed. [Layout/Measure cadence](../../chrysalis-i/html/frame-coordinator.ts#L193)

### Alternatives and boundaries

| Option | Disposition |
| --- | --- |
| Suppress correction during input or wait for scroll end | Reject as the first repair. Both symptoms reproduced with the write suppressed, and the proposed correction was zero at the reproduced jumps. A gesture latch would add ownership without preventing the focused row move. |
| Reserve only the existing tail spacer | Useful as a discriminating diagnostic. Keeping that slot stopped these two witness cases. In a split or pinned demand window, changes can also create or retire middle gaps. Preserve retained rows against gap reassignment generally, without extending the scope to a new presentation manager. |
| Restore the caret or replay an old scroll coordinate after moving the row | The correction would operate after native focus/selection and visible content already changed. Avoid the unnecessary movement first. Leave explicit keyboard reveal with its existing navigation and caret owner. |

The material review decision is the bounded scope of stable gap placement and the conditions for retaining idle compensation. Gaps and input pins remain bounded by the current pane's visible demand and current eligible input. Measurements and prefix operations retain the existing extent directory. No new timer, corrective debt, polling, or work during ordinary typing. CSS pixels describe geometry. Native UTF-16 caret offsets in the trace describe one active Text occurrence. The invariant is the same logical row and visual line while the browser advances, rather than monotonic numeric scroll coordinates. [Viewport obligations](../../semantica/revisions/viewport-i.xml) · [Native caret owner](../../chrysalis-i/html/vertical-caret.ts)

## Proposed qualification

1. **Stock Michelangelo letter, disposable Cabinet.** Use a physical two-finger trackpad pass and Arrow Down from the last visible line inside the long paragraph. Observe the reading line, scrollbar and caret through motion and settling. Record whether the hand is still moving or lifted at any visible jump. This would confirm the pattern on real input independently of the synthetic evidence.
2. **Retained regression using deterministic browser input.** Reuse the varied-height letter or an equivalent bounded fixture. Use successive downward wheel events and same-Block Arrow Down at the visible lower edge. Confirm cursor order and the retained row's native identity. A pass requires no unexpected backward logical/visual movement or delayed snap, with up to 2 CSS pixels of visual variation for layout rounding. A genuine change in scroll-space coordinates is acceptable when the same visible reading anchor is preserved. Count mounted/retired rows and require the existing viewport demand plus input pins.
3. **Idle height change.** Keep the first visible mounted anchor eligible while a mounted preceding Block changes height. Verify its logical identity and edge remain within 2 CSS pixels of the old reading position once measurements settle. Reuse Viewport I and Split View I for bounded hoisting, navigation, input pins and independent scrollports, with the usual stock build, TypeScript and Semantica checks. [Existing viewport witness](../../chrysalis-i/qualification/viewport-i/browser.mjs) · [Split View witness](../../chrysalis-i/qualification/split-view-i/browser.mjs)

## Glossary

- [Viewport](../../ontology/glossary.md#term-viewport) — One pane's visible CSS-pixel interval.
- [Occurrence](../../ontology/glossary.md#term-occurrence) — The exact mounted row and native input surface.
- [Bounded work](../../ontology/glossary.md#term-bounded-work) — Work limited by visible demand, applicable pins and changed measurements.
