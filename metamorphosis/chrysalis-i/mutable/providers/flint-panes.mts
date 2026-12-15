/** Own the transient reading layout of one Flint tab. The caller supplies a
 * native session mount, so pane creation and release cannot acquire or close a
 * Document client. Individual Editions keep their existing input and viewport.
 *
 * Glossary
 * [Occurrence](../../../ontology/glossary.md#term-occurrence) — One independently mounted presentation.
 * [Viewport](../../../ontology/glossary.md#term-viewport) — The visible CSS-pixel area of one folio.
 */
import type { MountedEdition } from '@metamorphosis/chrysalis-i1/edition';

export const flintPaneLimit = 4;
export type FlintSplitDirection = 'columns' | 'rows';
interface ReadingPane {
  /** The pane's actual scrollport and DOM lifetime. */ surface: HTMLElement;
  /** Native edition capabilities of this presentation alone. */ view: MountedEdition;
  /** Release the pane's events and session mount. */ close(): void;
}

/** Mount one to four folios beneath the tab's layout. Selecting a folio updates
 * the consumer's published Edition without changing the tab's native resource. */
/* <site id="flint.pane-mount-lifetime" contributes="assertion:SplitViewSharedAuthorship"/> */
export function createFlintPaneLayout(
  layout: HTMLElement,
  mount: (surface: HTMLElement) => { view: MountedEdition; release(): void },
  changed: () => void,
) {
  /** Visual order of surviving presentations. There is no durable pane ID. */
  const panes: ReadingPane[] = [];
  /** The presentation that supplies this tab's current capabilities and input. */
  let selected: ReadingPane | undefined;
  let direction: FlintSplitDirection = 'columns';

  function reflectLayout() {
    layout.dataset.panes = String(panes.length);
    layout.dataset.splitDirection = direction;
    for (const [index, pane] of panes.entries()) {
      pane.surface.toggleAttribute('data-active-pane', pane === selected);
      pane.surface.setAttribute('aria-label', 'Reading pane ' + (index + 1));
      pane.surface.tabIndex = panes.length > 1 ? 0 : -1;
    }
  }
  /** Close transient controls owned by the old Edition. An explicit pane
   * command restores the target's position. Native clicking retains browser input. */
  function selectPane(pane: ReadingPane, restore = false) {
    if (selected !== pane) {
      selected?.view.annotationDrawer?.close();
      selected = pane;
      reflectLayout();
      changed();
    }
    if (restore && !pane.view.restorePanePosition()) pane.surface.focus({ preventScroll: true });
  }

  function addPane(split?: FlintSplitDirection) {
    if (panes.length >= flintPaneLimit) return false;
    const surface = layout.ownerDocument.createElement('article');
    surface.className = 'folio';
    layout.append(surface);
    const events = new AbortController();
    const prior = selected, priorDirection = direction;
    let installed: ReadingPane | undefined;
    try {
      const { view, release } = mount(surface);
      const pane: ReadingPane = {
        surface, view,
        close() {
          events.abort();
          try { release(); }
          finally { surface.remove(); }
        },
      };
      installed = pane;
      panes.push(pane);
      if (split) direction = split;
      surface.addEventListener('pointerdown', () => selectPane(pane), { signal: events.signal });
      surface.addEventListener('focusin', event => {
        selectPane(pane);
        if (event.target === surface) pane.view.restorePanePosition();
      }, { signal: events.signal });
      // Layout can move carets physically. Only an explicit add transfers focus.
      selectPane(pane, !!split);
      return true;
    } catch (error) {
      if (installed) {
        panes.splice(panes.indexOf(installed), 1);
        selected = prior;
        direction = priorDirection;
        installed.close();
        reflectLayout();
      } else {
        events.abort();
        surface.remove();
      }
      throw error;
    }
  }
  function closeSelectedPane() {
    if (panes.length < 2 || !selected) return false;
    const retiring = selected;
    const index = panes.indexOf(retiring);
    panes.splice(index, 1);
    const next = panes[Math.min(index, panes.length - 1)];
    try { selectPane(next); }
    finally { retiring.close(); }
    selectPane(next, true);
    return true;
  }
  function focusNextPane() {
    if (panes.length < 2 || !selected) return false;
    selectPane(panes[(panes.indexOf(selected) + 1) % panes.length], true);
    return true;
  }
  return {
    /** Current number of live presentations, bounded by the Flint layout policy. */
    get count() { return panes.length; },
    /** Active mounted Edition and its scroller. */ get active() { return selected; },
    /** Primary folio for the existing single-scroll tab arrangement. */ get first() { return panes[0]; },
    addPane, closeSelectedPane, focusNextPane,
    close() {
      selected = undefined;
      const failures: unknown[] = [];
      for (const pane of panes.splice(0)) {
        try { pane.close(); } catch (error) { failures.push(error); }
      }
      if (failures.length) throw new AggregateError(failures, 'Could not retire all reading panes');
    },
  };
}
