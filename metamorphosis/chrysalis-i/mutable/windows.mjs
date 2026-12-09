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
  function mount(title, icon, initial, changed = () => {}) {
    let bounds = { ...initial, z: ++front };
    const element = el('section', 'pane'),
      bar = el('header', 'titlebar'),
      body = el('div', 'pane-body'),
      resize = el('div', 'resize'),
      image = el('img');
    image.src = '/' + icon + '.png';
    image.alt = '';
    const label = el('strong', '', title),
      w = {
        element,
        body,
        bounds: () => ({ ...bounds }),
        label,
        setDepth(z) {
          bounds = { ...bounds, z };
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
          changed(w);
        },
      };
    const close = action('×', () => w.onClose?.(), 'close');
    close.setAttribute('aria-label', 'Close ' + title);
    close.onpointerdown = (e) => e.stopPropagation();
    bar.append(image, label, close);
    element.append(bar, body, resize);
    desk.append(element);
    windows.add(w);
    function setBounds(next) {
      bounds = next;
      styleBounds(element, bounds);
      changed(w);
    }
    gesture(bar, element, () => bounds, setBounds, false);
    gesture(resize, element, () => bounds, setBounds, true);
    element.addEventListener('pointerdown', () => w.activate(), true);
    styleBounds(element, bounds);
    w.activate();
    return w;
  }
  /** Reapply saved front-to-back order after all actors have mounted. This sets
   * presentation depth only; activating each pane would replace its source tools. */
  function restoreStack(records) {
    const sorted = records
      .filter((r) => Number.isFinite(r.depth))
      .sort((a, b) => a.depth - b.depth);
    for (const { window: w } of sorted) {
      w.setDepth(++front);
      w.element.dataset.active = 'false';
    }
    if (sorted.length) sorted.at(-1).window.element.dataset.active = 'true';
  }
  return { mount, restoreStack };
}
