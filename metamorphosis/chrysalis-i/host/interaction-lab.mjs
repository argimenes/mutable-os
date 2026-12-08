import { installMockLookups } from './mock-lookups.mjs';
import {
  inputGateway,
  lookupRegistry,
  captureInvocation,
} from '@metamorphosis/chrysalis-i1/application';
import { createSignal } from 'solid-js';
import { render } from 'solid-js/web';
import html from 'solid-js/html';

function gesture(e) {
  if (e.type !== 'keydown') return e.type;
  return (
    (e.metaKey || e.ctrlKey ? 'Mod+' : '') +
    (e.altKey ? 'Alt+' : '') +
    (e.shiftKey ? 'Shift+' : '') +
    (e.key.length === 1 ? e.key.toLowerCase() : e.key)
  );
}
function matches(editor, expression) {
  if (!expression) return [];
  const text = editor.readRange(0, editor.length);
  const ranges = [];
  for (let at = 0; (at = text.indexOf(expression, at)) >= 0; at += expression.length)
    ranges.push({ start: editor.scalarAt(at), end: editor.scalarAt(at + expression.length) });
  return ranges;
}
export function interactionLab(notice) {
  const gateway = inputGateway(),
    providers = lookupRegistry();
  installMockLookups(providers);
  const roots = new WeakMap(),
    surfaces = new WeakMap(),
    panels = new WeakMap(),
    blocks = new WeakMap();
  const lifetime = new AbortController();
  const popups = new Set();
  const pointerSelections = new WeakMap();
  function surface(s) {
    const mount = roots.get(s.occurrence);
    const source = { s, mount, ref: s.editor.target };
    surfaces.set(s.element, source);
    mount.fields.set(s.editor.target.id, source);
    s.signal.addEventListener(
      'abort',
      () => {
        surfaces.delete(s.element);
        if (mount.fields.get(s.editor.target.id) === source)
          mount.fields.delete(s.editor.target.id);
      },
      { once: true },
    );
  }
  function block(element, occurrence, ref) {
    const life = new AbortController();
    blocks.set(element, {
      ref,
      mount: roots.get(occurrence),
      s: {
        element,
        occurrence,
        signal: life.signal,
        selection: () => undefined,
        hit: () => undefined,
      },
    });
    return () => {
      blocks.delete(element);
      life.abort();
    };
  }
  function mount(views, lease, ref, element) {
    roots.set(element, { lease, token: {}, fields: new Map() });
    return views.mount(lease, ref, element);
  }
  function snapshot(source, e) {
    const { s, mount } = source;
    const bookmark = e?.type === 'contextmenu' && pointerSelections.get(source);
    pointerSelections.delete(source);
    const held =
      bookmark && bookmark.revision === mount.lease.revision && bookmark.pointer === e.pointerId;
    const selected = (held && bookmark.selection) || s.selection() || { anchor: 0, head: 0 };
    const hit =
      e?.type === 'contextmenu' ? (s.hit(e.clientX, e.clientY) ?? selected.head) : selected.head;
    const input = { ...selected, hit };
    const origin = {
      occurrence: mount.token,
      scope: mount.token,
      beforeFocus: { id: source.ref.id, ...selected },
    };
    return {
      origin,
      input,
      invocation: captureInvocation(mount.lease, source.ref, input, s.signal),
    };
  }
  function restore(source, input, focus) {
    const field = source.mount.fields.get(focus?.id ?? source.ref.id);
    field?.s.restore(focus?.anchor ?? input.anchor, focus?.head ?? input.head);
    return !!field;
  }
  function afterCommand(source, capture, receipt) {
    try {
      if (!restore(source, capture.input, receipt.focus) && source.s.editor)
        throw Error('The focus target is no longer mounted.');
    } catch (error) {
      notice('Revision ' + receipt.revision + ' committed. ' + error.message);
    }
  }
  function execute(source, capture, key, args) {
    const receipt = capture.invocation.invoke(key, args, capture.origin);
    if (receipt instanceof Promise) {
      void receipt
        .then((value) => {
          if (!source.s.signal.aborted && document.activeElement === source.s.element)
            afterCommand(source, capture, value);
        })
        .catch((error) => notice(error.message));
    } else afterCommand(source, capture, receipt);
  }
  // Shared registration point for independent keyboard bindings. Only a matching
  // gesture asks the Document for contextual command information.
  function bindCommand(key, command, applicable = () => true) {
    return gateway.bind(key, ({ event, source }) => {
      if (!source || !applicable(source) || !source.s.selection()) return 'delegate';
      const capture = snapshot(source, event);
      const candidate = capture.invocation
        .discover({ modality: 'keyboard', query: command })
        .find((c) => c.key === command);
      if (!candidate) return 'delegate';
      if (candidate.status !== 'available') {
        if (
          (key === 'Backspace' && capture.input.head !== 0) ||
          (key === 'Enter' && capture.input.anchor !== capture.input.head)
        )
          return 'delegate';
        notice(candidate.status);
        return 'suppress';
      }
      execute(source, capture, command, {});
      return 'consume';
    });
  }
  bindCommand('Tab', 'list/indent@1');
  bindCommand('Shift+Tab', 'list/outdent@1');
  bindCommand('Enter', 'list/split@1');
  bindCommand('Backspace', 'list/boundary@1', ({ s }) => {
    const selection = s.selection();
    return selection?.head === 0 && selection.anchor === 0;
  });

  for (const key of ['slash', 'menu', 'tool'])
    gateway.register(key, ({ event, gesture }, panel) => {
      if (key === 'tool' && gesture === 'contextmenu') {
        panel.resultMenu(event);
        return 'consume';
      }
      if (event.isComposing || event.keyCode === 229) return 'native';
      if (event.type !== 'keydown' || gesture === 'Mod+s' || gesture === 'Mod+Shift+s')
        return 'delegate';
      if (key === 'slash' && gesture === '/' && panel.literal()) return 'consume';
      if (gesture === 'Escape') panel.close('cancel');
      else if (gesture === 'ArrowDown' || gesture === 'ArrowUp')
        panel.step(gesture === 'ArrowDown' ? 1 : -1);
      else if (
        gesture === 'Enter' &&
        event.target.tagName !== 'BUTTON' &&
        event.target.tagName !== 'SELECT'
      )
        panel.accept();
      else return 'native';
      return 'consume';
    });

  gateway.register('result-menu', ({ gesture, event }, menu) => {
    if (gesture === 'Escape') menu.close('cancel');
    else if (gesture === 'Enter') menu.accept();
    else if (event.type === 'keydown') return 'suppress';
    else return 'delegate';
    return 'consume';
  });
  function open(kind, source, event) {
    const { s, mount } = source,
      lease = mount.lease;
    const capture = snapshot(source, event);
    const previousFocus = document.activeElement;
    const expression =
      kind === 'tool'
        ? s.editor.readRange(
            Math.min(capture.input.anchor, capture.input.head),
            Math.max(capture.input.anchor, capture.input.head),
          )
        : '';
    if (kind === 'tool' && !expression) {
      notice('Select a source phrase first.');
      return;
    }
    for (const popup of popups) if (popup.source === source) popup.close('replaced');
    const element = document.createElement('section');
    element.className = 'interaction-panel';
    element.setAttribute('role', 'dialog');
    const title = { menu: 'Context Menu', slash: 'Slash commands', tool: 'Semantic lookup' }[kind];
    element.setAttribute('aria-label', title);
    document.body.append(element);
    const end = new AbortController(),
      options = { signal: end.signal };
    const session = providers.session(end.signal);
    const [rows, setRows] = createSignal([]),
      [active, setActive] = createSignal(0);
    const [message, setMessage] = createSignal('');
    let field,
      clearPreview = () => {},
      resultLifetime,
      matchCount = 0,
      toolCapture,
      providerKey = providers.keys()[0];
    let deliberateChoice = false,
      executing = false;
    const panel = {
      source,
      step(n) {
        deliberateChoice = true;
        setActive((i) => (rows().length ? (i + n + rows().length) % rows().length : 0));
      },
      accept,
    };
    panels.set(element, panel);
    popups.add(panel);
    // The mode frame owns the panel. Closing it first ends requests and
    // temporary ranges, then releases the DOM and conditionally restores focus.
    const close = gateway.enter(panel, kind, panel, (reason) => {
      const ownedFocus = element.contains(document.activeElement);
      end.abort();
      clearPreview();
      dispose();
      element.remove();
      popups.delete(panel);
      if (ownedFocus && !s.signal.aborted && (reason === 'cancel' || reason === 'complete')) {
        if (!s.editor && previousFocus?.isConnected) previousFocus.focus();
        else if (selectionValid) restore(source, capture.input);
        else s.element.focus();
      }
    });
    panel.close = close;
    panel.resultMenu = (event) => {
      const row = rows()[Number(event.target.closest('[data-result]')?.dataset.result ?? active())];
      if (!row || !toolCapture) return;
      // A result menu may remain visible while the query changes. Keep its
      // original invocation and candidate lifetime together through acceptance.
      const captured = toolCapture,
        candidateLifetime = resultLifetime;
      const section = document.createElement('div');
      section.setAttribute('role', 'menu');
      const menu = { accept: () => section.querySelector('button:not(:disabled)')?.click() };
      for (const cmd of captured.discover({ modality: 'tool-menu' })) {
        const button = document.createElement('button');
        button.textContent = cmd.title;
        button.disabled = cmd.status !== 'available';
        button.onclick = () => {
          try {
            captured.invoke(cmd.key, { type: row.type }, undefined, candidateLifetime);
          } catch (e) {
            setMessage(e.message);
          }
          menu.close();
        };
        section.append(button);
      }
      element.append(section);
      menu.close = gateway.enter(panel, 'result-menu', menu, (reason) => {
        section.remove();
        if (reason !== 'parent closed') field.focus();
      });
      section.querySelector('button')?.focus();
    };
    panel.literal = () => {
      if (field.value) return false;
      const gap = capture.input.head;
      capture.invocation.invoke('core/replace@1', { start: gap, end: gap, text: '/' });
      close('executed');
      restore(source, { anchor: gap + 1, head: gap + 1 });
      return true;
    };
    s.signal.addEventListener('abort', () => close('disposed'), { ...options, once: true });
    let committing = false,
      selectionValid = true;
    const releaseSelection = s.editor?.subscribe((delta) => {
      if (delta.splice) selectionValid = false;
    });
    if (releaseSelection) end.signal.addEventListener('abort', releaseSelection, { once: true });
    function refreshTool() {
      clearPreview();
      const ranges = matches(s.editor, expression);
      matchCount = ranges.length;
      clearPreview = s.preview(ranges);
      toolCapture = captureInvocation(
        lease,
        s.editor.target,
        { ...capture.input, ranges },
        s.signal,
      );
      setMessage(ranges.length + ' matching passages');
    }
    function refresh() {
      deliberateChoice = false;
      setActive(0);
      setMessage('');
      if (kind === 'tool') {
        setRows([]);
        setMessage('Searching…');
        void session.search(
          providerKey,
          field.value,
          (candidates, lifetime) => {
            resultLifetime = lifetime;
            setRows(candidates);
            setMessage(
              !candidates.length
                ? 'No candidates'
                : toolCapture
                  ? matchCount + ' matching passages'
                  : 'Refresh source matches',
            );
          },
          (e) => {
            setRows([]);
            setMessage(e.message);
          },
        );
      } else {
        try {
          const term = kind === 'slash' ? field.value.trim().split(/\s+/)[0] : '';
          const commands = capture.invocation.discover({ modality: kind, query: term });
          const entries = [];
          for (const c of commands) {
            // Argument alternatives remain explicit when several marks overlap.
            for (const choice of c.choices ?? [{ args: {} }])
              entries.push({
                ...c,
                argsToUse: choice.args,
                label: choice.label ? c.title + ' · ' + choice.label : c.title,
              });
          }
          setRows(
            entries.sort((a, b) => (a.categories[0] ?? '').localeCompare(b.categories[0] ?? '')),
          );
        } catch (e) {
          setRows([]);
          setMessage(e.message);
        }
      }
    }
    async function accept(i) {
      if (executing) return;
      const chosen = i !== undefined || deliberateChoice;
      i ??= active();
      const row = rows()[i];
      if (!row) return;
      executing = true;
      try {
        if (kind === 'tool') {
          if (!toolCapture) throw Error('Source changed. Refresh matches before applying.');
          const [command] = toolCapture.discover({ modality: 'tool' });
          if (!command || command.status !== 'available')
            throw Error(command?.status ?? 'No matching source ranges');
          committing = true;
          toolCapture.invoke(command.key, { type: row.type }, undefined, resultLifetime);
          setMessage('Marked matching passages with ' + row.label + '.');
          field.focus();
        } else {
          if (
            !chosen &&
            rows().length > 1 &&
            rows().some(
              (other) =>
                other !== row && other.aliases.some((alias) => row.aliases.includes(alias)),
            )
          )
            throw Error('Choose a specific operation with an arrow key or click.');
          const current = capture.invocation
            .discover({ modality: kind, query: row.key })
            .find((c) => c.key === row.key);
          if (!current || current.status !== 'available')
            throw Error(current?.status ?? 'Command exposure withdrawn');
          const args = { ...row.argsToUse };
          // The trial expression accepts one scalar argument. Providers can
          // also supply complete choices (e.g. a stable annotation identity).
          const [argument] = Object.entries(row.args.properties).filter(([key]) => !(key in args));
          if (argument) {
            const [name, schema] = argument;
            const token = field?.value.trim().split(/\s+/)[1] ?? schema.default;
            if (token === undefined) throw Error('Supply ' + name + ' after the command name.');
            args[name] = schema.type === 'integer' ? Number(token) : token;
          }
          let receipt = capture.invocation.invoke(row.key, args, capture.origin);
          let restoreFocus = true;
          if (receipt instanceof Promise) {
            receipt = await receipt;
            if (end.signal.aborted) return;
            restoreFocus = element.contains(document.activeElement);
          }
          close('executed');
          if (restoreFocus) afterCommand(source, capture, receipt);
        }
      } catch (e) {
        setMessage(e.message);
      } finally {
        committing = false;
        executing = false;
      }
    }
    const dispose = render(
      () =>
        html`<header>
            <strong>${title}</strong>
            <button aria-label="Close interaction" onClick=${() => close('cancel')}>×</button>
          </header>
          ${kind !== 'menu'
            ? html`<input
                aria-label=${kind === 'tool' ? 'Search names' : 'Command expression'}
                onInput=${refresh}
              />`
            : ''}
          ${kind === 'tool'
            ? html`<select
                aria-label="Lookup provider"
                onChange=${(e) => {
                  providerKey = e.currentTarget.value;
                  refresh();
                }}
              >
                ${providers.keys().map((k) => html`<option>${k}</option>`)}
              </select>`
            : ''}
          <div class="interaction-results">
            ${() =>
              rows().map(
                (row, i) =>
                  html` ${row.categories?.[0] &&
                    rows()[i - 1]?.categories?.[0] !== row.categories[0]
                      ? html`<h4>${row.categories[0]}</h4>`
                      : ''}
                    <button
                      data-result=${i}
                      aria-current=${() => (active() === i ? 'true' : 'false')}
                      disabled=${row.status && row.status !== 'available'}
                      title=${row.status}
                      onMousedown=${(e) => e.preventDefault()}
                      onClick=${() => accept(i)}
                    >
                      ${row.label}
                    </button>`,
              )}
          </div>
          <output>${message}</output>`,
      element,
    );
    field = element.querySelector('input');
    if (kind === 'tool') {
      field.value = expression;
      const off = s.editor.subscribeOwner('revision', () => {
        if (!toolCapture) return;
        clearPreview();
        clearPreview = () => {};
        toolCapture = undefined;
        if (!committing) setMessage('Source changed. Refresh matches before applying.');
      });
      end.signal.addEventListener('abort', off, { once: true });
      const retry = document.createElement('button');
      retry.textContent = 'Refresh matches';
      retry.onclick = () => {
        refreshTool();
        field.focus();
      };
      const toSource = document.createElement('button');
      toSource.textContent = 'Focus source';
      toSource.onclick = () =>
        selectionValid ? restore(source, capture.input) : s.element.focus();
      element.append(toSource);
      refreshTool();
      element.append(retry);
    }
    refresh();
    if (field) {
      field.focus();
      field.select();
    } else {
      element.tabIndex = -1;
      element.focus();
    }
  }
  gateway.bind('/', ({ source }) => {
    if (!source) return 'delegate';
    const selection = source.s.selection();
    if (selection?.head !== 0 || selection.anchor !== 0) return 'delegate';
    open('slash', source);
    return 'consume';
  });
  // Mod+/ opens from other gaps. Shift+/ is ordinary punctuation.
  for (const [key, kind] of [
    ['Mod+/', 'slash'],
    ['contextmenu', 'menu'],
    ['Mod+Shift+e', 'tool'],
  ])
    gateway.bind(key, ({ source, event }) => {
      if (!source) return 'delegate';
      open(kind, source, event);
      return 'consume';
    });
  function physical(event) {
    if (event.defaultPrevented) return;
    const target = event.target;
    if (!(target instanceof Element)) return;
    let source = surfaces.get(target);
    const panel = source ? undefined : panels.get(target.closest('.interaction-panel'));
    if (!source && event.type === 'contextmenu' && !panel)
      for (let node = target; node && !source; node = node.parentElement) source = blocks.get(node);
    if (event.isComposing || event.keyCode === 229 || source?.s.composing?.()) return;
    if (source && event.type === 'pointerdown') {
      pointerSelections.delete(source);
      if (event.button === 2 || (event.button === 0 && event.ctrlKey))
        pointerSelections.set(source, {
          selection: source.s.selection(),
          revision: source.mount.lease.revision,
          pointer: event.pointerId,
        });
    }
    const key = gesture(event);
    try {
      const disposition = gateway.route({ gesture: key, event, source }, panel ?? source, () => {
        if (!source || event.type !== 'keydown') return 'delegate';
        source.s.keydown(event);
        return event.defaultPrevented ? 'consume' : 'native';
      });
      if (disposition === 'consume' || disposition === 'suppress') event.preventDefault();
      if (disposition !== 'delegate') event.stopImmediatePropagation();
    } catch (e) {
      event.preventDefault();
      event.stopImmediatePropagation();
      notice(e.message);
    }
  }
  for (const name of [
    'keydown',
    'contextmenu',
    'beforeinput',
    'copy',
    'cut',
    'paste',
    'pointerdown',
    'click',
  ])
    document.addEventListener(name, physical, { capture: true, signal: lifetime.signal });
  return {
    gateway,
    surface,
    block,
    mount,
    bindCommand,
    keyScope: (occurrence) => roots.get(occurrence).token,
    restoreFocus(occurrence, b) {
      roots.get(occurrence)?.fields.get(b.id)?.s.restore(b.anchor, b.head);
    },
    dispose() {
      for (const p of popups) p.close('disposed');
      lifetime.abort();
    },
  };
}
