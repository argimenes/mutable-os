/** Present one native Container using only its ViewPort and existing commands.
 * The stock Edition can use this provider without acquiring laboratory runtimes.
 *
 * Glossary
 * [Composite](../../ontology/glossary.md#term-composite) — a Block that owns ordered content.
 * [Occurrence](../../ontology/glossary.md#term-occurrence) — the lifetime of this mounted presentation.
 */
import type { createViews, ViewPort } from '../html.ts';
import { composite } from './topology.ts';

export function appendElement<K extends keyof HTMLElementTagNameMap>(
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
export function appendCompositeFrame(port: Pick<ViewPort, 'host' | 'settings'>, fallback: string) {
  const section = appendElement('section', port.host);
  section.className = 'composite';
  appendElement('h3', section, String(port.settings().label ?? fallback));
  return section;
}
export function appendActionButton(parent: HTMLElement, label: string, run: () => void) {
  const control = appendElement('button', parent, label);
  control.onclick = run;
  return control;
}
/** Install the shared single-role Container presenter. Commands act through the native port. */
export function installContainerView(views: ReturnType<typeof createViews>, reveal?: (id: string) => void) {
  /** A container presents its current content role. Only a structural notification can change
   * whether there are enough children to offer a reorder. */
  const mount: Parameters<typeof views.registerOrdered>[1] = port => {
    const section = appendCompositeFrame(port, 'Container');
    const list = appendElement('div', section);
    port.children('content', list);
    const moveChild = port.moveChild;
    if (!moveChild) return;
    const move = appendActionButton(section, 'Move first Block to end', () => {
      const children = port.targets('content');
      try {
        moveChild('content', children[0], children.length - 1);
        status.textContent = '';
      } catch (error) {
        status.textContent = String(error);
      }
    });
    const status = appendElement('output', section);
    function refreshMoveButton() {
      move.hidden = port.targets('content').length < 2;
    }
    refreshMoveButton();
    port.onStructure(refreshMoveButton);
    port.onClose(() => { move.onclick = null; });
  };
  // Only a Document Edition has a navigation gate. Keep the ordered provider
  // available to independent graphs without extending their shared port.
  if (!reveal) views.registerOrdered(composite.container, mount);
  else views.register(composite.container, port => {
    port.navigation?.gate(child => reveal(child.id));
    mount({
      host: port.host, settings: port.settings, targets: port.targets,
      children: port.children, onClose: port.onClose, onStructure: port.onStructure,
      moveChild: port.movable ? port.moveChild : undefined,
    });
  });
}
