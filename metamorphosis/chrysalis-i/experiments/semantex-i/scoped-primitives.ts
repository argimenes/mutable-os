/** Bind derived reads and observations to the calling Solid owner and one
 * independently admitted provider generation. No adapter grants a capability.
 *
 * Glossary. [Acquisition](../../../ontology/glossary.md#concept-service-capability-acquisition)
 * is the exact revocable borrow. [Lifetime-scoped observation](../../../ontology/glossary.md#concept-lifetime-scoped-observation)
 * constrains publication even when a provider is finishing admission.
 */
import { createEffect, createSignal, on, onCleanup, type Accessor } from 'solid-js';
import { latestQuery } from '../../mutable/ui.mjs';

export type ReadState<Value> =
  | { kind: 'idle' | 'pending' | 'unavailable' | 'retired' }
  | { kind: 'resolved'; value: Value }
  | { kind: 'changed' | 'refused' | 'failed'; diagnostic: string };

export interface ScopedReader<Intent, Value> {
  /** Exact provider lifetime supplied by the admitting boundary. */
  readonly lifetime: AbortSignal;
  /** Resolve one selected intent. The domain owns its structured result. */
  read(intent: Intent, request: AbortSignal): Promise<Value>;
}

/** Publish the latest selected read, or an immediate retired state. Previous
 * data clears on selection or withdrawal. Accessor identity is chosen by the
 * domain. The shared query helper excludes superseded delivery. */
export function bindScopedRead<Intent, Value>(
  selected: Accessor<Intent | undefined>,
  reader: ScopedReader<Intent, Value> | undefined,
  owner: AbortSignal,
): Accessor<ReadState<Value>> {
  const local = new AbortController();
  const scope = AbortSignal.any([owner, local.signal, ...(reader ? [reader.lifetime] : [])]);
  const [state, publish] = createSignal<ReadState<Value>>({ kind: scope.aborted ? 'retired' : 'idle' });
  onCleanup(() => local.abort());
  scope.addEventListener('abort', () => publish({ kind: 'retired' }), { once: true });
  const readLatest = latestQuery(scope);
  createEffect(on(selected, intent => {
    if (scope.aborted) return;
    if (intent === undefined) {
      void readLatest(() => Promise.resolve(undefined), () => {});
      publish({ kind: 'idle' });
      return;
    }
    if (!reader) { publish({ kind: 'unavailable' }); return; }
    publish({ kind: 'pending' });
    void readLatest(async (request: AbortSignal): Promise<ReadState<Value>> => {
      try {
        return { kind: 'resolved', value: await reader.read(intent, request) };
      } catch (error) {
        const kind = (error as { code?: string })?.code;
        return { kind: kind === 'changed' || kind === 'refused' ? kind : 'failed',
          diagnostic: error instanceof Error ? error.message : String(error) };
      }
    }, (result: ReadState<Value>) => {
      if (!scope.aborted && Object.is(selected(), intent)) publish(result);
    });
  }));
  return state;
}

type ObservationAdmission<Event> = (
  emit: (event: Event) => void, scope: AbortSignal,
) => void | (() => void);

/** Subscribe once and stop once, even if admission retires before returning
 * its disposer. The domain owns any initial snapshot and may defer deltas
 * until that snapshot is ready. A retired producer cannot publish callbacks. */
export function bindScopedObservation<Event>(
  owner: AbortSignal,
  provider: AbortSignal | undefined,
  admit: ObservationAdmission<Event>,
  receive: (event: Event) => void,
): void {
  const local = new AbortController();
  const scope = AbortSignal.any([local.signal, owner, ...(provider ? [provider] : [])]);
  onCleanup(() => local.abort());
  if (scope.aborted) return;
  let stop: void | (() => void);
  function releaseObservation() {
    const release = stop;
    stop = undefined;
    if (release) {
      try { release(); }
      catch (error) { if ((error as Error).name !== 'AbortError') throw error; }
    }
  }
  scope.addEventListener('abort', releaseObservation, { once: true });
  try {
    stop = admit(event => { if (!scope.aborted) receive(event); }, scope);
  } catch (error) {
    if (scope.aborted) return;
    local.abort();
    throw error;
  }
  if (scope.aborted) releaseObservation();
}
