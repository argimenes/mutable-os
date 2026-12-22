# Arrangement · Purpose-first behaviour

Existing approved ordering, with current realization distinguished where an approved outcome awaits design. The owning operation contracts are in [intent](intent.md) and [formal contract](contract.xml). These paper algorithms preserve meaningful identity and authority.

## Restore an admitted arrangement

**Purpose.** Reconstruct the eligible host/context and Application-selected meaningful preferences from acknowledged arrangement and current canonical Workspace membership. Restore can be incomplete or refused under the actual authority.

~~~algorithmica
import { ApplicationIdentity, MeaningfulApplicationState, LiveApplication,
         admitApplication } from "../../applications/application-lifecycle/behaviour.alg.md"
import { CanonicalRoute, LiveNativeClient, restoreNativeRoute,
         admitStoredPendingRoutes } from "../resource-routes/behaviour.alg.md"
import { CabinetBinding, CabinetActivation } from "../../persistence/cabinet-storage/behaviour.alg.md"
import { AcknowledgedNativeCapture } from "../../persistence/native-save/behaviour.alg.md"

opaque type ApplicablePlacement
opaque type WorkspaceRevision
opaque type CapturedWorkspaceImage
opaque type CapturedDesktopImage

type StoredHostRecord = {
  application: ApplicationIdentity
  state?: MeaningfulApplicationState
  placement?: ApplicablePlacement
  restorationRoutes: Collection<CanonicalRoute["id"]>
  // applicable host focus/context/depth values
}
~~~

The host preserves admitted Application instance and definition, applicable placement and restoration references; canonical membership belongs to Workspace. A restoration route identifier is qualified by the actual Cabinet and recorded owner; neither that reference nor a stored private preference conveys access. MeaningfulApplicationState is the selected provider-owned state, possibly opaque and recoverable during provider absence. ApplicablePlacement is optional; stored context and current focus/activation remain independently governed. WorkspaceRevision identifies its own captured membership state. CapturedDesktopImage and CapturedWorkspaceImage are the exact images within their respective storage contracts, separate from the native writer's captured image and revision.

~~~algorithmica
operation restoreArrangement(C: CabinetActivation, stored host records)
  establish actual admitted Cabinet binding and Workspace scope
  for each eligible StoredHostRecord:
    reconcile restoration references with current canonical route records and exact owner
      removed/mismatched route => ineligible, retain other admitted members as appropriate
    if provider absent, refuses or cannot interpret stored state => preserve valid references and recoverable opaque state under existing host contract
    otherwise restore registered Application through admitApplication under fresh current scope
      within its actual provider-led eligible restoration work, for eligible restoration routes:
        acquire via restoreNativeRoute with actual A: LiveApplication, C and negotiation
        only lawful delivery of L: LiveNativeClient creates actual live participant
        preserve unavailable admitted routes with appropriate notice and close consent
      provider interprets selected meaningful preferences for their exact eligible targets
      optional mount/activation/focus uses actual current scope and current user intent
      retain unresolved preferences economically as appropriate under provider policy
  report actual eligible restoration outcomes independently of authored state,
    acknowledgement and mounted readiness
~~~

The [route restoration](../resource-routes/behaviour.alg.md) contract owns reservation and revalidation; the [lifecycle contract](../../applications/application-lifecycle/behaviour.alg.md) owns consent, current grant and eligible input/presentation. The nested restoration elaborates the acquisition within the same Application lifecycle operation under its actual provider; ordering beyond the existing admission boundaries follows that operation's contract. A later user selection supersedes earlier asynchronous restore. Stored active route selects a tab under actual provider policy without conferring native input authority. Actual Flint version-one state encodes stored mounted tab route IDs, finite vertical CSS-pixel scroll offset (from its own scroll container origin; default zero), and optional active route. The state is an Application preference, independent of authored Document content. An unavailable tab's private preference can be omitted by later partial capture while its canonical unresolved membership survives. Approved DW-048 requires Explorer enumeration independence; DW-049 requires prioritising saved active usable Document before significant other restoration work. Visible content, usability, completion and Instrument readiness have separate evidence. Fallback policy, readiness guard, focus and scheduling design remain pending; the required outcomes govern the existing architectural expression.

