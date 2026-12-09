/**
 * Bind the foundation vocabulary to HTML presentation. Window owns visible chrome;
 * Workspace, Application and Document views delegate to their declared roles. Text mounts
 * its own editor using style descriptors resolved from the registry.
 *
 * Glossary
 * [Presentation role](../../ontology/glossary.md#term-presentation-role) — relationship a view follows to mount children.
 * [Port](../../ontology/glossary.md#term-port) — capabilities scoped to one mounted Block.
 * [Highlight key](../../ontology/glossary.md#term-highlight-key) — CSS Highlight registry name that connects an annotation type to paint.
 */
import type { Registry } from '../sdk.ts';
import { mountText, type createViews, type TextViewOptions } from '../html.ts';
import { types } from './foundation.ts';

/** Register each foundation view and both annotation styles in the supplied view registry.
 * Text view options belong to the embedding host. */
export function installFoundationViews(
  views: Pick<ReturnType<typeof createViews>, 'register' | 'registerMark'>,
  registry: Pick<Registry, 'annotation'>,
  options: TextViewOptions = {},
) {
  views.register(types.workspace, (port) => port.children('window', port.host));
  views.register(types.window, function mountWindowPresentation(port) {
    const windowFrame = document.createElement('section');
    windowFrame.className = 'window';
    const heading = document.createElement('h2');
    heading.textContent = 'Document';
    windowFrame.append(heading);
    port.host.append(windowFrame);
    port.children('presents', windowFrame);
  });
  views.register(types.application, (port) => port.children('opens', port.host));
  views.register(types.document, (port) => port.children('content', port.host));
  views.registerMark({ type: registry.annotation(types.red), highlight: 'trial-red' });
  views.registerMark({ type: registry.annotation(types.blue), highlight: 'trial-blue' });
  views.register(types.text, (port) => {
    const registeredStyles = port.markStyles();
    mountText(port, registeredStyles, options);
  });
}
