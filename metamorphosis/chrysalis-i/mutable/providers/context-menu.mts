/** Mount one caller-owned Context Menu presenter. It renders eligible Controls
 * and routes temporary input. Existing Applications and writers admit operations.
 * Glossary. [Occurrence](../../../ontology/glossary.md#term-occurrence) — one independently mounted surface.
 * [Viewport](../../../ontology/glossary.md#term-viewport) — origin for CSS-pixel placement during an open menu.
 */
import { inputGateway, type captureInvocation } from '@metamorphosis/chrysalis-i1/application';
import { createControlIcon } from '../icons.mjs';

/** Display metadata for one contribution. Its optional signal belongs to that
 * provider generation, while the panel owns its own preparation lifetime. */
interface ControlLabel {
  readonly id: string;
  readonly label: string;
  readonly glyph?: string;
  readonly shortcut?: string;
  readonly unavailable?: string;
  readonly lifetime?: AbortSignal;
}
export type ContextControl = ControlLabel & (
  | { readonly kind: 'action'; /** SVG or text label remains accessible when compact. */ readonly iconOnly?: boolean;
      /** Toggle or mutually exclusive state is supplied by the domain owner. */ readonly state?: { readonly kind: 'toggle' | 'choice'; readonly checked: boolean };
      run(scope: AbortSignal): unknown }
  | { readonly kind: 'children'; items(): readonly ContextControl[] }
  | { readonly kind: 'instrument'; /** Prepare a source-bound child without displacing the menu on refusal. */
      open(host: ContextInstrumentHost): void }
  | { readonly kind: 'panel'; /** Mount native draft controls; return the explicit submit action. */
      prepare(host: HTMLFormElement, scope: AbortSignal): { apply(): unknown; label: string;
        /** Optional draft-owned availability and return to this live parent. */
        bindActions?(apply: HTMLButtonElement, cancel: HTMLButtonElement): void;
        /** Reapply draft availability after the host releases its submit lock. */
        afterRefusal?(): void } }
  | { readonly kind: 'group' | 'segment'; readonly direction?: 'row' | 'column'; readonly items: readonly ContextControl[] }
  | { readonly kind: 'info' | 'separator' }
);
type ContextAction = Extract<ContextControl, { kind: 'action' }>;
type ContextGroup = Extract<ContextControl, { kind: 'group' | 'segment' }>;

/** The presentation owns this scope and the result handling for one mounted action. */
interface ContextActionPresentation {
  /** Ends the button's listeners and prevents delivery after the host retires. */
  readonly signal: AbortSignal;
  /** Menu roles belong only to the popup. Inline hosts use native buttons. */
  readonly menu?: boolean;
  /** Allow a menu to retire a deeper child before an action on the parent. */
  beforeRun?(): void;
  /** Report completion to this presentation, which may dismiss itself. */
  complete(): void;
  /** Show the refusal in this presentation while it is still live. */
  refuse(error: unknown): void;
}

/** Borrow the active menu as the owner of a contextual child. The child may
 * publish only while the originating menu and preparation live. */
export interface ContextInstrumentHost {
  readonly signal: AbortSignal;
  readonly document: Document;
  /** Publish an eligible child and its scoped key route in one turn. */
  present(node: HTMLElement, route: (event: KeyboardEvent) => boolean, focus: () => void): void;
  /** Keep the originating menu usable when a child never obtained valid placement. */
  refuse(reason: string): void;
  /** Retire the entire contextual interaction, optionally returning eligible native focus. */
  close(restoreFocus: boolean): void;
}

export interface ContextMenuRequest {
  /** Menu anchor in viewport CSS pixels, for the captured gesture. */
  readonly point: { readonly x: number; readonly y: number };
  /** Explicit controls preserve caller order. Absent discovery means zero catalogue queries. */
  readonly items?: readonly ContextControl[];
  /** A caller may directly invoke one explicit instrument with this same source-bound presenter. */
  readonly initialInstrument?: string;
  discover?(): readonly ContextControl[];
  restoreFocus(): void;
  reportFailure(reason: unknown): void;
}

