// Generated from Semantex. Edit the source and regenerate.
import { InstrumentPanel } from "./components";
import { observeKnowledgeChanges } from "./primitive-adapters";
import { readAssociationInspection, readAssociationPage } from "./realignment-adapters";
import { AssociationInspection, AssociationResults, AssociationSearch, CaptureStatus, CitationControls } from "./realignment-components";
import type { RelationshipCitationController } from "./realignment-contracts";
import type { RelationshipCitationDeclarationContext as DeclarationContext } from "./realignment-contracts";

export function createRelationshipCitationState() {
  return {  };
}

export function bindRelationshipCitationReads(context: DeclarationContext) {
  observeKnowledgeChanges(context.ports.knowledgeReader, context.controller.knowledgeChanged, context.signal);
  const read1 = readAssociationPage(context.ports.associationReader, context.controller.queryIntent, context.signal);
  const read2 = readAssociationInspection(context.ports.associationReader, context.controller.inspectionIntent, context.signal);
  return { page: read1, inspection: read2 };
}

export function RelationshipCitation(props: { controller: RelationshipCitationController; local: ReturnType<typeof createRelationshipCitationState> & ReturnType<typeof bindRelationshipCitationReads> }) {
  const controller = props.controller;
  const local = props.local;
  return (
    <InstrumentPanel title={"Relationship citation"} status={controller.panelStatus}>
      <AssociationSearch draft={controller.queryDraft} onChange={controller.changeQuery} onRun={controller.runQuery} canRun={controller.canRun} />
      <AssociationResults state={local.page} onSelect={controller.selectAssociation} onNext={controller.nextPage} onPrevious={controller.previousPage} />
      <AssociationInspection state={local.inspection} onNavigate={controller.navigateEntity} onWitness={controller.navigateWitness} />
      <CaptureStatus capture={controller.capture} onCapture={controller.captureSelection} onClear={controller.clearCapture} canCapture={controller.canCapture} />
      <CitationControls state={controller.commandState} canLink={controller.canLink} canReassign={controller.canReassign} onLink={controller.link} onReassign={controller.reassign} onCancel={controller.cancel} />
    </InstrumentPanel>
  );
}
