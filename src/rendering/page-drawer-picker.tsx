import { DrawerIcon } from '../features/semantic-drawers/icon';
import { createEffect, createSignal, For, onCleanup, onMount, Show } from 'solid-js';
import type { ReactiveEditor } from '../reactive-editor/editor';
import type { BlockNode } from '../block-tree/types';
import { documentOf } from '../features/ghosts/commands';
import { ghostSession, rememberGhostCaret } from '../features/ghosts/presentation';
import { pageForNode } from '../runtime/minimap';
import { presentationEligible } from '../runtime/presentation-eligibility';
import { pageDrawer, registerDrawerOpener, type DrawerKind } from './page-drawer-state';
import './page-drawer.css';

const choices = [
  ['ghosts', 'Ghosts'], ['south', 'Footnotes'], ['north', 'Header'], ['west', 'Left'], ['east', 'Right'],
] as const;
const pageSelector = '[data-block-type="page-block"], [data-block-type="fixed-size-page-block"]';

// The layer is a sibling of the scrollport. Its paint containment gives fixed
// panels a document-local containing block, including in transformed windows.
function overlayLayer(content: HTMLElement, toolbar: HTMLElement | null) {
  let viewport = content;
  if (content.classList.contains('reactive-document-occurrence__content')) {
    for (let el: HTMLElement | null = content; el && el !== document.body; el = el.parentElement) {
      if (/auto|scroll/.test(getComputedStyle(el).overflowY)) { viewport = el; break; }
    }
  }
  const parent = viewport.parentElement!;
  const layer = document.createElement('div');
  layer.className = 'page-drawer-layer';
  parent.append(layer);
  const place = () => {
    const container = layer.offsetParent as HTMLElement | null;
    const box = viewport.getBoundingClientRect(), base = container?.getBoundingClientRect();
    const scaleX = base && container?.offsetWidth ? base.width / container.offsetWidth || 1 : 1;
    const scaleY = base && container?.offsetHeight ? base.height / container.offsetHeight || 1 : 1;
    const top = toolbar && viewport.contains(toolbar) ? Math.max(box.top, toolbar.getBoundingClientRect().bottom) : box.top;
    Object.assign(layer.style, {
      left: ((box.left - (base?.left ?? 0)) / scaleX + (container?.scrollLeft ?? 0) - (container?.clientLeft ?? 0)) + 'px',
      top: ((top - (base?.top ?? 0)) / scaleY + (container?.scrollTop ?? 0) - (container?.clientTop ?? 0)) + 'px',
      width: box.width / scaleX + 'px', height: Math.max(0, box.bottom - top) / scaleY + 'px',
    });
  };
  place();
  const resize = typeof ResizeObserver === 'undefined' ? undefined : new ResizeObserver(place);
  resize?.observe(viewport); resize?.observe(parent);
  if (toolbar) resize?.observe(toolbar);
  return { layer, release: () => { resize?.disconnect(); layer.remove(); } };
}

