# Occurrences and projection · Algorithmica

Candidate expression of [intent](intent.md), [formal](contract.xml) and shared contracts. The author's view follows a shared authored source with independent input, interpretation and physical projection. Pseudo-TypeScript imports name cooperating architectural responsibilities; abstract operations retain actual owner admission. Concrete browser/DOM strategies below identify current materialisation.

## Independent Text · approved presentation refinement

[Occurrence acquisition](../../../verification/editor-root-independence-i/occurrence-refinements.alg.md) owns terminal withdrawal even for a static or read-only view. Acquire applicable registered assets in the mounted host scope before presentation. Release the occurrence on source retirement. Preserve other leases and an adopted receiver.

## Owner and residency

~~~algorithmica
import { SourceAtRevision, DirectedScalarSelection, NativeAnchor,
         translateOrdinaryDestination } from "../../editor/text-and-coordinates/behaviour.alg.md"
import { NativePublicationDelta, NativeOperation, QualifiedEligibleOrigin,
         submitNativeOperation } from "../../editor/authoring-and-history/behaviour.alg.md"
import { invalidateOccurrenceGeometry } from "../geometry-and-frames/behaviour.alg.md"

opaque type OccurrenceIdentity
opaque type ReceivingBinding
opaque type LiveSourceAccess
opaque type BorrowerScope

export type OccurrenceScope = {
  occurrence: OccurrenceIdentity
  source: SourceAtRevision
  receivingBinding?: ReceivingBinding
  access: LiveSourceAccess
  borrower: BorrowerScope
}

// Named independently scoped projection coordinates in current browser materialisation.
export opaque type ProjectedUtf16Gap
export opaque type DomTextOffset   // code units from one actual mounted Text node
opaque type MountedTextNode

export abstract operation projectCurrentGap(O: OccurrenceScope,
                                           gap: NativeAnchor["gap"]):
    { projected: ProjectedUtf16Gap; node: MountedTextNode; offset: DomTextOffset }
    | "unavailable"
  require current exact source revision, nonprovisional mounted coverage and eligibility
  convert exact native scalar to projected UTF-16 gap and actual run/node-local offset
~~~

