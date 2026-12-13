/** Glossary. [Capability](../../../ontology/glossary.md#term-capability) — a scoped native role borrowed by an occurrence. */
/** Architect-supplied view/adapter contracts. Install beside existing Semantex lab
 * files. Reconcile these detached projections with real admitted contracts; they
 * do not create a second canonical schema, mint grants or authorize a writer.
 * Keep public semantics/target identity stable if implementation names differ. */
import type { Accessor } from 'solid-js';
import type { KnowledgeTarget, KnowledgeRecord, KnowledgeInspection, KnowledgeParticipant,
  KnowledgeReader, KnowledgeResolutionStatus } from '../../mutable/knowledge-contracts.mts';
import type { Ref } from '@metamorphosis/chrysalis-i1';
import type { ReadState, ScopedReader } from './scoped-primitives.ts';
import type { KnowledgeCommit } from './primitive-adapters.ts';

export type { KnowledgeTarget, KnowledgeInspection, KnowledgeParticipant, KnowledgeReader, KnowledgeCommit, ReadState };
export interface LabelledTarget { readonly target: KnowledgeTarget; readonly label: string; }
/** Domain-owner-supplied selectable roles/targets. Labels never establish identity. */
export interface TargetChoice extends LabelledTarget { readonly disabled?: boolean; }
export interface PredicateDraft {
  readonly key: string; readonly role: string; readonly target?: KnowledgeTarget;
  readonly targetLabel?: string; readonly roleChoices: readonly string[];
  readonly targetChoices: readonly TargetChoice[];
  readonly lookupStatus?: string; readonly lookupTerm?: string;
}
export interface ExactPredicate { readonly role: string; readonly entity: KnowledgeTarget; }
export interface ClaimQueryDraft {
  readonly mode: 'lexical' | 'semantic'; readonly term: string; readonly kind: string;
  readonly participants: readonly PredicateDraft[]; readonly qualifiers: readonly PredicateDraft[];
  readonly validation: readonly string[];
}
export type ClaimQueryEdit =
  | { kind: 'mode'; value: ClaimQueryDraft['mode'] }
  | { kind: 'term' | 'kind'; value: string }
  | { kind: 'add'; family: 'participants' | 'qualifiers' }
  | { kind: 'remove'; family: 'participants' | 'qualifiers'; key: string }
  | { kind: 'role' | 'lookup'; family: 'participants' | 'qualifiers'; key: string; value: string }
  | { kind: 'target'; family: 'participants' | 'qualifiers'; key: string; value: KnowledgeTarget };
/** Intent immutable; new object only for explicit query/page/eligible invalidation. */
export type ClaimQueryIntent = {
  readonly cabinet: string; readonly limit: number; readonly offset: number;
  readonly consistency?: number;
  readonly after?: string;
} & ({ readonly mode: 'lexical'; readonly term: string; readonly kind?: string }
  | { readonly mode: 'semantic'; readonly kind?: string;
      readonly participants: readonly ExactPredicate[]; readonly qualifiers: readonly ExactPredicate[] });
export interface ClaimInspectionIntent { readonly target: KnowledgeTarget; }
export interface ClaimPage {
  readonly scopeLabel: string; readonly consistency?: number;
  readonly rows: readonly KnowledgeRecord[]; readonly offset: number; readonly limit: number;
  readonly hasMore: boolean; readonly hasPrevious: boolean; readonly complete: boolean;
  readonly nextAfter?: string;
  readonly diagnostic?: string;
}
export interface ClaimInquiryReader {
  readonly lifetime: AbortSignal;
  query(intent: ClaimQueryIntent, request: AbortSignal): Promise<ClaimPage>;
  inspect(intent: ClaimInspectionIntent, request: AbortSignal): Promise<KnowledgeInspection>;
}
export interface ClaimDraft {
  readonly mode: 'create' | 'edit'; readonly target?: KnowledgeTarget; readonly revision?: number;
  readonly kind: string; readonly expression: string | null; readonly kindChoices: readonly string[];
  readonly actorLabel: string; readonly validation: readonly string[];
}
export type ClaimHeaderEdit = { kind: 'kind'; value: string } | { kind: 'expression'; value: string | null };
export interface IncidenceDraft extends PredicateDraft { readonly existingIdentity?: string; }
export type IncidenceEdit = { kind: 'remove'; key: string }
  | { kind: 'role' | 'lookup'; key: string; value: string }
  | { kind: 'target'; key: string; value: KnowledgeTarget }
  | { kind: 'clear-target'; key: string };
