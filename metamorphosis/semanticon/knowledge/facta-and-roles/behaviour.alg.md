# Facta and roles · Algorithmica

[Intent](intent.md) · [Formal contract](contract.xml) · [Scenarios](scenarios.md). This expresses consequential architecture and current supported operations, with separate actual implementation scope.

## Owner, input and intended effect

The author can deliberately express an independent Claim, characterise an Entity or associate documentary witnesses with an exact existing statement. The canonical owner admits identified aggregate changes, and separate native authority preserves authored citations. A factum may be fictional, contested, true or unwitnessed; the structural authoring obligations govern independently of truth or endorsement. The following conceptual types and operations express existing ownership and exact associations.

~~~algorithmica
import { KnowledgeAddress, KnowledgeRevision, KnowledgeMutationIntent,
         commitKnowledgeMutation } from "../../persistence/knowledge/behaviour.alg.md"
import { VerifiedSavedGeneration } from "../../persistence/native-save/behaviour.alg.md"
import { QualifiedBlockIdentity, OwnerGuid } from "../../shared/identity.alg.md"
import { NativeDestination } from "../../editor/text-and-coordinates/behaviour.alg.md"
import { AuthoredHeader, AuthoredSegment } from "../../editor/standoff/behaviour.alg.md"
import { OwnerRevision, NativeOperation, QualifiedEligibleOrigin,
         NativePublicationDelta, submitNativeOperation } from "../../editor/authoring-and-history/behaviour.alg.md"

opaque type IncidenceIdentity
opaque type EvidenceAssociationIdentity
opaque type NamedRole
opaque type QuotationUtf16Gap

type QuotationProof = {
  source: VerifiedSavedGeneration
  block: QualifiedBlockIdentity
  start: QuotationUtf16Gap
  end: QuotationUtf16Gap
}

type EvidenceAssociation = {
  claim: KnowledgeAddress
  id: EvidenceAssociationIdentity
  // exact chosen witness and applicable source proof, including QuotationProof where required
}

export type RoleIncidence = {
  claim: KnowledgeAddress
  id: IncidenceIdentity
  kind: "participant" | "qualifier"
  role: NamedRole
  entity: KnowledgeAddress
}

export type FactumRecord = {
  identity: KnowledgeAddress
  revision: KnowledgeRevision
  kind: "Claim" | "Trait"
  incidences: Collection<RoleIncidence>
  associations: Collection<EvidenceAssociation>
  // independently authored expression, meaningful optional context and represented attribution
}
~~~

Qualified record identity includes Cabinet, record family and namespace. Each incidence or association identity is qualified by its owning Claim; named role, ordinal, expression and label equality supply no identity equivalence. RoleIncidence's Entity address requires the actual admitted Entity family. The recording Actor is retained through canonical mutation intent and applicable outcome; represented speaker/AccordingTo remains independently authored context or incidence. QuotationUtf16Gap is zero-origin UTF-16 code-unit boundary within the exact acknowledged TextBlock image, with half-open endpoints; native ordinary character and scalar anchors have different coordinate contracts. FactumRecord describes authored aggregate meaning; eligible bounded inspection can disclose incomplete child coverage. A draft is local until actual requested commitment.

~~~algorithmica
operation prepareFactumChange(intent: KnowledgeMutationIntent, local draft)
  select actual exact existing Claim or intentionally fresh distinct identity
  retain expected revision/absence, expression, represented attribution, context
  retain existing incidence identities; add or amend exact chosen role incidences
  associate witnesses only by deliberate selection; preserve independent association identities
  keep meaningful typename and actual structural kind requirements independent of contextual Trait
  preserve unaffected authored meaning and independent records

operation commitFactumChange(intent: KnowledgeMutationIntent, local draft)
  submit exact family-specific request to commitKnowledgeMutation under actual participation
  within the canonical owner's fresh effect admission:
    validate actual Cabinet/owner, expected revision/absence and family/role/type constraints
    use prepareFactumChange for intended change; prepare actual affected header, incidences and explicitly amended evidence
    revalidate applicable new evidence proof against exact acknowledged source capture
      (for quotation, exact QuotationProof under applicable contract)
    validate affected aggregate and preserve unchanged authored content
  canonical commitment installs the admitted revision and applicable original attribution/outcome
  return independently eligible delivery, refusal or scoped uncertainty/recovery
~~~

