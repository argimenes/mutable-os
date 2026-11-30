import { createEffect, createSignal, For, onCleanup, Show } from 'solid-js';
import type { ReactiveEditor } from '../reactive-editor/editor';
import type { BlockNode } from '../block-tree/types';
import { documentOf } from '../features/ghosts/commands';
import { ghostSession, rememberGhostCaret } from '../features/ghosts/presentation';
import { pageForNode } from '../runtime/minimap';
import { presentationEligible } from '../runtime/presentation-eligibility';
import { pageDrawer, type DrawerKind } from './page-drawer-state';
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
  const targets = () => {
    const scope = props.scopeKey && editor.node(props.scopeKey);
    const scopeRoot = scope && editor.mounts.get(scope.key)?.root;
    const viewport = props.viewport?.() ?? picker.closest('.reactive-document-occurrence')?.querySelector<HTMLElement>(':scope > .reactive-document-occurrence__content')
      ?? picker.closest('.reactive-window')?.querySelector<HTMLElement>('.reactive-window__content')
      ?? picker.closest('.workspace-demo')?.querySelector<HTMLElement>('.workspace-demo__document')
      ?? (scopeRoot instanceof HTMLElement ? scopeRoot : undefined);
    if (!viewport) return;
    const eligible = (node?: BlockNode) => !!node && presentationEligible(editor, node.key) &&
      !!editor.mounts.get(node.key)?.root && viewport.contains(editor.mounts.get(node.key)!.root);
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
    }
    const doc = page && documentOf(editor, page);
    if (doc && page) return { doc, page, viewport };
  };
  const select = (kind: DrawerKind) => {
    const destination = targets();
    if (!destination) {
      dismiss(); picker.value = ''; return;
    }
    const { doc, page, viewport } = destination;
    dismiss();
    const previous = pageDrawer(doc)[0]();
    previous?.close();
    if (editor.features.ghostBlocks) {
      rememberGhostCaret(editor, doc, props.preferred?.() ?? editor.focus.state.focusedKey);
      ghostSession(editor, doc).open[1](false);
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
  const refresh = () => setUnavailable(!targets());
  return <Show when={editor.features.ghostBlocks || editor.features.liminalSpaces}><label class="page-drawer-picker">Drawers
    <select ref={picker} aria-label="Drawers" title={unavailable() ? 'Select a page to open its drawers' : 'Drawers for the active page'} value={value()} onPointerDown={refresh} onFocus={refresh}
      onChange={e => { const kind = e.currentTarget.value as DrawerKind | ''; if (kind) select(kind); else close(); }}>
      <option value=""></option>
      <For each={choices}>{([kind, label]) => <option value={kind}
        disabled={unavailable() || (kind === 'ghosts' ? !editor.features.ghostBlocks : !editor.features.liminalSpaces)}>{label}</option>}</For>
    </select>
  </label></Show>;
}
