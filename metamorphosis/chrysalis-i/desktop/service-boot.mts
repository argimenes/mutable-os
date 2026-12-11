/** Schedule one runtime boot pass from its declared Service dependencies.
 * A stalled provider delays its dependants, while other ready branches run.
 *
 * Glossary
 * [Resident Service](../../ontology/glossary.md#concept-resident-service) — an independently registered runtime participant.
 */
import type { ApplicationDefinition } from './contracts.mts';

interface ServiceBoot {
  /** Boot-eligible declarations that lack an admitted generation at entry. */
  definitions: Iterable<ApplicationDefinition>;
  /** The registered provider for a given capability key. */
  provider(key: string): ApplicationDefinition | undefined;
  /** Launch one still-registered declaration through ordinary host admission. */
  start(definition: ApplicationDefinition): Promise<unknown>;
  /** Receive local startup diagnostics and the residual cyclic set. */
  report(reason: unknown): void;
  /** Accepted runtime shutdown prevents later launches from this pass. */
  signal: AbortSignal;
}

/** Advance each dependency branch as soon as its own starters settle.
 * The host rechecks actual readiness and authority at each launch. */
export async function startServiceBoot({ definitions, provider, start, report, signal }: ServiceBoot) {
  const pending = new Set(definitions);
  // Definitions currently starting in this pass and their contained outcomes.
  const active = new Map<ApplicationDefinition, Promise<void>>();
  // Cancellation governs the coordinator's wait, not a provider's physical
  // task. Each task retains its rejection handler and host disposal path.
  let cancel!: () => void;
  const cancelled = new Promise<void>(resolve => { cancel = resolve; });
  signal.addEventListener('abort', cancel, { once: true });
  try {
    while ((pending.size || active.size) && !signal.aborted) {
      for (const definition of pending) {
        if (signal.aborted) return;
        const waiting = definition.resident?.requires?.some(key => {
          const dependency = provider(key);
          return dependency && (pending.has(dependency) || active.has(dependency));
        });
        if (waiting) continue;
        pending.delete(definition);
        const outcome = start(definition).then(() => {}, error => {
          if (!signal.aborted) report(error);
        }).finally(() => active.delete(definition));
        active.set(definition, outcome);
      }
      if (!active.size) {
        if (pending.size)
          report(Error('Resident Service dependency cycle: ' + [...pending].map(definition => definition.key).join(', ')));
        return;
      }
      /* <site id="service.cancel-boot-coordinator-wait" contributes="assertion:ServiceBootCancellationCompletion"/> */
      await Promise.race([cancelled, ...active.values()]);
    }
  } finally {
    signal.removeEventListener('abort', cancel);
    pending.clear();
    active.clear();
  }
}