/** Recognise a physical keyboard menu gesture eligible for caller checks. */
export function isContextMenuKey(event: KeyboardEvent) {
  return (event.key === 'ContextMenu' || (event.key === 'F10' && event.shiftKey)) &&
    !event.defaultPrevented && !event.isComposing && event.keyCode !== 229 && !event.repeat &&
    !event.altKey && !event.ctrlKey && !event.metaKey;
}

/** Anchor at a pointer or at the eligible focused element for a keyboard invocation. */
export function contextMenuPoint(event: MouseEvent | KeyboardEvent | undefined, element: HTMLElement) {
  if (event && 'clientX' in event) return { x: event.clientX, y: event.clientY };
  const bounds = element.getBoundingClientRect();
  return { x: bounds.left, y: bounds.bottom };
}

/** Discover once for the captured target, binding each action and choice to the
 * exact executable generation. A later provider cannot inherit these closures. */
export function discoverContextControls(invocation: ReturnType<typeof captureInvocation>): ContextControl[] {
  return invocation.discover({ modality: 'context-menu', bindRegistration: true }).flatMap<ContextControl>(command => {
    const { key, title, choices, args, registration } = command;
    if (!registration || command.status === 'forbidden' || registration.aborted) return [];
    const action = (id: string, label: string, values: object): ContextControl => ({
      id, label, kind: 'action', lifetime: registration,
      unavailable: command.status === 'available' ? undefined : command.status,
      run(scope) { return invocation.invoke(key, values, undefined, AbortSignal.any([registration, scope])); },
    });
    if (choices) return choices.map(choice => action(JSON.stringify([key, canonicalArguments(choice.args)]), choice.label, choice.args));
    if (typeof args !== 'object' || args.type !== 'object' || (Array.isArray(args.required) && args.required.length)) return [];
    return [action(key, title, {})];
  });
}

/** Canonicalise detached JSON choices before comparing their control identities. */
function canonicalArguments(value: unknown): unknown {
  if (Array.isArray(value)) return value.map(canonicalArguments);
  if (value && typeof value === 'object') return Object.fromEntries(Object.entries(value).sort(([a], [b]) => a.localeCompare(b))
    .map(([key, child]) => [key, canonicalArguments(child)]));
  return value;
}

/** Paint a reusable Control for the owning contextual or embedded presenter. */
export function paintContextControl(button: HTMLButtonElement, item: ControlLabel, compact = false) {
  button.type = 'button';
  button.title = item.unavailable ?? item.label;
  button.setAttribute('aria-label', item.label);
  if (item.glyph) button.append(createControlIcon(item.glyph));
  if (!compact) button.append(item.label);
  if (item.shortcut) {
    const shortcut = button.ownerDocument.createElement('kbd');
    shortcut.textContent = item.shortcut;
    button.append(shortcut);
  }
}

/** Create a labelled group whose host will mount its children. The group ID
 * travels with the definition while the returned element belongs to this mount. */
export function createContextControlGroup(document: Document, item: ContextGroup) {
  const group = document.createElement('div');
  group.className = `context-menu-${item.kind}`;
  group.dataset.contextControl = item.id;
  group.dataset.direction = item.direction ?? 'column';
  group.setAttribute('role', 'group');
  if (item.label) {
    group.setAttribute('aria-label', item.label);
    const caption = document.createElement('small');
    caption.textContent = item.label;
    group.append(caption);
  }
  return group;
}

/** Present an already bound action as a button for this host.
 * Paint the supplied state, then on activation combine the host and provider
 * lifetimes and run the bound operation. Deliver the result only to a live host.
 * For example, an inline Palette can apply a captured alignment without taking
 * over menu navigation, and a withdrawn registration disables either button. */
