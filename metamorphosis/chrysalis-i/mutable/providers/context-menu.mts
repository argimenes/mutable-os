/** The independent Context Menu Instrument owns one transient browser presentation.
 * A caller borrows it through the Desktop's ordinary Service contract and supplies
 * actions for its own captured target. The Instrument owns no authored state.
 *
 * Glossary
 * [Application](../../../ontology/glossary.md#concept-application) — the independently registered menu and its callers.
 * [Invocation](../../../ontology/glossary.md#term-invocation) — command request with a captured source.
 * [Occurrence](../../../ontology/glossary.md#term-occurrence) — one mounted presentation and its lifetime.
 * [Viewport](../../../ontology/glossary.md#term-viewport) — origin for the menu's CSS-pixel anchor.
 */
import { defineServiceCapability, type ApplicationDefinition } from '@metamorphosis/chrysalis-i1/desktop';
import type { captureInvocation, DiscoveryQuery } from '@metamorphosis/chrysalis-i1/application';

interface MenuItemLabel {
  /** Identity within this menu; an explicit item wins a collision with discovery. */
  readonly id: string;
  /** User-facing action label, already meaningful in the captured context. */
  readonly label: string;
}
export type ContextMenuItem = MenuItemLabel & (
  | { /** Enter the owner's action against its captured target, with its own admission. */
      run(): void | Promise<void>; readonly unavailable?: undefined }
  | { /** Expose the refusal in the menu without providing an executable entry. */
      readonly unavailable: string; readonly run?: undefined }
);

/** One transient request. Supply items for an exact menu, discovery for a derived
 * menu, or both for explicit items followed by distinct discovered items. */
export interface ContextMenuRequest {
  /** Viewport CSS pixels relative to the browser's top-left corner, for this gesture only. */
  readonly point: { readonly x: number; readonly y: number };
  /** Explicit items in the caller's chosen order. */
  readonly items?: readonly ContextMenuItem[];
  /** Resolve applicable capabilities once, while this invocation is still live. */
  discover?(): readonly ContextMenuItem[];
  /** Restore the eligible invoking occurrence if the menu still owns focus. */
  restoreFocus(): void;
  /** Publish a refusal to the caller that supplied the action. */
  reportFailure(message: string): void;
}

interface ContextMenuPort {
  /** Display the composed menu and return whether it claimed the gesture. */
  show(request: ContextMenuRequest): boolean;
}

export const contextMenu = defineServiceCapability<ContextMenuPort>('mutable/context-menu@1',
  (value): value is ContextMenuPort => typeof (value as ContextMenuPort | undefined)?.show === 'function');

/** Recognize the platform menu key and its conventional Shift+F10 equivalent. */
export function isContextMenuKey(event: KeyboardEvent) {
  if (event.key !== 'ContextMenu' && (event.key !== 'F10' || !event.shiftKey)) return false;
  return !event.defaultPrevented && !event.isComposing && !event.repeat &&
    !event.altKey && !event.ctrlKey && !event.metaKey;
}

/** Anchor a pointer menu at the event's viewport point or a keyboard menu
 * at the lower-left corner of the invoking element's current viewport box. */
export function contextMenuPoint(event: MouseEvent | KeyboardEvent, element: HTMLElement) {
  if ('clientX' in event) return { x: event.clientX, y: event.clientY };
  const bounds = element.getBoundingClientRect();
  return { x: bounds.left, y: bounds.bottom };
}

/** Translate detached SDK descriptions into menu actions that keep the captured
 * invocation, its native argument choices and owner admission. Commands that
 * need unspecified arguments do not appear as runnable actions. */
export function discoverContextMenuCommands(
  invocation: ReturnType<typeof captureInvocation>,
  filters: DiscoveryQuery = { modality: 'context-menu' },
): ContextMenuItem[] {
  return invocation.discover(filters).flatMap<ContextMenuItem>(command => {
    const { key, title, status, choices, args } = command;
    if (status !== 'available')
      return [{ id: key, label: title, unavailable: status }];
    if (choices) return choices.map((choice, index) => ({
      id: key + ':' + index,
      label: choice.label,
      async run() { await invocation.invoke(key, choice.args); },
    }));
    if (typeof args !== 'object' || args === null || args.type !== 'object' ||
        !Array.isArray(args.required) || args.required.length)
      return [];
    return [{ id: key, label: title, async run() { await invocation.invoke(key); } }];
  });
}

/** Register the resident presentation provider. Any live Application may borrow
 * it with a lifetime no wider than its invoking occurrence. The registry's
 * provider lifetime independently expires all such borrows on withdrawal. */
