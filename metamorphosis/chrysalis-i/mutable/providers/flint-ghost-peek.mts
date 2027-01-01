/** One optional retained Text projection per Flint pane. The native SVG owns
 * the point geometry. Only an open peek borrows that drawing and the owner
 * revision, and only a requested inventory enumerates retained children.
 *
 * Glossary
 * [Occurrence](../../../ontology/glossary.md#term-occurrence) is one mounted pane or Text.
 * [Gap](../../../ontology/glossary.md#term-text-gap) counts scalars from this Text's start.
 * [Viewport](../../../ontology/glossary.md#term-viewport) coordinates below are CSS pixels.
 */
import type { Resource } from '@metamorphosis/chrysalis-i1/application';
import type { MountedEdition } from '@metamorphosis/chrysalis-i1/edition';
import type { TextSurface } from '@metamorphosis/chrysalis-i1/html';
import { resolveOrigin } from '../../extensions/ink-ghost.mts';
import { inkBlocks, inkMarks } from '../../extensions/ink-repertoire.mts';
import { report } from '../ui.mjs';
import {
  contextMenuPoint,
  isContextMenuKey,
  type ContextControl,
  type createContextMenu,
} from './context-menu.mts';
import { retainedControls } from './flint-ghost.mts';

const glyph = 'svg.standoff-drawing g[data-renderer="' + inkMarks.retainedPoint + '"]';
interface Opener {
  /** The actual rendered label or secondary control, never a saved source address. */ anchor: Element;
  /** A mounted authoring surface, absent for inventory inspection. */ surface?: TextSurface;
  /** Scalar boundaries valid for this invocation revision only. */ selection?: {
    anchor: number;
    head: number;
  };
}

/** Follow one glyph and one strip. Scroll does not invalidate or remeasure
 * the source Text's character geometry. Native layout sizes the real runs.
 * Only the first placement reveals the strip, independently of interaction. */
