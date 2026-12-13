// Generated from Semantex. Edit the source and regenerate.
import { InstrumentPanel } from "./components";
import { readBindingInspection } from "./realignment-adapters";
import { BindingCommands, BindingContext, BindingInspection, BindingSource } from "./realignment-components";
import type { BlockBindingController } from "./realignment-contracts";
import type { BlockBindingDeclarationContext as DeclarationContext } from "./realignment-contracts";

export function createBlockBindingState() {
  return {  };
}

export function bindBlockBindingReads(context: DeclarationContext) {
  const read0 = readBindingInspection(context.ports.bindingReader, context.controller.inspectionIntent, context.signal);
  return { inspection: read0 };
}

export function BlockBinding(props: { controller: BlockBindingController; local: ReturnType<typeof createBlockBindingState> & ReturnType<typeof bindBlockBindingReads> }) {
  const controller = props.controller;
  const local = props.local;
  return (
    <InstrumentPanel title={"Block binding"} status={controller.panelStatus}>
      <BindingSource state={controller.sourceState} onSelectSource={controller.selectSource} onClear={controller.clearSource} canSelectSource={controller.canSelectSource} />
      <BindingContext state={controller.destination} onSelectDestination={controller.selectDestination} canSelectDestination={controller.canSelectDestination} />
      <BindingInspection state={local.inspection} onNavigateSource={controller.navigateSource} onRefresh={controller.refreshInspection} />
      <BindingCommands state={controller.commandState} canBind={controller.canBind} canUnlink={controller.canUnlink} canDetach={controller.canDetach} canDuplicate={controller.canDuplicate} onBind={controller.bind} onUnlink={controller.unlink} onDetach={controller.detach} onDuplicate={controller.duplicate} onCancel={controller.cancel} />
    </InstrumentPanel>
  );
}
