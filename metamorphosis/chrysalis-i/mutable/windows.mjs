/** Desktop windows share the qualified drag/resize gesture. Bounds use CSS pixels
 * relative to the desk, independent of document content and selection.
 * Glossary
 * [Window](../../ontology/glossary.md#term-window-pane) — movable application presentation.
 */
import { gesture, styleBounds } from '../host/window-controls.mjs';
import { el, action } from './ui.mjs';
export function createWindowManager(desk) {
  let front = 1;
  const windows = new Set();
  function mount(title, icon, initial, input) {
    let bounds = { ...initial, z: ++front };
    const element = el('section', 'pane'),
      bar = el('header', 'titlebar'),
      body = el('div', 'pane-body'),
      resize = el('div', 'resize'),
      image = el('img');
    if (icon) image.src = '/' + icon + '.png';
    else image.hidden = true;
    image.alt = '';
    element.inert = true;
    element.tabIndex = -1;
    let lastInput;
    const label = el('strong', '', title),
      w = {
        element,
        /** Closure request supplied by the owning host after the frame is mounted. */
        onClose: /** @type {(() => void) | undefined} */ (undefined),
        body,
        bounds: () => ({ ...bounds }),
        /** Reapply the instrument's measured fit without changing activation. */
        refit(next) {
          setBounds({ ...next, z: bounds.z });
        },
        label,
        setDepth(z) {
          front = Math.max(front, z);
          bounds = { ...bounds, z };
          styleBounds(element, bounds);
        },
        ready() {
          element.inert = false;
        },
        preferFocus(target) {
          if (!element.contains(target)) throw Error('Focus target is outside this Window');
          lastInput = target;
        },
        focusInput() {
          // A removed preferred Component cannot authorise a substitute focus target.
          // Recheck the browser after focus(): it can refuse or synchronously redirect.
          const doc = element.ownerDocument;
          if (!element.contains(doc.activeElement)) {
            const target = lastInput ?? element;
            if (element.contains(target)) target.focus({ preventScroll: true });
          }
          if (doc.hasFocus() && element.contains(doc.activeElement)) input.focus();
          else input.blur?.();
        },
        raise() {
          bounds = { ...bounds, z: ++front };
          styleBounds(element, bounds);
        },
        close() {
          element.remove();
          windows.delete(w);
        },
        activate() {
          if (element.dataset.active === 'true') return;
          for (const v of windows) v.element.dataset.active = 'false';
          element.dataset.active = 'true';
          bounds = { ...bounds, z: ++front };
          styleBounds(element, bounds);
        },
      };
    const close = action('×', () => w.onClose?.(), 'close');
    close.setAttribute('aria-label', 'Close ' + title);
    close.title = 'Close the ' + title + ' Application';
    close.onpointerdown = (e) => e.stopPropagation();
    bar.append(image, label, close);
    element.append(bar, body, resize);
    desk.append(element);
    windows.add(w);
    function setBounds(next) {
      if (input.admitBounds && !input.admitBounds(next)) return;
      bounds = next;
      styleBounds(element, bounds);
    }
    const placement = { admitBounds: input.admitBounds };
    gesture(bar, element, () => bounds, setBounds, false, placement);
    gesture(resize, element, () => bounds, setBounds, true, placement);
    element.addEventListener('pointerdown', () => input.activate?.(), true);
    element.addEventListener('focusin', (event) => {
      if (!event.isTrusted || !element.contains(element.ownerDocument.activeElement)) return;
      if (event.target !== element) lastInput = event.target;
      input.focus();
    });
    element.addEventListener('focusout', (event) => {
      if (event.isTrusted && !element.contains(event.relatedTarget)) input.blur?.();
    });
    styleBounds(element, bounds);
    return w;
  }
  return { mount };
}
