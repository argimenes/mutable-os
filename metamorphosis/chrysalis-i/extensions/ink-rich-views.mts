/** Present the recovered Ink layouts and their occurrence-local media. The linked
 * player reader uses the edition's existing lease, including exact target lifetime.
 *
 * Glossary
 * [Occurrence](../../ontology/glossary.md#term-occurrence) — One mount, including its active face.
 * [Lease](../../ontology/glossary.md#term-lease) — Revocable access to the current Document writer.
 */
import type { Resource } from '../application/public.mts';
import { mountText, type createViews, type TextViewOptions, type ViewPort } from '../html.ts';
import type { InstalledVocabulary, Ref } from '../sdk.ts';
import { appendActionButton, appendElement } from './container-html.ts';
import { inkBlocks, inkMarks, inkNoteEdges, inkNoteRoles, inkPaintColour, inkProperties, inkVideoId, isInkWebLocator } from './ink-repertoire.mts';

/** Install only the selected face in this occurrence. Revoking or changing its
 * selection releases the previous face and any media it owns. */
/* <site id="ink.mount-reversible-surface" contributes="assertion:VincentSurfaceAndMedia"/> */
function mountReversibleSurface(port: ViewPort, lease: Resource, registerSwitch?: (ref: Ref, show: (child: Ref) => void) => () => void) {
  const body = appendElement('section', port.host);
  const back = appendActionButton(port.host, 'Reverse face', () => show(face('back'), true));
  const front = appendActionButton(port.host, 'Front face', () => show(face('front'), true));
  port.host.append(body);
  let active: Ref | undefined;
  let release: (() => void) | undefined;
  function face(side: 'front' | 'back') {
    return port.targets('content').find(child => lease.settings(child).face === side);
  }
  function show(child: Ref | undefined, focus = false) {
    if (child?.id !== active?.id) {
      release?.();
      active = child;
      release = child && port.mountChild('content', child, body);
    }
    front.disabled = !face('front') || active?.id === face('front')?.id;
    back.disabled = !face('back') || active?.id === face('back')?.id;
    if (focus && child) port.navigation?.enter(child);
  }
  show(face('front'));
  if (registerSwitch) port.onClose(registerSwitch(port.ref, child => show(child)));
  port.navigation?.gate((child, signal) => {
    if (!signal.aborted) show(child);
  });
  port.onStructure(() => show(port.targets('content').find(child => child.id === active?.id) ?? face('front')));
  port.onClose(() => release?.());
}

/** Mount a cross-origin player without adding its code to the Desktop. The
 * frame-origin and window checks mean only this player's status can affect its
 * label. A readiness timeout reports the lack of a confirmed player response.
 * The iframe load event alone cannot establish successful playback. */
function mountVideo(host: HTMLElement, locator: unknown): () => void {
  const status = appendElement('figcaption', host);
  status.setAttribute('role', 'status');
  status.textContent = 'Video unavailable';
  const live = host.ownerDocument.defaultView;
  const id = inkVideoId(locator);
  if (!live || !id || !isInkWebLocator(locator)) return () => status.remove();
  const link = appendElement('a', host, 'Open video at source');
  link.href = locator;
  link.target = '_blank';
  link.rel = 'noopener noreferrer';
  const frame = appendElement('iframe', host);
  frame.title = 'YouTube video player';
  frame.setAttribute('sandbox', 'allow-scripts allow-same-origin allow-presentation');
  frame.setAttribute('allow', 'fullscreen; picture-in-picture');
  frame.referrerPolicy = 'strict-origin-when-cross-origin';
  frame.style.cssText = 'display:block;width:100%;max-width:960px;min-height:200px;aspect-ratio:16/9;border:0';
  const player = new URL('https://www.youtube-nocookie.com/embed/' + id);
  player.searchParams.set('enablejsapi', '1');
  player.searchParams.set('origin', live.location.origin);
  const scope = new AbortController();
  status.textContent = 'Waiting for video player';
  const timeout = live.setTimeout(() => {
    status.textContent = 'Video unavailable or player response unconfirmed';
  }, 5000);
  frame.addEventListener('load', () => {
    frame.contentWindow?.postMessage(JSON.stringify({ event: 'listening' }), player.origin);
  }, { signal: scope.signal });
  live.addEventListener('message', event => {
    if (event.origin !== player.origin || event.source !== frame.contentWindow || typeof event.data !== 'string') return;
    let name: string;
    try { name = JSON.parse(event.data)?.event; }
    catch { return; }
    if (name === 'onReady' || name === 'initialDelivery') {
      live.clearTimeout(timeout);
      status.textContent = '';
      frame.contentWindow?.postMessage(JSON.stringify({ event: 'command', func: 'addEventListener', args: ['onError'] }), player.origin);
    } else if (name === 'onError') {
      live.clearTimeout(timeout);
      status.textContent = 'Video unavailable';
    }
  }, { signal: scope.signal });
  frame.src = player.href;
  return () => {
    scope.abort();
    live.clearTimeout(timeout);
    frame.remove();
    status.remove();
    link.remove();
  };
}