/** Existing optional evidence only: do not create a new source ledger. */
export interface EvidenceDraft {
  readonly supported: boolean; readonly status: string;
  readonly links: readonly { readonly identity: string; readonly label: string; readonly removable: boolean }[];
  readonly choices: readonly { readonly identity: string; readonly label: string }[];
}
export type EvidenceEdit = { kind: 'add' | 'remove'; identity: string };
export type CommitState = { readonly kind: 'draft' | 'pending' | 'invalid' | 'refused' | 'stale' | 'committed' | 'uncertain' | 'retired';
  readonly message: string; readonly receiptLabel?: string };
/** A semantic interpretation of an existing target, not a new universal ID.
 * For imported MetaRelations the resolver must prove legacy mapping and endpoint roles.
 * The legacy variant is not automatically equivalent to a canonical Relationship. */
export type AssociationTarget =
  | { readonly representation: 'canonical-relationship'; readonly target: KnowledgeTarget }
  | { readonly representation: 'legacy-relation-assertion'; readonly target: KnowledgeTarget; readonly convention: 'codex/meta-relation-reference' };
export interface AssociationQueryDraft { readonly term: string; readonly validation: readonly string[]; }
export type AssociationQueryEdit = { readonly term: string };
export interface AssociationQueryIntent { readonly cabinet: string; readonly term: string; readonly offset: number; readonly limit: number; readonly consistency?: string; }
export interface AssociationInspectionIntent { readonly association: AssociationTarget; }
export interface AssociationRow { readonly identity: string; readonly association: AssociationTarget; readonly label: string; readonly roleSummary: string; }
export interface AssociationPage { readonly scopeLabel: string; readonly rows: readonly AssociationRow[]; readonly hasMore: boolean; readonly hasPrevious: boolean; readonly complete: boolean; readonly diagnostic?: string; }
/** Exact admitted occurrence/navigation reference; translate to existing source locator. */
export interface WitnessTarget { readonly document: Ref; readonly propertyId: string; readonly segmentId?: string; }
export interface AssociationInspectionValue {
  readonly status: KnowledgeResolutionStatus; readonly association: AssociationTarget;
  readonly label?: string; readonly endpoints: readonly KnowledgeParticipant[];
  readonly contextLabel?: string; readonly witnesses: readonly { readonly target: WitnessTarget; readonly label: string }[];
  readonly witnessAvailability: 'available' | 'not-admitted' | 'unavailable'; readonly complete: boolean;
}
export interface AssociationReader {
  readonly lifetime: AbortSignal;
  query(intent: AssociationQueryIntent, request: AbortSignal): Promise<AssociationPage>;
  inspect(intent: AssociationInspectionIntent, request: AbortSignal): Promise<AssociationInspectionValue>;
}
/** Capture view contains no authority token. Controller retains the native capture privately. */
export interface CaptureView { readonly status: 'none' | 'captured' | 'stale' | 'retired'; readonly documentLabel?: string; readonly passage?: string; readonly markLabel?: string; readonly message: string; }
export interface CitationCommandState { readonly message: string; readonly selectedLabel?: string; readonly outcome: 'idle' | 'pending' | 'committed' | 'refused' | 'uncertain'; }
/** Ref is the existing semantic Block address; Cabinet qualification and lifetime
 * are separately required at the actual port. Placement identity belongs to receiver. */
export interface BindingSourceState { readonly status: 'none' | 'selected' | 'unavailable' | 'retired'; readonly label?: string; readonly message: string; }
export interface BindingContextView { readonly documentLabel?: string; readonly placementLabel?: string; readonly message: string; }
export interface BindingInspectionIntent { readonly cabinet: string; readonly source: Ref; readonly receiver?: Ref; readonly placementId?: string; }
export interface BindingInspectionValue { readonly status: 'resolved' | 'missing' | 'unavailable' | 'retired' | 'refused'; readonly sourceLabel: string; readonly sourceIdentity?: Ref; readonly receivingLabel?: string; readonly placementId?: string; readonly readOnly: boolean; readonly message: string; }
export type BlockBindingReader = ScopedReader<BindingInspectionIntent, BindingInspectionValue>;
export interface BindingCommandState { readonly message: string; readonly outcome: 'idle' | 'pending' | 'committed' | 'refused' | 'uncertain'; }

