// Generated from Semantex. Edit the source and regenerate.
import { Show, createSignal } from 'solid-js';
import { ApprovalControls, AuthorshipOutcome, ContributionOrigin, InvestigationControls, ProposalReview, SourcePassage } from "./agent-review-components";
import { InstrumentPanel, InstrumentToolbar, SortPicker } from "./components";
import type { AgentReviewController } from "./agent-review-view";
import type { AgentReviewDeclarations as DeclarationContext } from "./agent-review-view";

export function createAgentReviewState() {
  const [state0, setState0] = createSignal<string>("");
  return { selectedProvider: state0, setSelectedProvider: setState0 };
}

export function bindAgentReviewReads(context: DeclarationContext) {
  return {  };
}

export function AgentReview(props: { controller: AgentReviewController; local: ReturnType<typeof createAgentReviewState> & ReturnType<typeof bindAgentReviewReads> }) {
  const controller = props.controller;
  const local = props.local;
  return (
    <InstrumentPanel title={"Research Agent"} status={controller.panelStatus}>
      <InstrumentToolbar>
        <SortPicker label={"Research provider"} options={controller.providers} value={local.selectedProvider} onSelect={local.setSelectedProvider} />
        <InvestigationControls selected={local.selectedProvider} canInvestigate={controller.canInvestigate} running={controller.running} investigate={controller.investigate} cancel={controller.close} />
      </InstrumentToolbar>
      <SourcePassage quote={controller.quote} />
      <Show when={controller.hasReview()}>
        <ProposalReview explanation={controller.explanation} />
        <ApprovalControls command={controller.approval} reject={controller.close} />
      </Show>
      <ContributionOrigin origin={controller.origin} reviewer={controller.reviewer} />
      <AuthorshipOutcome authored={controller.authored} />
    </InstrumentPanel>
  );
}
