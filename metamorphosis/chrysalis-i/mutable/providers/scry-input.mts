/** Install Scry's mode provider once per owning Desktop. Sessions own scoped
 * activations. The existing Gateway determines which frame can handle a packet.
 * Glossary. [Application](../../../ontology/glossary.md#concept-application) owns
 * the interaction. [Occurrence](../../../ontology/glossary.md#term-occurrence)
 * identifies the particular native source lending it authority. */
import { inputGateway } from '@metamorphosis/chrysalis-i1/application';
import type { Disposition } from '../../application/input.ts';

export type ScryMode = 'query' | 'command' | 'inline';
interface ScryPacket { readonly gesture: string; readonly event: KeyboardEvent }
interface ScryActivation {
  /** Lifetime of the one eligible presentation and captured source. */
  readonly lifetime: AbortSignal;
  /** Current local mode determines which named action the session can handle. */
  readonly mode: ScryMode;
  /** The actual component checks its focused target and any native field claims. */
  route(mode: ScryMode, event: KeyboardEvent): Disposition;
}

/** Register one provider at the explicit installation boundary. A session
 * receives an independent scope and only withdraws its own active refinement. */
/* <site id="scry.install-input-provider" contributes="assertion:ScryProviderAndActivationIndependence assertion:ReconcileEligibleRegisteredClaims assertion:ModeScopedInputEligibility"/> */
export function installScryInputProvider(installation: AbortSignal) {
  const gateway = inputGateway<ScryPacket>();
  const key = 'scry workstation';
  installation.throwIfAborted();
  const withdraw = gateway.register(key, ({ event }, context: ScryActivation) =>
    context.lifetime.aborted ? 'delegate' : context.route(context.mode, event));
  installation.addEventListener('abort', withdraw, { once: true });
  return {
    open(lifetime: AbortSignal, route: ScryActivation['route']) {
      const scope = {};
      let leave: (() => void) | undefined;
      lifetime.addEventListener('abort', () => leave?.(), { once: true });
      return {
        enter(mode: ScryMode) {
          if (lifetime.aborted || installation.aborted) return;
          leave?.();
          leave = gateway.enter(scope, key, { lifetime, mode, route }, () => { leave = undefined; });
        },
        route(event: KeyboardEvent) {
          const result = gateway.route({ gesture: event.key, event }, scope);
          return result === 'consume' || result === 'suppress';
        },
      };
    },
  };
}
