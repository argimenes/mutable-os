// Generated from Semantex. Edit the source and regenerate.
import { For, Show } from 'solid-js';
import { InstrumentPanel } from "./components";
import { CommandButton } from "./realignment-components";
import { StandoffCaptureChoiceButton, StandoffCaptureChoiceList, StandoffEnrichmentEditor, StandoffInverseQuery, StandoffRecordCard, StandoffResultList, StandoffSourceCard } from "./standoff-components";
import type { StandoffExplorerController } from "./standoff-contracts";

export function StandoffExplorer(props: { controller: StandoffExplorerController }) {
  const controller = props.controller;
  return (
    <InstrumentPanel title={"Standoff exploration"} status={controller.panelStatus}>
      <CommandButton label={"Inspect selected Ink annotation"} enabled={controller.canCapture} onRun={controller.capture} />
      <Show when={controller.hasMultipleCaptureChoices()}>
        <StandoffCaptureChoiceList>
          <For each={controller.captureChoiceRows()}>
            {scopeRow0 => <>
              <StandoffCaptureChoiceButton label={scopeRow0.label} enabled={scopeRow0.enabled} onRun={scopeRow0.select} />
            </>}
          </For>
        </StandoffCaptureChoiceList>
      </Show>
      <StandoffSourceCard source={controller.source} onTarget={controller.openKnowledge} />
      <CommandButton label={"Make available in Graph"} enabled={controller.canEnrol} onRun={controller.enrol} />
      <StandoffInverseQuery query={controller.inverseQuery} onMode={controller.setInverseMode} onRun={controller.runInverse} canRun={controller.canRunInverse} />
      <StandoffResultList page={controller.page} onSelect={controller.inspectMark} onNext={controller.nextPage} onPrevious={controller.previousPage} />
      <StandoffRecordCard record={controller.record} onTarget={controller.openKnowledge} onEdit={controller.editAssociation} />
      <CommandButton label={"Refresh source observation"} enabled={controller.canRefresh} onRun={controller.refreshSource} />
      <CommandButton label={"Navigate to exact current mark"} enabled={controller.canNavigate} onRun={controller.navigateSource} />
      <CommandButton label={"Add enrichment"} enabled={controller.canAdd} onRun={controller.newAssociation} />
      <Show when={controller.hasDraft()}>
        <StandoffEnrichmentEditor draft={controller.draft} onRole={controller.setRole} onTerm={controller.setTargetTerm} onSearch={controller.searchTargets} onTarget={controller.selectTarget} canCommit={controller.canCommit} canWithdraw={controller.canWithdraw} canRecover={controller.canRecover} onCommit={controller.commit} onWithdraw={controller.withdraw} onCancel={controller.cancel} onRecover={controller.recover} />
      </Show>
    </InstrumentPanel>
  );
}
