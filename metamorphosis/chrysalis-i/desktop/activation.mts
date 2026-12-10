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
  let active: Owner | undefined, focused: Owner | undefined;
  // Programmatic focus may synchronously emit the presenter's own physical events.
  // Suppress only those echoing this transition, including when restoring distinct owners.
  let requesting: Owner | undefined;
  let intent = 0;
  function activate(owner: Owner) {
    if (requesting === owner) return;
    ++intent;
    active = owner;
    selectOnActivation(owner);
    requesting = owner;
    try {
      surface(owner)?.activate();
    } finally {
      requesting = undefined;
    }
  }
  function focus(owner: Owner) {
    if (requesting === owner) return;
    activate(owner);
    if (!surface(owner) && !logicalInput) return;
    focused = owner;
    requesting = owner;
    try {
      surface(owner)?.focusInput?.();
    } finally {
      requesting = undefined;
    }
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
      if (requesting === owner) return;
      if (active !== owner) activate(owner);
      else ++intent;
      focused = owner;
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
      focused = input;
      requesting = activated;
      try {
        if (activated) surface(activated)?.activate();
      } finally {
        requesting = undefined;
      }
      requesting = input;
      try {
        if (input) surface(input)?.focusInput?.();
      } finally {
        requesting = undefined;
      }
    },
    release(owner: Owner) {
      if (active === owner) active = undefined;
      if (focused === owner) focused = undefined;
    },
  };
}
