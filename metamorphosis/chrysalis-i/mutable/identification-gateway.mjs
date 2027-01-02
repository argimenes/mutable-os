/** Resident adapter for acknowledged Profiles and local declarations. The host's
 * participation authority still issues tokens and enforces Knowledge writes.
 * Glossary
 * [Local Actor](../../ontology/glossary.md#concept-local-actor) — declared participant eligible for recorded attribution.
 * [Participation Session](../../ontology/glossary.md#concept-participation-session) — one acknowledged interval.
 */
import { defineServiceCapability } from '@metamorphosis/chrysalis-i1/desktop';
import { connectProfileControls } from './profile-controls.mjs';

export const localIdentification = 'mutable/local-identification@1';
export const writeParticipation = 'mutable/write-participation@1';
const identification = defineServiceCapability(localIdentification, value =>
  typeof value?.declaredActor === 'function' && typeof value?.participationSignal === 'function');
const writerParticipation = defineServiceCapability(writeParticipation, value => typeof value === 'function');

/** Mount the local participation controls and expose read-only identification.
 * The opaque writer interval is delegated only to the admitted writer bridge. */
export function createIdentificationGateway(transport, themes, palette, allowWriteParticipation, installBackground = undefined) {
  return {
    key: 'mutable/identification-gateway@1',
    title: 'Identification Gateway',
    resident: { provides: [localIdentification, writeParticipation] },
    async start(context) {
      const profile = await connectProfileControls(transport, themes, palette, context.signal, installBackground);
      /* <site id="service.borrow-local-participation" contributes="assertion:GatewayResponsibilityEconomy assertion:GatewayParticipationAuthority assertion:ParticipationLifetimeContinuity"/> */
      function consultIdentification({ signal }) {
        return Object.freeze({
          declaredActor() {
            signal.throwIfAborted();
            const actor = profile.declaredActor();
            return actor && Object.freeze({ ...actor });
          },
          participationSignal() {
            signal.throwIfAborted();
            return AbortSignal.any([signal, profile.participationSignal()]);
          },
          typography: Object.freeze({
            lifetime: signal,
            readPreferences() {
              signal.throwIfAborted();
              return profile.typography.readPreferences();
            },
            observePreferences(refresh) {
              signal.throwIfAborted();
              const stop = profile.typography.observePreferences(refresh);
              const withdraw = () => {
                stop();
                signal.removeEventListener('abort', withdraw);
              };
              signal.addEventListener('abort', withdraw, { once: true });
              return withdraw;
            },
          }),
        });
      }
      /* <site id="identity.delegate-writer-origin" contributes="assertion:GatewayParticipationAuthority assertion:VerticalArchitecturalRealisationTrace"/> */
      function borrowParticipation({ grant, signal }) {
        if (!allowWriteParticipation(grant)) throw Error('Writer participation delegation refused');
        return () => {
          signal.throwIfAborted();
          return profile.participation();
        };
      }
      return { services: new Map([
        identification.provide(consultIdentification),
        writerParticipation.provide(borrowParticipation),
      ]) };
    },
  };
}
