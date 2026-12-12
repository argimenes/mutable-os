// Generated from Semantex. Edit the source and regenerate.
import { For, Show, createSignal } from 'solid-js';
import { BrushStatus, EntityDetail, EntityGroup, EntityGroupHeading, EntityGroupList, EntityRowCommands, FilterInput, InstrumentPanel, InstrumentToolbar, MentionExcerptList, ReferenceDiagnostic, ReferenceInterpretations, SortPicker, StatusRegion, ToggleControl } from "./components";
import { observeKnowledgeChanges, readLatestExactRecord } from "./primitive-adapters";
import type { LERIIAController } from "./ler-controller";
import type { DeclarationContext } from "./primitive-adapters";

export function createLERIIAState() {
  const [state0, setState0] = createSignal<string>("");
  const [state1, setState1] = createSignal<string>("Frequency");
  return { filter: state0, setFilter: setState0, sort: state1, setSort: setState1 };
}

export function bindLERIIAReads(context: DeclarationContext) {
  observeKnowledgeChanges(context.ports.knowledgeReader, context.controller.inspectionChanged, context.signal);
  const read1 = readLatestExactRecord(context.ports.knowledgeReader, context.controller.inspectionIntent, context.signal);
  return { inspection: read1 };
}

export function LERIIA(props: { controller: LERIIAController; local: ReturnType<typeof createLERIIAState> & ReturnType<typeof bindLERIIAReads> }) {
  const controller = props.controller;
  const local = props.local;
  return (
    <InstrumentPanel title={"Linked Entity References"} status={controller.panelStatus}>
      <InstrumentToolbar>
        <FilterInput label={"Filter entities"} value={local.filter} onInput={controller.setFilter} />
        <SortPicker label={"Sort entities"} value={local.sort} options={controller.sortOptions} onSelect={controller.setSort} />
        <ToggleControl label={"Same-entity Resonance"} checked={controller.resonance} onChange={controller.setResonance} />
      </InstrumentToolbar>
      <StatusRegion status={controller.knowledgeStatus} />
      <StatusRegion status={local.inspection} />
      <BrushStatus status={controller.brushStatus} onCancel={controller.cancelBrush} />
      <EntityGroupList>
        <For each={controller.visibleRows()}>
          {scopeRow1 => <>
            <EntityGroup identity={scopeRow1.identity} expanded={scopeRow1.expanded} onHighlight={scopeRow1.highlight} onClearHighlight={scopeRow1.clearHighlight}>
              <EntityGroupHeading name={scopeRow1.name} count={scopeRow1.count} expanded={scopeRow1.expanded} onToggle={scopeRow1.toggleExpanded} />
              <ReferenceDiagnostic status={scopeRow1.diagnostic} />
              <EntityRowCommands commands={scopeRow1.commands} />
              <Show when={scopeRow1.expanded()}>
                <EntityDetail detail={scopeRow1.detail} />
                <MentionExcerptList excerpts={scopeRow1.excerpts} onNavigate={scopeRow1.navigate} />
                <ReferenceInterpretations evidence={scopeRow1.interpretations} commands={scopeRow1.interpretationCommands} />
              </Show>
            </EntityGroup>
          </>}
        </For>
      </EntityGroupList>
    </InstrumentPanel>
  );
}
