/** Arbitrate activation and input ownership. A surface reports physical entry. The
 * host can also request physical focus for an explicit action. Raising a surface and
 * restoring contextual selection have their own transitions and never enter this policy.
 *
 * Glossary
 * [Window](../../ontology/glossary.md#term-window-pane) — an optional Application surface.
 */
import type { HostedWindow } from './contracts.mts';
/** Own per-host focus intent. A monotonic ticket prevents pending foreground startups
 * from replacing a more recent decision. Headless hosts may direct input logically. */
export function createActivation<Owner extends object>(
  surface: (owner: Owner) => HostedWindow | undefined,
  selectOnActivation: (owner: Owner) => void,
  logicalInput: boolean,
) {
  // Foreground Application chosen by activation, independently of the actual keyboard recipient.
  let active: Owner | undefined;
  // Confirmed Component owner in a presented host, or logical command recipient in a headless host.
  let focused: Owner | undefined;
  // A synchronous presenter notification still records physical focus. Recognising its
  // enclosing request prevents a second activation or contextual selection during restoration.
  let requesting: Owner | undefined;
  // Monotonic count of user-facing activation, focus and selection decisions in this host.
  // A foreground launch compares its ticket at completion to avoid superseding later input.
  let intent = 0;
  /** Let the presenter synchronously confirm input without treating the confirmation
   * as another activation. Nested requests restore the outer request on return. */
  function requestPresentation(owner: Owner, request: () => void) {
    const previous = requesting;
    requesting = owner;
    try {
      request();
    } finally {
      requesting = previous;
    }
  }
  function activate(owner: Owner) {
    if (requesting === owner) return;
    ++intent;
    active = owner;
    selectOnActivation(owner);
    requestPresentation(owner, () => surface(owner)?.activate());
  }
  /** Physical input changes only on a current adapter's focus/blur observation.
   * A host created without a presenter instead supplies explicit logical command focus. */
  function requestInput(owner: Owner) {
    if (logicalInput) focused = owner;
    else requestPresentation(owner, () => surface(owner)?.focusInput?.());
  }
  function focus(owner: Owner) {
    if (requesting === owner) return;
    activate(owner);
    if (active === owner) requestInput(owner);
  }
  return {
    activate,
    focus,
    blur(owner: Owner) {
      if (focused === owner) {
        ++intent;
        focused = undefined;
      }
    },
    interact(owner: Owner) {
      if (requesting === owner) return;
      if (active === owner) {
        ++intent;
        return;
      }
      activate(owner);
    },
    physical(owner: Owner) {
      focused = owner;
      if (requesting === owner) return;
      if (active !== owner) activate(owner);
      else ++intent;
    },
    get active() {
      return active;
    },
    get focused() {
      return focused;
    },
    intent: () => intent,
    beginIntent: () => ++intent,
    restore(activated: Owner | undefined, input: Owner | undefined) {
      ++intent;
      active = activated;
      if (logicalInput) focused = input;
      if (activated) requestPresentation(activated, () => surface(activated)?.activate());
      if (input) requestInput(input);
    },
    release(owner: Owner) {
      if (active === owner) active = undefined;
      if (focused === owner) focused = undefined;
    },
  };
}
