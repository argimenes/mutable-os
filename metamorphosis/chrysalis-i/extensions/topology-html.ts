import type { createViews, ViewPort } from '../html.ts';
import { createRoot, createRenderEffect, createSignal, onCleanup } from 'solid-js';
import { composite } from './topology.ts';

function element<K extends keyof HTMLElementTagNameMap>(
  tag: K,
  parent: HTMLElement,
  text?: string,
) {
  const el = parent.ownerDocument.createElement(tag);
  if (text) el.textContent = text;
  parent.append(el);
  return el;
}
function frame(p: ViewPort, fallback: string) {
  const section = element('section', p.host);
  section.className = 'composite';
  element('h3', section, String(p.settings().label ?? fallback));
  return section;
}
function button(parent: HTMLElement, label: string, run: () => void) {
  const b = element('button', parent, label);
  b.onclick = run;
  return b;
}
export function installTopologyViews(views: ReturnType<typeof createViews>) {
  views.register(composite.container, (p) => {
    const section = frame(p, 'Container');
    const list = element('div', section);
    p.children('content', list);
    const move = button(section, 'Move first Block to end', () => {
      const children = p.targets('content');
      try {
        p.moveChild('content', children[0], children.length - 1);
        status.textContent = '';
      } catch (error) {
        status.textContent = String(error);
      }
    });
    const status = element('output', section);
    function update() {
      move.hidden = p.targets('content').length < 2;
    }
    update();
    p.onStructure(update);
  });
  views.register(composite.margin, (p) => {
    const section = frame(p, 'Margins'),
      lanes = element('div', section);
    lanes.className = 'margin-lanes';
    for (const [role, label] of [
      ['left', 'Left margin'],
      ['center', 'Central Document'],
      ['right', 'Right margin'],
    ]) {
      const lane = element('section', lanes);
      button(lane, label, () => {
        const first = p.targets(role)[0];
        if (first) p.navigation?.enter(first);
      });
      p.children(role, element('div', lane));
    }
  });
  views.register(composite.grid, (p) => {
    const section = frame(p, 'Grid'),
      cells = element('div', section);
    cells.className = 'grid-cells';
    cells.style.gridTemplateColumns = 'repeat(' + Number(p.settings().columns) + ',minmax(0,1fr))';
    p.children('content', cells);
    button(section, 'Previous area', () => p.navigation?.leave(false));
    button(section, 'Next area', () => p.navigation?.leave(true));
  });
  views.register(composite.tabs, (p) => {
    const section = frame(p, 'Tabs'),
      bar = element('div', section),
      body = element('div', section);
    bar.setAttribute('role', 'group');
    bar.setAttribute('aria-label', 'Surfaces');
    createRoot((dispose) => {
      p.onClose(dispose);
      const children = p.targets('content');
      const [active, setActive] = createSignal(children[0], { equals: (a, b) => a?.id === b?.id });
      const labels = p.settings().labels;
      for (const [i, child] of children.entries()) {
        const label =
          Array.isArray(labels) && typeof labels[i] === 'string' ? labels[i] : 'Surface ' + (i + 1);
        const tab = button(bar, label, () => {
          setActive(child);
          p.navigation?.enter(child);
        });
        createRenderEffect(() =>
          tab.setAttribute('aria-pressed', String(active()?.id === child.id)),
        );
      }
      createRenderEffect(() => {
        const child = active();
        if (child) onCleanup(p.mountChild('content', child, body));
      });
      p.navigation?.gate((child, signal) => {
        if (!signal.aborted) setActive(child);
      });
    });
  });
}
