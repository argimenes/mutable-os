# Instrument context and lifecycle · Algorithmica

[Intent](intent.md) · [Contract](contract.xml) · [Scenarios](scenarios.md). An Instrument expresses intended interaction with an actual authority, with local presentation and result delivery separately scoped. Named conceptual types and operations link existing capability meanings and do not specify a new runtime or interface.

## Independent owning units

~~~algorithmica
import { SourceAtRevision, DirectedScalarSelection,
         translateOrdinaryDestination } from "../../editor/text-and-coordinates/behaviour.alg.md"
import { NativeOperation, QualifiedEligibleOrigin,
         submitNativeOperation } from "../../editor/authoring-and-history/behaviour.alg.md"
import { OccurrenceScope } from "../../presentation/occurrences-and-projection/behaviour.alg.md"
import { GeometryDemand, readCurrentGeometry,
         offerFrameReaction } from "../../presentation/geometry-and-frames/behaviour.alg.md"
import { LogicalOverview, revealLogicalTarget } from "../../presentation/viewport-and-demand/behaviour.alg.md"

opaque type DefinitionIdentity
opaque type InstrumentInstanceIdentity
opaque type CapturedOperationIdentity
opaque type IntendedTarget           // actual qualified source/owner and operation target
opaque type InvocationScope         // actual caller/source and relevant revision or epoch
opaque type LocalDraft

type Invocation = {
  definition: DefinitionIdentity
  instance: InstrumentInstanceIdentity
  operation: CapturedOperationIdentity
  target: IntendedTarget
  scope: InvocationScope
  occurrence?: OccurrenceScope
}
~~~

A registered definition declares eligible controls/capabilities; an admitted instance has independent identity. Actual application or occurrence owns local state and presentation lifetime; invocation target includes exact registration, actual caller/owner/source and current revision/epoch. A Text target can carry SourceAtRevision and DirectedScalarSelection with zero-based half-open scalar range or deliberate ordinary gaps through established conversion. Physical positioning uses actual occurrence observation in its named CSS px space. Graph target means exact qualified Cabinet/record, applicable revision, Actor and query scope. LocalDraft or preview identity remains ephemeral. Actual native/Graph owner establishes committed effect and receipt. Fields denote semantic relations, not a required invocation object or grant.

~~~algorithmica
operation registerAndSelectContextualInstrument(caller, intendedTarget)
  compose explicit controls in declared order and eligible discovered contributions
  retain exact registration and operation identity
  qualify actual intended target and live caller/source/participant
  borrow required current scoped capabilities via existing owner/host ports
  capture exact target, revision/epoch and lifetime
  if unavailable/expired refuse effect or disclose unavailable
  admit independent local presentation and observation

operation interact(I: Invocation, draft: LocalDraft)
  retain exact capture across incidental focus/selection change under contract
  maintain private fields, draft and reversible preview
  observe relevant current source and occurrence geometry
  revalidate captured identity, revision, applicable permission and lifetime on use
  publish exact latest eligible read results; retire or mark old status

operation submitExplicitIntent(I: Invocation, origin, intendedOperation)
  construct actual intent and relevant expected revision for appropriate effect owner
  for eligible native operation:
    translateOrdinaryDestination where deliberate ordinary placement requires
    submitNativeOperation with NativeOperation and actual QualifiedEligibleOrigin
  for Graph operation: existing authorised Graph port admits exact intended effect
  ordinary refusal preserves eligible prior state without extending eligibility
  actual owner establishes admitted effect and applicable outcome
  reflect result only under independently current delivery/draft scope
  unconfirmed commitment retains scoped uncertainty and applicable recovery identity
  expired delivery grants no fresh permission and cannot reverse committed effect
~~~