This expresses [OccurrencePresentation](../../../semantica/entities.xml#OccurrencePresentation) and [OwnerQualifiedIdentity](../../../semantica/entities.xml#OwnerQualifiedIdentity) without a required record schema or DOM-based identity. SourceAtRevision qualifies D/B and R through the accepted Editor and shared identity assets. The source field denotes the current eligible source image followed by that mount, with independently captured requests pinned to their own revision. Actual optional receiving binding T, scope and access have independent lifetime and admission. One native writer owns text, mark membership, revision/history and actual authoring authority; each O owns its local Text/run projection, active/dormant selection, eligible visual contributions, DOM and geometry. Semantic definitions, visual providers and rendering-environment asset installations retain independent owners.

~~~algorithmica
operation admitOccurrence(source, actualBinding, mount)
  qualify live lease/offer and distinct receiving placement/mount scope
  acquire eligible semantic read and registered visual interpretation
  read exact source revision, text and authored mark membership
  install local Text mapping, input, subscriptions and effects
  read-only eligibility retains appropriate reading
  unsupported visual interpretation may omit drawing while native mark survives

operation onActiveInput(O: OccurrenceScope, origin: QualifiedEligibleOrigin,
                        intent: NativeOperation)
  capture DirectedScalarSelection or actual browser target against current source
  map projected UTF-16 and exact DOM Text-node offsets to native scalar coordinates
  honour translateOrdinaryDestination for applicable ordinary character authoring
  provisional composition owns private working DOM until native effect admission
  submitNativeOperation with actual origin, intent, expected owner revision and applicable permission
  ordinary refusal preserves eligible native source state

operation followAdmittedSourceDelta(O: OccurrenceScope,
                                     delta: NativePublicationDelta)
  receive coherent Delta in current independently eligible occurrence
  invalidateOccurrenceGeometry for necessary affected region before projection mutation
  patch affected projected text/runs and directed selection
  rebase eligible dormant selection without stealing active browser focus
  stage actual changed header/membership/anchor or run contributions
  acknowledge local revision and offer necessary visual repair
~~~

Current single-run DOM replaceData patches affected UTF-16 text, while wider cross-run/style changes can require split/join, native Range endpoint repair and local reconciliation. The run directory maps from mounted projected text start to actual Text-node offset; source conversion retains native scalar/ordinary grapheme meaning. Immediate text, current source revision and selection precede optional geometry drawing. Dirty state and history follow actual native effect. [Q01](../../../verification/exegesis-i/authority-capabilities/acceptance.md#q01-actual-effect-admission) preserves permission and independent source eligibility at admission; its mechanism and qualification remain pending. Local geometry or a receiving binding supplies no source authority.

## Effective visual declarations and asset lifetime

~~~algorithmica
operation composeEffectiveVisuals(O: OccurrenceScope)
  retain each current eligible contribution's independent declaration and owner
  for overlapping registered native styles combine applicable Bold and Italic
  choose greatest authored size rank; larger scale breaks equal rank
  apply registered superscript adjustment once
  reconcile affected native style runs at current extent
  changed collective metric/extent -> invalidateOccurrenceGeometry and offer repair
  unchanged effective metric/extent -> retain valid physical image once settled
  drawn paint borrows eligible geometry independently
  private preview contributes only locally until explicit source admission

operation acquireStyleAsset(eligibleRoot, providerDeclaration)
  preserve extension ownership of versioned identity, scope, trusted CSS
  refuse conflicting declared content/scope for existing same identity before installation
  equivalent valid asset shares environment installation under distinct root lease

operation releaseVisualScope(rootLease)
  remove root's scope association at final root lease
  remove installed asset at final installation lease
  on renderer/occurrence withdrawal release only dependent interpretation/resources
  reconcile affected effective style/damage if still demanded
  preserve native authorship and independently eligible peers
  remount obtains fresh actual scope and current source
~~~

[OccurrenceTypography](contract.xml#OccurrenceTypography), [ScopedPresentationAssets](contract.xml#ScopedPresentationAssets) and [ExtensionOwnedPresentationAssets](contract.xml#ExtensionOwnedPresentationAssets) preserve current scope and effective change. Personal scale retains inherited-relative proportion. Current environment uses trusted versioned scope-specific CSS, per-root lease and installation counts; 0.78 superscript multiplier and colour precedence are specific registered materialisation choices. Native renderer lookup interprets current eligible header/Segment hits; unavailable renderer skips a visual binding while a genuinely unknown semantic definition may refuse native admission. Private preview stays source-revision/invocation fenced. A masked committed authored change still enters native history even if collective metric remains unchanged; style withdrawal and highlight mounting are local visual operations. See [geometry](../geometry-and-frames/behaviour.alg.md#current-exact-demand-and-local-repair) and [authored meaning scenario](scenarios.md#authored-meaning-registered-visual-effect-and-maskunmask).

## Work and lifetime

| Owner / unit | Necessary work and bounds |
| --- | --- |
| Source writer and affected native delta | Native writer performs actual source edit, scope/policy/history; independent eligible projection uses native Delta rather than rediscovering whole-Document authored state. |
| Occurrence projected runs and selection | Patch affected UTF-16 text/runs and necessary native boundary/selection repair, with broader local reconstitution when actual coherence requires it; no unrelated corpus/storage work in input. |
| Effective style region and geometry demand | Maintain independently current declaration contributions, compose affected actual runs collectively, remeasure only valid dependency/widening. Unresolved work fences exact geometry. |
| Style installation and per-root lease | Install/refcount identical scoped assets, refuse conflicts and retire only after actual last use; no per-keystroke reinstallation. |
| Optional preview/input/observation scope | Actual local gesture, revision and eligible presentation. Retirement releases that scope and resources. |

The [I-011 selected source table](../../../verification/exegesis-i/presentation-geometry-viewport/selected-source-references.tsv) identifies original source and current identity. The [historic evidence table](../../../verification/exegesis-i/presentation-geometry-viewport/selected-evidence-references.tsv) preserves the tested situations and counter scopes; actual document/native writer state and timing are not independently qualified here.

## Independent composition · D4

[Actual Semantex](../../../verification/editor-root-independence-i/stage-b-presentation.stx) identifies the review route.

~~~algorithmica
mountComposition -> present the chosen member with registered providers
  ordered role -> reconcile actual children, release departing before mounting arrivals
  select explicit eligible focus or follow registered entry within this occurrence
  stop or empty -> no invented Text, observer -> withhold mutations
  each occurrence -> terminal registration and scoped stylesheet lifetime
  retire or revoke -> close affected mounts, graph disposal -> close all its mounts
  ordinary close leaves graph and other borrows active
~~~

[Stage C authority](../../../verification/editor-root-independence-i/stage-c-decisions.md) · R2 retains G beyond the panel and confirms loss on deliberate Window closure. Released occurrences never revive.

[Stage C Correction I](../../../verification/editor-root-independence-i/stage-c-correction.smp)

~~~algorithmica
on Keep editing after draft discard question
  restore the current draft Text occurrence and lawful directed selection or live authoring control
  if unavailable -> another eligible mounted draft Text or Insert Text for empty G
  keep source intention separate, never revive retired authority or fall back to D
~~~

[IMP-I-034 · scoped acceptance](../../../verification/editor-root-independence-i/acceptance.md) — R2 preserves the volatile draft on withdrawal. Q2 restores native Text focus and selection on Keep editing.

## Follow one local thought along several paths

~~~algorithmica
open one permitted Local References occurrence
  read the two native membership roles and derive directed incident sets in memory
  share one selected Gloss ID across projections, navigate source only on explicit reveal
  Register → search demanded Type or Text, distinguish namesakes by ID
  Structure → expand an adjacent page per path, stop at a repeated ancestor on that path
  Graph → draw a bounded neighbourhood or Document slice, retain complete paged lists
  membership publication → reconcile affected role and release departed subscribers
  descriptor publication → replace that edge in old and new incident sets
  caption demand → observe affected content only, preserve topology on wording changes
  withdraw → release demand and ignore queued work for the retired occurrence
~~~

[Flint controls and local budgets](../../../verification/conceptual-relationship-and-graph-structure-recovery-i/presentation.stx) · [Observation D](../../../verification/conceptual-relationship-and-graph-structure-recovery-i/recovery.alg.md)

## Glossary

- [Occurrence](../../../ontology/glossary.md#term-occurrence) — Current eligible mount and dependent local effects.
- [Text gap](../../../ontology/glossary.md#term-text-gap) — Boundary from named Block/projected text or run start in its defined unit.
- [Registration](../../../ontology/glossary.md#term-registration) — Admitted independent provider declaration.
