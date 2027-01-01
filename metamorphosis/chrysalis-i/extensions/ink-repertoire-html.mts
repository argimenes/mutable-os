/** Mount the recovered stock Ink vocabulary on existing occurrence ports. The
 * reader's active tab and media availability are local presentation state.
 *
 * Glossary
 * [Occurrence](../../ontology/glossary.md#term-occurrence) — independently mounted presentation.
 * [Block Property](../../ontology/glossary.md#term-block-property) — authored meaning with a local visual effect.
 */
import type { InstalledVocabulary, Ref } from '../sdk.ts';
import type { ViewPort, createViews } from '../html.ts';
import { appendActionButton, appendElement } from './container-html.ts';
import { inkBlocks, inkMarks, inkPaintColour, inkProperties, isInkImageLocator, readInkTabValues } from './ink-repertoire.mts';
import { mountInkNoteEdges } from './ink-rich-views.mts';

type Views = ReturnType<typeof createViews>;
const headings = { h1: '3rem', h2: '2.5rem', h3: '2rem', h4: '1.5rem' } as const;

/** Render one selectable child occurrence. Reordering or renaming a tab leaves the
 * existing child and caret mounted. Other views keep an independent active child. */
/* <site id="ink.mounted-tab-default" contributes="assertion:MasqueStockLifecycle"/> */
function presentTabs(port: ViewPort, choices: Map<string, string>, manual: ((id: string) => boolean) | undefined, setPolicy: (callback: (value: unknown) => void) => void, registerSwitch?: (ref: Ref, show: (child: Ref) => void) => () => void) {
  const section = appendElement('section', port.host);
  const bar = appendElement('div', section);
  bar.setAttribute('role', 'tablist');
  bar.setAttribute('aria-label', 'Document sections');
  const body = appendElement('div', section);
  body.setAttribute('role', 'tabpanel');
  let active: Ref | undefined;
  let release: (() => void) | undefined;
  let settings = readInkTabValues(undefined);
  // An explicit panel choice outlives a viewport wrapper in this Edition.
  // Validate it against the live child sequence before ignoring a default.
  let hasChosenTab = choices.has(port.ref.id);
  let appliedAuthoredDefault = false;

  function show(child: Ref | undefined, focus: boolean) {
    if (child?.id !== active?.id) {
      release?.();
      active = child;
      release = child && port.mountChild('content', child, body);
    }
    for (const button of bar.querySelectorAll('button')) {
      const selected = button.dataset.tab === active?.id;
      button.setAttribute('aria-selected', String(selected));
    }
    if (hasChosenTab && child) choices.set(port.ref.id, child.id);
    if (focus && child && !manual?.(child.id)) port.navigation?.enter(child);
  }
  function reconcile(preferDefault = false) {
    const children = port.targets('content');
    bar.replaceChildren();
    for (const [index, child] of children.entries()) {
      const name = settings && Object.hasOwn(settings.names, child.id) ? settings.names[child.id] : undefined;
      const button = appendActionButton(bar, name ?? 'Tab ' + (index + 1), () => {
        hasChosenTab = true;
        show(child, true);
      });
      button.dataset.tab = child.id;
      button.setAttribute('role', 'tab');
    }
    const configured = children.find(child => child.id === settings?.initial);
    const existing = children.find(child => child.id === (active?.id ?? choices.get(port.ref.id)));
    if (!existing && hasChosenTab) {
      choices.delete(port.ref.id);
      hasChosenTab = false;
    }
    show((preferDefault ? configured ?? existing : existing ?? configured) ?? children[0], false);
  }
  setPolicy(value => {
    settings = readInkTabValues(value);
    const preferDefault = !!settings && !appliedAuthoredDefault && !hasChosenTab;
    if (settings) appliedAuthoredDefault = true;
    reconcile(preferDefault);
  });
  reconcile();
  port.onStructure(() => reconcile());
  // Concertina switches the native provider without entering its editor.
  if (registerSwitch) port.onClose(registerSwitch(port.ref, child => {
    hasChosenTab = true;
    show(child, false);
  }));
  port.navigation?.gate((child, signal) => {
    if (!signal.aborted) {
      hasChosenTab = true;
      show(child, false);
    }
  });
}

/** Install only paint, layout and mounting effects. Authored commands reach these
 * bindings through the owner revision, and each closure expires with its port. */
