/** Realise the LER instrument with one delta-directed collection owner.
 * Ordinary SolidJS presents each row. The collection owns sibling placement.
 * Glossary. [Occurrence](../../../ontology/glossary.md#term-occurrence) is
 * this one surviving LER view with its own independent source borrow.
 */
import { Show, createMemo, getOwner, onMount, type Accessor } from 'solid-js';
import {
  BrushStatus, EntityDetail, EntityGroup, EntityGroupHeading, EntityRowCommands, FilterInput,
  InstrumentPanel, InstrumentToolbar, MentionExcerptList, ReferenceDiagnostic,
  ReferenceInterpretations, SortPicker, StatusRegion, ToggleControl,
} from './components';
import { compareLERRank, type EntityRow, type LERController, type LERRank } from './ler-controller';
import { createOrderedPlacement, type PlacementWork } from './ordered-placement';
import { mountSolidPlacementRow } from './solid-placement';

/** Keep the durable row shell while its filter excludes it. Hidden controls
 * release their live selection and brush dependencies. The expanded subtree
 * exists only while visible, independent of the controller's open intent. */
function PresentEntityRow(props: { value: Accessor<EntityRow> }) {
  const row = props.value;
  const visible = createMemo(() => row().matchesFilter());
  const expanded = () => visible() && row().expanded();
  const commands = createMemo(() => row().commands().map(({ pressed, ...command }) => ({
    ...command,
    enabled: () => visible() && command.enabled(),
    pressed: pressed && (() => visible() && pressed()),
  })));
  return (
    <EntityGroup identity={row().identity} expanded={expanded}
      onHighlight={row().highlight} onClearHighlight={row().clearHighlight}>
      <EntityGroupHeading name={row().name} count={row().count} expanded={expanded} onToggle={row().toggleExpanded} />
      <ReferenceDiagnostic status={row().diagnostic} />
      <EntityRowCommands commands={commands} />
      <Show when={expanded()}>
        <EntityDetail detail={row().detail} />
        <MentionExcerptList excerpts={row().excerpts} onNavigate={row().navigate} />
        <ReferenceInterpretations evidence={row().interpretations} commands={row().interpretationCommands} />
      </Show>
    </EntityGroup>
  );
}

/** Admit a row container before opening the edition and Graph observations. */
export function LERIIC(props: {
  /** Domain state and commands for this admitted instrument. */ controller: LERController;
  /** Independently governed instrument and edition scope. */ lifetime: AbortSignal;
  /** Opens actual source observations after the collection is ready. */ observe(): void;
  /** Optional cost evidence. */ metrics?: PlacementWork;
}) {
  const { controller, lifetime } = props;
  const owner = getOwner();
  let list!: HTMLDivElement;
  onMount(() => {
    if (lifetime.aborted) return;
    controller.attachPlacement(createOrderedPlacement<EntityRow, LERRank>({
      container: list, lifetime, compareRank: compareLERRank, work: props.metrics,
      mount: initial => mountSolidPlacementRow(list.ownerDocument, owner, initial, value => <PresentEntityRow value={value} />),
    }));
    props.observe();
  });
  return (
    <InstrumentPanel title="Linked Entity References" status={controller.panelStatus}>
      <InstrumentToolbar>
        <FilterInput label="Filter entities" value={controller.filter} onInput={controller.setFilter} />
        <SortPicker label="Sort entities" value={controller.sort} options={controller.sortOptions} onSelect={controller.setSort} />
        <ToggleControl label="Same-entity Resonance" checked={controller.resonance} onChange={controller.setResonance} />
      </InstrumentToolbar>
      <StatusRegion status={controller.knowledgeStatus} />
      <BrushStatus status={controller.brushStatus} onCancel={controller.cancelBrush} />
      <div ref={list} class="group-list" aria-label="Local mentions in this Document" />
    </InstrumentPanel>
  );
}
