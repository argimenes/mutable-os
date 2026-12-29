# Source bindings · Algorithmica

[Intent](intent.md) · [Contract](contract.xml) · [Scenarios](scenarios.md). An authored receiving binding permits independently eligible participation of an existing source without duplicating its authored content or writer. Actual source authority, receiving membership and local presentation remain distinct throughout the journey. Pseudo-TypeScript denotes conceptual meanings and existing delegated operations, not a new persistent schema or generic transclusion API.

## Ownership and data

~~~algorithmica
import { QualifiedBlockIdentity } from "../../shared/identity.alg.md"
import { SourceAtRevision } from "../../editor/text-and-coordinates/behaviour.alg.md"
import { OwnerRevision, NativeOperation, QualifiedEligibleOrigin, NativePublicationDelta,
         submitNativeOperation } from "../../editor/authoring-and-history/behaviour.alg.md"
import { ReceivingRoleTarget, prepareAffectedComposition } from "../typology-and-composition/behaviour.alg.md"
import { OccurrenceScope } from "../../presentation/occurrences-and-projection/behaviour.alg.md"

opaque type CabinetIdentity
opaque type BindingIdentity
opaque type ReceivingContext
opaque type FilenameResolutionHint

type SourceAddress = {
  cabinet: CabinetIdentity
  block: QualifiedBlockIdentity        // exact source owner D and local B
}

type AuthoredBinding = {
  id: BindingIdentity
  receiving: ReceivingRoleTarget      // independently authored role under R
  context: ReceivingContext
  intended: SourceAddress
  hint?: FilenameResolutionHint
}

opaque type ActualSourceAccess   // live receiver/source route, offer/lease epoch,
                                // allowed operation, borrower and lifetime
~~~

Receiving owner R holds K and authored context. SourceAddress qualifies source D/B by Cabinet C (within the supported non-null native Document slice); QualifiedBlockIdentity alone carries no Cabinet qualification. Hint assists resolution. A live offer expires independently of saved K. SourceAtRevision identifies the actual native source and its revision, with Block-local zero-based half-open scalar ranges; OccurrenceScope owns its separate mount, input, selection and physical CSS px geometry. These relationships imply no new wire fields or lease mechanism.

~~~algorithmica
operation authorReceivingBinding(binding: AuthoredBinding, revision: OwnerRevision)
  select exact intended source under eligible current source and receiver
  prepare binding/settings and receiving placement
  use prepareAffectedComposition for actual receiving role, identity, revision
    and supported no-cycle policy within admitted receiving mutation
  on success retain authored receiving binding in native R state
  on explicit native Save retain by reference under exact captured checkpoint
  no copying of source-authoritative text as part of creating a live binding

operation acquireForBinding(binding: AuthoredBinding, actualReceiver)
  on explicit demand resolve exact intended Cabinet / owner / local Block
  exact chosen client or continuing participation → keep that live instance
  intra-instance reference → resolve in its own editor
  unresolved competing live instances → withhold delivery
  retired participation → withdraw, never inherit an equal sibling
  otherwise use unambiguous eligible client or admitted explicit source acquisition
  keep live choices outside authored settings
  verify actual target, receiver, routes, epochs, lease/grant and supported slice
  acquire current compatible ActualSourceAccess and pin actual offer/borrower/view lifetime
  unavailable -> accurate diagnostic with authored binding preserved
  read-only -> eligible reading only
  otherwise -> actual supported scoped operations

operation mountDependent(binding: AuthoredBinding, access: ActualSourceAccess)
  under current eligible access obtain coherent exact SourceAtRevision image and Standoff
  admit distinct OccurrenceScope, subscribe within exact live borrower
  consume actual eligible NativePublicationDelta through existing projection/geometry
  maintain independent native source and peer lifetime
~~~

