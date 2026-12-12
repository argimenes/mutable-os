// Generated from Semantex. Edit the source and regenerate.
import { For, Show } from 'solid-js';
import { BrushStatus, EntityDetail, EntityGroup, EntityGroupHeading, EntityGroupList, EntityRowCommands, FilterInput, InstrumentPanel, InstrumentToolbar, MentionExcerptList, ReferenceDiagnostic, ReferenceInterpretations, SortPicker, StatusRegion, ToggleControl } from "./components";
import type { LERController } from "./ler-controller";

export function LER(props: { controller: LERController }) {
  const controller = props.controller;
  return (
    <InstrumentPanel title={"Linked Entity References"} status={controller.panelStatus}>
      <InstrumentToolbar>
        <FilterInput label={"Filter entities"} value={controller.filter} onInput={controller.setFilter} />
        <SortPicker label={"Sort entities"} value={controller.sort} options={controller.sortOptions} onSelect={controller.setSort} />
        <ToggleControl label={"Same-entity Resonance"} checked={controller.resonance} onChange={controller.setResonance} />
      </InstrumentToolbar>
      <StatusRegion status={controller.knowledgeStatus} />
      <BrushStatus status={controller.brushStatus} onCancel={controller.cancelBrush} />
      <EntityGroupList>
        <For each={controller.visibleRows()}>
          {scopeRow0 => <>
            <EntityGroup identity={scopeRow0.identity} expanded={scopeRow0.expanded} onHighlight={scopeRow0.highlight} onClearHighlight={scopeRow0.clearHighlight}>
              <EntityGroupHeading name={scopeRow0.name} count={scopeRow0.count} expanded={scopeRow0.expanded} onToggle={scopeRow0.toggleExpanded} />
              <ReferenceDiagnostic status={scopeRow0.diagnostic} />
              <EntityRowCommands commands={scopeRow0.commands} />
              <Show when={scopeRow0.expanded()}>
                <EntityDetail detail={scopeRow0.detail} />
                <MentionExcerptList excerpts={scopeRow0.excerpts} onNavigate={scopeRow0.navigate} />
                <ReferenceInterpretations evidence={scopeRow0.interpretations} commands={scopeRow0.interpretationCommands} />
              </Show>
            </EntityGroup>
          </>}
        </For>
      </EntityGroupList>
    </InstrumentPanel>
  );
}