export function PageDrawerPicker(props: { editor: ReactiveEditor; scopeKey?: string; preferred?: () => string | undefined; viewport?: () => HTMLElement | undefined }) {
  const { editor } = props;
  const [open, setOpen] = createSignal<{ doc: BlockNode; page: BlockNode; scope?: string }>();
  const [value, setValue] = createSignal<DrawerKind | ''>('');
  const [unavailable, setUnavailable] = createSignal(false);
  let picker!: HTMLSelectElement;
  let surface: ReturnType<typeof overlayLayer> | undefined, timer: ReturnType<typeof setTimeout> | undefined;
  function dismiss() {
    clearTimeout(timer);
    const current = open();
    if (current && pageDrawer(current.doc)[0]()?.layer === surface?.layer) pageDrawer(current.doc)[1](undefined);
    surface?.release(); surface = undefined;
    setOpen(undefined); setValue('');
  }
  function close() {
    if (!surface) return;
    setValue(''); surface.layer.inert = true;
    surface.layer.classList.add('page-drawer-closing');
    picker.focus({preventScroll:true});
    if (window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) dismiss();
    else { clearTimeout(timer); timer = setTimeout(dismiss, 150); }
  }
  onCleanup(dismiss);
  const targets = (requested?: BlockNode) => {
    const scope = props.scopeKey && editor.node(props.scopeKey);
    const scopeRoot = scope && editor.mounts.get(scope.key)?.root;
    const viewport = props.viewport?.() ?? picker.closest('.reactive-document-occurrence')?.querySelector<HTMLElement>(':scope > .reactive-document-occurrence__content')
      ?? picker.closest('.reactive-window')?.querySelector<HTMLElement>('.reactive-window__content')
      ?? picker.closest('.workspace-demo')?.querySelector<HTMLElement>('.workspace-demo__document')
      ?? (scopeRoot instanceof HTMLElement ? scopeRoot : undefined);
    if (!viewport) return;
    const eligible = (node?: BlockNode) => !!node && presentationEligible(editor, node.key) &&
      !!editor.mounts.get(node.key)?.root && viewport.contains(editor.mounts.get(node.key)!.root);
    if (requested) {
      const doc = documentOf(editor, requested);
      if (doc && eligible(requested)) return { doc, page: requested, viewport };
      return;
    }
    let page: BlockNode | undefined;
    for (const key of [editor.focus.state.focusedKey, props.preferred?.(), open()?.page.key, editor.focus.state.lastFocusedKey]) {
      const pageKey = key && pageForNode(editor, key);
      const candidate = pageKey ? editor.node(pageKey) : undefined;
      if (eligible(candidate)) { page = candidate; break; }
    }
    if (!page) {
      // Only inspected on picker interaction. A tab can change without moving the caret.
      const visible = [...viewport.querySelectorAll<HTMLElement>(pageSelector)].filter(el => !el.closest('[hidden],[inert]'));
      const box = viewport.getBoundingClientRect();
      const first = visible.find(el => {
        const r = el.getBoundingClientRect();
        return r.bottom > box.top && r.top < box.bottom;
      }) ?? visible[0];
      if (first?.dataset.runtimeKey) page = editor.node(first.dataset.runtimeKey);
      else {
        const focused = editor.node(editor.focus.state.focusedKey ?? '');
        const doc = focused && documentOf(editor, focused);
        const root = viewport.matches('[data-block-type="document-block"]') ? viewport
          : viewport.querySelector<HTMLElement>('[data-block-type="document-block"]');
        page = eligible(doc) ? doc : root?.dataset.runtimeKey ? editor.node(root.dataset.runtimeKey) : undefined;
      }
    }
    const doc = page && documentOf(editor, page);
    if (doc && page) return { doc, page, viewport };
  };
  const select = (kind: DrawerKind, destination = targets()) => {
    if (!destination || (destination.page === destination.doc && kind !== 'ghosts')) {
      dismiss(); picker.value = ''; return;
    }
    const { doc, page, viewport } = destination;
    const current = pageDrawer(doc)[0]();
    if (current && current.layer === surface?.layer && current.page === page && !current.layer.inert) {
      if (current.kind !== kind) current.select(kind);
      return;
    }
    dismiss();
    const previous = pageDrawer(doc)[0]();
    previous?.close();
    if (editor.features.ghostBlocks) {
      rememberGhostCaret(editor, doc, props.preferred?.() ?? editor.focus.state.focusedKey);
      ghostSession(editor, doc).standalone[1](undefined);
    }
    surface = overlayLayer(viewport, picker.closest('nav'));
    const change = (next: DrawerKind) => {
      if (!surface) return;
      setValue(next); surface.layer.dataset.edge = next === 'ghosts' ? 'south' : next;
      pageDrawer(doc)[1]({ page, kind: next, layer: surface.layer, close, select: change });
    };
    setOpen({doc, page, scope:props.scopeKey}); change(kind);
  };
  createEffect(() => {
    const current = open();
    if (!current) return;
    const focused = editor.focus.state.focusedKey;
    const focusedPage = focused && pageForNode(editor, focused);
    if (props.scopeKey !== current.scope || !editor.node(current.page.key) || !presentationEligible(editor, current.page.key) ||
      (focusedPage && focusedPage !== current.page.key && presentationEligible(editor, focusedPage) && documentOf(editor, editor.node(focusedPage)!)?.key === current.doc.key))
      dismiss();
  });
  onMount(() => onCleanup(registerDrawerOpener(editor, (owner, kind) => {
    if (!picker?.isConnected || picker.checkVisibility?.() === false) return false;
    const destination = targets(owner);
    if (!destination) return false;
    select(kind, destination);
    return true;
  })));
  const [pageless, setPageless] = createSignal(false);
  const refresh = (event: PointerEvent | FocusEvent) => {
    const destination = targets();
    if (destination && editor.features.ghostBlocks && event.type === 'pointerdown') {
      rememberGhostCaret(editor, destination.doc, editor.focus.state.focusedKey);
    }
    setUnavailable(!destination);
    setPageless(!!destination && destination.page === destination.doc);
  };
  return <Show when={editor.features.ghostBlocks || editor.features.liminalSpaces}><label class="page-drawer-picker"><Show when={editor.features.semanticDrawers}><DrawerIcon/></Show>Drawers
    <select ref={picker} aria-label="Drawers" title={unavailable() ? 'Select a page to open its drawers' : 'Drawers for the active page'} value={value()} onPointerDown={refresh} onFocus={refresh}
      onChange={e => { const kind = e.currentTarget.value as DrawerKind | ''; if (kind) select(kind); else close(); }}>
      <option value=""></option>
      <For each={choices}>{([kind, label]) => <option value={kind}
        disabled={unavailable() || (kind === 'ghosts' ? !editor.features.ghostBlocks : !editor.features.liminalSpaces || pageless())}>{label}</option>}</For>
    </select>
  </label></Show>;
}
