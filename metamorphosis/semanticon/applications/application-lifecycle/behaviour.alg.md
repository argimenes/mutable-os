# Application lifecycle · Algorithmica

Existing approved meaning and separately scoped current materialisation. See [intent](intent.md), [contract](contract.xml), [cases](scenarios.md).

## Window creation

[Window semantics](../../../verification/document-instantiation-ii/approval-and-handback.smp#Window-Semantics) · [Shared effects](../../shared/identity.alg.md#authored-boundaries-and-participation)

~~~algorithmica
CreateWindow(presentation)
  establish admitted presentation container with its own host identity and lifetime
  imply no Application launch, Document creation, independent Open or editor join
  imply no Clone, Lineage, Transclusion, Synchronisation or new authority
  leave unrelated authored state, history, bindings and files untouched
explicit composition → admit each requested effect under its own contract
~~~

Flint offers Split View for multiple panes of the selected editor. A capability alone does not require a visible command.

## Meaningful identity, activation and independent retirement

An author inhabits a Workspace through independently identified Applications. Each ApplicationBlock owns meaningful Application state and determines which aspects warrant persistence independently of incidental runtime machinery and presentation context. The following conceptual names express actual existing distinctions; they introduce no SDK or serializer.

~~~algorithmica
import { CabinetActivation } from "../../persistence/cabinet-storage/behaviour.alg.md"
import { OccurrenceScope } from "../../presentation/occurrences-and-projection/behaviour.alg.md"
import { LiveNativeClient, abandonHostMemberships } from "../../workspace/resource-routes/behaviour.alg.md"

opaque type ApplicationDefinitionKey
opaque type ApplicationInstanceIdentity
opaque type LiveGeneration
opaque type HostGrant
opaque type InstalledApplicationDefinition

export type ApplicationIdentity = {
  definition: ApplicationDefinitionKey
  instance: ApplicationInstanceIdentity
}

export opaque type MeaningfulApplicationState

export type LiveApplication = {
  identity: ApplicationIdentity
  generation: LiveGeneration
  grant: HostGrant
  cabinet?: CabinetActivation
  // actual admitted role/capability scope and independently acquired clients
}

type ApplicationContext = {
  participant: LiveApplication
  nativeClients: Collection<LiveNativeClient>
  nativeTextOccurrences: Collection<OccurrenceScope>
  // optional Window and other independent presentation/context observations
}
~~~

ApplicationDefinitionKey identifies the registered Application definition, independently of a registered Block type key. The enduring instance and actual live generation remain separate. InstalledApplicationDefinition denotes the actual registered provider definition and admitted policy. HostGrant denotes its opaque current grant and applicable roles; restoring identity or private state supplies no live authority. The optional Cabinet context reflects actual participation; no Cabinet resource, Window or occurrence is required for every Application. ApplicationContext refers to actual clients and optional mounted native Text occurrences, not a new owned registry or universal state shape. MeaningfulApplicationState is the provider's selected context, preferences and versioned meaningful values where applicable. A chosen Document-scroll or active-tab preference may survive its occurrence with exact intended context; this does not change the authored Document or its dirty checkpoint. Runtime machinery and authored Document state have separate lifetimes. ApplicationPresentation as a possible analogy, authored ApplicationBlocks, Probes and orchestrated user code retain their prospective scope.

~~~algorithmica
export operation admitApplication(identity: ApplicationIdentity,
                                  state: MeaningfulApplicationState | Absent,
                                  actual host context): LiveApplication
  resolve actual InstalledApplicationDefinition and verify instance/restoration scope
  admit fresh live generation and applicable host grant/role/capabilities
  provider interprets its own meaningful state under its existing contract
  provider acquires requested resources through independently admitted domain operations
  optional Window/occurrence follows eligible presentation choice
  publish actual eligible live instance and context, or scoped refusal/unavailability

operation closeApplications(actual admitted group and close reason)
  identify affected live ApplicationContext participants, exact memberships and clients
  include admitted retained instances without a live provider where applicable
  capture actual dirty/last-eligible-participant consent basis and closing identities
  provide read-only closing group to participating providers
  obtain applicable valid operator consent and provider decisions while scopes are live
    explain unavailable reading-set consequence and ability to keep instance when required
    ordinary clean closure continues under its existing contract
  after asynchronous decisions revalidate actual group and consent basis
    changed/veto/pending refusal => preserve affected state under actual close contract
  at actual eligible explicit close:
    through abandonHostMemberships remove only authorised admitted memberships
    retire own grant, actual clients and dependent subscriptions under existing contracts
    preserve independently eligible peers
  native and arrangement publication remain separate explicit admitted operations

On independently admitted presentation-only release
  retire that presentation's own resources and context observation
  for a native text occurrence, apply retireNativeOccurrence

operation retireNativeOccurrence(occurrence: OccurrenceScope)
  withdraw own occurrence input, observations, geometry and applicable resources
  preserve independently eligible Application, route, client and other occurrences

On provider withdrawal or Cabinet suspension/deactivation
  follow actual retention policy and applicable grant/client lifetimes
  preserve established effects under independent authority
  explicitly selected publication has its own admission and receipt
~~~

If A's prior consent depends on B's live lease, B's departure can change final owner accountability. A's provider/host must preserve dirty authored state and satisfy the valid current close decision; obsolete consent cannot authorize a discarded edit. A local pane close does not decide final Document owner. Current unavailable memberships have their own explanation and actual admitted release; when closing an absent provider, the actual trusted host caller owns applicable notice and consent. Current membership writer failure follows separately scoped removal/cleanup, without implied group transaction rollback or file deletion.

Foreground activation, actual physical (or independently admitted logical) input focus and contextual supplier selection are separate. A later user intent can supersede an earlier asynchronous start; verify current intent and eligibility before foreground activation or focus. A background publisher or raised surface has no input authority merely through that action. Only the current eligible input owner receives input; the actual native Text occurrence is independently scoped. Provider-owned reusable extra context state, if chosen for persistence, has meaningful identities and restoration rules but no live callback/grant or authored Document revision. Until explicit publication, cold reopen may restore the last acknowledged arrangement. The [arrangement module](../../workspace/arrangement/behaviour.alg.md) governs explicit capture and restore.

## Work and lifetime

| Unit / state owner | Necessary processing and release |
| --- | --- |
| Affected Application instance and grant | Actual registry/owner admission of definition and current instance; use declared capabilities. Release owned resources on retirement. Live generation separate from recoverable state. |
| Explicit close group and actual affected clients | Evaluate corresponding dirty/unavailable memberships and surviving eligible peers at close cadence; revalidate changed consent basis. No routine scan on ordinary typing or unrelated presentation change. |
| Occurrence | Own local selection/input and demanded presentation/geometry, release owned subscriptions and cache when retired. Separate runtime writer and independent views remain eligible according to contract. |
| Meaningful Application-owned state | Capture/restore at applicable explicit arrangement or selected state operation, not on every authorial keystroke. Store only chosen meaningful state with actual scope and version. |

## Current materialisation (AS-IS)

[WM1–WM4](../../../verification/anamnesis-ii/workspace-authority-recovery.md) and I-007 [selected source locators](../../../verification/exegesis-i/application-workspace-presentation/selected-source-references.tsv) record exact prior spans and current equality. W06/W07 host definition/start and grant authentication distinguish enduring instance ID from current opaque generation. W08 optional Window and independent close; W46/W47 detached opaque provider state plus applicable host arrangement context. W22/W24/W29/W30 protect final client dirty predicate and tab close fingerprint, W28 obtains and revalidates host group approval before admitted abandonment, W25/W26 remove or retain actual route and close current client, W54 retires one pane independently. W58 focus/activation distinctions. The source's current ApplicationBlock participant and separate Desktop state are concrete realization, not a universal composition/serialization rule.

The actual stock busy/close paths follow current pending file and arrangement handling with DW-050 still pending; DW-064 separate damaged resident writer recovery. No new UI/close design or implementation. No independent runtime reconstruction of these obligations is claimed.

## Glossary

- [Application](../../../ontology/glossary.md#concept-application) — participant with distinct identity and lifetime.
- [Lease](../../../ontology/glossary.md#term-lease) — live resource authority.
- [Occurrence](../../../ontology/glossary.md#term-occurrence) — independently scoped mounted presentation.
