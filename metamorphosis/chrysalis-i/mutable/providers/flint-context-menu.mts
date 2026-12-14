/** Flint owns the intent for this Ink Text occurrence and uses the native
 * invocation and selection ports. The independent Instrument owns its menu.
 *
 * Glossary
 * [Invocation](../../../ontology/glossary.md#term-invocation) — captured source, intent and revision for native dispatch.
 * [Text gap](../../../ontology/glossary.md#term-text-gap) — Block-local boundary between Unicode scalars.
 * [Occurrence](../../../ontology/glossary.md#term-occurrence) — exact mounted Text surface lending the gesture.
 */
import { captureInvocation, commandKey, type Resource } from '@metamorphosis/chrysalis-i1/application';
import type { ApplicationContext } from '@metamorphosis/chrysalis-i1/desktop';
import { types } from '@metamorphosis/chrysalis-i1/foundation';
import type { TextSurface } from '@metamorphosis/chrysalis-i1/html';
import {
  contextMenu, contextMenuPoint, discoverContextMenuCommands, isContextMenuKey,
} from '@metamorphosis/chrysalis-i1/instruments/context-menu';
import { report } from '../ui.mjs';

/** Bind stock pointer and keyboard invocation to this exact native surface.
 * Capture selection and pointer hit only on menu gestures. A secondary-button
 * bookmark survives the browser's default selection change before contextmenu;
 * its scalar gaps remain usable only at the same revision and pointer. */
/* <site id="flint.capture-context-menu" contributes="assertion:ContextMenuComposition assertion:ContextMenuScopedInteraction"/> */
export function bindFlintContextMenu(
  context: ApplicationContext, lease: Resource, surface: TextSurface, pane: HTMLElement,
) {
  const { element, signal } = surface;
  let secondary: {
    /** Pointer ID for the native contextmenu event following this pointerdown. */
    pointer: number;
    /** Lease revision at which the directed scalar endpoints were read. */
    revision: number;
    /** Exact selection before the browser changed focus or its native selection. */
    selection: ReturnType<TextSurface['selection']>;
  } | undefined;
  function eligible() {
    return !signal.aborted && !pane.hidden && element.isConnected;
  }

  element.addEventListener('pointerdown', event => {
    if (event.button === 2 && !surface.composing())
      secondary = { pointer: event.pointerId, revision: lease.revision, selection: surface.selection() };
  }, { signal, capture: true });

  /** Open the contextual menu for an Ink Text Block. A pointer over a selected
   * range can use the same exact range as the keyboard. Elsewhere it names only
   * the clicked gap. Native edits are admitted by the captured Resource. */
  function openMenu(event: MouseEvent | KeyboardEvent) {
    if (event.defaultPrevented || surface.composing() || !eligible()) return;
    const bookmark = secondary;
    secondary = undefined;
    try {
      const menu = contextMenu.read(context, signal);
      if (!menu) return;
      const pointer = 'clientX' in event;
      const useBookmark = pointer && bookmark && 'pointerId' in event &&
        bookmark.pointer === event.pointerId && bookmark.revision === lease.revision;
      const selection = (useBookmark ? bookmark.selection : undefined) ??
        surface.selection() ?? { anchor: 0, head: 0 };
      const hit = pointer ? surface.hit(event.clientX, event.clientY) : selection.head;
      const start = Math.min(selection.anchor, selection.head);
      const end = Math.max(selection.anchor, selection.head);
      const useRange = start !== end && (!pointer || (hit !== undefined && start <= hit && hit <= end));
      const gap = hit ?? selection.head;
      const input = pointer && !useRange ? { anchor: gap, head: gap, hit } : { ...selection, hit };
      const invocation = captureInvocation(lease, surface.editor.target, input, signal);
      let focusRevision = invocation.expected.revision;
      const shown = menu.show({
        point: contextMenuPoint(event, element),
        items: useRange ? [{
          id: commandKey('annotate'),
          label: 'Italicize selection',
          run() {
            if (!eligible()) return;
            invocation.invoke(commandKey('annotate'), { start, end, type: types.italic });
            // Applying a mark preserves text positions. A stale invocation throws
            // before this update, so its old scalar gaps will not be restored.
            focusRevision = lease.revision;
          },
        }] : undefined,
        discover: () => discoverContextMenuCommands(invocation),
        restoreFocus() {
          if (!eligible()) return;
          if (lease.revision === focusRevision) surface.restore(selection.anchor, selection.head);
          else element.focus({ preventScroll: true });
        },
        reportFailure: report,
      });
      if (shown) {
        event.preventDefault();
        event.stopPropagation();
      }
    } catch (error) {
      report(error);
    }
  }
  element.addEventListener('contextmenu', openMenu, { signal });
  element.addEventListener('keydown', event => {
    if (isContextMenuKey(event)) openMenu(event);
  }, { signal });
  element.setAttribute('aria-keyshortcuts', 'Alt+Enter Shift+F10 ContextMenu');
}
