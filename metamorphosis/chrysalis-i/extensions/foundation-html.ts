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
import type { InstalledVocabulary } from '../sdk.ts';
import {
  mountText,
  type BlockPropertyEffect,
  type createViews,
  type TextViewOptions,
} from '../html.ts';
import { types } from './foundation.ts';

/** Paint one resolved CSS value on the direct content element. Restore the inline value
 * and priority owned by the embedding view when this occurrence replaces or releases it. */
function paintContentStyle(name: string, unit = ''): BlockPropertyEffect {
  return ({ content }, { value }) => {
    const style = content.style;
    const original = style.getPropertyValue(name);
    const priority = style.getPropertyPriority(name);
    style.setProperty(name, String(value) + unit);
    return () => style.setProperty(name, original, priority);
  };
}

/** Give a heading an accessible level independently of any explicit font-size override.
 * The live content retains its textbox role. The saved occurrence needs only one element. */
const presentHeading: BlockPropertyEffect = ({ semantics }, { value }) => {
  const role = semantics.getAttribute('role');
  const level = semantics.getAttribute('aria-level');
  semantics.setAttribute('role', 'heading');
  semantics.setAttribute('aria-level', String(value));
  return () => {
    if (role === null) semantics.removeAttribute('role');
    else semantics.setAttribute('role', role);
    if (level === null) semantics.removeAttribute('aria-level');
    else semantics.setAttribute('aria-level', level);
  };
};

/** Use the same local fragment and keyed path capability as any registered provider.
 * The coordinator has already placed overlapping strokes into shared lanes. */
function underlineRenderer(stroke: string): import('../html.ts').StandoffRenderer {
  return {
    render(slice, drawing) {
      for (const box of slice.fragments)
        drawing.path(box.key, 'M ' + box.x + ' ' + box.laneY + ' h ' + box.width, stroke);
    },
  };
}
/** Register each foundation view and both annotation styles in the supplied view registry.
 * Text view options belong to the embedding host. */
export function installFoundationViews(
  views: Pick<
    ReturnType<typeof createViews>,
    'register' | 'registerMark' | 'registerBlockEffect' | 'registerStandoffRenderer'
  > & Partial<Pick<ReturnType<typeof createViews>, 'registerComponentStylesheet' | 'registerIndependentText'>>,
  registry: InstalledVocabulary,
  options: TextViewOptions = {},
  /** Omit trial controls in compositions limited to native Bold and Italic. */
  independentStyles: 'all' | 'emphasis' = 'all',
) {
  views.registerComponentStylesheet?.({
    id: 'foundation/text-focus@1', scope: 'component',
    rules: `.flow:focus-visible {
  box-shadow: inset 2px 0 var(--focus, #478675);
  outline: 1px dotted var(--focus, #789885);
}
`,
  });
  views.registerStandoffRenderer(types.bold, { run: { fontWeight: 'bold' } });
  views.registerStandoffRenderer(types.italic, { run: { fontStyle: 'italic' } });
  views.registerStandoffRenderer(types.underlineRed, underlineRenderer('red'));
  views.registerStandoffRenderer(types.underlineBlue, underlineRenderer('blue'));
  views.registerBlockEffect(registry, types.heading, presentHeading);
  views.registerBlockEffect(registry, types.background, paintContentStyle('background-color'));
  views.registerBlockEffect(registry, types.textColour, paintContentStyle('color'));
  views.registerBlockEffect(registry, types.fontSize, paintContentStyle('font-size', 'px'));
  views.registerBlockEffect(registry, types.align, paintContentStyle('text-align'));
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
  // The same presenter can borrow a live singleton without Document services.
  views.registerIndependentText?.(types.text, (port, styles, controls) => {
    // These installed Block-owned marks also have native run renderers.
    // Leave Document-specific actions and host key scopes with the Edition.
    mountText(port, [
      { type: registry.annotation(types.bold), highlight: 'independent-bold' },
      { type: registry.annotation(types.italic), highlight: 'independent-italic' },
      ...(independentStyles === 'all' ? styles : []),
    ], controls);
  });
  views.register(types.text, (port) => {
    const registeredStyles = port.markStyles();
    mountText(port, registeredStyles, options);
  });
}
