/** Generated binding controls for one Flint Window. The Window supplies its
 * actual selection and native authority. The generated view owns only state.
 * Glossary. [Occurrence](../../../ontology/glossary.md#term-occurrence) —
 * a mounted presentation whose lifetime is independent of the authored binding.
 */
import { createSignal, For } from 'solid-js';
import { render } from 'solid-js/web';
import type { BlockBindingAddress, BlockBindingPanelPort } from '@metamorphosis/chrysalis-i1/edition';
import { BlockBinding, bindBlockBindingReads, createBlockBindingState } from './BlockBinding.generated';
import type {
  BindingInspectionIntent, BindingContextView, BindingSourceState, BindingCommandState, BlockBindingController,
} from './realignment-contracts';

/** Mount inside Flint with an explicit, Window-owned read and command port. */
export function mountExperimentalBlockBindings(host: HTMLElement, port: BlockBindingPanelPort, lifetime: AbortSignal) {
  return render(() => {
    const [source, setSource] = createSignal<BlockBindingAddress>();
    const [receiving, setReceiving] = createSignal<ReturnType<typeof port.receiving>>();
    const [placement, setPlacement] = createSignal('');
    const [intent, setIntent] = createSignal<BindingInspectionIntent>();
    const [sourceState, setSourceState] = createSignal<BindingSourceState>({ status: 'none', message: 'Select a Text Block.' });
    const [command, setCommand] = createSignal<BindingCommandState>({ outcome: 'idle', message: '' });
    const current = () => !lifetime.aborted && command().outcome !== 'pending';
    function refreshInspection() {
      try {
        const chosen = placement() ? port.placementSource(placement()) : source();
        if (!chosen) { setIntent(undefined); return; }
        const owner = receiving()?.owner;
        setIntent({ cabinet: chosen.scope, source: { owner: chosen.owner, id: chosen.block },
          ...(owner && { receiver: { owner, id: placement() } }), placementId: placement() || undefined });
      } catch (error) { setCommand({ outcome: 'refused', message: String(error) }); }
    }
    const local = bindBlockBindingReads({
      signal: lifetime,
      controller: { inspectionIntent: intent },
      ports: { bindingReader: {
        lifetime,
        async read(request, signal) {
          const target = request.placementId ? port.placementSource(request.placementId) : source();
          if (!target || target.scope !== request.cabinet ||
              target.owner !== request.source.owner || target.block !== request.source.id)
            return { status: 'retired', sourceLabel: request.source.id, message: 'Selection changed.', readOnly: true };
          try {
            const { readOnly } = await port.inspectSource(target, signal);
            return { status: 'resolved', sourceIdentity: request.source,
              sourceLabel: target.block, receivingLabel: receiving()?.label,
              placementId: request.placementId, readOnly, message: 'Eligible source acquired.' };
          } catch (error) {
            signal.throwIfAborted();
            return { status: 'unavailable', sourceLabel: target.block, readOnly: true, message: String(error) };
          }
        },
      } },
    });
    function clearSource() {
      setSource(undefined);
      setSourceState({ status: 'none', message: 'Select a Text Block.' });
      setIntent(undefined);
    }
    function selectReceiver() {
      const value = port.receiving();
      setReceiving(value);
      setPlacement('');
      refreshInspection();
    }
    async function run(action: () => unknown) {
      if (!current()) return;
      setCommand({ outcome: 'pending', message: 'Awaiting the native writer.' });
      try {
        if (!receiving() || port.receiving().owner !== receiving()?.owner)
          throw Error('Select the current receiving composition.');
        await action();
        if (lifetime.aborted) return;
        const value = port.receiving();
        setReceiving(value);
        if (!value.placements.includes(placement())) setPlacement('');
        refreshInspection();
        setCommand({ outcome: 'committed', message: 'Native receiving command committed.' });
      } catch (error) {
        if (!lifetime.aborted) setCommand({ outcome: 'refused', message: String(error) });
      }
    }
    const hasReceiver = () => current() && !!receiving();
    const hasPlacement = () => hasReceiver() && !!placement();
    const controller: BlockBindingController = {
      panelStatus: () => '', sourceState, canSelectSource: current,
      selectSource() {
        try {
          const chosen = port.selectSource();
          setSource(chosen);
          setSourceState({ status: 'selected', label: chosen.block, message: 'Exact source captured.' });
          refreshInspection();
        } catch (error) { setSourceState({ status: 'unavailable', message: String(error) }); }
      },
      clearSource,
      destination: (): BindingContextView => ({
        documentLabel: receiving()?.label, placementLabel: placement(), message: 'Select a receiving composition.',
      }),
      selectDestination() {
        try { selectReceiver(); }
        catch (error) { setCommand({ outcome: 'refused', message: String(error) }); }
      },
      canSelectDestination: current,
      navigateSource() {
        try {
          const chosen = placement() ? port.placementSource(placement()) : source();
          if (!chosen) return;
          port.navigateSource(chosen);
        } catch (error) { setCommand({ outcome: 'refused', message: String(error) }); }
      },
      refreshInspection, commandState: command, canBind: () => hasReceiver() && !!source(),
      canUnlink: hasPlacement, canDetach: hasPlacement, canDuplicate: () => hasReceiver() && !!source(),
      bind() { void run(port.bind); },
      unlink() { void run(() => port.unlink(placement())); },
      detach() { void run(() => port.detach(placement(), lifetime)); },
      duplicate() { void run(port.duplicate); },
      cancel() { clearSource(); setReceiving(undefined); setPlacement(''); },
      inspectionIntent: intent,
    };
    return <>
      <label>Receiving binding <select value={placement()} onChange={event => {
        setPlacement(event.currentTarget.value);
        refreshInspection();
      }}>
        <option value="">Choose an existing placement</option>
        <For each={receiving()?.placements ?? []}>{id => <option value={id}>{id}</option>}</For>
      </select></label>
      <BlockBinding controller={controller} local={{ ...createBlockBindingState(), ...local }} />
    </>;
  }, host);
}
