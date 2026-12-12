// Generated from Semantex. Edit the source and regenerate.
import { For, Show, createSignal } from 'solid-js';
import { BrushStatus, EntityDetail, EntityGroup, EntityGroupHeading, EntityGroupList, EntityRowCommands, FilterInput, InstrumentPanel, InstrumentToolbar, MentionExcerptList, ReferenceDiagnostic, ReferenceInterpretations, SortPicker, StatusRegion, ToggleControl } from "./components";
import { observeEditionMembership } from "./membership-adapter";
import { observeKnowledgeChanges } from "./primitive-adapters";
import type { LERIIBController } from "./ler-controller";
import type { LERIIBDeclarations as DeclarationContext } from "./ler-controller";

export function createLERIIBState() {
  const [state0, setState0] = createSignal<string>("");
  const [state1, setState1] = createSignal<string>("Frequency");
  return { filter: state0, setFilter: setState0, sort: state1, setSort: setState1 };
}

export function bindLERIIBReads(context: DeclarationContext) {
  observeEditionMembership(context.ports.mentionProjection, context.controller.applyMembershipUpdate, context.signal);
  observeKnowledgeChanges(context.ports.knowledgeReader, context.controller.applyKnowledgeNotice, context.signal);
  return {  };
}

export function LERIIB(props: { controller: LERIIBController; local: ReturnType<typeof createLERIIBState> & ReturnType<typeof bindLERIIBReads> }) {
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
