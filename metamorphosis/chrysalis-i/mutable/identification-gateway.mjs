/** Resident adapter for acknowledged Profiles and local declarations. The host's
 * participation authority still issues tokens and enforces Knowledge writes.
 * Glossary
 * [Actor](../../ontology/glossary.md#concept-actor) — declared participant eligible for recorded attribution.
 * [Participation Session](../../ontology/glossary.md#concept-participation-session) — one acknowledged interval.
 */
import { connectProfileControls } from './profile-controls.mjs';

export const localIdentification = 'mutable/local-identification@1';
export const writeParticipation = 'mutable/write-participation@1';

/** Mount the local participation controls and expose read-only identification.
 * The opaque writer interval is delegated only to the admitted writer bridge. */
export function createIdentificationGateway(transport, themes, palette, allowWriteParticipation) {
  return {
    key: 'mutable/identification-gateway@1',
    title: 'Identification Gateway',
    resident: { provides: [localIdentification, writeParticipation] },
    async start(context) {
      const profile = await connectProfileControls(transport, themes, palette, context.signal);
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
      function borrowParticipation({ grant, signal }) {
        if (!allowWriteParticipation(grant)) throw Error('Writer participation delegation refused');
        return () => {
          signal.throwIfAborted();
          return profile.participation();
        };
      }
      return { services: new Map([
        [localIdentification, consultIdentification],
        [writeParticipation, borrowParticipation],
      ]) };
    },
  };
}
