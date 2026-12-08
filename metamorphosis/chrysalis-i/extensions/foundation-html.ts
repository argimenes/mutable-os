import type { Registry } from '../sdk.ts';
import { mountText, type createViews, type TextViewOptions } from '../html.ts';
import { types } from './foundation.ts';

export function installFoundationViews(
  views: Pick<ReturnType<typeof createViews>, 'register' | 'registerMark'>,
  registry: Pick<Registry, 'annotation'>,
  options: TextViewOptions = {},
) {
  views.register(types.workspace, (p) => p.children('window', p.host));
  views.register(types.window, (p) => {
    const frame = document.createElement('section');
    frame.className = 'window';
    const heading = document.createElement('h2');
    heading.textContent = 'Document';
    frame.append(heading);
    p.host.append(frame);
    p.children('presents', frame);
  });
  views.register(types.application, (p) => p.children('opens', p.host));
  views.register(types.document, (p) => p.children('content', p.host));
  views.registerMark({ type: registry.annotation(types.red), highlight: 'trial-red' });
  views.registerMark({ type: registry.annotation(types.blue), highlight: 'trial-blue' });
  views.register(types.text, (p) => mountText(p, p.markStyles(), options));
}
