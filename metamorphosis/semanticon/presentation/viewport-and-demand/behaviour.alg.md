# Viewport and demand · Algorithmica

Candidate structural expression of [intent](intent.md), [ViewportWholeBlockPresentation](contract.xml#ViewportWholeBlockPresentation) and [scenarios](scenarios.md).

## Owner and units

The native Document writer owns the authored ordered role sequence of qualified child references and authorial retirement. One eligible presentation owns the local directory V of logical refs, ordinals and estimated/remembered row heights (CSS px), mounted roster W with exact wrapper identities, currently observed rows, actual input and reveal pins, temporary viewport/reading position and eligible scope. Viewport reading uses actual scrollTop, inner width and height, role origin and measured border rectangles relative to scrollport inner top, in CSS px. An absent row's retained height is provisional. A reading anchor is an exact still-eligible mounted row and observed edge from a valid sample, not an enduring absolute pixel.

## Demand and actual placement

~~~algorithmica
On native topology publication for the eligible role
  replace local ordered child directory and ordinal map
  remove obsolete footprint estimates
  rebuild local extent directory from valid estimates and nominal policy
  release obsolete mounted presentations of children no longer eligible in the role
  authored membership and retirement remain decisions of native owner
  reconcile actual authored reorder only on that distinct change path

On ordinary viewport scroll, resize or changed demand
  obtain current local scroll metrics and observed mounted-row edges
  accept changed footprint measurements only for exact still-current wrapper
  update affected extent entries
  determine wanted viewport window using actual visible anchor/role origin and prefix/inverse lookup
  union wanted window, currently visible rows and eligible disjoint input pins
    focus, native selection endpoints, composition, drag, explicit reveal, dormant reading position
  unchanged pin set itself does not require another demand pass

Reconcile physical roster under current logical order
  sort actual wanted ordinals
  establish entering views through eligible registered mounts
  maintain gap estimates from extent prefix differences
  reserve growing footprints before outgoing release / shrinking or removing gaps
  preserve still-wanted wrappers attached and physically in place on demand-only change
  retire only outgoing unneeded presentation resources and current measurement
  retain last footprint as provisional estimate if logical member remains
~~~

Current prefix/row lookup uses cumulative Fenwick extent directory with local ordinal map and typed numeric arrays. Current nominal 44 CSS px height and overscan 180 CSS px apply in the stock native root content viewport; different actual policy shall be justified in future design. Prefix and inverse extent lookup and single affected extent correction are logarithmic in the directory size. Topology rebuild and actual DOM reconciliation have different units and costs. Actual ordinary scroll reads current mounted rows, pins and affected spacers rather than traversing the full logical sequence. Retained wrappers avoid disrupting native caret during demand changes. A legitimate authored reorder can move retained DOM through its explicit route.

## Actual measured reading edge and eligible reveal

~~~algorithmica
Measure current viewport
  sample native scroll position, inner dimensions, role origin, exact mounted wrapper edges
  capture first intersecting eligible row in authored order as reading candidate
  record topology / geometry revision and current scroll metrics
  determine actual preceding footprint or row-height change and matching anchor displacement

Layout reconciliation
  if topology changed, discard expired sample and offer new work
  if sampled metrics changed or displacement needs correction:
    reread current mounted edges under actual eligibility
  qualify same viewport position, exact retained intersecting anchor wrapper and actual preceding change
  only with live valid measured displacement:
    adjust scrollTop by that actual displacement
    clear expired reading snapshot and request another eligible pass
  otherwise discard stale compensation; ordinary demand uses current observation
  reconcile necessary wanted wrappers/gaps around retained rows

Reveal eligible logical target
  check current source, ordered logical membership and actual navigation/occurrence scope
  temporarily pin requested child and hoist fresh registered occurrence if not mounted
  acquire exact current view/input/geometry for valid navigation continuation
  retire reveal pin at its existing cadence; revalidate late focus/selection continuation
~~~

Current readingDisplacement uses same viewport position/metrics and exact wrapper, visible intersection and preceding footprint/row-height changes. It compares current observed edge movement, rather than estimating motion from offscreen prefix changes. The 0.5 CSS px edge tolerance and 1/64 CSS px extent noise threshold are current parameters. ResizeObserver samples actual current wrapper; stale/retired sample ignored. Topology or scroll/context change can expire prior sample; an applied actual compensation clears the previous reading state and offers a new pass. No general scroll lock or persisted absolute pixel policy. An offscreen target can be hoisted without mounting all children and fresh eligible scope/revision supplies its measured state. The current navigation/Measure and conditional Layout re-read path belongs to the same shared cadence but has its own exact measurement boundary.

## Overview composition and current limit

An admitted selected source's logical overview membership is independent of its mounted subset. A synopsis may use valid provisional footprints or other coarse data independently of exact geometry. An eligible logical target can request fresh reveal with current access, and expired map scope cannot navigate another source. Map withdrawal releases its own effects independently of native writer and active view. Current implementation enumerates mounted surfaces and creates its initial SVG rows and subscriptions; entry-time ResizeObserver updates those rows and scroll fractions, not later logical membership/remount geometry. I-Q1 already records this mismatch with approved logical coverage. No new map design or API selected. See [logical coverage decision](../../../verification/anamnesis-iii/extension-instrument-acceptance.md#approved-minimap-logical-coverage), [I-Q1](../../../verification/anamnesis-iii/extension-instrument-acceptance.md#minimap-open-engineering), and the [coherence case](../../../semantica/coherence/logical-minimap-coverage.sexp).

## Work and lifecycle

| Affected unit | Costs and bounds |
| --- | --- |
| Local logical sequence/topology | Rebuild directory/ordinals and actual removed estimates/presentations only on real topology change. This is distinct from source owning its actual authored membership edit. |
| Ordinary viewport | Prefix/inverse lookup, current mounted rows including actual disjoint pins, wanted roster and affected spacers; not full traversal or mount of unrelated logical children. Actual browser layout/reflow retains its own cost. |
| Observed anchor | Exact valid matching wrapper/edge under current scroll metrics, necessary guarded re-read and optional correction, discard expired sample. |
| Occurrence/view/borrow retirement | Release exact row scope and resources; retain logical membership and independent peer/native access according to owning contracts. |
| Logical overview | Approved membership independent of physical display, truthful coarse/estimated vs current detail; future actual economical API and Instrument design remain I-Q1. |

Actual source correspondence P41–P46, I51/I52, P09/P43 and I08/I27–I30 recorded at [I-011 original pins](../../../verification/exegesis-i/presentation-geometry-viewport/selected-source-references.tsv). Prior V6 wording correction carried through exactly at the native topology installation boundary. Historical scoped observations and qualified human practical check are in [scenarios](scenarios.md); no fresh measurement or reproduction.

## Glossary

- [Viewport](../../../ontology/glossary.md#term-viewport) — Local scrollport region and actual CSS px metrics.
- [Occurrence](../../../ontology/glossary.md#term-occurrence) — Exact currently eligible presentation and dependent resource lifetime.
- [Revision](../../../ontology/glossary.md#term-revision) — Native authored or identified publication state; independent of viewport sample/extent validity.
