# Geometry and frames · Algorithmica

Candidate structural expression of [intent](intent.md) and [existing formal contracts](contract.xml). The scopes and procedures below describe the current realisation and exact preservation boundaries.

## Actual qualified coordinates and state

| Boundary | Coordinate unit and lifetime |
| --- | --- |
| D/B source at R | Qualified native source, scalar gaps from TextBlock start, half-open extent and applicable affinity; ordinary logical EGC and explicit unit conversions belong to accepted text boundary. |
| O projected coverage | UTF-16 gap from mounted projected text start, translated to exact DOM Text node and code-unit offset at current source/projection. Provisional composition/pending changes can deny exact current mapping. |
| Physical observation | Shaped browser fragments, caret edge and bidi-aware logical endpoints. Current local unscaled CSS px relative to occurrence overlay/surface, converted to viewport using current supported positive axis-aligned transform. |
| Q raw demand | Actual borrower/mount/request identity, named source revision and native scalar interval; rebind deliberately for new scope/revision. |
| Working geometry | O-local demand key/span, raw cache image for valid coincident projected start/end, layout damage serial, installed geometry generation, pending/in-flight status and separate lane/drawing claims. Native revision is distinct from visual generation. |

## Current exact demand and local repair

~~~algorithmica
Acquire current occurrence raw interval request Q
  check live occurrence and borrower scope, source revision, mounted scalar coverage
  stage native scalar interval with explicit revision pin
  map to exact current projected UTF-16 gaps if source is current and nonprovisional
  pending or invalid demand reports unavailable/pending, never previous boxes as current
  explicit eligible update can obtain current revision/interval
  both borrower and mount can withdraw the request

On a native splice or effective layout change
  invalidate necessary affected suffix of this occurrence before projection mutation
  invalidate wider demanded keys when changed width, font, typography or layout proof warrants
  clear damaged caret/local image validity
  overlay-only visual change requests repaint without discarding valid raw boxes
  scroll translation may retain valid local boxes and use current supported transform
  accumulate actual pending/damaged keys under shared frame scope

Layout
  settle necessary current native/preview presentation and gutter/run changes
  fence observation while collective effective presentation is unresolved
  offer eligible Measure of affected demand

Measure
  select genuinely pending keys and keys intersecting damaged suffix
  revalidate current source spans/extent and update demand index
  share valid raw image for coincident exact projected pair in this occurrence
  otherwise open one supported browser read adapter with scoped style/Range caching
  read actual physical fragments and exact logical edges in local unscaled CSS px
  if demand, source, layout serial or eligibility changed during measurement:
    keep affected work pending; do not install stale result
  install coherent current physical image, generation and separate lane/drawing claims
  offer eligible publication/paint under scope

Paint and read
  recheck eligible demand, current source revision and no unresolved invalidation
  publish only current valid geometry; a passive read reports pending/unavailable otherwise
  retire demand/borrow/subscriber/claim when its actual scope retires
~~~

Current native projection proves hard-break layout before the at-most-1024 UTF-16-unit preceding-paragraph search, otherwise invalidates from the occurrence origin. Width observer tolerance 1/64 CSS px and relevant font-family tests are current policy, as are lane/gutter rules. Current browser adapter uses positive axis-aligned transforms, rejects unsupported transforms/writing mode or disconnected layout, verifies exact Text nodes/offsets, shares Range/CSSStyle reads within a read phase and converts client rects to occurrence-local coordinates. It preserves physical fragments including bidi and exact logical caret edges independently. Sharing current physical cache entries does not merge mark or raw request identity.

Actual stock Drawer pins a private caret interval at current source revision and legitimate invocation region; explicit selection or revision change refreshes actual demand, stale scope/selection/demand cancels or refuses exact. Placement converts exact current physical image into viewport, consults eligible known drawing clearance and clamps. Unknown/missing paint, pending/missing image, offscreen caret or insufficient room cause its existing dock fallback. This provides the actual caller boundary with source and Instrument authority separately preserved.

The current idle shaped caret path checks idle phase and requests exact necessary pending Layout when applicable, verifies current width, borrows/reuses up to two local gap images, uses current transform or reads the requested caret gap. Explicit Cell Run measurement uses current eligible Measure and source revision, potentially requesting targeted or entire demanded linguistic run; pending layout or invalidation yields unavailable. Neither path licenses all-Document Cell measurement. Viewport may re-read actual current geometry in a guarded Layout recheck before observed-edge correction. The phase contract does not require every browser read in Measure.

## Shared rendering-environment cadence

~~~algorithmica
A live scope offers reaction at phase and identity-key
  preserve other scope/phase namespaces
  newest eligible pending equal key supersedes pending predecessor
  consumer accumulates all relevant damage separately
  environment maintains eligible requested host frame, guard against retired callback

For each scheduled valid frame
  visit Layout, Measure, Paint in order
  at phase entry capture current eligible queue and replace live queue
  run only reactions still eligible on entry
  later-phase offers may enter this same frame if eligible
  current/earlier phase offers await a future eligible frame
  keep pending eligible work across cadence, cancel superseded/withdrawn entries
  scope failure/retirement revokes its dependent children and pending reactions
  independent peers own their own eligible work
  entered callback cannot be undone

Exact idle request for Layout key in current scope
  if idle and exact matching pending reaction eligible:
    execute just that reaction as Layout; report actual completion
  otherwise return false without executing it
~~~

Current browser Window environment has one coordinator and independent child scopes for occurrences and other presentation consumers. Scope/phase/key identity and phase-entry snapshot establish actual scheduling; counters alone cannot determine semantic order. A callback is synchronous under the current contract. Epoch guard prevents stale host delivery after cancellation. A failure retires its own scope with diagnostic, leaving independently eligible peers. Immediate authored native input, preparation, coherent native installation/history and required native observation are separately governed by the writer, not frame completion.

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
