/**
 * Render the composite Block types through the public ViewPort. Role children and
 * structural order belong to the runtime. The tabs view owns just the active child signal
 * and mounts a single child occurrence at a time.
 *
 * Glossary
 * [Gate](../../ontology/glossary.md#term-gate) — activation hook that reveals a requested child.
 * [Role list](../../ontology/glossary.md#term-role-list) — ordered children obtained through a ViewPort.
 * [Reactive root](../../ontology/glossary.md#term-reactive-root) — Solid owner collecting effects and child cleanup.
 * [Active tab](../../ontology/glossary.md#term-active-tab) — occurrence-local choice of which child to mount.
 */
import type { createViews } from '../html.ts';
import { createRoot, createRenderEffect, createSignal, onCleanup } from 'solid-js';
import { composite } from './topology.ts';

import { appendElement, appendCompositeFrame, appendActionButton, installContainerView } from './container-html.ts';

/** Install the remaining laboratory compositions and the shared container presenter. */
export function installTopologyViews(views: ReturnType<typeof createViews>) {
  installContainerView(views);
  /** Each lane exposes its own children and an explicit entry control. Labels select the lane’s
   * first child without altering its membership. */
  views.register(composite.margin, (port) => {
    const section = appendCompositeFrame(port, 'Margins');
    const lanes = appendElement('div', section);
    lanes.className = 'margin-lanes';
    for (const [role, label] of [
      ['left', 'Left margin'],
      ['center', 'Central Document'],
      ['right', 'Right margin'],
    ]) {
      const lane = appendElement('section', lanes);
      appendActionButton(lane, label, () => {
        const first = port.targets(role)[0];
        if (first) {
          port.navigation?.enter(first);
        }
      });
      port.children(role, appendElement('div', lane));
    }
  });
  views.register(composite.grid, (port) => {
    const section = appendCompositeFrame(port, 'Grid');
    const cells = appendElement('div', section);
    cells.className = 'grid-cells';
    cells.style.gridTemplateColumns =
      'repeat(' + Number(port.settings().columns) + ',minmax(0,1fr))';
    port.children('content', cells);
    appendActionButton(section, 'Previous area', () => port.navigation?.leave(false));
    appendActionButton(section, 'Next area', () => port.navigation?.leave(true));
  });
  /** Each mount owns an independent active tab. The navigation gate reveals the requested
   * target before focus transfers; changes dispose the previously active child occurrence. */
  views.register(composite.tabs, (port) => {
    const section = appendCompositeFrame(port, 'Tabs');
    const bar = appendElement('div', section);
    const body = appendElement('div', section);
    bar.setAttribute('role', 'group');
    bar.setAttribute('aria-label', 'Surfaces');
    /** Give the tab strip an occurrence-owned reactive root. Switching tabs disposes the
     * previous child mount before presenting the selected child; a navigation gate can select
     * the same tab programmatically. */
    createRoot((dispose) => {
      port.onClose(dispose);
      const children = port.targets('content');
      const [active, setActive] = createSignal(children[0], {
        equals: (previousChild, nextChild) => previousChild?.id === nextChild?.id,
      });
      const labels = port.settings().labels;
      for (const [i, child] of children.entries()) {
        const label =
          Array.isArray(labels) && typeof labels[i] === 'string' ? labels[i] : 'Surface ' + (i + 1);
        const tab = appendActionButton(bar, label, () => {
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
