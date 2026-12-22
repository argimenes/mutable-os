# Geometry and frames · Algorithmica

Candidate expression of [intent](intent.md) and [existing formal contracts](contract.xml). Current physical observation serves an independently eligible occurrence and its borrowers. Operations denote conceptual responsibilities with actual scoped admission; current browser/cache/coordinator strategies remain materialisation.

## Actual qualified coordinates and state

~~~algorithmica
import { SourceAtRevision, NativeAnchor } from "../../editor/text-and-coordinates/behaviour.alg.md"
import { OccurrenceScope, ProjectedUtf16Gap, DomTextOffset,
         projectCurrentGap } from "../occurrences-and-projection/behaviour.alg.md"

opaque type RawRequestIdentity
opaque type LayoutDamageSerial
opaque type GeometryGeneration
opaque type BorrowerLifetime
opaque type PhysicalImage      // named local fragments, caret/logical edges and transform validity

export type GeometryDemand = {
  occurrence: OccurrenceScope
  source: SourceAtRevision
  request: RawRequestIdentity
  borrower: BorrowerLifetime
  start: NativeAnchor["gap"]
  end: NativeAnchor["gap"]
}

export type GeometryObservation =
    { current: PhysicalImage; demand: GeometryDemand;
      damage: LayoutDamageSerial; generation: GeometryGeneration }
  | { status: "pending" | "unavailable" }

export abstract operation readCurrentGeometry(Q: GeometryDemand): GeometryObservation
  require exact current eligible source, occurrence, borrower and demand
  reconcile necessary pending presentation or report unavailable/pending
  return only current physical image and applicable generation
~~~

| Boundary | Coordinate unit and lifetime |
| --- | --- |
| Source D/B at R | Scalar gaps from TextBlock origin, nonempty half-open extent/affinity where applicable, ordinary EGC governed by Editor. A raw caret interval can be zero-width; it carries no implied authored mark. |
| Mounted projection O | ProjectedUtf16Gap from projected Text start; exact node-local DomTextOffset in current browser. Pending/provisional composition may deny mapping. |
| Physical observation | Actual shaped fragments and bidi-aware logical caret endpoints, local unscaled CSS px relative to occurrence overlay/surface. Convert using supported current transform to viewport coordinates. |
| Working demand and cache | Actual borrower, mount and request identity, pinned source revision, interval, exact projected range key, pending/in-flight status; damage serial and installed generation independent of native revision. Raw image cache for coincident valid pairs inside O, separate lane and drawing claims. |

The conceptual observation variant describes truthfulness of current availability rather than runtime status-field schema. Actual drawing and lane claims have independent validity and scope; raw boxes grant no authority over native edits.

## Current exact demand and local repair

~~~algorithmica
operation acquireRawDemand(Q: GeometryDemand)
  qualify current occurrence, borrower, source revision and mounted coverage
  stage exact native interval under revision pin
  projectCurrentGap for endpoints at current nonprovisional projection
  pending/invalid reports pending/unavailable rather than previous boxes
  deliberately update only under eligible new interval/revision
  retire demand on borrower or mount withdrawal

opaque type AffectedLayout
export operation invalidateOccurrenceGeometry(O: OccurrenceScope, change: AffectedLayout)
  invalidate actual affected suffix before native projection mutation
  widen demanded keys when changed width/font/typography/layout proof requires
  clear affected caret/local image validity
  overlay-only change paints without discarding valid raw boxes
  appropriate scroll translation reuses valid local boxes under current transform
  accumulate pending/damaged keys within shared frame scope

operation reconcileGeometry(O: OccurrenceScope)
  Layout:
    settle relevant native/preview presentation, gutter/run changes
    fence observation while collective effective presentation unresolved
    offer eligible Measure of affected demand
  Measure:
    select genuinely pending keys and those intersecting damaged suffix
    revalidate current source spans and update demand index
    share valid raw image for coincident exact projected endpoint pair in this O
    on miss, open scoped supported browser adapter and cache style/Range reads
    read actual physical fragments and exact logical edges in local CSS px
    if source, damage serial, demand or scope changed during observation:
      keep work pending; discard stale result
    otherwise install current physical image/generation and separate lane/drawing claims
    offer eligible publication/paint
  Paint / read:
    recheck current demand, source revision and absence of unresolved invalidation
    publish exact valid geometry only; passive read can report pending/unavailable
    retire demand, borrower, subscriber and claim with actual owning scope
~~~