function positionPeek(
  strip: HTMLElement,
  { anchor, surface }: Opener,
  signal: AbortSignal,
  dismiss: () => void,
) {
  const win = strip.ownerDocument.defaultView!;
  let frame = 0;
  function place(initial = false) {
    frame = 0;
    if (
      !anchor.isConnected ||
      !strip.isConnected ||
      !pane.hasAttribute('data-active-pane') ||
      anchor.closest('[hidden],[inert]')
    )
      return dismiss();
    const a = anchor.getBoundingClientRect(),
      box = strip.getBoundingClientRect();
    // Ink paints the diamond at the top of its line. Clear that line,
    // including descenders, using the current occurrence's actual typography.
    const line =
      anchor instanceof SVGElement && surface
        ? parseFloat(win.getComputedStyle(surface.element).lineHeight) || a.height
        : 0;
    const margin = 6,
      below = line ? a.top + a.height / 2 + line : a.bottom + 3;
    const x = Math.max(margin, Math.min(a.left, win.innerWidth - box.width - margin));
    const above = below + box.height > win.innerHeight - margin && a.top > box.height + margin + 3;
    const y = above
      ? a.top - box.height - 3
      : Math.max(margin, Math.min(below, win.innerHeight - box.height - margin));
    strip.style.left = x + 'px';
    strip.style.top = y + 'px';
    if (!initial || win.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    // Clip the paper around the actual anchor, leaving glyph proportions intact.
    const start = Math.max(0, Math.min(box.width - 5, a.left - x));
    const end = Math.max(0, box.width - start - 5);
    const inset = above ? [box.height - 4, end, 0, start] : [0, end, box.height - 4, start];
    const timing = { duration: 180, easing: 'ease-out' };
    strip.animate(
      [{ clipPath: 'inset(' + inset.join('px ') + 'px round 4px)' }, { clipPath: 'inset(0 round 4px)' }],
      timing,
    );
    for (const child of strip.children)
      child.animate([{ opacity: 0 }, { opacity: 0, offset: 0.7 }, { opacity: 1 }], timing);
  }
  function invalidate() {
    if (!frame && !signal.aborted) frame = win.requestAnimationFrame(() => place());
  }
  const size = new ResizeObserver(invalidate);
  size.observe(strip);
  size.observe(anchor);
  const paint = new MutationObserver(invalidate);
  if (anchor instanceof SVGElement) {
    paint.observe(anchor, { attributes: true, attributeFilter: ['x', 'y'] });
    paint.observe(anchor.parentElement!, { childList: true });
    paint.observe(anchor.ownerSVGElement!, { childList: true });
  }
  const pane = strip.closest('.folio')!;
  size.observe(pane);
  paint.observe(pane, { attributes: true, attributeFilter: ['data-active-pane'] });
  win.addEventListener('resize', invalidate, { signal });
  win.addEventListener('scroll', invalidate, { signal, capture: true });
  signal.addEventListener(
    'abort',
    () => {
      size.disconnect();
      paint.disconnect();
      win.cancelAnimationFrame(frame);
      for (const animation of strip.getAnimations({ subtree: true })) animation.cancel();
    },
    { once: true },
  );
  place(true);
}

/** Bind delegated marker gestures to this Edition. A split occurrence, an
 * Echo or a retired Segment cannot supply a substitute for the clicked point. */
export function bindGhostPeeks(
  l: Resource,
  pane: HTMLElement,
  edition: MountedEdition,
  active: () => boolean,
  show: ReturnType<typeof createContextMenu>,
) {
  const doc = pane.ownerDocument,
    life = new AbortController();
  const { signal } = life;
  pane.classList.add('ghost-peeks');
  let current: { anchor: Element; close: (restore?: boolean) => void } | undefined;
  const dismiss = () => current?.close();
  const live = () =>
    !signal.aborted && !l.closed && active() && pane.isConnected && !pane.closest('[hidden],[inert]');
  const stop = l.onClose(dispose);
  function dispose() {
    if (signal.aborted) return;
    life.abort();
    dismiss();
    stop();
    pane.classList.remove('ghost-peeks');
  }
  /** Return only to the original live control or to its unchanged Text selection. */
  function returnFocus({ anchor, surface, selection }: Opener) {
    if (!live()) return;
    if (
      surface &&
      selection &&
      !surface.composing() &&
      !surface.signal.aborted &&
      edition.surfaceFor(surface.editor.target.id) === surface &&
      surface.element.isConnected
    )
      surface.restore(selection.anchor, selection.head, true);
    else if (anchor instanceof HTMLElement && anchor.isConnected) anchor.focus({ preventScroll: true });
  }
  /** Mount the exact existing fragment. A revision withdraws the transient
   * projection without re-querying points or retaining a replay bookmark. */
  function openRetainedPassage(id: string, opener: Opener) {
    const { anchor, surface } = opener;
    if (!live() || !anchor.isConnected || surface?.signal.aborted) return;
    const fragment = resolveOrigin(l, id);
    if (!fragment || !edition.mountRetained) throw Error('Original no longer available');
    dismiss();
    const revision = l.revision;
    const session = new AbortController();
    const options = { signal: session.signal };
    const strip = doc.createElement('div');
    strip.className = 'flint-ghost-peek';
    strip.setAttribute('role', 'dialog');
    strip.setAttribute('aria-label', 'Retained passage');
    strip.dataset.ghostEntry = id;
    strip.popover = 'manual';
    const body = doc.createElement('div');
    body.dataset.block = id;
    const button = doc.createElement('button');
    button.type = 'button';
    button.textContent = '×';
    button.setAttribute('aria-label', 'Close retained passage');
    strip.append(body, button);
    pane.append(strip);
    let release: (() => void) | undefined;
    let menu: Element | null = null;
    const valid = () =>
      !session.signal.aborted && live() && revision === l.revision && anchor.isConnected;
    function close(restore = false) {
      if (session.signal.aborted) return;
      const resume = restore && valid();
      current = undefined;
      session.abort();
      release?.();
      strip.remove();
      if (resume) returnFocus(opener);
    }
    const withdraw = () => close();
    current = { anchor, close };
    try {
      strip.showPopover();
      release = edition.mountRetained(fragment, body);
      const passage = body.querySelector<HTMLElement>('.flow')!;
      session.signal.addEventListener('abort', l.subscribeOwner('revision', withdraw), { once: true });
      surface?.signal.addEventListener('abort', withdraw, options);
      button.addEventListener('click', () => close(true), options);
      const outside = (event: Event) => {
        const target = event.target as Node;
        if (
          strip.contains(target) ||
          menu?.contains(target) ||
          (anchor instanceof SVGElement && target === anchor)
        )
          return;
        close();
      };
      doc.addEventListener('pointerdown', outside, { ...options, capture: true });
      doc.addEventListener('focusin', outside, options);
      // The stock menu focuses its root synchronously. Only this particular
      // child may hold focus outside the strip without dismissing it.
      function contextual(event: MouseEvent | KeyboardEvent) {
        event.preventDefault();
        event.stopPropagation();
        if (!valid()) return withdraw();
        const items = retainedControls(l, fragment!, {
          check() {
            if (!valid()) throw Error('Reopen the retained passage.');
          },
          surface: (block) => (live() ? edition.surfaceFor(block) : undefined),
          fallback() {
            if (live())
              (anchor instanceof HTMLElement && !surface ? anchor : pane).focus({ preventScroll: true });
          },
        });
        doc.removeEventListener('focusin', outside);
        try {
          show(
            {
              point: contextMenuPoint(event, strip),
              items,
              restoreFocus: () => {
                if (valid()) passage.focus({ preventScroll: true });
              },
              reportFailure: report,
            },
            session.signal,
          );
          menu = doc.activeElement?.closest('.context-menu-root') ?? null;
        } finally {
          doc.addEventListener('focusin', outside, options);
        }
      }
      strip.addEventListener('contextmenu', contextual, options);
      strip.addEventListener(
        'keydown',
        (event) => {
          if (isContextMenuKey(event)) contextual(event);
          else if (event.key === 'Escape' && !event.isComposing) {
            event.preventDefault();
            event.stopPropagation();
            close(true);
          }
        },
        options,
      );
      positionPeek(strip, opener, session.signal, withdraw);
      passage.focus({ preventScroll: true });
    } catch (error) {
      close();
      throw error;
    }
  }

  /** Resolve the exact segment again even for a keyboard menu choice. Only
   * the originating Text occurrence's own drawing may anchor this inspection. */
  function inspect(
    id: string,
    surface: TextSurface,
    selection: { anchor: number; head: number },
    segment?: number,
  ) {
    if (segment === undefined)
      return openRetainedPassage(id, { anchor: surface.element, surface, selection });
    const hit = l.semantics.segment(segment);
    const marker = surface.element
      .closest('.passage')
      ?.querySelector(glyph + '[data-segment="' + segment + '"] > text');
    if (
      !marker ||
      !hit ||
      hit.header.type !== inkMarks.retainedPoint ||
      hit.header.value !== id ||
      hit.header.owner.kind !== 'block' ||
      hit.header.owner.block !== hit.segment.block ||
      hit.segment.anchor.kind !== 'point' ||
      hit.segment.anchor.at !== selection.head ||
      hit.segment.block !== surface.editor.target.id ||
      edition.surfaceFor(hit.segment.block) !== surface ||
      marker.parentElement?.dataset.property !== String(hit.header.id)
    )
      throw Error('Reopen the current marker.');
    openRetainedPassage(id, { anchor: marker, surface, selection });
  }
  /** Use the stock menu for exact choices, including coincident points. Limit
   * previews to the first 48 scalars, as in the receiving-caret chooser. */
  function choose(opener: Opener, choices: { id: string; segment?: number }[]) {
    const revision = l.revision;
    const bounds = opener.anchor.getBoundingClientRect();
    const items: ContextControl[] = choices.map(({ id, segment }) => {
      const fragment = resolveOrigin(l, id);
      if (!fragment) return { kind: 'info', id, label: 'Original no longer available · ' + id };
      const editor = l.editor(fragment);
      return {
        kind: 'action',
        id,
        label: editor.readRange(0, Math.min(48, editor.length)) + ' · ' + id,
        run(scope) {
          scope.throwIfAborted();
          if (!live() || revision !== l.revision) throw Error('Reopen the retained passages.');
          if (opener.surface && opener.selection) inspect(id, opener.surface, opener.selection, segment);
          else openRetainedPassage(id, opener);
        },
      };
    });
    if (!items.length) throw Error('No retained passages in this Document.');
    show(
      {
        point: { x: bounds.left, y: bounds.bottom },
        items,
        restoreFocus: () => {
          if (live() && revision === l.revision) returnFocus(opener);
        },
        reportFailure: report,
      },
      opener.surface ? AbortSignal.any([signal, opener.surface.signal]) : signal,
    );
  }
  /** List current typed children on request, independently of write eligibility. */
  function inventory(anchor: HTMLElement) {
    const choices = [];
    for (const group of l.targets(l.root, 'content')) {
      if (l.type(group) !== inkBlocks.retainedFragments) continue;
      for (const f of l.targets(group, 'content'))
        if (l.type(f) === inkBlocks.retainedText) choices.push({ id: f.id });
    }
    choose({ anchor }, choices);
  }
  const label = (event: MouseEvent) =>
    event.target instanceof SVGElement && event.target.matches(glyph + ' > text')
      ? event.target
      : undefined;
  pane.addEventListener(
    'pointerdown',
    (event) => {
      if (event.button === 0 && label(event)) event.preventDefault();
    },
    { signal },
  );
  pane.addEventListener(
    'click',
    (event) => {
      const anchor = label(event);
      if (!anchor || !live()) return;
      if (current?.anchor === anchor) return current.close(true);
      try {
        const segment = Number(anchor.parentElement?.dataset.segment);
        const hit = l.semantics.segment(segment);
        if (
          !hit ||
          hit.segment.anchor.kind !== 'point' ||
          hit.header.type !== inkMarks.retainedPoint ||
          typeof hit.header.value !== 'string' ||
          String(hit.header.id) !== anchor.parentElement?.dataset.property
        )
          return;
        const surface = edition.surfaceFor(hit.segment.block);
        if (!surface || surface.composing() || !surface.element.closest('.passage')?.contains(anchor))
          return;
        const gap = hit.segment.anchor.at,
          selection = { anchor: gap, head: gap };
        const choices = l.semantics
          .query(hit.segment.block, { kind: 'boundary', at: gap })
          .flatMap(({ header, segment }) =>
            header.type === inkMarks.retainedPoint &&
            typeof header.value === 'string' &&
            segment.anchor.kind === 'point' &&
            segment.anchor.at === gap
              ? [{ id: header.value, segment: segment.id }]
              : [],
          );
        if (choices.length > 1) choose({ anchor, surface, selection }, choices);
        else inspect(hit.header.value, surface, selection, segment);
      } catch (error) {
        report(error);
      }
    },
    { signal },
  );
  return { inspect, inventory, dismiss, dispose };
}