[ContextMenuInvocationIdentity](contract.xml#ContextMenuInvocationIdentity), [ContextMenuComposition](contract.xml#ContextMenuComposition), [ContextualDraftIndependence](contract.xml#ContextualDraftIndependence) and [RealignmentInstrumentScopedDelivery](contract.xml#RealignmentInstrumentScopedDelivery) govern capture, ordered explicit/eligible discovered controls (in hybrid composition first stable identity prevails), and result scope. [Q01 actual admission](../../../verification/exegesis-i/authority-capabilities/acceptance.md#q01-actual-effect-admission) mechanism/qualification remains pending and P01 held. [Asynchronous Outcome Management](../../../semantica/patterns/asynchronous-outcome-management.md), [UncertainMutationContinuity](../../../semantica/revisions/semanticon-i-knowledge-lifetimes-i-013-residual.xml#UncertainMutationContinuity) preserve actual canonical outcome, independent delivery and existing matching-operation recovery; definitive refusal differs from unknown commitment. KC5 remains unresolved in its established diagnostic scope. No generic lease renewal or new receipt mechanism follows.

Palette E15 captures visible Text, epoch, version and selection before native formatting. Drawer P66/P67 binds exact invocation region/Segment; refresh within admitted region or close, preserve focus/draft and changed source rules. Its private caret and label GeometryDemand uses readCurrentGeometry at actual source/revision/layout. Exact viewport placement uses existing geometry and clearance; pending/unavailable/offscreen or insufficient room uses existing dock fallback, preserving source layout/scrollport. Other Instruments have separately scoped presentation; Drawer obligations are specialised. Graph read results require actual current Cabinet/intent, with retained data's status distinct from a current result.

## Scope withdrawal and state

~~~algorithmica
operation withdrawContext(I: Invocation)
  on cancellation, source replacement, registration withdrawal or retirement:
    expire invocation and borrowed access at their governing boundary
    release local demand, observation, frame work, preview and presentation
    stop late callbacks or mark prior data noncurrent
    preserve independently eligible writer, other views and admitted durable operations
    restore focus only when closing scope held it and destination remains eligible
    actual owner retirement needs its own separately admitted command

operation captureOrRestoreMeaningfulApplicationBlockState(owner)
  retain chosen meaningful durable state and eligible arrangement identity
  exclude incidental runtime machinery and live grants from stored representation
  on restoration re-admit actual definition, instance and source access
  preserve eligible dormant/unavailable representation under state contract
~~~

The native owner retires the authored Standoff Property. Independently governed derived membership reconciles according to its own source and lifetime. Saved-source membership follows the verified saved generation and its publication status, not an unsaved native edit. Independently authored Graph knowledge remains unaffected. Graph retirement leaves surviving native marks; derived membership follows its own scope. Instrument withdrawal retires optional effects, not native marks or independent Graph records. Native dirty/history and manual Save follow actual authorised native edit/capture. Meaningful ApplicationBlock state and existing focus policy govern restoration; stored description does not revive expired permission.

## Overview source and geometry boundary

Consume the viewport home's [LogicalOverview and revealLogicalTarget](../../presentation/viewport-and-demand/behaviour.alg.md#overview-composition-and-current-limit) meaning and actual eligible logical reveal. The approved source-qualified coverage includes logical children independently of mounted roster, with provisional versus actual measured detail. Current Instrument I27–I30 begins with mounted Text list, creates SVG rows/subscriptions and can lag subsequent mount/retirement; the viewport home records I-Q1's open discrepancy and no replacement algorithm. [Approved logical coverage](../../../verification/anamnesis-iii/extension-instrument-acceptance.md#approved-minimap-logical-coverage) remains governing. Painting consumes damaged local CSS px slices, scroll fraction owns viewport indicator, current navigation requires actual eligible target/lifetime. Withdraw map's own effects independently of native writer or viewport.

Economic work follows actual registered contributions, active controls, changed source/query scope, affected observed geometry and admitted owner operation. Closed Instrument introduces no unconditional Drawer lookup, segmentation or geometry work. Historical DW-012 counts retain fixture scope; DW-013 remains separate. Reuse existing frame coordinator via offerFrameReaction for eligible affected scopes and valid geometry; release subscriptions and reject stale delivery on actual withdrawal.

## Pivot II · IMP-I-022 accepted correspondence

Capture the exact admitted hit with the Segment. Rebase its surviving scalar on ordered committed splices, recheck the full binding and project the corresponding line from shared geometry. Preserve the range-start cue. If the scalar disappears, protect the whole range where safe or invite re-invocation. Refit the existing four leaves without new Graph reads. Demand directional rows or distinct saved Documents only under the open perspective's own activation. Retire page, detail and navigation interests with their actual scopes. [Caller trace and approved decisions](../../../verification/pivot-ii/walkthrough.md#constructed-correspondence).

## Pivot III · IMP-I-023 accepted correspondence

Keep five named disclosures on four attached edges. On a deliberate west switch, fold the outgoing view, abort its work and discard page, cursor, scroll and detail. Retain the Claims form and applied predicate separately. Read the incoming First page only. Use the scoped connected Traits union and inspect one chosen qualified statement at its observed revision. Mark actual invoked incidences. Refit preserves the active choice without Graph demand. Only the explicit Entity action passes the original qualified target to CARDex. [Caller and lifetime](../../../verification/pivot-iii/walkthrough.md).

## Glossary

- [Occurrence](../../../ontology/glossary.md#term-occurrence) — Independent mounted presentation scope and local coordinates.
- [Position / Range](../../../ontology/glossary.md#concept-position) — Qualified coordinate unit, origin and extent.
- [Application](../../../ontology/glossary.md#concept-application) — Admitted participant with owned meaningful state.
