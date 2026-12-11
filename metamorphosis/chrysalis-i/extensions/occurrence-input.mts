/** Adapt physical input in one mounted edition to the existing input gateway.
 * The edition owns target checking. Borrowers own frame eligibility.
 *
 * Glossary
 * [Input frame](../../ontology/glossary.md#term-input-frame) — one entered mode with synchronous gesture precedence and cleanup.
 * [Occurrence](../../ontology/glossary.md#term-occurrence) — edition that lends input for its own focused text.
 */
import { inputGateway } from '../application/input.ts';
import type { TextSurface } from '../html.ts';
import type { OccurrenceInputMode, OccurrenceKey } from './edition-ports.mts';

/** Set up an occurrence-local input route. Only an entered mode incurs a
 * listener. The selected TextSurface and its real focus are checked for each
 * packet. Modified keys and native composition stay with their original owners. */
export function createOccurrenceInputModes(scroll: HTMLElement, currentSurface: () => TextSurface | undefined) {
  const scope = Symbol('edition input');
  const gateway = inputGateway<OccurrenceKey, symbol>();
  // Number of entered frames in this occurrence. Descendant retirement also
  // decrements this counter through the gateway's existing frame cleanup.
  let frames = 0;
  gateway.register<{ mode: OccurrenceInputMode; lifetime: AbortSignal }>('edition borrow',
    (key, frame) => frame.lifetime.aborted ? 'delegate' : frame.mode.handle(key) ?? 'delegate');

  function routeOccurrenceKey(event: KeyboardEvent) {
    if (event.defaultPrevented || event.altKey || event.ctrlKey || event.metaKey || event.shiftKey ||
        event.isComposing || event.keyCode === 229) return;
    const surface = currentSurface();
    if (!surface || event.target !== surface.element || scroll.ownerDocument.activeElement !== surface.element ||
        surface.signal.aborted || surface.composing()) return;
    const decision = gateway.route({ gesture: event.key, repeat: event.repeat }, scope);
    if (decision === 'consume' || decision === 'suppress') {
      event.preventDefault();
      event.stopPropagation();
    }
  }

  /** Borrow keyboard interpretation while the source and requester are live.
   * A higher frame owns precedence. Existing gateway nesting retires children
   * with their parent and restores the parent when a child closes first. */
  /* <site id="edition.borrow-occurrence-input" implements="concept:InteractionModeAuthority" contributes="assertion:ModeScopedInputEligibility assertion:SemanticBrushLifetime"/> */
  return function borrowOccurrenceInput(mode: OccurrenceInputMode, lifetime: AbortSignal) {
    lifetime.throwIfAborted();
    // The borrower facade can expire before the publisher unwinds its frame.
    // Capture callbacks while eligible, so cleanup never reads a retired port.
    const admitted = { handle: mode.handle, ended: mode.ended };
    const close = gateway.enter(scope, 'edition borrow', { mode: admitted, lifetime }, () => {
      lifetime.removeEventListener('abort', retire);
      frames--;
      if (!frames) scroll.removeEventListener('keydown', routeOccurrenceKey, true);
      admitted.ended?.();
    });
    function retire() { close('lifetime retired'); }
    if (++frames === 1) scroll.addEventListener('keydown', routeOccurrenceKey, true);
    lifetime.addEventListener('abort', retire, { once: true });
    return retire;
  };
}