/* <site id="context-menu.mount-bound-action" contributes="assertion:InstrumentPresentationIndependence assertion:ContextMenuScopedLifetime"/> */
export function mountContextAction(host: Element, item: ContextAction, presentation: ContextActionPresentation) {
  const button = host.ownerDocument.createElement('button');
  const { signal, menu } = presentation;
  paintContextControl(button, item, item.iconOnly);
  button.dataset.contextControl = item.id;
  button.disabled = !!item.unavailable || !!item.lifetime?.aborted;
  if (item.unavailable) button.setAttribute('aria-description', item.unavailable);
  if (menu) {
    const role = item.state?.kind === 'toggle' ? 'menuitemcheckbox' : item.state ? 'menuitemradio' : 'menuitem';
    button.setAttribute('role', role);
  }
  if (item.state) button.setAttribute(menu ? 'aria-checked' : 'aria-pressed', String(item.state.checked));
  item.lifetime?.addEventListener('abort', () => { button.disabled = true; }, { once: true, signal });
  const refuse = (error: unknown) => {
    if (!signal.aborted) presentation.refuse(error);
  };
  button.addEventListener('click', () => {
    if (signal.aborted || item.lifetime?.aborted || button.disabled) return;
    try {
      presentation.beforeRun?.();
      const scope = item.lifetime ? AbortSignal.any([signal, item.lifetime]) : signal;
      scope.throwIfAborted();
      void Promise.resolve(item.run(scope)).then(() => {
        if (!signal.aborted) presentation.complete();
      }, refuse);
    } catch (error) { refuse(error); }
  }, { signal });
  host.append(button);
  return button;
}

/** Compose one surface in authorial order. Grouping keeps layout but does not
 * hide duplicate control IDs in the same surface. Children define their own
 * composition when the user opens them. */
export function composeContextControls(explicit: readonly ContextControl[], discovered: readonly ContextControl[]) {
  const seen = new Set<string>();
  function retain(items: readonly ContextControl[]): ContextControl[] {
    const result: ContextControl[] = [];
    for (const item of items) {
      if (seen.has(item.id) || item.lifetime?.aborted) continue;
      seen.add(item.id);
      if (item.kind === 'group' || item.kind === 'segment') {
        const children = retain(item.items);
        if (children.length) result.push({ ...item, items: children });
      } else result.push(item);
    }
    return result;
  }
  return retain([...explicit, ...discovered]);
}

/** Compose one independently retireable Instrument per calling Application. A
 * later gesture replaces only this presenter's active surface. */