export function installInkRepertoireViews(views: Views, registry: InstalledVocabulary, reveal?: (id: string) => void, registerSwitch?: (ref: Ref, show: (child: Ref) => void) => () => void, manual?: (id: string) => boolean) {
  const choices = new Map<string, string>(); // authored row ID → pane-local explicit Tab child ID
  const tabPolicies = new WeakMap<HTMLElement, { apply(value: unknown): void; generation: number }>();
  const imageLocators = new WeakMap<HTMLElement, (value: unknown) => void>();

  views.register(inkBlocks.tabRow, port => {
    presentTabs(port, choices, manual, apply => tabPolicies.set(port.host, { apply, generation: 0 }), registerSwitch);
    port.onClose(() => tabPolicies.delete(port.host));
  });
  for (const [type, tag] of [
    [inkBlocks.page, 'section'], [inkBlocks.tab, 'section'], [inkBlocks.grid, 'section'],
    [inkBlocks.row, 'div'], [inkBlocks.cell, 'div'],
  ] as const) {
    views.register(type, port => {
      const content = appendElement(tag, port.host);
      content.setAttribute('data-ink-block', type);
      port.children('content', content);
      if (type === inkBlocks.page) {
        if (reveal) port.navigation?.gate(child => reveal(child.id));
        mountInkNoteEdges(port);
      }
      port.presentBlockProperties?.({ content, semantics: port.host });
    });
  }
  views.registerComponentStylesheet({
    id: 'ink/repertoire-layout@1', scope: 'component',
    rules: `
      [data-ink-block="ink/grid-row@1"] { display:flex; gap:1rem; align-items:flex-start }
      [data-ink-block="ink/grid-row@1"] > [data-block] {
        flex:1 1 0%; min-width:0;
      }
      [data-ink-block="ink/grid-row@1"] > [data-block][style*="--ink-cell-width"] {
        flex:0 1 var(--ink-cell-width);
      }
      [style*="--ink-legacy-align"] { text-align:var(--ink-legacy-align) }
    `,
  });
  views.register(inkBlocks.image, port => {
    const figure = appendElement('figure', port.host);
    figure.dataset.inkBlock = inkBlocks.image;
    const description = appendElement('figcaption', figure);
    description.setAttribute('role', 'status');
    const settings = port.settings();
    const alt = String(settings.alt ?? '');
    const label = String(settings.title ?? alt);
    let locator: string | undefined;
    let loadingImage: HTMLImageElement | undefined;
    function describe(value: string) {
      description.textContent = [label, value, locator].filter(Boolean).join(' · ');
    }
    function releaseImage() {
      if (!loadingImage) return;
      loadingImage.onload = loadingImage.onerror = null;
      loadingImage.removeAttribute('src');
      loadingImage.remove();
      loadingImage = undefined;
    }
    /** The mounted view loads its authored HTTP(S) image through the ordinary
     * browser image element. Changing the locator or retiring the view releases
     * that attempt. A failed request leaves the authored value visible. */
    /* <site id="ink.load-http-image-on-mount" contributes="assertion:MasqueNativeAdoption assertion:MasqueStockLifecycle"/> */
    function presentRemoteImage(url: string) {
      const image = figure.ownerDocument.createElement('img');
      image.alt = alt;
      image.style.maxWidth = '100%';
      image.referrerPolicy = 'no-referrer';
      image.hidden = true;
      figure.prepend(image);
      loadingImage = image;
      describe('Loading image');
      image.onload = () => {
        if (loadingImage !== image) return;
        image.hidden = false;
        describe('');
      };
      image.onerror = () => {
        if (loadingImage === image) describe('Image unavailable');
      };
      image.src = url;
    }
    function update(value: unknown) {
      releaseImage();
      locator = isInkImageLocator(value) ? value : undefined;
      if (locator && /^https?:\/\//i.test(locator)) presentRemoteImage(locator);
      else describe(locator || settings.legacyInlineImage ? 'Image unavailable in this view' : 'No image source');
    }
    imageLocators.set(port.host, update);
    update(undefined);
    port.onClose(releaseImage);
  });

  views.registerBlockEffect(registry, inkProperties.tabRow, ({ content }, { value }) => {
    const policy = tabPolicies.get(content);
    if (!policy) return () => {};
    const generation = ++policy.generation;
    policy.apply(value);
    // A replacement installs its successor synchronously. Withdrawal can fall
    // between native property cleanup and occurrence disposal. Reconcile only
    // if this was a genuine removal and the original mount remains eligible.
    return () => queueMicrotask(() => {
      if (tabPolicies.get(content) === policy && policy.generation === generation) policy.apply(undefined);
    });
  });
  views.registerBlockEffect(registry, inkProperties.image, ({ content }, { value }) => {
    const apply = imageLocators.get(content);
    apply?.(value);
    return () => apply?.(undefined);
  });
  views.registerBlockEffect(registry, inkProperties.cellWidth, ({ semantics }, { value }) => {
    semantics.style.setProperty('--ink-cell-width', String(value));
    return () => semantics.style.removeProperty('--ink-cell-width');
  });
  for (const [key, name, format] of [
    [inkProperties.legacyAlign, '--ink-legacy-align', String],
    [inkProperties.headingSize, 'font-size', (value: unknown) => headings[value as keyof typeof headings]],
    [inkProperties.indent, 'margin-left', (value: unknown) => String(Number(value) * 20) + 'px'],
  ] as const) {
    views.registerBlockEffect(registry, key, ({ content }, { value }) => {
      content.style.setProperty(name, format(value));
      return () => content.style.removeProperty(name);
    });
  }

  views.registerStandoffRenderer(inkMarks.colour, {
    resolveRunStyle: header => {
      const color = inkPaintColour(header.value);
      return color ? { color } : undefined;
    },
  });
  // The historical source decorated its saved match with pink. Use the existing
  // occurrence geometry and an SVG path rather than introducing another range model.
  views.registerDrawingStylesheet({
    id: 'ink/source-highlight@1', scope: 'drawing',
    rules: `[data-renderer="${inkMarks.highlight}"] path { fill: pink; stroke:none; opacity:.45 }`,
  });
  views.registerStandoffRenderer(inkMarks.highlight, {
    placement: 'none',
    render(slice, drawing) {
      for (const [index, { x, y, width, height }] of slice.fragments.entries())
        drawing.path(String(index), `M ${x} ${y} h ${width} v ${height} h ${-width} Z`, 'pink');
    },
  });
}
