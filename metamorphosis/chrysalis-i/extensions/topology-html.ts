/**
 * Render the composite Block types through the public ViewPort. Role children and
 * structural order belong to the runtime. The tabs view owns just the active child signal
 * and mounts a single child occurrence at a time.
 *
 * Glossary
 * Gate — activation hook that reveals a requested child.
 * Role list — ordered children obtained through a ViewPort.
 * Reactive root — Solid owner collecting effects and child cleanup.
 * Active tab — occurrence-local choice of which child to mount.
 */
import type { createViews, ViewPort } from '../html.ts';
import { createRoot, createRenderEffect, createSignal, onCleanup } from 'solid-js';
import { composite } from './topology.ts';

function element<K extends keyof HTMLElementTagNameMap>(
  tag: K,
  parent: HTMLElement,
  text?: string,
) {
  const elementNode = parent.ownerDocument.createElement(tag);
  if (text) {
    elementNode.textContent = text;
  }
  parent.append(elementNode);
  return elementNode;
}
function compositeFrame(port: ViewPort, fallback: string) {
  const section = element('section', port.host);
  section.className = 'composite';
  element('h3', section, String(port.settings().label ?? fallback));
  return section;
}
function button(parent: HTMLElement, label: string, run: () => void) {
  const control = element('button', parent, label);
  control.onclick = run;
  return control;
}
/** Install container, margin, grid and tab-row views; each reads only its declared roles
 * and routes editing or entry requests back through its port. */
export function installTopologyViews(views: ReturnType<typeof createViews>) {
  /** A container presents its current content role. Only a structural notification can change
   * whether there are enough children to offer a reorder. */
  views.register(composite.container, (port) => {
    const section = compositeFrame(port, 'Container');
    const list = element('div', section);
    port.children('content', list);
    const move = button(section, 'Move first Block to end', () => {
      const children = port.targets('content');
      try {
        port.moveChild('content', children[0], children.length - 1);
        status.textContent = '';
      } catch (error) {
        status.textContent = String(error);
      }
    });
    const status = element('output', section);
    function refreshMoveButton() {
      move.hidden = port.targets('content').length < 2;
    }
    refreshMoveButton();
    port.onStructure(refreshMoveButton);
  });
  /** Each lane exposes its own children and an explicit entry control. Labels select the lane’s
   * first child without altering its membership. */
  views.register(composite.margin, (port) => {
    const section = compositeFrame(port, 'Margins');
    const lanes = element('div', section);
    lanes.className = 'margin-lanes';
    for (const [role, label] of [
      ['left', 'Left margin'],
      ['center', 'Central Document'],
      ['right', 'Right margin'],
    ]) {
      const lane = element('section', lanes);
      button(lane, label, () => {
        const first = port.targets(role)[0];
        if (first) {
          port.navigation?.enter(first);
        }
      });
      port.children(role, element('div', lane));
    }
  });
  views.register(composite.grid, (port) => {
    const section = compositeFrame(port, 'Grid');
    const cells = element('div', section);
    cells.className = 'grid-cells';
    cells.style.gridTemplateColumns =
      'repeat(' + Number(port.settings().columns) + ',minmax(0,1fr))';
    port.children('content', cells);
    button(section, 'Previous area', () => port.navigation?.leave(false));
    button(section, 'Next area', () => port.navigation?.leave(true));
  });
  /** Each mount owns an independent active tab. The navigation gate reveals the requested
   * target before focus transfers; changes dispose the previously active child occurrence. */
  views.register(composite.tabs, (port) => {
    const section = compositeFrame(port, 'Tabs');
    const bar = element('div', section);
    const body = element('div', section);
    bar.setAttribute('role', 'group');
    bar.setAttribute('aria-label', 'Surfaces');
    /** Give the tab strip an occurrence-owned reactive root. Switching tabs disposes the
     * previous child mount before presenting the selected child; a navigation gate can select
     * the same tab programmatically. */
    createRoot((dispose) => {
      port.onClose(dispose);
      const children = port.targets('content');
      const [active, setActive] = createSignal(children[0], {
        equals: (a, control) => a?.id === control?.id,
      });
      const labels = port.settings().labels;
      for (const [i, child] of children.entries()) {
        const label =
          Array.isArray(labels) && typeof labels[i] === 'string' ? labels[i] : 'Surface ' + (i + 1);
        const tab = button(bar, label, () => {
          setActive(child);
          port.navigation?.enter(child);
        });
        createRenderEffect(() =>
          tab.setAttribute('aria-pressed', String(active()?.id === child.id)),
        );
      }
      createRenderEffect(() => {
        const child = active();
        if (child) {
          onCleanup(port.mountChild('content', child, body));
        }
      });
      port.navigation?.gate((child, signal) => {
        if (!signal.aborted) {
          setActive(child);
        }
      });
    });
  });
}