/** Refresh the reverse side from its exact authored player reference, including
 * when the other face has no mounted presentation. */
function mountPlayerDescription(host: HTMLElement, lease: Resource, reference: unknown) {
  const label = appendElement('p', host, 'Resource Information');
  const link = appendElement('a', host, 'Open referenced video');
  link.target = '_blank';
  link.rel = 'noopener noreferrer';
  function unavailable() {
    label.textContent = 'Referenced video unavailable';
    link.removeAttribute('href');
  }
  function refresh() {
    const value = lease.blockProperties(target).find(property => property.type === inkProperties.video)?.value;
    if (!isInkWebLocator(value)) return unavailable();
    label.textContent = 'Resource Information';
    link.href = value;
    link.textContent = value;
  }
  const target = { owner: lease.owner, id: String(reference) };
  let release: (() => void) | undefined;
  try {
    if (lease.type(target) === inkBlocks.video) {
      refresh();
      release = lease.subscribeBlockProperties(target, refresh, unavailable, unavailable);
    } else unavailable();
  } catch { unavailable(); }
  return () => { release?.(); label.remove(); link.remove(); };
}

/** Register layout and media against this Edition's normal text and resource ports. */
export function installInkRichViews(
  views: ReturnType<typeof createViews>, registry: InstalledVocabulary, lease: Resource, textOptions: TextViewOptions,
  bindRetained?: (port: ViewPort) => void,
  retainedPeeks = false, registerSwitch?: (ref: Ref, show: (child: Ref) => void) => () => void,
) {
  views.register(inkBlocks.surface, port => mountReversibleSurface(port, lease, registerSwitch));
  views.register(inkBlocks.retainedFragments, port => {
    // Flint mounts one requested fragment through the same registry. Publishers
    // without secondary access still need their native reading fallback.
    if (retainedPeeks && !port.retrieved) {
      port.host.hidden = true;
      return;
    }
    const disclosure = appendElement('details', port.host);
    appendElement('summary', disclosure, 'Ghost Text');
    port.children('content', appendElement('div', disclosure));
  });
  views.register(inkBlocks.retainedText, port => {
    if (!port.retrieved) bindRetained?.(port);
    // Neither a peek nor a reading fallback registers an authoring surface.
    mountText(port, port.markStyles(), { ...textOptions, readOnly: true, surface: undefined });
  });
  views.register(inkBlocks.listItem, port => {
    port.host.setAttribute('role', 'listitem');
    const marker = appendElement('input', port.host);
    marker.type = 'checkbox';
    marker.setAttribute('aria-label', 'Task complete');
    marker.disabled = !!textOptions.readOnly;
    function refreshTask() {
      const value = lease.blockProperties(port.ref).find(property => property.type === inkProperties.task)?.value;
      marker.hidden = typeof value !== 'boolean';
      marker.checked = value === true;
    }
    marker.onchange = () => {
      try { lease.changeBlockProperty(port.ref, { kind: 'set', type: inkProperties.task, value: marker.checked }, lease.revision); }
      catch { refreshTask(); }
    };
    if (port.retrieved) marker.hidden = true;
    else {
      refreshTask();
      port.onClose(lease.subscribeBlockProperties(port.ref, refreshTask));
    }
    mountText(port, port.markStyles(), textOptions);
    port.children('content', appendElement('div', port.host));
  });
  for (const [type, tag] of [
    [inkBlocks.face, 'section'], [inkBlocks.table, 'section'], [inkBlocks.tableRow, 'section'],
    [inkBlocks.tableCell, 'section'], [inkBlocks.list, 'section'], [inkBlocks.notes, 'section'],
  ] as const) {
    views.register(type, port => {
      const surface = appendElement(tag, port.host);
      surface.dataset.inkRichBlock = type;
      if (type === inkBlocks.table) surface.setAttribute('role', 'table');
      if (type === inkBlocks.tableRow) surface.setAttribute('role', 'row');
      if (type === inkBlocks.tableCell) surface.setAttribute('role', 'cell');
      if (type === inkBlocks.list) {
        surface.setAttribute('role', 'list');
        surface.dataset.inkListOrder = port.settings().ordered === true ? 'ordered' : 'unordered';
      }
      port.children('content', surface);
    });
  }
  views.registerComponentStylesheet({
    id: 'ink/rich-layout@1', scope: 'component',
    rules: `
      [data-ink-note-edge][hidden] { display:none }
      [data-ink-rich-block="ink/table-row@1"] { display:flex; align-items:stretch }
      [data-ink-rich-block="ink/table-row@1"] > [data-block] { flex:1; min-width:0; border:1px solid currentColor }
      [data-ink-rich-block="ink/table-cell@1"] { padding:.35rem }
      [data-ink-rich-block="ink/list@1"] { padding-inline-start:1.5rem }
      [data-ink-list-order] > [role="listitem"] { display:list-item }
      [data-ink-list-order="ordered"] > [role="listitem"] { list-style-type:decimal }
      [data-ink-list-order="unordered"] > [role="listitem"] { list-style-type:disc }
    `,
  });
  views.register(inkBlocks.video, port => port.presentBlockProperties?.({ content: port.host, semantics: port.host }));
  views.register(inkBlocks.resource, port => port.presentBlockProperties?.({ content: port.host, semantics: port.host }));
  views.registerBlockEffect(registry, inkProperties.video, ({ content }, { value }) => mountVideo(content, value));
  views.registerBlockEffect(registry, inkProperties.playerReference, ({ content }, { value }) =>
    mountPlayerDescription(content, lease, value));
  views.registerDrawingStylesheet({
    id: 'ink/range-background@1', scope: 'drawing',
    rules: `[data-renderer="${inkMarks.background}"] path {
      fill:attr(stroke type(<color>), transparent); stroke-width:0; opacity:.35
    }`,
  });
  views.registerStandoffRenderer(inkMarks.background, {
    placement: 'none',
    render(slice, drawing) {
      const colour = inkPaintColour(slice.header.value);
      if (!colour) return;
      for (const { key, x, y, width, height } of slice.fragments)
        drawing.path(key, `M ${x} ${y} h ${width} v ${height} h ${-width} Z`, colour);
    },
  });
  views.registerStandoffRenderer(inkMarks.url, {
    render(slice, drawing) {
      for (const box of slice.fragments) drawing.path(box.key, `M ${box.x} ${box.laneY} h ${box.width}`, '#4268a6');
    },
  });
  views.registerStandoffRenderer(inkMarks.note, {
    placement: 'none',
    render(slice, drawing) {
      for (const box of slice.fragments) drawing.label(box.key, { x: box.x, y: box.y + 4 }, '†');
    },
  });
  views.registerStandoffRenderer(inkMarks.retainedPoint, {
    placement: 'none',
    render(slice, drawing) {
      for (const box of slice.fragments) drawing.label(box.key, { x: box.x, y: box.y + 4 }, '◇');
    },
  });
}

/** Mount the four Page roles independently. Empty edges have no visible label. */
export function mountInkNoteEdges(port: ViewPort) {
  for (const [index, role] of inkNoteEdges.entries()) {
    const edge = appendElement('section', port.host);
    edge.dataset.inkNoteEdge = role;
    appendElement('h3', edge, Object.values(inkNoteRoles)[index]);
    port.children(role, appendElement('div', edge));
    const update = () => { edge.hidden = port.targets(role).length === 0; };
    port.onStructure(update);
    update();
  }
}