[CollectivePresentationCoherence](contract.xml#CollectivePresentationCoherence) and [EffectivePresentationEconomy](contract.xml#EffectivePresentationEconomy) govern the actual damage and validity. Current [text view](../../../chrysalis-i/html/text-view.ts) proves hard-break layout before searching at most 1024 UTF-16 units for preceding paragraph, otherwise invalidates from occurrence origin. Width tolerance 1/64 CSS px, relevant font-family tests and lane/gutter rules are current practice. Browser adapter verifies actual Text nodes/offsets, positive axis-aligned transforms and supported writing mode/connected layout, shares Range and CSSStyle reads within scoped read phase and converts client rectangles to local units; other layouts refuse exact geometry. Physical fragments including bidi and exact logical caret edges are distinct. Sharing valid raw boxes leaves requests, marks and borrower lifetimes independent.

Actual stock Drawer private caret demand pins current source revision/invocation region; eligible selection or revision changes refresh it, stale scope/selection/demand cancels or refuses exact. Place using exact current viewport image and eligible drawing clearance/clamp; unknown paint, missing/pending image, offscreen caret or insufficient room use existing dock fallback. The idle shaped caret path verifies idle phase and width, requests exact necessary pending Layout when applicable, reuses/borrows up to two local gap images and current transform or reads requested gap. Explicit Cell Run measurement uses eligible Measure and revision for targeted or entire demanded linguistic run; pending layout/invalidation yields unavailable. Neither path entails all-Document Cell measurement. Viewport may reread actual current geometry in guarded Layout before observed-edge correction. Browser reads are not confined universally to Measure.

## Shared rendering-environment cadence

~~~algorithmica
opaque type FrameScopeIdentity
opaque type ReactionKey
type Phase = "Layout" | "Measure" | "Paint"

export operation offerFrameReaction(scope: FrameScopeIdentity, phase: Phase,
                                    key: ReactionKey, eligibleReaction)
  newest eligible pending same scope/phase/key supersedes pending predecessor
  keep independent scope/phase/key namespaces
  consumer accumulates actual relevant damage separately
  environment requests eligible host frame with retired-callback guard

operation runScheduledFrame()
  for phase in [Layout, Measure, Paint]:
    capture phase-entry eligible queue and replace live queue
    run only reactions still eligible on actual entry
    strictly later-phase offer may enter this frame
    current/earlier-phase offer awaits later eligible frame
  preserve eligible pending work; cancel withdrawn/superseded entries
  scope failure/retirement revokes its children and dependent pending reactions
  peers retain independently eligible work; entered synchronous callback cannot be undone

operation exactIdleLayout(scope: FrameScopeIdentity, key: ReactionKey): boolean
  if idle and exact eligible pending Layout key:
    execute only that reaction as Layout; report actual completion
  otherwise return false without running it
~~~

[FramePhaseOrder](contract.xml#FramePhaseOrder), [FrameCoalescing](contract.xml#FrameCoalescing), [FrameReentryEligibility](contract.xml#FrameReentryEligibility) and [IdleLayoutException](contract.xml#IdleLayoutException) govern this independent environment cadence. Current browser Window owns one coordinator with independent child scopes across occurrences and other visual consumers. Phase-entry replacement and key namespace establish order, even reentrant offers; counters alone cannot establish semantic order. Epoch guard prevents obsolete host delivery. Failure retires affected scope with diagnostic, leaves independently eligible peers. Immediate native input, preparation, installation/history and required native observation retain their writer cadence independent of frame completion.

## Economy and residency

| Affected owner / unit | Work and widening |
| --- | --- |
| Current O-local demand and raw images | Actual pending/affected suffix keys, indexed boundaries and cache misses, physical fragments and lane changes. Larger reflow can invalidate all demanded ranges in one occurrence. |
| Actual geometry observation | Scoped browser reads, style cache and fragments; translation-only reuse where current transform valid; no claim about browser-internal layout cost. Release exact demand and borrowers, expired geometry cannot satisfy fresh scope. |
| Frame environment and child scope | Eligible pending key bookkeeping and actual callback entries, separately charged phase operations and browser reads; coalescence supersedes offers but required consumer damage remains accumulated. |
| Native source and viewport | Writer owns canonical edits; viewport's guarded actual reading edge recheck follows its own current presentation geometry. No dependency on unrelated corpus traversal or per-input persistence. |

Source/evidence correspondence is the [accepted V4/V5 review](../../../verification/exegesis-i/presentation-geometry-viewport/authorial-review.md#v4--current-occurrence-geometry-valid-observation-and-local-reuse). Historical I5-C measurements count actual named instrumented reads, offers and fragments at original tested tree; no new profiling, runtime run or universal cadence guarantee accompanies structural placement.

## Glossary

- [Text gap](../../../ontology/glossary.md#term-text-gap) — Exact boundary in stated coordinate unit from named Block/projected text start.
- [Occurrence](../../../ontology/glossary.md#term-occurrence) — Eligible mount with its independent physical observation lifetime.
- [Coherence](../../../ontology/glossary.md#term-coherence) — Integrity and observation at actual owner/cadence.