// Exact bindings corresponding to catalogue.fragment.json.
export interface ClaimInquiryController {
  panelStatus: Accessor<string>;
  queryDraft: Accessor<ClaimQueryDraft>;
  changeQuery: (value: ClaimQueryEdit) => void;
  runQuery: () => void;
  clearQuery: () => void;
  canRun: Accessor<boolean>;
  selectClaim: (value: KnowledgeTarget) => void;
  nextPage: () => void;
  previousPage: () => void;
  refreshQuery: () => void;
  navigateEntity: (value: KnowledgeTarget) => void;
  editClaim: (value: KnowledgeTarget) => void;
  canEdit: Accessor<boolean>;
  newClaim: () => void;
  canCreate: Accessor<boolean>;
  queryIntent: Accessor<ClaimQueryIntent | undefined>;
  inspectionIntent: Accessor<ClaimInspectionIntent | undefined>;
  knowledgeChanged: (value: KnowledgeCommit) => void;
}
export interface ClaimInquiryDeclarationContext {
  readonly signal: AbortSignal;
  readonly ports: {
    readonly claimReader: ClaimInquiryReader;
    readonly knowledgeReader: KnowledgeReader;
  };
  readonly controller: Pick<ClaimInquiryController, 'queryIntent' | 'inspectionIntent' | 'knowledgeChanged'>;
}
export interface ClaimAuthoringController {
  panelStatus: Accessor<string>;
  draft: Accessor<ClaimDraft>;
  changeHeader: (value: ClaimHeaderEdit) => void;
  canEditDraft: Accessor<boolean>;
  participants: Accessor<readonly IncidenceDraft[]>;
  qualifiers: Accessor<readonly IncidenceDraft[]>;
  editParticipant: (value: IncidenceEdit) => void;
  editQualifier: (value: IncidenceEdit) => void;
  addParticipant: () => void;
  addQualifier: () => void;
  evidence: Accessor<EvidenceDraft>;
  changeEvidence: (value: EvidenceEdit) => void;
  canEditEvidence: Accessor<boolean>;
  commitState: Accessor<CommitState>;
  canCommit: Accessor<boolean>;
  canRecover: Accessor<boolean>;
  commit: () => void;
  cancel: () => void;
  recover: () => void;
}
export interface RelationshipCitationController {
  panelStatus: Accessor<string>;
  queryDraft: Accessor<AssociationQueryDraft>;
  changeQuery: (value: AssociationQueryEdit) => void;
  runQuery: () => void;
  canRun: Accessor<boolean>;
  selectAssociation: (value: AssociationTarget) => void;
  nextPage: () => void;
  previousPage: () => void;
  navigateEntity: (value: KnowledgeTarget) => void;
  navigateWitness: (value: WitnessTarget) => void;
  capture: Accessor<CaptureView>;
  captureSelection: () => void;
  clearCapture: () => void;
  canCapture: Accessor<boolean>;
  commandState: Accessor<CitationCommandState>;
  canLink: Accessor<boolean>;
  canReassign: Accessor<boolean>;
  link: () => void;
  reassign: () => void;
  cancel: () => void;
  queryIntent: Accessor<AssociationQueryIntent | undefined>;
  inspectionIntent: Accessor<AssociationInspectionIntent | undefined>;
  knowledgeChanged: (value: KnowledgeCommit) => void;
}
export interface RelationshipCitationDeclarationContext {
  readonly signal: AbortSignal;
  readonly ports: {
    readonly associationReader: AssociationReader;
    readonly knowledgeReader: KnowledgeReader;
  };
  readonly controller: Pick<RelationshipCitationController, 'queryIntent' | 'inspectionIntent' | 'knowledgeChanged'>;
}
export interface BlockBindingController {
  panelStatus: Accessor<string>;
  sourceState: Accessor<BindingSourceState>;
  selectSource: () => void;
  clearSource: () => void;
  canSelectSource: Accessor<boolean>;
  destination: Accessor<BindingContextView>;
  selectDestination: () => void;
  canSelectDestination: Accessor<boolean>;
  navigateSource: () => void;
  refreshInspection: () => void;
  commandState: Accessor<BindingCommandState>;
  canBind: Accessor<boolean>;
  canUnlink: Accessor<boolean>;
  canDetach: Accessor<boolean>;
  canDuplicate: Accessor<boolean>;
  bind: () => void;
  unlink: () => void;
  detach: () => void;
  duplicate: () => void;
  cancel: () => void;
  inspectionIntent: Accessor<BindingInspectionIntent | undefined>;
}
export interface BlockBindingDeclarationContext {
  readonly signal: AbortSignal;
  readonly ports: {
    readonly bindingReader: BlockBindingReader;
  };
  readonly controller: Pick<BlockBindingController, 'inspectionIntent'>;
}
export interface QueryCriteriaProps {
  draft: Accessor<ClaimQueryDraft>;
  onChange: (value: ClaimQueryEdit) => void;
  onRun: () => void;
  onClear: () => void;
  canRun: Accessor<boolean>;
}
export interface ClaimQueryResultsProps {
  state: Accessor<ReadState<ClaimPage>>;
  onSelect: (value: KnowledgeTarget) => void;
  onNext: () => void;
  onPrevious: () => void;
  onRefresh: () => void;
}
export interface ClaimInspectionProps {
  state: Accessor<ReadState<KnowledgeInspection>>;
  onNavigate: (value: KnowledgeTarget) => void;
  onEdit: (value: KnowledgeTarget) => void;
  canEdit: Accessor<boolean>;
}
export interface CommandButtonProps {
  label: string;
  enabled: Accessor<boolean>;
  onRun: () => void;
}
export interface ClaimDraftFieldsProps {
  draft: Accessor<ClaimDraft>;
  onChange: (value: ClaimHeaderEdit) => void;
  enabled: Accessor<boolean>;
}
export interface IncidenceEditorProps {
  title: string;
  rows: Accessor<readonly IncidenceDraft[]>;
  onChange: (value: IncidenceEdit) => void;
  onAdd: () => void;
  enabled: Accessor<boolean>;
}
export interface EvidenceFieldsProps {
  state: Accessor<EvidenceDraft>;
  onChange: (value: EvidenceEdit) => void;
  enabled: Accessor<boolean>;
}
export interface CommitControlsProps {
  state: Accessor<CommitState>;
  canCommit: Accessor<boolean>;
  canRecover: Accessor<boolean>;
  onCommit: () => void;
  onCancel: () => void;
  onRecover: () => void;
}
export interface AssociationSearchProps {
  draft: Accessor<AssociationQueryDraft>;
  onChange: (value: AssociationQueryEdit) => void;
  onRun: () => void;
  canRun: Accessor<boolean>;
}
export interface AssociationResultsProps {
  state: Accessor<ReadState<AssociationPage>>;
  onSelect: (value: AssociationTarget) => void;
  onNext: () => void;
  onPrevious: () => void;
}
export interface AssociationInspectionProps {
  state: Accessor<ReadState<AssociationInspectionValue>>;
  onNavigate: (value: KnowledgeTarget) => void;
  onWitness: (value: WitnessTarget) => void;
}
export interface CaptureStatusProps {
  capture: Accessor<CaptureView>;
  onCapture: () => void;
  onClear: () => void;
  canCapture: Accessor<boolean>;
}
export interface CitationControlsProps {
  state: Accessor<CitationCommandState>;
  canLink: Accessor<boolean>;
  canReassign: Accessor<boolean>;
  onLink: () => void;
  onReassign: () => void;
  onCancel: () => void;
}
export interface BindingSourceProps {
  state: Accessor<BindingSourceState>;
  onSelectSource: () => void;
  onClear: () => void;
  canSelectSource: Accessor<boolean>;
}
export interface BindingContextProps {
  state: Accessor<BindingContextView>;
  onSelectDestination: () => void;
  canSelectDestination: Accessor<boolean>;
}
export interface BindingInspectionProps {
  state: Accessor<ReadState<BindingInspectionValue>>;
  onNavigateSource: () => void;
  onRefresh: () => void;
}
export interface BindingCommandsProps {
  state: Accessor<BindingCommandState>;
  canBind: Accessor<boolean>;
  canUnlink: Accessor<boolean>;
  canDetach: Accessor<boolean>;
  canDuplicate: Accessor<boolean>;
  onBind: () => void;
  onUnlink: () => void;
  onDetach: () => void;
  onDuplicate: () => void;
  onCancel: () => void;
}
