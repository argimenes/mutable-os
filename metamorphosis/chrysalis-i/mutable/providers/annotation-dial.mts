/** Present Flint's three exact formatting actions in one source-bound Context Menu child.
 * The Instrument owns input and a temporary presentation offer. The original Resource
 * still admits each confirmed command and owns history.
 * Glossary. [Occurrence](../../../ontology/glossary.md#term-occurrence) — invoking Text mount.
 * [Preview](../../../ontology/glossary.md#term-preview) — temporary formatting in that mount.
 * [Text gap](../../../ontology/glossary.md#term-text-gap) — source scalar boundary.
 */
import type { Resource } from '@metamorphosis/chrysalis-i1/application';
import type { FormattingPreview, PresentationInspection, TextSurface } from '@metamorphosis/chrysalis-i1/html';
import { mountContextAction, type ContextControl, type ContextInstrumentHost } from './context-menu.mts';

interface DialAction extends Extract<ContextControl, { kind: 'action' }> {
  /** Describe the same eligible action as a reversible presentation contribution. */
  preview(): FormattingPreview;
}
interface DialSource {
  /** Exact mounted editable Text and its checked renderer. */
  surface: TextSurface;
  inspection: PresentationInspection;
  /** Invoking Flint scrollport, which limits the annulus's viewport placement. */
  pane: HTMLElement;
  /** Directed head at capture, in Block-local scalar gaps. */
  head: number;
  /** Existing native grant and the captured owner version. */
  lease: Resource;
  revision: number;
  /** Revalidate the original source without consulting current focus or caret. */
  requireSource(): void;
  /** Bold, Italic and Underline in fixed clockwise order. */
  actions: readonly DialAction[];
}

// CSS pixels. Leave room for the three 38-pixel buttons, a neutral central
// aperture, and a border. A clipped footprint falls back to the normal menu.
const radius = 72;
const orbit = 50;

/** Place the contextual child around the current measured selection head. During
 * exploration only text is allowed to reflow. Reposition once on a settled
 * pointer departure, or close when the original placement can no longer serve.
 *
 * Pseudocode
 * Request the original head and install the ring only if the entire circle fits.
 * Deliberate navigation replaces one effect; neutral space clears it without moving the ring.
 * Preserve the writer's exact admission on one confirmation. Withdraw the renderer and mode
 * when the menu, invoking Text or independent layout retires.
 */
