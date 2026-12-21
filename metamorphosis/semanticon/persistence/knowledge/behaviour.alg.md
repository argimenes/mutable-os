# Canonical Knowledge · Algorithmica

Existing approved architecture and current scoped realisation. See [intent](intent.md), [contract](contract.xml) and [cases](scenarios.md).

## Identity, state and operation flow

A qualified Knowledge target combines its durable Cabinet identity, applicable record family/source namespace and domain identifier. Domain record revision is meaningful at the writer; connection consistency and presentation state remain independent. Durable canonical authored records and necessary operation outcomes are owner state. Active grants/participation and read interests are scoped, with independent expiry. Detached observations carry their own consistency context; cached observations are discardable.

~~~algorithmica
Read admitted domain operation(scope, qualified target, query)
  Graph Gateway negotiates independent role, current Cabinet activation and interest
  share physical retrieval only among equivalent eligible interests
  executing authority verifies actual request scope and supported named domain operation
  retrieve applicable record/query in coherent domain read scope
  separately qualify delivery for each current interest and known supersession
  deliver detached current eligible result or truthful unavailable/retired/missing/changed outcome

Explicit logical mutation(operation identity, target, request, applicable revision, participant)
  receive otherwise admissible submission
  executing owner validates current caller role, Cabinet activation and applicable access
  if existing independently required outcome contract supports equivalent recovery:
    distinguish established equivalent original outcome, substituted request, and uncertain absence
    eligible equivalent recovery => return original outcome and attribution; no duplicate effect
  for a fresh effect, apply original participation/source and domain identity,
    applicable expected revision or absence, and actual effect-admission constraints
  if actual fresh effect admission fails:
    refuse without committing or publishing successful mutation
  establish durable authoritative change and required operation receipt atomically
    original operation identity, result, applicable receipt durability and Actor agree
  publish committed-domain notice only after commitment
    independently qualify observer lifetime and current observation
  ordinary acknowledgement remains independently eligible
  if outcome unconfirmed:
    maintain meaningful original intent and identity within applicable recovery contract
    distinguish definitive refusal, eligible recovery/confirmation, explicit abandonment and retirement
~~~

If an original operation has committed, withdrawal of delivery eligibility governs that delivery. It does not itself undo the effect, confer fresh permission or prove refusal. Later legitimate mutations may advance current state. In a recovery contract where operation absence cannot be established, do not manufacture fresh admission from missing evidence. The explicitly attributed vertical path distinguishes recovery of original attribution from execution of a new mutation with current participation. No mandatory caller-side preflight, automatic retry, generalized persistent receipt or cross-restart guarantee follows.

Ordinary Graph views exclude retired records and withhold paths requiring them. If a related independently authored object survives, separately eligible contextual inspection may report its retired referent. Retirement follows each object's domain contract. An authored native reference remains valid, with its own identity and saved-source coverage. Actual related-record policy beyond the approved traversal/inspection distinction awaits authorised design.

## Economic units and residency

Canonical mutation work follows the actual admitted record/aggregate, affected dependencies and applicable outcome record; the authoritative store retains authored records and required receipt/provenance per contract. Validation and original attribution occur at the writer. Detached reads follow addressed record, bounded page or traversal scope; sharing eligible interests avoids redundant physical retrieval. Gateway retains only applicable cache/interest state, releases retired borrowers, and fences observed supersession. No global fresh read, duplicate canonical store, implicit full corpus/Document rewrite, or expensive mandatory comprehensive before/after history is implied. Execution, notice and independent delivery are separate work units. Live Audit publication follows the existing mechanism and its limits until separately changed.

## Selected current materialisation (AS-IS)

See [IV Knowledge reconciliation](../../../verification/anamnesis-iv/knowledge-commitment-reconciliation.md), [IV acceptance](../../../verification/anamnesis-iv/knowledge-acceptance.md) and [I-005 selected source locators](../../../verification/exegesis-i/persistence-recovery/selected-source-references.tsv). Relevant source bytes match the post-I-002 baseline.

| Selected path / source locators | Actual materialisation observation |
| --- | --- |
| G12/G16, R05/R07/R08/R09 | Graph Gateway exact Entity inspection, pinned activation/role ticket and Cabinet service admission. Cabinet Knowledge validates current store and exact family/ID namespace; Foundation returns resolved/retired/missing Entity and consistency context. Optional saved-source page is independently scoped. |
| G21/G25/G26/G17 | Current Entity authoring validates expected revision/absence, fields, current participation, exact original operation outcome (if present) and equivalent request. SQLite canonical ledger installs row and exact pending receipt together or rolls back, with original Actor and outcome. Host publishes authoritative change and attempts independent Audit drain. |
| G27/G29, KX16 | Current separate Audit transaction and matching pending cleanup preserve actual current receipt/historical payload contract. Missing/invalid Audit can leave an uncertain operation absence; default bounded publication can fail to progress an oversized receipt (K-A1). |
| G05/KX02 | Current CARDex retains request for ordinary uncertain rejection and eligible retry; guarded settlement can turn transport-only expiry into AbortError while still-live panel discards initial request (KC5 controlled witness). Correct eligibility guard stands. |
| KX12/KX13/KX14 | Current Entity current/deleted filters and exact status support selected reads. Relationship lookup does not uniformly exclude retired endpoints. The approved ordinary retirement/traversal semantics exceed qualified stock ordinary retirement scope. |

These are current provider, Gateway and CARDex bindings, with original scoped evidence preserved. Independently justified durable operation outcomes remain essential, while full Audit history, database-specific ledger shape and provider adaptation are separately governed by approved future direction. Current Graph/Knowledge actual mechanisms use Node/TypeScript and SQLite; the architecture specifies owner and domain guarantees.

## Glossary

- [Commit](../../../ontology/glossary.md#term-commit) — owner installs an admitted authoritative change.
- [Capability](../../../ontology/glossary.md#term-capability) — scoped operation under independent permission.
- [Revision](../../../ontology/glossary.md#term-revision) — identified state, distinct from observation/connection lifetime.