[RealignmentIntentionalBlockBinding](contract.xml#RealignmentIntentionalBlockBinding), [EchoPersistenceByReference](contract.xml#EchoPersistenceByReference) and [ResidentEchoConnection](contract.xml#ResidentEchoConnection) govern these responsibilities. Current T26/T44/T46 and T50–T55/T59 trace same-Cabinet verified resolver and provider checks for Text/small subtree shapes. Stock selection requires a saved source client; same-Document Echo permits ordinary Text. Current client may reuse residency or explicitly reconstruct that source. The qualified settings address and generic receiving owned role are distinct from universal cross-Document native relationships. Neither mounting nor saved description gives write authority or silently substitutes another equal local ID. Unavailability preserves K.

## Authoring, receiving actions and retirement

~~~algorithmica
operation boundViewAuthoring(access: ActualSourceAccess, captured: SourceAtRevision,
                             origin: QualifiedEligibleOrigin, request: NativeOperation)
  capture actual source operation, expected revision and current borrower
  require applicable source effect permission, live offer and exact receiver eligibility
  submitNativeOperation through actual source owner with captured source revision
  if refused: preserve eligible source and receiving authored state without renewing authority
  if admitted: one native source revision/history/dirty effect and eligible Delta
  receiving projection changes alone author no R content

operation explicitUnlink(binding: AuthoredBinding, receivingRevision: OwnerRevision)
  admit exact receiving structural effect under R authority
  remove chosen placement/binding, retaining appropriate inverse
  preserve actual source and other bindings

operation explicitDetach(binding: AuthoredBinding, observed: SourceAtRevision)
  capture exact supported observed source revision and intended Graph references
  prepare distinct independent receiving content/appropriate fresh identities
  revalidate exact source capture under its own eligible access
  admit receiving placement through receiving owner R
  replace chosen binding with admitted independent receiving content
  replay retained binding/copied identities without repeating source mutation or acquisition

operation retireDependentScope(access: ActualSourceAccess)
  on dependent view, route or offer retirement:
    expire exact borrower and observation, geometry and queued work
    release independently owned acquisition
    preserve independent eligible source writer and peers
    retain authored receiving binding unless removed by its native owner
  later mount or restoration obtains fresh eligible access
~~~

[ResidentEchoWriterAuthority](contract.xml#ResidentEchoWriterAuthority), [MountedResidentTextEcho](contract.xml#MountedResidentTextEcho), [RealignmentUnlinkDetachDistinct](contract.xml#RealignmentUnlinkDetachDistinct) and [RealignmentBindingPersistenceContinuity](contract.xml#RealignmentBindingPersistenceContinuity) distinguish actual native source writer/history from receiving unlink or copy. Q01 actual permission and independently governed source eligibility remain relevant at effect admission; P01 held, no compulsory preflight or renewed permission. Source Undo/Redo delivers native Deltas. Receiving Undo may restore exact K with unavailable diagnostic, with expired permission still expired. T27/T42 and T54/T55/T57 distinguish copy, authored edit and dependent retirement. Binding and viewing preserve the independent source writer, unlike adoption.

Work follows actual affected source Block/marks/current consumers, affected receiving role and retained history; selected explicit initial acquisition and copy may traverse the supported image. Ordinary typed Delta requires no whole-source reconstruction. Reuse valid independent occurrence geometry and shared frame machinery. Saved discovery independently follows exact verified saved-source generation, binding and honest publication coverage, including without live source acquisition. A native unsaved withdrawal changes eligible live scope, with saved membership still describing the independently eligible saved edition. Acknowledged newer generation pending verification/publication cannot leave older rows current; actual file acknowledgement survives independent indexing gaps. Canonical Graph knowledge retains separate authority. [CabinetSavedTransclusionDiscovery](../../../semantica/revisions/transclusion-ii.xml#CabinetSavedTransclusionDiscovery), [CurrentSavedTransclusionEdition](../../../semantica/revisions/transclusion-ii.xml#CurrentSavedTransclusionEdition), [VerifiedNativeSavedEdition](../../persistence/saved-source-index/contract.xml#VerifiedNativeSavedEdition) and [VerifiedNativeStandoffSource](../../persistence/saved-source-index/contract.xml#VerifiedNativeStandoffSource). No new persistence/caching or universal cross-Cabinet policy.

## Editor Root Independence I · approved scope

[Reproduction and snapshot boundaries](../../../verification/editor-root-independence-i/future.alg.md) distinguish immediate live duplication from future captured Paste. Keep current profiles and exact continuing acquisition checks. No clipboard expansion.

## Glossary

- [Echo](../../../ontology/glossary.md#term-echo) — Scoped current connection to Originator.
- [Owner-qualified identity](../../../ontology/glossary.md#concept-owner-qualified-identity) — Exact source owner/local address under applicable Cabinet scope.
- [Occurrence](../../../ontology/glossary.md#term-occurrence) — Mounted independent view with its own lifetime.
- [Position / Range](../../../ontology/glossary.md#concept-position) — Exact local source gaps or physical positions in stated unit/coordinate system.
