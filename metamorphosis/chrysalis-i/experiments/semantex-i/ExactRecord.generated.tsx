// Generated from Semantex. Edit the source and regenerate.
import { createSignal } from 'solid-js';
import { FilterInput, InstrumentPanel, InstrumentToolbar, StatusRegion } from "./components";
import { observeKnowledgeChanges, readLatestExactRecord } from "./primitive-adapters";
import type { ExactRecordController } from "./exact-record-controller";
import type { DeclarationContext } from "./primitive-adapters";

export function createExactRecordState() {
  const [state0, setState0] = createSignal<string>("");
  return { recordId: state0, setRecordId: setState0 };
}

export function bindExactRecordReads(context: DeclarationContext) {
  observeKnowledgeChanges(context.ports.knowledgeReader, context.controller.inspectionChanged, context.signal);
  const read1 = readLatestExactRecord(context.ports.knowledgeReader, context.controller.inspectionIntent, context.signal);
  return { inspection: read1 };
}

export function ExactRecord(props: { controller: ExactRecordController; local: ReturnType<typeof createExactRecordState> & ReturnType<typeof bindExactRecordReads> }) {
  const controller = props.controller;
  const local = props.local;
  return (
    <InstrumentPanel title={"Exact Entity Reader"} status={controller.panelStatus}>
      <InstrumentToolbar>
        <FilterInput label={"Exact Entity ID"} value={local.recordId} onInput={controller.setRecordId} />
      </InstrumentToolbar>
      <StatusRegion status={local.inspection} />
    </InstrumentPanel>
  );
}