export function createContextMenuDefinition(document: Document): ApplicationDefinition {
  return {
    key: contextMenu.key,
    title: 'Context Menu',
    launcher: false,
    persistent: false,
    resident: { provides: [contextMenu.key] },
    start() {
      // One transient popup per Desktop. Clearing this scope releases its own
      // event handlers, DOM and captured actions independently of either app.
      let current: { dismiss?: () => void } | undefined;
      return { services: new Map([contextMenu.provide(({ signal }, commit) => ({
        show(request) {
          const entries = new Map<string, ContextMenuItem>();
          for (const item of [...(request.items ?? []), ...(request.discover?.() ?? [])]) {
            if (!entries.has(item.id)) entries.set(item.id, item);
          }
          if (!entries.size) return false;
          return commit(() => {
            current?.dismiss?.();
            const occurrence: NonNullable<typeof current> = {};
            current = occurrence;
            occurrence.dismiss = presentContextMenu(document, request, [...entries.values()], signal, () => {
              if (current === occurrence) current = undefined;
            });
            return true;
          });
        },
      }))]) };
    },
  };
}

/** Present one captured menu in the browser top layer. Interaction and geometry
 * end with this popup. An action can synchronously transfer focus or retire
 * its source, so dismissal restores focus only while the popup owns it. */
/* <site id="context-menu.present-captured-actions" contributes="assertion:ContextMenuInstrumentSovereignty assertion:ContextMenuComposition assertion:ContextMenuScopedInteraction"/> */
function presentContextMenu(
  document: Document,
  request: ContextMenuRequest,
  items: readonly ContextMenuItem[],
  signal: AbortSignal,
  released: () => void,
) {
  const panel = document.createElement('div');
  panel.className = 'context-menu';
  panel.popover = 'manual';
  panel.setAttribute('role', 'menu');
  panel.setAttribute('aria-label', 'Context menu');
  const events = new AbortController();
  const listeners = { signal: events.signal };

  /** Release all UI for this occurrence before entering a caller's focus hook. */
  function dismiss(restore: boolean) {
    if (events.signal.aborted) return;
    const heldFocus = panel.contains(document.activeElement);
    events.abort();
    panel.remove();
    released();
    if (restore && heldFocus && !signal.aborted) request.restoreFocus();
  }

  const buttons = items.map(item => {
    const button = document.createElement('button');
    button.type = 'button';
    button.setAttribute('role', 'menuitem');
    button.tabIndex = -1;
    button.textContent = item.label;
    if (!item.run) {
      button.setAttribute('aria-disabled', 'true');
      button.setAttribute('aria-description', item.unavailable);
      button.title = item.unavailable;
    }
    button.addEventListener('click', () => {
      if (!item.run || signal.aborted) return;
      try {
        const result = item.run();
        if (result) void result.catch(reportFailure);
      } catch (error) {
        reportFailure(error);
      } finally {
        dismiss(true);
      }
    }, listeners);
    panel.append(button);
    return button;
  });

  /** Route a failure while the original caller can still receive it. */
  function reportFailure(error: unknown) {
    if (!signal.aborted) request.reportFailure(error instanceof Error ? error.message : String(error));
  }

  signal.addEventListener('abort', () => dismiss(false), listeners);
  panel.addEventListener('keydown', event => {
    if (event.key === 'Tab') { dismiss(true); return; }
    if (event.key === 'Escape') dismiss(true);
    else {
      const active = buttons.findIndex(button => button === document.activeElement);
      const last = buttons.length - 1;
      switch (event.key) {
        case 'ArrowUp': buttons[active <= 0 ? last : active - 1].focus(); break;
        case 'ArrowDown': buttons[active === last ? 0 : active + 1].focus(); break;
        case 'Home': buttons[0].focus(); break;
        case 'End': buttons[last].focus(); break;
        case 'Enter':
        case ' ': break; // Let the focused native button generate the click.
        default: return;
      }
    }
    if (event.key !== 'Enter' && event.key !== ' ') event.preventDefault();
    event.stopPropagation();
  }, listeners);
  document.addEventListener('pointerdown', event => {
    if (!event.composedPath().includes(panel)) dismiss(false);
  }, { capture: true, ...listeners });
  document.addEventListener('focusin', event => {
    if (!event.composedPath().includes(panel)) dismiss(false);
  }, listeners);
  panel.addEventListener('contextmenu', event => event.preventDefault(), listeners);
  document.body.append(panel);
  try {
    panel.showPopover();
    const bounds = panel.getBoundingClientRect();
    const { x, y } = request.point;
    const viewport = document.documentElement;
    panel.style.left = Math.max(0, Math.min(x, viewport.clientWidth - bounds.width)) + 'px';
    panel.style.top = Math.max(0, Math.min(y, viewport.clientHeight - bounds.height)) + 'px';
    buttons[0].focus({ preventScroll: true });
  } catch (error) {
    dismiss(true);
    throw error;
  }
  return () => dismiss(false);
}