These operations elaborate the same canonical writer admission; preparing a local draft supplies no effect authority or independently required preflight. For FQ1, intentionally author F and G with equivalent wording or choose F with additional deliberately associated witness. Preserve exact identities of associations and statements. For FQ2, author independent contextual Trait under current structural type/role admission; independent meaningful Entity typename remains under its own authority. Neither representation alone produces additional statement or classification. A new association can be added to exact F under eligible revision/authority while G survives independently. Existing equivalent retry uses its actual original operation and admission; it never discovers authority from expression equality. Preserve independently meaningful ordering if explicitly established by applicable contract. Existing array ordinal and stable paging may serve representation/reconstruction; they do not define universal semantic ordering or a new Claim identity rule. Truth evaluation is an independent possible interpretation, not a prerequisite of correct authoring.

G33/G34 currently stage exact Claim and child record data under one ledger, with unique identified incidences, existing row revisions and actual owner admission. Current F02/F06 structural requirements for type-of Concept and at-time Time preserve the actual admitted role context. G34 requires Trait subject and characteristic Concept according to the admitted contract; ordinary Claim may have zero participants or qualifiers in the supported scope. F09/F11 supply explicit local arguments and optional evidence; actual G35/G36 proof for newly added/updated quotation uses exact acknowledged saved source generation/binding, owner and Block and zero-origin UTF-16 half-open gaps. Native anchors use the separately governed scalar/character extent, not this quotation coordinate. Equivalent eligible receipt recovery preserves the original operation and scope, without treating it as a new evidence edit. Current 100 rows per participant/qualifier family, 12 evidence amendments and request limits are bounded realised policies, not general epistemic conditions.

## Independent native and derived effects

~~~algorithmica
operation authorNativeCitation(D: OwnerGuid, revision: OwnerRevision,
                               origin: QualifiedEligibleOrigin, destination: NativeDestination,
                               referent: KnowledgeAddress, request: NativeOperation)
  admit exact intended referent and extent under applicable reference and native policy
  prepare actual AuthoredHeader and AuthoredSegment membership within writer admission
  delegate effect, history and NativePublicationDelta to submitNativeOperation
  retain mark identity and intended value even when referent later becomes unavailable
  on later ordinary explicit Save under native authority:
    acknowledge exact coherent captured revision, binding and authored image through Native Save
    independently offer verified saved generation for publication of eligible membership or honest incomplete coverage
    eligible file receipt survives independent index gap

On explicit native mark withdrawal
  under eligible native owner, remove only chosen authored Property through native writer
  live membership reconciles to committed native change
  saved-source membership follows its own verified saved generation and publication status
  preserve independent Graph Claims, relations, witness associations and enrichment

On separately admitted Graph retirement
  preserve recoverable record/content under ordinary soft-retirement scope
  current eligible traversal withholds path requiring retired record
  other independent records and native authored references keep own authority
  exact independently eligible inspection may show surviving record and retired target
~~~

The two retirement rules preserve the corrected [I-004 saved-generation precision](../../../verification/algorithmica-refinement-i-003/acceptance.md#exact-approval-and-correction), [I-014 F1](../../../verification/exegesis-i/extensions-instruments-block-typology/acceptance.md#f1-native-and-graph-retirement) and [I-006 Q3](../../../verification/exegesis-i/persistence-recovery/acceptance.md#q3-ordinary-retirement). A missing witness, absence of derived coverage or unavailable target does not erase the independently authored Factum. Explicit evidence withdrawal belongs to the identified evidence owner; explicit authored native removal legitimately removes that Property. Current graph/current witness inspection may disclose exact absence or uncertainty under applicable scope. No authorial creation follows mere discovery or local draft change.

Work follows the actual chosen Claim aggregate, applicable changes, captured evidence proofs and selected record/row scope. Current ledger and native/derived publication contracts retain their independent work units. No routine global lookup for identical expressions, unbounded unrelated Claim/Document scan, forced truth normalisation, automatic taxonomy or compulsory comprehensive Audit. Existing outcome and independent history duties preserve admitted identity and actual effect. See [Inquiry](../inquiry/behaviour.alg.md) and the original [I-015 source/evidence correspondence](../../../verification/exegesis-i/facta-and-knowledge/authorial-review.md).

## Glossary

- [Claim](../../../ontology/glossary.md#concept-claim) — Identified factum owned by canonical Knowledge.
- [Role](../../../ontology/glossary.md#term-role) — Qualified participation or contextual incidence.
- [Position / Range](../../../ontology/glossary.md#concept-position) — Explicit coordinate unit, origin and lifetime.
- [Commit](../../../ontology/glossary.md#term-commit) — Actual admitted authoritative effect.
