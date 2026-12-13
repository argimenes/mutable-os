/** Bind the generated presentation to the stock CARDex controller. Only a
 * presentation revision signal is owned by Solid. Domain reads use the same
 * latest-intent controller and Gateway capabilities as stock.
 *
 * Glossary
 * [Occurrence](../../../ontology/glossary.md#term-occurrence) — one mounted instrument view.
 */
import { createSignal, For, Show } from 'solid-js';
import { render } from 'solid-js/web';
import { StandoffExplorer } from './StandoffExplorer.generated';
import type { StandoffExplorerController } from './standoff-contracts';

/** Install the generated view and retain one independent presentation disposer. */
export function presentGeneratedStandoff(host: HTMLElement,
  controller: StandoffExplorerController & {
    /** Live captures are detached by the same controller before either presentation selects. */
    candidates(): readonly { property: string; target: { id: string } }[];
    /** Select one exact persisted ID from that explicit capture. */
    selectCaptured(id: string): void;
    /** Observe controller changes until the generated presentation retires. */
    observe(change: () => void): () => void;
  }) {
  const [version, publish] = createSignal(0);
  const unobserve = controller.observe(() => publish(value => value + 1));
  const observe = <T,>(accessor: () => T) => () => { version(); return accessor(); };
  const output: StandoffExplorerController = {
    ...controller,
    panelStatus: observe(controller.panelStatus), source: observe(controller.source),
    canCapture: observe(controller.canCapture), canEnrol: observe(controller.canEnrol),
    inverseQuery: observe(controller.inverseQuery), canRunInverse: observe(controller.canRunInverse),
    page: observe(controller.page), record: observe(controller.record), canRefresh: observe(controller.canRefresh),
    canNavigate: observe(controller.canNavigate), canAdd: observe(controller.canAdd), hasDraft: observe(controller.hasDraft),
    draft: observe(controller.draft), canCommit: observe(controller.canCommit),
    canWithdraw: observe(controller.canWithdraw), canRecover: observe(controller.canRecover),
  };
  const choices = observe(controller.candidates);
  const stop = render(() => <>
    <Show when={choices().length > 1}>
      <For each={choices()}>{choice => <button type="button" onClick={() => controller.selectCaptured(choice.property)}>
        Select annotation {choice.property} · {choice.target.id}
      </button>}</For>
    </Show>
    <StandoffExplorer controller={output} />
  </>, host);
  return () => { stop(); unobserve(); };
}
