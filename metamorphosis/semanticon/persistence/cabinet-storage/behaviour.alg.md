# Cabinet storage authority · Algorithmica

Approved existing meaning, with separate current implementation notes. See [intent](intent.md), [contract](contract.xml), [cases](scenarios.md).

## Establishment, binding and release

A Cabinet retains its identity across legitimate reopen or relocation; its active storage and each participant's eligible work have separate lifetimes. The following types express the existing binding and activation distinctions, without creating a provider interface or prescribing a concrete schema. Actual provider support has meaning within existing domain contracts.

~~~algorithmica
export opaque type CabinetIdentity
opaque type AdmittedRoot
opaque type ActivationInterval
opaque type InstalledStore
opaque type SupportedDomainOperations

export type CabinetBinding = {
  cabinet: CabinetIdentity
  root: AdmittedRoot
  // actual storage scope under Cabinet ownership
}

export type CabinetActivation = {
  binding: CabinetBinding
  interval: ActivationInterval
}

type StorageAdmission = {
  activation: CabinetActivation
  instance: InstalledStore
  supported: SupportedDomainOperations
  readiness: ActualStoreReadiness
}
~~~

The admitted root may change through a supported relocation, while identity persists. ActivationInterval denotes one continuous activation; InstalledStore identifies the actual bound instance, whose readiness may change. ActualStoreReadiness expresses admitted availability or meaningful failure under the existing store contract. A supported operation, current instance, role/grant and actual domain admission are independent premises.

~~~algorithmica
operation admitCabinetStorage(binding: CabinetBinding, intended activation)
  verify actual root, namespace and legitimate new versus established identity
  established missing/damaged/incompatible/mismatched => unavailable or refuse
    preserve unqualified existing storage
  authorised legitimate establishment => apply owning identity and integrity checks
  bind actual supported ready store under Cabinet identity and actual activation
  expose supported operations through existing owner/service/Gateway contracts

operation admitStorageOperation(store: StorageAdmission, actual role/grant/target, request)
  verify current activation, root, installed instance and readiness
  independently admit actual participant, grant, target and domain operation
  install only actual eligible effect under its owning domain contract
  qualify returned observation/outcome independently at delivery

operation withdrawActivation(A: CabinetActivation)
  retire applicable dependent capabilities and observations
  refuse new work or late delivery under expired A
  preserve separately eligible delivered leases, retained pins and established effects
  release owned stores/workers/registrations according to actual lifetime
  require fresh admission on subsequent activation of the same Cabinet
~~~

Ordinary established reopen uses the established admitted root/stores; actual new/unmanaged establishment and targeted recovery/integrity checks preserve Cabinet Sovereignty. Owner-side provider substitution is future exploration only. A provider offering a read/write may legitimately lack availability or an admitted Cabinet binding; consumer privilege follows independent actual authority. An alternative provider must preserve domain identity, applicable storage integrity, recovery semantics, native/Graph/index authority boundaries and independence of delivery. The proper minimum binding responsibility remains open to future actual design assessment.

## Supported Knowledge recovery points (conditional)

~~~algorithmica
operation establishOrRestoreKnowledgeRecoveryPoint(binding: CabinetBinding, actual authorised point)
  only where the operation is supported and separately authorised
  admit actual storage scope and point identity
  establish coherent recovery boundary of canonical records and included independently required operation outcomes
  prevent or coordinate interfering changes during the applicable boundary
  on restore, establish coherence before ordinary writable recovery
    incoherent or unproved => refuse writable admission under existing contract
  original receipt cannot establish commitment absent from recovered authoritative state and outcome contract
  legitimate later mutation can supersede an earlier committed result
  native Document file recovery remains independently established
~~~

The live SQLite pair and matching receipt/Audit behavior remain governed by their current contract while in force. A recovery point containing only Knowledge is not a Cabinet-wide file backup. Future supported recovery-point type, format, retention, provider choice and actual implementation remain open. Neither routine backup nor universal history is inferred; future intentional development-data discard requires its own authority.

## State, economics and actual lifetime

| Unit/owner | Necessary work, persistence and release |
| --- | --- |
| Cabinet establishment/binding | Actual admitted root, durable identity and installed storage. Ordinary established reopening uses existing store, with targeted validity checks. Reserve full topology check for deliberate establishment/investigation when required. Release bound instance under owner lifetime, preserving relevant work pins. |
| Operation or read interest | Actual supported domain operation, independent capability, scope and activation. Work follows actual requested record/file or affected owner. Reuse existing admission and provider machinery; physical sharing does not confer new authority. |
| Supported recovery point | Only if called under actual contract, the coherent state and applicable outcomes are the unit of work. Coordinate interfering operations during required boundary; storage, lifetime and retention follow supported design. No extra global state/transaction across native files and Knowledge follows. |

## Selected current materialisation (AS-IS)

The approved [I-005 P8 investigation](../../../verification/exegesis-i/persistence-recovery/authorial-review.md#p8--provider-support-and-the-cabinet-binding-responsibility) and [I-005 source locators](../../../verification/exegesis-i/persistence-recovery/selected-source-references.tsv) identify concrete actuals:

- P5-Owner: managed Cabinet service checks active root and retains `managed.knowledge` using the concrete `openCabinetKnowledge` operation; manages corpus establishment from that admitted store. G20: Knowledge owner inspects identity marker, legitimate uninitialised versus missing expected file, binds with establishment/identity protection, opens the current Foundation and verifies current store identity. Foundation is presently SQLite, with concrete owner-side direct imports and internal SQLite reads. Alternate implementation selection is absent.
- G12/G16 and R09: scoped Graph role/ticket and actual Cabinet root/identity admission precede domain operation, even though provider implementation supports the method. Canonical inspect returns resolved, retired or missing and consistency context. Optional saved-source page is independently governed.
- KX16/G25/G27/G29: current Foundation, receipt and Audit checks and associated recovery boundaries preserve live current-store/Audit pair contracts. A missing delivered store with no pending match can leave operation absence unconfirmed. Historical incoherent-pair recovery and corrected interference controls retain their original scope.

Under [Persistent Store Independence](../../../constitution/principles.md#persistent-store-independence), the storage owner can support existing domain contracts with current implementation. A future S-expression datastore (potentially using SQLite) and Logos inference remain separately prospective; Development Data Expendability supplies no current data-removal or migration authority. The approved A8 exploratory question is whether a future selected replacement directly fulfils the existing owner operations or warrants additional narrowly justified binding responsibility. No provider interface, architecture hierarchy, database technology or recovery mechanism selected here.

## Glossary

- [Cabinet](../../../ontology/glossary.md#concept-cabinet) — admitted local directory and system storage.
- [Capability](../../../ontology/glossary.md#term-capability) — permitted domain operation contract under applicable independent authority.
- [Commit](../../../ontology/glossary.md#term-commit) — effect installed at owner.
