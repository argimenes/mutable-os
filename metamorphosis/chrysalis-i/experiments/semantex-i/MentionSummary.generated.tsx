// Generated from Semantex. Edit the source and regenerate.
import { InstrumentPanel, StatusRegion } from "./components";
import type { MentionSummaryController } from "./summary";

export function MentionSummary(props: { controller: MentionSummaryController }) {
  const controller = props.controller;
  return (
    <InstrumentPanel title={"Document Mention Summary"} status={controller.status}>
      <StatusRegion status={controller.totals} />
    </InstrumentPanel>
  );
}
