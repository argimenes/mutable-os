// Generated from Semantex. Edit the source and regenerate.
import { InstrumentPanel } from "./components";
import { ClaimDraftFields, CommitControls, EvidenceFields, IncidenceEditor } from "./realignment-components";
import type { ClaimAuthoringController } from "./realignment-contracts";

export function ClaimAuthoring(props: { controller: ClaimAuthoringController }) {
  const controller = props.controller;
  return (
    <InstrumentPanel title={"Author a Claim or Trait"} status={controller.panelStatus}>
      <ClaimDraftFields draft={controller.draft} onChange={controller.changeHeader} enabled={controller.canEditDraft} />
      <IncidenceEditor title={"Participants \u2014 roles in the statement"} rows={controller.participants} onChange={controller.editParticipant} onAdd={controller.addParticipant} enabled={controller.canEditDraft} />
      <IncidenceEditor title={"Qualifiers \u2014 type, characteristic and context"} rows={controller.qualifiers} onChange={controller.editQualifier} onAdd={controller.addQualifier} enabled={controller.canEditDraft} />
      <EvidenceFields state={controller.evidence} onChange={controller.changeEvidence} enabled={controller.canEditEvidence} />
      <CommitControls state={controller.commitState} canCommit={controller.canCommit} canRecover={controller.canRecover} onCommit={controller.commit} onCancel={controller.cancel} onRecover={controller.recover} />
    </InstrumentPanel>
  );
}