Actual current materialization W37 reconciles stored Desktop routes with Workspace; W38 retains unavailable provider state. W23 awaits Explorer enumeration before W42 sequential tab restoration and saved final selection. W41 and W69 encode/decode Flint provider state, W58 supplies current focus/activation. These are current limitations and mechanisms; the approved DW-048/049 work is still pending. A new occurrence does not acquire an old DOM object, lease or grant.

## Capture and explicitly publish an arrangement

**Purpose.** Preserve applicable host and Application context and canonical Workspace membership under their independent conditional storage authority. The operation may report partial success and requires meaningful actual receipts.

~~~algorithmica
type ArrangementCapture = {
  cabinet: CabinetBinding
  desktop: CapturedDesktopImage
  workspace: CapturedWorkspaceImage
  workspaceRevision: WorkspaceRevision
}

operation publishArrangement(actual eligible Cabinet publication scope)
  enter actual Cabinet's admitted publication queue
  admitStoredPendingRoutes(applicable eligible stored pending scope)
  capture eligible host instance/definition, placement, provider state,
    focus and restoration references as Desktop image X
  capture Workspace image W and its own revision
  retain exact ArrangementCapture under applicable publication/recovery contract
  request conditional Workspace replacement of W using actual acknowledged predecessor
  await qualifying Workspace receipt for W under its own authority
    refusal => preserve prior Workspace checkpoint; withhold later Desktop write in this request
    unconfirmed => follow applicable exact conditional verification/recovery contract
                  before any Desktop replacement dependent on Workspace receipt
  after qualifying receipt, under actual Desktop eligibility and predecessor:
    conditionally replace X; acknowledge exact X only on sufficient evidence
    refusal or uncertainty => report distinct Desktop outcome, preserving Workspace acknowledgement
  deliver applicable separate outcomes; release captures according to their owning contracts
~~~

The ordering applies to one queued explicit request, including capture of eligible host state before Workspace's capture/write in current W50/W51. An AcknowledgedNativeCapture under Native Save governs its file checkpoint independently of any arrangement publication; its provider token and native content/checkpoint have no authority over Workspace or Desktop predecessors. Workspace acknowledgement precedes conditional Desktop write. Prior accepted [Native Save](../../persistence/native-save/behaviour.alg.md) ordered capture and conditional-receipt rules govern each actual checkpoint; no global capture instant. A Workspace refusal prevents the later Desktop write in this request; Desktop refusal after Workspace success preserves that successful Workspace receipt. Uncertain outcomes follow the actual conditional verification/recovery contract and available evidence. A qualifying complete receipt or eligible exact matching content read-back has its applicable evidence strength; conflicts preserve competing storage and unresolved effects retain applicable exact image/recovery scope. Retrying requires current applicable scope and independent acknowledged predecessor; no requirement to reapply an old capture blindly.

W46/W47 capture detached provider state, applicable optional bounds/identity/focus/depth. W69 captures stored mounted Flint tabs with pending scroll or first pane scrollTop and active route; unresolved routes have separate inventory. W44/W45 distinguish per-gesture preview and accepted Window bounds (desktop-relative CSS pixels; depth unitless); transient preview remains local to the gesture. Native file write, Workspace capture and Desktop placement are separate effects. In W52 the current outward Save notice awaits arrangement after native service Save and busy clears in finally. DW-050 preserves the approved independent native receipt/notice outcome while its busy/close/command design and qualification are pending.

## Residency, cost and lifetimes

Canonical membership lives under Workspace; each active acquisition/live lease has its own lifetime. Host persists applicable arrangement and detached private state, which need not keep a provider or old occurrence live. Actual native writer and authored checkpoint remain under the native owner. Capture traverses current applicable arrangement and Workspace images at explicit publication cadence; actual restore uses addressed routes, applicable provider state and independent native acquisition. Per-gesture transient preview and per-keystroke authored work stay with their actual local owners. No new full inventory scan or scheduling mechanism is inferred. Recovery and qualification beyond this scope remain separate. Source W37/W38/W41/W42/W44–W47/W50–W52/W58/W69 at the accepted baseline and historical scoped evidence are indexed in the [review](../../../verification/semanticon-integration-i-005/integration-review.md).

## Glossary

- [Application](../../../ontology/glossary.md#concept-application) — registered participant and its chosen meaningful state.
- [Revision](../../../ontology/glossary.md#term-revision) — identified captured state.
- [Viewport](../../../ontology/glossary.md#term-viewport) — visible mounted presentation.
- [Binding](../../../ontology/glossary.md#term-binding) — pinned native name and acknowledged token.