/* <site id="context-menu.mount-caller-instrument" contributes="assertion:ContextMenuComposition assertion:InstrumentPresentationIndependence assertion:ContextMenuScopedLifetime"/> */
export function createContextMenu(document: Document, owner: AbortSignal, visibility?: (shown: boolean) => void) {
  type Input = { gesture: string; event: KeyboardEvent };
  const gateway = inputGateway<Input, symbol>();
  const inputScope = Symbol('context menu');
  const releaseMode = gateway.register<(packet: Input) => 'native' | 'consume'>('context menu surface', (packet, route) => route(packet));
  let retire: (() => void) | undefined;
  /** The current root's optional child expiry, used by Flint's tab and Drawer commands. */
  let retireInstrument: (() => void) | undefined;
  owner.addEventListener('abort', releaseMode, { once: true });

  /** Capture explicit and discovered controls by qualified ID, then mount the
   * popup for this invocation. A retired or empty request leaves native input. */
  function showContextMenu(request: ContextMenuRequest, source: AbortSignal) {
    if (source.aborted || owner.aborted) return false;
    const composed = composeContextControls(request.items ?? [], request.discover?.() ?? []);
    if (!composed.length || source.aborted || owner.aborted) return false;
    retire?.();
    const active = new AbortController();
    const signal = AbortSignal.any([active.signal, owner, source]);
    const root = document.createElement('div');
    root.className = 'context-menu-root';
    root.popover = 'manual';
    const layers: Surface[] = [];
    visibility?.(true);
    retire = () => closeMenu(false);

    /** One open frame and its viewport surface. Child release resumes its parent. */
    interface Surface {
      readonly node: HTMLElement;
      readonly events: AbortController;
      /** This frame's scope, including owner, menu and its source. */
      readonly lifetime: AbortSignal;
      readonly opener?: HTMLButtonElement;
      readonly close: (reason?: string) => void;
    }
    function closeMenu(restore: boolean) {
      if (active.signal.aborted) return;
      const held = root.contains(document.activeElement);
      layers[0]?.close('menu retired');
      root.remove();
      active.abort();
      visibility?.(false);
      retire = undefined;
      retireInstrument = undefined;
      if (restore && held && !source.aborted && !owner.aborted) request.restoreFocus();
    }
    /** Reveal a retained refusal without editing or changing the target. */
    function publishFailure(surface: HTMLElement, error: unknown) {
      if (signal.aborted) return;
      request.reportFailure(error);
      const status = surface.querySelector<HTMLElement>('.context-menu-error');
      if (status) status.textContent = error instanceof Error ? error.message : String(error);
    }

    /** Place a surface using one geometry read per open layer. Cascade when there
     * is usable space, otherwise keep the child inside the root's visible lane. */
    function placeSurface(surface: Surface) {
      const viewport = document.documentElement;
      const { clientWidth: width, clientHeight: height } = viewport;
      const bounds = surface.node.getBoundingClientRect();
      const anchor = surface.opener?.getBoundingClientRect();
      const parent = layers.at(-2);
      const compact = !!anchor && (width < 640 || (anchor.right + bounds.width > width - 8 && anchor.left < bounds.width + 8));
      if (compact && parent) parent.node.hidden = true;
      const right = anchor && anchor.right + bounds.width <= width - 8;
      const x = !anchor || compact ? request.point.x : right ? anchor.right + 3 : anchor.left - bounds.width - 3;
      const y = !anchor || compact ? request.point.y : anchor.top;
      surface.node.style.left = `${Math.max(6, Math.min(x, width - bounds.width - 6))}px`;
      surface.node.style.top = `${Math.max(6, Math.min(y, height - bounds.height - 6))}px`;
    }

    /** Return the visible menu buttons in the opened frame only. The form route
     * stays native and never consumes its text/navigation keys. */
    function routeSurface(surface: Surface, packet: Input) {
      const { event, gesture } = packet;
      if (event.isComposing || event.keyCode === 229 || event.defaultPrevented) return 'native';
      if (gesture === 'Escape' || (gesture === 'ArrowLeft' && surface.opener && !surface.node.querySelector('form'))) {
        if (surface.opener) surface.close('return');
        else closeMenu(true);
        return 'consume';
      }
      if (surface.node.querySelector('form')) return 'native';
      if (gesture === 'Tab') { closeMenu(true); return 'native'; }
      if (gesture === 'ArrowRight') {
        const focused = document.activeElement as HTMLButtonElement | null;
        if (focused?.hasAttribute('aria-haspopup')) focused.click();
        return 'consume';
      }
      const buttons = Array.from(surface.node.querySelectorAll<HTMLButtonElement>('button:not(:disabled)'));
      if (!buttons.length) return 'native';
      const current = buttons.indexOf(document.activeElement as HTMLButtonElement);
      const next = gesture === 'Home' ? 0 : gesture === 'End' ? buttons.length - 1 :
        gesture === 'ArrowDown' ? (current + 1) % buttons.length :
        gesture === 'ArrowUp' ? (current <= 0 ? buttons.length - 1 : current - 1) : -1;
      if (next === -1) return 'native';
      buttons[next].focus();
      return 'consume';
    }

    /** Lend the current menu frame to one optional contextual child. Failure
     * before publication preserves the ordinary menu, including its Palette. */
    function openContextInstrument(
      item: Extract<ContextControl, { kind: 'instrument' }>,
      parent: Surface,
      opener: HTMLButtonElement,
    ) {
      const events = new AbortController();
      const lifetime = AbortSignal.any([parent.lifetime, events.signal]);
      let presented = false;
      retireInstrument = () => presented ? closeMenu(false) : events.abort();
      lifetime.addEventListener('abort', () => {
        if (!presented) retireInstrument = undefined;
      }, { once: true });
      const host: ContextInstrumentHost = {
        signal: lifetime,
        document,
        close: closeMenu,
        refuse(reason) {
          if (lifetime.aborted || presented) return;
          publishFailure(parent.node, Error(reason));
          // A refusal fills the status row in the ordinary menu and can make
          // the menu taller. Fit its new bounds through the stock placement.
          placeSurface(parent);
          events.abort();
        },
        present(node, route, focus) {
          if (lifetime.aborted || presented) return;
          presented = true;
          const close = gateway.enter(inputScope, 'context menu surface',
            ({ event }: Input) => route(event) ? 'consume' : 'native', () => {
              events.abort();
              node.remove();
            });
          layers.push({ node, events, lifetime, opener, close });
          opener.setAttribute('aria-expanded', 'true');
          root.append(node);
          parent.node.hidden = true;
          focus();
        },
      };
      try {
        item.open(host);
      } catch (error) {
        events.abort();
        throw error;
      }
    }

    /** Append a leaf or a layout group. Provider withdrawal disables retained
     * controls and retires any child draft borrowing that generation. */
    function renderControl(host: Element, item: ContextControl, surface: Surface) {
      if (item.lifetime?.aborted) return;
      if (item.kind === 'group' || item.kind === 'segment') {
        const group = createContextControlGroup(document, item);
        for (const child of item.items) renderControl(group, child, surface);
        host.append(group);
        return;
      }
      if (item.kind === 'separator' || item.kind === 'info') {
        const node = document.createElement(item.kind === 'separator' ? 'hr' : 'small');
        node.textContent = item.label;
        host.append(node);
        return;
      }
      function closeChild() {
        retireInstrument?.();
        layers[layers.indexOf(surface) + 1]?.close('superseded');
      }
      if (item.kind === 'action') {
        mountContextAction(host, item, {
          menu: true, signal: surface.lifetime, beforeRun: closeChild,
          complete: () => closeMenu(true),
          refuse: error => publishFailure(surface.node, error),
        });
        return;
      }
      const button = document.createElement('button');
      paintContextControl(button, item);
      button.dataset.contextControl = item.id;
      button.disabled = !!item.unavailable;
      if (item.unavailable) button.setAttribute('aria-description', item.unavailable);
      button.setAttribute('role', 'menuitem');
      button.setAttribute('aria-haspopup', item.kind === 'children' || item.kind === 'instrument' ? 'menu' : 'dialog');
      button.setAttribute('aria-expanded', 'false');
      button.append(createControlIcon('chevron-right'));
      item.lifetime?.addEventListener('abort', () => {
        button.disabled = true;
        layers.find(layer => layer.opener === button)?.close('withdrawn');
      }, { once: true, signal: surface.events.signal });
      button.addEventListener('click', () => {
        if (signal.aborted || item.lifetime?.aborted) return;
        try {
          closeChild();
          if (item.kind === 'children') appendSurface(composeContextControls(item.items(), []), button, item.label);
          else if (item.kind === 'panel') appendSurface([], button, item.label, item);
          else if (item.kind === 'instrument') openContextInstrument(item, surface, button);
        } catch (error) { publishFailure(surface.node, error); }
      }, { signal: surface.events.signal });
      host.append(button);
    }

    /** Mount one menu or native draft surface in the existing mode stack. */
    function appendSurface(items: readonly ContextControl[], opener?: HTMLButtonElement, label = 'Context menu',
      draft?: Extract<ContextControl, { kind: 'panel' }>) {
      const node = document.createElement('section');
      node.className = 'context-menu';
      node.setAttribute('role', draft ? 'dialog' : 'menu');
      node.setAttribute('aria-label', label);
      const events = new AbortController();
      const lifetime = AbortSignal.any([signal, events.signal]);
      const close = gateway.enter(inputScope, 'context menu surface', (packet: Input) => routeSurface(surface, packet), reason => {
        const held = node.contains(document.activeElement);
        const index = layers.indexOf(surface);
        if (index !== -1) layers.splice(index, 1);
        events.abort();
        node.remove();
        opener?.setAttribute('aria-expanded', 'false');
        const front = layers.at(-1);
        if (front) front.node.hidden = false;
        if ((reason === 'return' || reason === 'withdrawn') && held && opener?.isConnected && !opener.disabled)
          opener.focus({ preventScroll: true });
        else if (reason === 'withdrawn' && held) front?.node.querySelector<HTMLElement>('button:not(:disabled)')?.focus();
      });
      const surface = { node, events, lifetime, opener, close } satisfies Surface;
      layers.push(surface);
      if (opener) opener.setAttribute('aria-expanded', 'true');
      if (!draft && opener) {
        const back = document.createElement('button');
        back.type = 'button'; back.textContent = 'Back'; back.setAttribute('role', 'menuitem');
        back.addEventListener('click', () => close('return'), { signal: events.signal });
        node.append(back);
      }
      try {
        if (draft) {
          const form = document.createElement('form');
          const scope = AbortSignal.any([signal, events.signal, ...(draft.lifetime ? [draft.lifetime] : [])]);
          const prepared = draft.prepare(form, scope);
          const title = document.createElement('strong'); title.textContent = label;
          form.prepend(title);
          const controls = document.createElement('div'); controls.className = 'context-menu-form-actions';
          const cancel = document.createElement('button'); cancel.type = 'button'; cancel.textContent = 'Cancel';
          cancel.addEventListener('click', () => close('return'), { signal: events.signal });
          const apply = document.createElement('button'); apply.type = 'submit'; apply.textContent = prepared.label;
          controls.append(cancel, apply);
          form.append(controls);
          prepared.bindActions?.(apply, cancel);
          form.addEventListener('submit', event => {
            event.preventDefault();
            if (apply.disabled || scope.aborted) return;
            apply.disabled = true;
            void Promise.resolve().then(() => { scope.throwIfAborted(); return prepared.apply(); })
              .then(() => closeMenu(true), error => {
                if (scope.aborted) return;
                apply.disabled = false;
                prepared.afterRefusal?.();
                publishFailure(node, error);
              });
          }, { signal: events.signal });
          node.append(form);
        } else for (const item of items) renderControl(node, item, surface);
        const status = document.createElement('p'); status.className = 'context-menu-error'; status.setAttribute('role', 'status');
        node.append(status);
        root.append(node);
        placeSurface(surface);
        (node.querySelector<HTMLElement>('input, select, textarea, button:not(:disabled)') ?? node).focus({ preventScroll: true });
      } catch (error) { close('failed'); throw error; }
    }
    signal.addEventListener('abort', () => closeMenu(false), { once: true });
    document.addEventListener('pointerdown', event => { if (!root.contains(event.target as Node)) closeMenu(false); }, { signal, capture: true });
    document.addEventListener('focusin', event => { if (!root.contains(event.target as Node)) closeMenu(false); }, { signal });
    document.defaultView?.addEventListener('resize', () => closeMenu(true), { signal });
    root.addEventListener('keydown', event => {
      if (gateway.route({ gesture: event.key, event }, inputScope) !== 'consume') return;
      event.preventDefault(); event.stopPropagation();
    }, { signal });
    document.body.append(root);
    try {
      root.showPopover();
      appendSurface(composed);
      if (request.initialInstrument) {
        const item = composed.find(control => control.id === request.initialInstrument);
        const parent = layers[0];
        const opener = Array.from(parent.node.querySelectorAll<HTMLButtonElement>('button[data-context-control]'))
          .find(button => button.dataset.contextControl === request.initialInstrument);
        if (item?.kind !== 'instrument' || !opener || opener.disabled)
          throw Error('The requested contextual Instrument is unavailable.');
        openContextInstrument(item, parent, opener);
      }
    }
    catch (error) { closeMenu(false); throw error; }
    return true;
  }
  return Object.assign(showContextMenu, { closeInstrument: () => retireInstrument?.() });
}
