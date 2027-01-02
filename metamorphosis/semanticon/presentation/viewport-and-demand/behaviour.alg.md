# Viewport and demand · Algorithmica

Candidate expression of [intent](intent.md), [ViewportWholeBlockPresentation](contract.xml#ViewportWholeBlockPresentation) and [scenarios](scenarios.md). Whole authored membership and physical demand have independent lifetimes. The conceptual types and operations preserve the local extent/roster and observed-edge responsibilities, with current policies explicitly identified.

## Owner and units

~~~algorithmica
import { QualifiedBlockIdentity } from "../../shared/identity.alg.md"
import { OccurrenceScope } from "../occurrences-and-projection/behaviour.alg.md"
import { GeometryObservation, offerFrameReaction } from "../geometry-and-frames/behaviour.alg.md"

opaque type EligibleLogicalRole  // actual current source scope and authored ordered role
opaque type Ordinal
opaque type ExtentDirectory
opaque type WrapperIdentity
opaque type ViewportSample
opaque type DemandPins

type RowPresentation = {
  child: QualifiedBlockIdentity
  ordinal: Ordinal
  wrapper: WrapperIdentity
  occurrence: OccurrenceScope
}

type LocalViewport = {
  role: EligibleLogicalRole
  extentDirectory: ExtentDirectory
  mountedRoster: Collection<RowPresentation>
  pins: DemandPins
  readingSample?: ViewportSample
}
~~~

The native Document writer owns the ordered role and native retirement. Local V tracks copied logical refs, ordinals and estimated/remembered heights; W tracks actual mounted wrappers and valid observations. Collection here denotes actual roster membership without a prescribed container. Retained absent-row height is provisional. CSS px scrollTop, inner width/height, role origin and border rects relative to scrollport inner top are local viewport metrics. Reading anchor identifies a still-eligible exact mounted row and observed edge in a valid sample; it has no enduring absolute pixel identity.

## Demand and actual placement

~~~algorithmica
operation onNativeTopologyPublication(V: LocalViewport)
  replace local logical directory and ordinal map from actual published role order
  remove obsolete footprint estimates; rebuild extent directory from valid estimates/policy
  release obsolete mounted presentations no longer eligible in the role
  reconcile actual authored reorder on its distinct owner-driven path

operation ordinaryViewportDemand(V: LocalViewport)
  sample current scroll metrics and mounted-row edges
  update affected extent entries only for exact still-current wrapper measurement
  wanted = viewport window by visible anchor / role origin and prefix/inverse lookup
  union wanted with currently visible rows and actual eligible disjoint pins
    focus, native selection endpoints, composition, drag, explicit reveal, dormant reading
  unchanged pin set alone does not need another pass

operation reconcilePhysicalRoster(V: LocalViewport)
  sort actual wanted ordinals and establish entering views under eligible registered mounts
  maintain gap estimates from extent prefix differences
  reserve growing footprints before outgoing release / shrinking or removing gaps
  retain still-wanted wrappers attached and in physical place on demand-only changes
  retire outgoing unneeded presentation resources and exact current measurement
  preserve provisional last footprint if logical member remains
~~~

[Native publication](../../editor/authoring-and-history/behaviour.alg.md#native-source-and-dependent-views) and [demand economy](scenarios.md#demand-economy-and-retained-wrapper) preserve native authored membership, identity, Standoff and history on physical release. Current local cumulative Fenwick extent directory/ordinal map and typed numeric arrays use nominal 44 CSS px height and 180 CSS px overscan for stock root native content. Prefix/inverse lookup and one affected extent update are logarithmic in directory size; topology rebuild and actual DOM reconciliation have their own costs. Ordinary scroll reads current mounted rows, eligible pins and affected spacers instead of traversing the full logical role. Attached wrappers preserve native caret; an explicit authored reorder may move retained DOM.

## Actual measured reading edge and eligible reveal

~~~algorithmica
operation measureViewport(V: LocalViewport)
  sample native scroll, inner dimensions, role origin, exact mounted wrapper edges
  capture first eligible intersecting row in authored order as candidate reading anchor
  retain topology / geometry revision and sampled current metrics
  determine actual preceding footprint/row-height change and matching displacement

operation reconcileLayout(V: LocalViewport)
  if topology changed:
    discard expired sample; offerFrameReaction for fresh eligible work
  if sampled metrics changed or displacement needs correction:
    reread current mounted edges under actual eligibility
  qualify same viewport position, exact retained intersecting wrapper and preceding change
  only with current valid observed displacement:
    adjust scrollTop by actual displacement
    clear expired reading snapshot; offerFrameReaction for another eligible pass
  otherwise discard stale compensation and use current observation
  reconcile needed wrappers/gaps around retained rows

export abstract operation revealLogicalTarget(role: EligibleLogicalRole,
                                               target: QualifiedBlockIdentity)
  check current source, ordered logical membership and actual navigation/occurrence scope
  temporarily pin target; hoist fresh registered whole-Block occurrence if absent
  acquire exact current view/input and eligible GeometryObservation for navigation
  release reveal pin at its existing cadence; revalidate late focus/selection continuation
~~~

Current [readingDisplacement](../../../chrysalis-i/html/block-viewport.ts) checks same viewport position/metrics, exact wrapper, visible intersection and preceding footprint/row-height changes. It measures current observed edge motion rather than estimating from offscreen prefix changes. 0.5 CSS px edge tolerance and 1/64 CSS px extent threshold are current parameters. ResizeObserver accepts actual current wrappers; stale/retired samples are ignored. Topology, scroll or context change can expire a sample. Applied correction clears prior reading state and requests a fresh pass; no general scroll lock or persistent absolute pixel. A target can be hoisted without mounting all children; fresh eligible scope supplies measured state. The shared frame environment coordinates current navigation Measure and conditional guarded Layout reread at this boundary.

## Overview composition and current limit

~~~algorithmica
opaque type ActualSelectedLogicalMembership
opaque type EstimatedSynopsis

export type LogicalOverview = {
  role: EligibleLogicalRole
  membership: ActualSelectedLogicalMembership  // independent of physical mounting
}

type OverviewTargetDetail = EstimatedSynopsis | GeometryObservation | "unavailable"
~~~

ActualSelectedLogicalMembership denotes the existing approved logical coverage relationship; EstimatedSynopsis denotes allowable coarse/provisional information, not a chosen storage structure or new owner API. OverviewTargetDetail distinguishes information about each actual target/demand, with coarse and exact detail able to coexist across the logical coverage. The approved overview membership is independent of mounting. Eligible logical target navigation uses revealLogicalTarget at fresh current scope; retired map scope cannot navigate another source. Map withdrawal releases its own effects independently of writer and active view. This is the overview boundary consumed by [Instrument lifecycle](../../instruments/context-and-lifecycle/behaviour.alg.md#overview-source-and-geometry-boundary).

Current implementation obtains mounted surfaces at entry, builds initial SVG rows and subscribes to those elements; entry-time ResizeObserver updates initial rows and scroll fractions but later logical membership/remount geometry may be absent or stale. [Logical coverage decision](../../../verification/anamnesis-iii/extension-instrument-acceptance.md#approved-minimap-logical-coverage), [I-Q1](../../../verification/anamnesis-iii/extension-instrument-acceptance.md#minimap-open-engineering) and [coherence case](../../../semantica/coherence/logical-minimap-coverage.sexp) preserve this discrepancy. No precise economical replacement or new API chosen.

## Work and lifecycle

| Affected unit | Costs and bounds |
| --- | --- |
| Local logical sequence/topology | Rebuild directory/ordinals and actual removed estimates/presentations only on real topology change. This is distinct from source owning its actual authored membership edit. |
| Ordinary viewport | Prefix/inverse lookup, current mounted rows including actual disjoint pins, wanted roster and affected spacers; not full traversal or mount of unrelated logical children. Actual browser layout/reflow retains its own cost. |
| Observed anchor | Exact valid matching wrapper/edge under current scroll metrics, necessary guarded re-read and optional correction, discard expired sample. |
| Occurrence/view/borrow retirement | Release exact row scope and resources; retain logical membership and independent peer/native access according to owning contracts. |
| Logical overview | Approved membership independent of physical display, truthful coarse/estimated vs current detail; future actual economical API and Instrument design remain I-Q1. |

Actual source correspondence P41–P46, I51/I52, P09/P43 and I08/I27–I30 recorded at [I-011 original pins](../../../verification/exegesis-i/presentation-geometry-viewport/selected-source-references.tsv). Prior V6 wording correction carried through exactly at the native topology installation boundary. Historical scoped observations and qualified human practical check are in [scenarios](scenarios.md); no fresh measurement or reproduction.

## Navigation in the neutral review host

~~~algorithmica
resolve within actual graph and presentation root
  follow registered order and current gates, reuse mounted role ordinals
  honour explicit eligible focus, stop at an empty or gated boundary
  an independent address must belong to the current activation
  recheck the mounted path before targeting, never infer writer scope from visibility
~~~

[Stage B evidence](../../../verification/editor-root-independence-i/stage-b-construction-i.md) covers the small fully mounted review host. Virtualisation and ordinary Flint routes are unchanged.

## Edition presentation · IMP-I-038

[Document scope V1](../../../verification/concertina-recovery-i/document-scope.alg.md) and [Page Tabs H1](../../../verification/concertina-recovery-i/page-tabs.alg.md) govern this use. Edition elects visible content within its occurrence. The shared HTML path retains native order, exclusive viewport authority and demand. A reduced or omitted sample cannot populate the natural measurement cache. Reject stale measurements across presentation generations even on return to an earlier choice. Reconcile the [surviving edge](../../../verification/concertina-recovery-i/document-scope.alg.md#scroll-correction) only while its evidence remains current. Release the claim on withdrawal.

## Glossary

- [Viewport](../../../ontology/glossary.md#term-viewport) — Local scrollport region and actual CSS px metrics.
- [Occurrence](../../../ontology/glossary.md#term-occurrence) — Exact currently eligible presentation and dependent resource lifetime.
- [Revision](../../../ontology/glossary.md#term-revision) — Native authored or identified publication state; independent of viewport sample/extent validity.
