/** Candidate detached presentation contracts, not canonical database schemas or grants.
 * Map them to the adopted Graph/Document APIs. Controllers reuse existing scoped read
 * and explicit command paths; the generated view creates no independent resource.
 * Glossary. [Standoff Property](../../../ontology/glossary.md#concept-standoff-property). */
import type { Accessor } from 'solid-js';
import type { KnowledgeTarget } from '../../mutable/knowledge-contracts.mts';

export interface MarkTarget {
  readonly cabinet: string;
  readonly namespace: string;
  readonly id: string;
}
export interface NamedTarget {
  readonly target: KnowledgeTarget;
  readonly label: string;
}
export type WitnessStatus = 'verified-live' | 'verified-saved' | 'stale' | 'withdrawn' | 'unavailable' | 'uninspected';
export interface StandoffSourceView {
  readonly document: string;
  readonly property: string;
  readonly scope: string;
  readonly status: WitnessStatus;
  readonly observation: string;
  readonly excerpt?: string;
  readonly authoredTarget?: NamedTarget;
}
export type InverseMode = 'authored-target' | 'enrichment-target';
export interface InverseQueryView {
  readonly target?: NamedTarget;
  readonly mode: InverseMode;
  readonly status: string;
}
export interface MarkRow { readonly target: MarkTarget; readonly label: string; readonly status: WitnessStatus }
export interface MarkPage {
  readonly status: string;
  readonly rows: readonly MarkRow[];
  readonly hasNext: boolean;
  readonly hasPrevious: boolean;
}
export interface AssociationView {
  readonly id: string;
  readonly role: string;
  readonly target: NamedTarget;
  readonly canEdit: boolean;
}
export interface StandoffRecordView {
  readonly target: MarkTarget;
  readonly source: StandoffSourceView;
  readonly associations: readonly AssociationView[];
  readonly associationsComplete: boolean;
}
export interface EnrichmentDraft {
  readonly role: string;
  readonly term: string;
  readonly selected?: NamedTarget;
  readonly candidates: readonly NamedTarget[];
  readonly status: string;
  readonly editable: boolean;
  readonly canCancel: boolean;
  readonly canSearch: boolean;
}
/** Detached selection command for one exact captured mark in this occurrence. */
export interface StandoffCaptureChoice {
  /** Cabinet, Document and Property identity retained while the capture survives. */
  readonly identity: string;
  /** Describes the local Property and its currently captured exact referent. */
  readonly label: Accessor<string>;
  /** False when the choice or its receiver retires, or a write is pending. */
  readonly enabled: Accessor<boolean>;
  /** Select the current capture of this identity through the shared controller. */
  select(): void;
}
export interface StandoffExplorerController {
  /** Only overlapping captures require a chooser. */
  hasMultipleCaptureChoices: Accessor<boolean>;
  /** Iterate stable handles in this explicit capture's order. */
  captureChoiceRows: Accessor<readonly StandoffCaptureChoice[]>;
  panelStatus: Accessor<string>;
  source: Accessor<StandoffSourceView | undefined>;
  canCapture: Accessor<boolean>; capture(): void;
  canEnrol: Accessor<boolean>; enrol(): void;
  inverseQuery: Accessor<InverseQueryView>; setInverseMode(mode: InverseMode): void;
  canRunInverse: Accessor<boolean>; runInverse(): void;
  page: Accessor<MarkPage>; inspectMark(target: MarkTarget): void;
  nextPage(): void; previousPage(): void;
  record: Accessor<StandoffRecordView | undefined>; openKnowledge(target: KnowledgeTarget): void;
  editAssociation(id: string): void;
  canRefresh: Accessor<boolean>; refreshSource(): void;
  canNavigate: Accessor<boolean>; navigateSource(): void;
  canAdd: Accessor<boolean>; newAssociation(): void;
  hasDraft: Accessor<boolean>; draft: Accessor<EnrichmentDraft>;
  setRole(role: string): void; setTargetTerm(term: string): void;
  searchTargets(): void; selectTarget(target: KnowledgeTarget): void;
  canCommit: Accessor<boolean>; commit(): void;
  canWithdraw: Accessor<boolean>; withdraw(): void;
  canRecover: Accessor<boolean>; recover(): void; cancel(): void;
}