export function mountAnnotationDial(host: ContextInstrumentHost, source: DialSource) {
  const { document, signal } = host;
  const { inspection, surface, pane, actions } = source;
  const view = document.defaultView!;
  const frame = inspection.frame.reactions();
  const placementKey = {};
  const node = document.createElement('section');
  node.className = 'annotation-dial';
  node.setAttribute('role', 'menu');
  node.setAttribute('aria-label', 'Annotation Dial');
  const status = document.createElement('span');
  status.className = 'annotation-dial-status';
  status.setAttribute('role', 'status');
  node.append(status);

  /** Current command and one input owner. Neutral movement leaves the selected
   * option available to keys but does not retain its preview. */
  let activeOption = 0;
  let exploredOption: number | undefined;
  let keyboardOwnsChoice = false;
  let lastPointer: { x: number; y: number } | undefined;
  /** Fixed viewport-pixel centre during the current interaction. */
  let centre: { x: number; y: number } | undefined;
  let settleRequested = false;
  let dispatching = false;
  let preview: ReturnType<NonNullable<PresentationInspection['borrowFormattingPreview']>> | undefined;
  const demand = inspection.requestFragments(frame, { start: source.head, end: source.head }, schedulePlacement);
  const buttons = actions.map((action, index) => {
    const button = mountContextAction(node, action, {
      signal, menu: true,
      beforeRun() {
        source.requireSource();
        if (dispatching) throw Error('The Dial action already owns this selection.');
        dispatching = true;
        preview?.replace();
      },
      complete: () => host.close(true),
      refuse(reason) {
        // If this mount claimed a dispatch, keep it claimed until retirement,
        // even if an observer tried a second activation inside the writer.
        status.textContent = reason instanceof Error ? reason.message : String(reason);
      },
    });
    const angle = index * 2 * Math.PI / actions.length;
    button.style.left = `${radius + orbit * Math.sin(angle)}px`;
    button.style.top = `${radius - orbit * Math.cos(angle)}px`;
    button.tabIndex = index === 0 ? 0 : -1;
    return button;
  });

  /** Borrow only open-lifetime observers. Width, Window movement and tab
   * visibility affect the host's placement independently of Text metrics. */
  function observePlacementWithdrawal() {
    const windowPane = pane.closest('.pane');
    const layout = pane.parentElement;
    const resize = new ResizeObserver(entries => {
      for (const entry of entries) {
        if (entry.target === pane &&
            (pane.clientWidth !== paneWidth || pane.clientHeight !== paneHeight)) {
          host.close(true);
          break;
        }
      }
    });
    const paneWidth = pane.clientWidth;
    const paneHeight = pane.clientHeight;
    resize.observe(pane);
    const placement = new MutationObserver(() => host.close(true));
    if (windowPane) placement.observe(windowPane, {
      attributes: true, attributeFilter: ['hidden', 'inert', 'style', 'data-active'],
    });
    if (layout) placement.observe(layout, {
      attributes: true, attributeFilter: ['hidden', 'inert', 'data-panes', 'data-split-direction'],
    });
    const stopMetricWithdrawal = inspection.observeIndependentLayout?.(() => host.close(true));
    const stopRevision = source.lease.subscribeOwner('revision', () => {
      if (!dispatching) host.close(false);
    });
    signal.addEventListener('abort', () => {
      resize.disconnect();
      placement.disconnect();
      stopMetricWithdrawal?.();
      stopRevision();
    }, { once: true });
    // A scroll in the invoking pane or one of its ancestors invalidates the
    // viewport origin; independent sibling scrollers do not own this Dial.
    document.addEventListener('scroll', event => {
      if (event.target === document || (event.target instanceof Element &&
          (event.target === pane || event.target.contains(pane)))) host.close(true);
    }, { capture: true, passive: true, signal });
    document.addEventListener('visibilitychange', () => {
      if (document.hidden) host.close(false);
    }, { signal });
    view.addEventListener('blur', () => host.close(false), { signal });
  }

  /** Use one raw caret fragment to prove fit. During exploration, a shifted
   * fragment is expected; keep the ring while its held viewport rectangle fits. */
  function schedulePlacement() {
    frame.enqueue('measure', placementKey, () => {
      if (signal.aborted) return;
      const image = demand.read();
      if (image?.status === 'pending') return;
      try {
        source.requireSource();
        const projected = inspection.projectViewportBoxes();
        if (!projected || image?.status !== 'exact' || image.fragments.length !== 1)
          throw Error('The selection head is unavailable.');
        const caret = projected(image.fragments[0]);
        const box = pane.getBoundingClientRect();
        const windowBox = pane.closest('.pane')?.getBoundingClientRect() ?? box;
        const x = caret.left + caret.width / 2;
        const y = caret.top + caret.height / 2;
        const left = Math.max(box.left, windowBox.left, 0);
        const top = Math.max(box.top, windowBox.top, 0);
        const right = Math.min(box.right, windowBox.right, document.documentElement.clientWidth);
        const bottom = Math.min(box.bottom, windowBox.bottom, document.documentElement.clientHeight);
        const next = !centre || settleRequested ? { x, y } : centre;
        if (!(x >= left && x <= right && y >= top && y <= bottom &&
              next.x - radius >= left && next.x + radius <= right &&
              next.y - radius >= top && next.y + radius <= bottom))
          throw Error('More room is needed around the selection for the Dial.');
        frame.enqueue('paint', placementKey, () => {
          if (signal.aborted) return;
          try {
            source.requireSource();
            if (!centre) {
              preview = inspection.borrowFormattingPreview!(source.revision, signal);
              observePlacementWithdrawal();
              place(next);
              host.present(node, routeDialKey, () => buttons[0]?.focus({ preventScroll: true }));
            } else if (settleRequested) {
              settleRequested = false;
              place(next);
            }
          } catch (reason) { refusePlacement(reason); }
        });
      } catch (reason) {
        frame.enqueue('paint', placementKey, () => {
          if (!signal.aborted) refusePlacement(reason);
        });
      }
    });
  }

  function place(point: { x: number; y: number }) {
    centre = point;
    node.style.left = point.x + 'px';
    node.style.top = point.y + 'px';
  }

  function refusePlacement(reason: unknown) {
    if (centre) host.close(false);
    else host.refuse(reason instanceof Error ? reason.message : String(reason));
  }

  /** Share one active format and effective preview across both input modes. */
  function explore(index: number) {
    settleRequested = false;
    if (index === exploredOption || dispatching) return;
    buttons[activeOption].tabIndex = -1;
    activeOption = index;
    buttons[index].tabIndex = 0;
    buttons[index].focus({ preventScroll: true });
    try {
      const action = actions[index];
      const effect = action.preview();
      preview?.replace(effect);
      exploredOption = index;
      status.textContent = (effect.kind === 'omit' ? 'Remove ' : 'Apply ') + action.label;
    } catch (reason) {
      clearExploration();
      status.textContent = reason instanceof Error ? reason.message : String(reason);
    }
  }

  function clearExploration() {
    if (exploredOption === undefined) return;
    exploredOption = undefined;
    preview?.replace();
    status.textContent = '';
  }

  /** The Context Menu gateway routes keys only on its own surface. Native
   * composition is left untouched, and Enter uses the same actual button as click. */
  function routeDialKey(event: KeyboardEvent) {
    if (event.defaultPrevented || event.isComposing || event.keyCode === 229 ||
        event.altKey || event.ctrlKey || event.metaKey) return false;
    switch (event.key) {
      case 'Escape':
      case 'Tab':
        host.close(true);
        return true;
      case 'ArrowLeft':
      case 'ArrowRight':
        keyboardOwnsChoice = true;
        explore((activeOption + (event.key === 'ArrowRight' ? 1 : -1) + actions.length) % actions.length);
        return true;
      case 'ArrowUp':
      case 'ArrowDown':
        keyboardOwnsChoice = true;
        return true;
      case 'Enter':
        if (!event.repeat && !dispatching) buttons[activeOption].click();
        return true;
      default:
        return false;
    }
  }

  document.addEventListener('pointermove', event => {
    if (!centre || dispatching || !event.isTrusted ||
        (lastPointer?.x === event.clientX && lastPointer.y === event.clientY)) return;
    // A newly mounted button can produce boundary events under a motionless
    // mouse. Only physical coordinate changes can take over from keys.
    if (keyboardOwnsChoice && !event.movementX && !event.movementY) return;
    lastPointer = { x: event.clientX, y: event.clientY };
    keyboardOwnsChoice = false;
    const index = buttons.findIndex(button => button.contains(event.target as Node));
    if (index !== -1) {
      explore(index);
    } else {
      const wasExploring = exploredOption !== undefined;
      clearExploration();
      if (!settleRequested && (wasExploring || previousInside) &&
          Math.hypot(event.clientX - centre.x, event.clientY - centre.y) > radius) {
        settleRequested = true;
        demand.update({ start: source.head, end: source.head });
      }
    }
    previousInside = Math.hypot(event.clientX - centre.x, event.clientY - centre.y) <= radius;
  }, { signal, passive: true });
  /** Physical membership in the ring at the last deliberate pointer sample. */
  let previousInside = false;
  signal.addEventListener('abort', () => {
    frame.dispose();
  }, { once: true });
}
