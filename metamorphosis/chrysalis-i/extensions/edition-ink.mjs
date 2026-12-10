/** Supply independent semantic renderers with occurrence-local emphasis. LER and
 * pointer/keyboard exploration hold separate requests; neither owns SVG or geometry.
 *
 * Glossary
 * [Registration](../../ontology/glossary.md#term-registration) — independently revocable interest in a Property.
 * [Segment](../../ontology/glossary.md#term-segment) — one extent with retained line fragments.
 * [Occurrence](../../ontology/glossary.md#term-occurrence) — mount owning these effect subscriptions.
 */
import { editionProperties, readableTypes } from '../media/vocabulary.mjs';
import { requireSynchronousResult } from '@metamorphosis/chrysalis-i1/html';

const inertRevoker = () => {};
const alwaysLive = () => true;

/** Remove only the registration issued by this observe call. A retained revoker holds
 * a token and the edition index, without retaining the receiver or a discarded group. */
function withdrawInkRegistration(groups, propertyId, registration) {
  const group = groups.get(propertyId);
  /* <site id="ink.withdraw" contributes="assertion:InkRegistrationContinuity"/> */
  if (group?.delete(registration) && !group.size) groups.delete(propertyId);
}

/** Supply one edition's renderer with current Boolean levels. Requester tokens own sets
 * of Property header IDs. A drawing lends its read-only eligibility check for callback
 * entry. A fresh registration token distinguishes even repeated calls with one receiver.
 * A standalone provider without a mount signal relies on explicit withdrawal.
 * @param {AbortSignal} [mountLifetime] Existing terminal signal for one edition mount. */
export function createInkEmphasis(mountLifetime) {
  // One nonempty group per observed header on this mount. Only the group's own keys
  // are copied at refresh. The map is consulted live before each receiver is entered.
  const groups = new Map();
  // Authoritative transient interests, one nonempty set per pointer or instrument owner.
  const requests = new Map();
  mountLifetime?.addEventListener('abort', () => {
    groups.clear();
    requests.clear();
  }, { once: true });

  /** Resolve the level from currently installed requests, including nested changes.
   * Stop at the first interested owner. Cost follows this edition's requesters. */
  function currentPropertyEmphasis(propertyId) {
    for (const requested of requests.values()) if (requested.has(propertyId)) return true;
    return false;
  }
  return {
    /** Sample on this stack and return a revoker valid for this call alone. Native
     * drawings supply a synchronous, side-effect-free lifetime read before enrolment.
     * Unsupported asynchronous returns lose registration before diagnostics run. */
    /* <site id="ink.register" implements="concept:ObserveEditionInkEmphasis" contributes="assertion:InkRegistrationContinuity"/> */
    observe(propertyId, receive, isDrawingLive = alwaysLive) {
      if (mountLifetime?.aborted || !isDrawingLive()) return inertRevoker;
      const registration = Symbol('ink registration');
      const group = groups.get(propertyId) ?? new Map();
      groups.set(propertyId, group);
      const withdraw = withdrawInkRegistration.bind(null, groups, propertyId, registration);
      /** Deliver only inside this mount and drawing interval. A failed receiver may
       * have installed a nested request. Its diagnostic cannot re-enter it or prevent
       * healthy peers from observing the resulting level. */
      function deliverCurrentEmphasis() {
        /* <site id="ink.entry" checks="assertion:InkRegistrationContinuity" contributes="assertion:InkLevelDelivery"/> */
        if (mountLifetime?.aborted || !isDrawingLive()) return;
        try {
          requireSynchronousResult(receive(currentPropertyEmphasis(propertyId)));
        } catch (reason) {
          /* <site id="ink.failure" contributes="assertion:InkLevelDelivery"/> */
          withdraw();
          try {
            console.error('Edition ink observer failed', reason);
          } catch {
            // Reporting is external. The request is already installed and peers remain eligible.
          }
        }
      }
      group.set(registration, deliverCurrentEmphasis);
      deliverCurrentEmphasis();
      return withdraw;
    },
    /** Install one requester's new interests before notifying its affected Properties.
     * Freeze each cohort when that Property is reached. Nested requests and joins run
     * synchronously. Distinct owner changes may legitimately yield equal levels. */
    request(requester, propertyIds = []) {
      if (mountLifetime?.aborted) return;
      const previous = requests.get(requester) ?? new Set();
      const next = new Set(propertyIds);
      if (mountLifetime?.aborted) return;
      if (next.size) requests.set(requester, next);
      else requests.delete(requester);
      for (const propertyId of new Set([...previous, ...next])) {
        if (previous.has(propertyId) === next.has(propertyId)) continue;
        /* <site id="ink.refresh" contributes="assertion:InkLevelDelivery assertion:InkObservationLocality"/> */
        const group = groups.get(propertyId);
        if (!group) continue;
        for (const registration of [...group.keys()]) group.get(registration)?.();
      }
    },
  };
}
/** Allocate stable keys on renderer reconciliation. Hover changes CSS only; a line
 * retains its resting path and its independently fading high-opacity path. */
export function installEditionInk(views, emphasis) {
  const meanings = {
    [editionProperties.entityReference]: 'entity',
    [editionProperties.timeReference]: 'time',
    [editionProperties.teiDate]: 'date',
    [editionProperties.claimReference]: 'claim',
    [editionProperties.documentReference]: 'document',
  };
  for (const [source, colour] of Object.entries(meanings))
    for (const type of readableTypes(source)) {
      views.registerStandoffRenderer(type, {
        render(slice, drawing) {
          const total = slice.fragments.reduce((sum, b) => sum + Math.max(2, b.width), 0);
          let offset = 0;
          // Normalised distances from the centre along the fragment sequence. CSS owns
          // every intermediate frame; only a new geometry revision changes these numbers.
          for (const box of slice.fragments) {
            const width = Math.max(2, box.width),
              from = offset / total,
              to = (offset + width) / total;
            offset += width;
            const origin = Math.max(0, Math.min(1, (0.5 - from) / (to - from))),
              delay = 2 * Math.max(0, 0.5 - to, from - 0.5),
              duration = Math.min(
                1,
                2 * Math.max(Math.abs(from - 0.5), Math.abs(to - 0.5)) - delay,
              );
            drawing.ink(
              box.key,
              'M ' + box.x + ' ' + box.laneY + ' h ' + Math.max(2, box.width),
              'var(--ink-' + colour + ')',
              (receive, isDrawingLive) => emphasis.observe(slice.header.id, receive, isDrawingLive),
              { origin, delay, duration },
            );
          }
        },
      });
    }
  for (const type of readableTypes(editionProperties.superscript))
    views.registerStandoffRenderer(type, { run: { verticalAlign: 'super' } });
  for (const type of readableTypes(editionProperties.hyphen))
    views.registerStandoffRenderer(type, {
      placement: 'none',
      render(slice, drawing) {
        if (slice.segment.anchor.kind === 'point' && slice.fragments[0])
          drawing.label('hyphen', { x: slice.fragments[0].x, y: slice.fragments[0].laneY }, '‐');
      },
    });
}
