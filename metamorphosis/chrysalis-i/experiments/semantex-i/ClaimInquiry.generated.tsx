// Generated from Semantex. Edit the source and regenerate.
import { InstrumentPanel } from "./components";
import { observeKnowledgeChanges } from "./primitive-adapters";
import { readClaimInspection, readClaimPage } from "./realignment-adapters";
import { ClaimInspection, ClaimQueryResults, CommandButton, QueryCriteria } from "./realignment-components";
import type { ClaimInquiryController } from "./realignment-contracts";
import type { ClaimInquiryDeclarationContext as DeclarationContext } from "./realignment-contracts";

export function createClaimInquiryState() {
  return {  };
}

export function bindClaimInquiryReads(context: DeclarationContext) {
  observeKnowledgeChanges(context.ports.knowledgeReader, context.controller.knowledgeChanged, context.signal);
  const read1 = readClaimPage(context.ports.claimReader, context.controller.queryIntent, context.signal);
  const read2 = readClaimInspection(context.ports.claimReader, context.controller.inspectionIntent, context.signal);
  return { page: read1, inspection: read2 };
}

export function ClaimInquiry(props: { controller: ClaimInquiryController; local: ReturnType<typeof createClaimInquiryState> & ReturnType<typeof bindClaimInquiryReads> }) {
  const controller = props.controller;
  const local = props.local;
  return (
    <InstrumentPanel title={"Claim inquiry"} status={controller.panelStatus}>
      <QueryCriteria draft={controller.queryDraft} onChange={controller.changeQuery} onRun={controller.runQuery} onClear={controller.clearQuery} canRun={controller.canRun} />
      <ClaimQueryResults state={local.page} onSelect={controller.selectClaim} onNext={controller.nextPage} onPrevious={controller.previousPage} onRefresh={controller.refreshQuery} />
      <ClaimInspection state={local.inspection} onNavigate={controller.navigateEntity} onEdit={controller.editClaim} canEdit={controller.canEdit} />
      <CommandButton label={"New Claim or Trait"} enabled={controller.canCreate} onRun={controller.newClaim} />
    </InstrumentPanel>
  );
}
