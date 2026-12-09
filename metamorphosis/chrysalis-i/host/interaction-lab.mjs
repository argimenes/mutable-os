/**
 * Translate desktop events into scoped SDK invocations. Each mounted occurrence owns its
 * selectable fields and focus token. Each opened command panel owns a captured source,
 * mode frame, result lifetime, temporary highlights and cleanup. Document discovery and
 * whole-Block matching run for explicit interactions only.
 *
 * Glossary
 * [Source](../../ontology/glossary.md#term-source) — mounted Block or Text occurrence from which input originated.
 * [Capture](../../ontology/glossary.md#term-capture) — detached selection, target and version for one invocation.
 * [Hit](../../ontology/glossary.md#term-hit) — pointer position expressed as a Block-local scalar gap.
 * [Panel frame](../../ontology/glossary.md#term-panel-frame) — active mode controlling a popup.
 * [Candidate lifetime](../../ontology/glossary.md#term-candidate-lifetime) — validity of a lookup result through commit.
 */
import { installMockLookups } from './mock-lookups.mjs';
import {
  inputGateway as createScopedInputGateway,
  lookupRegistry as createLookupRegistry,
  captureInvocation,
} from '@metamorphosis/chrysalis-i1/application';
import { createSignal } from 'solid-js';
import { render } from 'solid-js/web';
import html from 'solid-js/html';

/** Normalize physical keys into registry gesture names. Non-key events retain the browser event
 * type and single printable keys ignore case. */
function classifyPhysicalGesture(eventData) {
  if (eventData.type !== 'keydown') {
    return eventData.type;
  }
  return (
    (eventData.metaKey || eventData.ctrlKey ? 'Mod+' : '') +
    (eventData.altKey ? 'Alt+' : '') +
    (eventData.shiftKey ? 'Shift+' : '') +
    (eventData.key.length === 1 ? eventData.key.toLowerCase() : eventData.key)
  );
}
/** On explicit tool refresh, find non-overlapping exact matches in this Block. Search
 * JavaScript text by UTF-16 offset, then return scalar ranges for preview and command
 * invocation. */
function findLiteralMatches(editor, expression) {
  if (!expression) {
    return [];
  }
  const text = editor.readRange(0, editor.length);
  const ranges = [];
  let startUnit = text.indexOf(expression);
  while (startUnit >= 0) {
    const endUnit = startUnit + expression.length;
    ranges.push({ start: editor.scalarAt(startUnit), end: editor.scalarAt(endUnit) });
    startUnit = text.indexOf(expression, endUnit);
  }
  return ranges;
}
/** Expand a discovered descriptor into one row per permissible argument choice. Keep
 * choices explicit for overlapping marks and group rows by the first display category. */
function expandDiscoveredCommandRows(commands) {
  const entries = [];
  for (const command of commands) {
    // Argument alternatives remain explicit when several marks overlap.
    for (const choice of command.choices ?? [{ args: {} }]) {
      entries.push({
        ...command,
        argsToUse: choice.args,
        label: choice.label ? command.title + ' · ' + choice.label : command.title,
      });
    }
  }
  return entries.sort((left, right) =>
    (left.categories[0] ?? '').localeCompare(right.categories[0] ?? ''),
  );
}

/** Complete a selected row’s explicit arguments from the single optional slash token
 * or its declared default. Final validation belongs to command admission. */
function resolveCommandArguments(row, expression) {
  const args = { ...row.argsToUse };
  // The trial expression accepts one scalar argument. Providers can
  // also supply complete choices (e.g. a stable annotation identity).
  const [argument] = Object.entries(row.args.properties).filter(([key]) => !(key in args));
  if (argument) {
    const [name, schema] = argument;
    const token = expression?.trim().split(/\s+/)[1] ?? schema.default;
    if (token === undefined) {
      throw Error('Supply ' + name + ' after the command name.');
    }
    args[name] = schema.type === 'integer' ? Number(token) : token;
  }
  return args;
}

/** Create a desktop-wide input gateway and lookup registry. Associate registered Blocks and
 * Text surfaces with their mounted occurrence using weak keys. */
export function interactionLab(notice) {
  const gateway = createScopedInputGateway();
  const providers = createLookupRegistry();
  installMockLookups(providers);
  const mountsByOccurrence = new WeakMap();
  const sourcesByElement = new WeakMap();
  const panelsByElement = new WeakMap();
  const blockSources = new WeakMap();
  const lifetime = new AbortController();
  const popups = new Set();
  const pointerSelections = new WeakMap();
  /** Register the mounted Text field for event routing and by Block ID for focus restoration.
   * Remove only this registration if an occurrence remounts the same Block. */
  function registerTextSurface(surfacePort) {
    const mount = mountsByOccurrence.get(surfacePort.occurrence);
    const source = {
      /** Input, selection and preview operations that expire with this field. */
      surfacePort,
      /** Owning presentation’s lease, history scope and current field registrations. */
      mount,
      /** Semantic Text Block used as the command target. */
      ref: surfacePort.editor.target,
    };
    sourcesByElement.set(surfacePort.element, source);
    mount.fields.set(surfacePort.editor.target.id, source);
    surfacePort.signal.addEventListener(
      'abort',
      () => {
        sourcesByElement.delete(surfacePort.element);
        if (mount.fields.get(surfacePort.editor.target.id) === source) {
          mount.fields.delete(surfacePort.editor.target.id);
        }
      },
      { once: true },
    );
  }
  /** Supply a non-text source for Block context menus. Its abort signal invalidates captured
   * actions when the view unmounts. */
  function registerBlockMenuSource(element, occurrence, ref) {
    const life = new AbortController();
    blockSources.set(element, {
      ref,
      mount: mountsByOccurrence.get(occurrence),
      surfacePort: {
        element,
        occurrence,
        signal: life.signal,
        selection: () => undefined,
        hit: () => undefined,
      },
    });
    return () => {
      blockSources.delete(element);
      life.abort();
    };
  }
  /** Publish the occurrence context before mounting; child surface callbacks run synchronously. */
  function mountInteractionOccurrence(views, lease, ref, element) {
    mountsByOccurrence.set(element, {
      /** Document lease borrowed by the occurrences inside this mount. */
      lease,
      /** Object identity shared by history bookmarks and input routing in this presentation. */
      token: {},
      /** Currently mounted text sources by owner-local Block ID; unmount removes the source. */
      fields: new Map(),
    });
    return views.mount(lease, ref, element);
  }
  /** Capture the current revision, directed scalar selection and pointer hit. A context menu
   * may reuse the pre-pointer selection only for the same pointer and revision. */
  function captureSource(source, eventData) {
    const { surfacePort, mount } = source;
    const bookmark = eventData?.type === 'contextmenu' && pointerSelections.get(source);
    pointerSelections.delete(source);
    const held =
      bookmark &&
      bookmark.revision === mount.lease.revision &&
      bookmark.pointer === eventData.pointerId;
    const selected = (held && bookmark.selection) ||
      surfacePort.selection() || { anchor: 0, head: 0 };
    const hit =
      eventData?.type === 'contextmenu'
        ? (surfacePort.hit(eventData.clientX, eventData.clientY) ?? selected.head)
        : selected.head;
    const input = { ...selected, hit };
    const origin = {
      occurrence: mount.token,
      scope: mount.token,
      beforeFocus: { id: source.ref.id, ...selected },
    };
    return {
      origin,
      input,
      invocation: captureInvocation(mount.lease, source.ref, input, surfacePort.signal),
    };
  }
  /** Restore the captured directed scalar selection, or a committed bookmark, in a still-mounted field. Return false if its occurrence has gone away. */
  function restoreSourceFocus(source, input, focus) {
    const field = source.mount.fields.get(focus?.id ?? source.ref.id);
    field?.surfacePort.restore(focus?.anchor ?? input.anchor, focus?.head ?? input.head);
    return !!field;
  }
  /** Restore an edit receipt’s focus when the destination still exists. Report a focus
   * projection failure separately from the already accepted writer revision. */
  function restoreAfterCommit(source, capture, receipt) {
    try {
      if (!restoreSourceFocus(source, capture.input, receipt.focus) && source.surfacePort.editor) {
        throw Error('The focus target is no longer mounted.');
      }
    } catch (error) {
      notice('Revision ' + receipt.revision + ' committed. ' + error.message);
    }
  }
  /** Dispatch via the captured invocation. Async receipts may restore focus only while the
   * source remains mounted and focused. */
  function executeCommand(source, capture, key, args) {
    const receipt = capture.invocation.invoke(key, args, capture.origin);
    if (receipt instanceof Promise) {
      void receipt
        .then((value) => {
          if (
            !source.surfacePort.signal.aborted &&
            document.activeElement === source.surfacePort.element
          ) {
            restoreAfterCommit(source, capture, value);
          }
        })
        .catch((error) => notice(error.message));
    } else {
      restoreAfterCommit(source, capture, receipt);
    }
  }
  // Shared registration point for independent keyboard bindings. Only a matching
  // gesture asks the Document for contextual command information.
  function bindCommand(key, command, applicable = () => true) {
    return gateway.bind(key, ({ event, source }) => {
      if (!source || !applicable(source) || !source.surfacePort.selection()) {
        return 'delegate';
      }
      const capture = captureSource(source, event);
      const candidate = capture.invocation
        .discover({ modality: 'keyboard', query: command })
        .find((c) => c.key === command);
      if (!candidate) {
        return 'delegate';
      }
      if (candidate.status !== 'available') {
        if (
          (key === 'Backspace' && capture.input.head !== 0) ||
          (key === 'Enter' && capture.input.anchor !== capture.input.head)
        ) {
          return 'delegate';
        }
        notice(candidate.status);
        return 'suppress';
      }
      executeCommand(source, capture, command, {});
      return 'consume';
    });
  }
  bindCommand('Tab', 'list/indent@1');
  bindCommand('Shift+Tab', 'list/outdent@1');
  bindCommand('Enter', 'list/split@1');
  bindCommand('Backspace', 'list/boundary@1', ({ surfacePort }) => {
    const selection = surfacePort.selection();
    return selection?.head === 0 && selection.anchor === 0;
  });

  for (const key of ['slash', 'menu', 'tool']) {
    /** Route panel input to local navigation, acceptance or closure. IME keycode 229 remains native;
     * save shortcuts delegate to the desktop and a tool context menu enters its child mode. */
    gateway.register(key, ({ event, gesture }, panel) => {
      if (key === 'tool' && gesture === 'contextmenu') {
        panel.resultMenu(event);
        return 'consume';
      }
      if (event.isComposing || event.keyCode === 229) {
        return 'native';
      }
      if (event.type !== 'keydown' || gesture === 'Mod+s' || gesture === 'Mod+Shift+s') {
        return 'delegate';
      }
      if (key === 'slash' && gesture === '/' && panel.literal()) {
        return 'consume';
      }
      if (gesture === 'Escape') {
        panel.close('cancel');
      } else if (gesture === 'ArrowDown' || gesture === 'ArrowUp') {
        panel.step(gesture === 'ArrowDown' ? 1 : -1);
      } else if (
        gesture === 'Enter' &&
        event.target.tagName !== 'BUTTON' &&
        event.target.tagName !== 'SELECT'
      ) {
        panel.accept();
      } else {
        return 'native';
      }
      return 'consume';
    });
  }

  /** Route the nested result menu before its parent panel. Escape closes it, Enter selects its
   * first available command and other keyboard input stays suppressed. */
  gateway.register('result-menu', ({ gesture, event }, menu) => {
    if (gesture === 'Escape') {
      menu.close('cancel');
    } else if (gesture === 'Enter') {
      menu.accept();
    } else if (event.type === 'keydown') {
      return 'suppress';
    } else {
      return 'delegate';
    }
    return 'consume';
  });
  /** Open a slash, menu or lookup mode for one source. Capture selection first, create
   * occurrence-owned UI and close any prior popup for that source. The mode end callback
   * releases asynchronous work and decides whether focus may return. */
  function openPanel(kind, source, event) {
    const { surfacePort, mount } = source;
    const lease = mount.lease;
    const capture = captureSource(source, event);
    const previousFocus = document.activeElement;
    const expression =
      kind === 'tool'
        ? surfacePort.editor.readRange(
            Math.min(capture.input.anchor, capture.input.head),
            Math.max(capture.input.anchor, capture.input.head),
          )
        : '';
    if (kind === 'tool' && !expression) {
      notice('Select a source phrase first.');
      return;
    }
    for (const popup of popups) {
      if (popup.source === source) {
        popup.close('replaced');
      }
    }
    const element = document.createElement('section');
    element.className = 'interaction-panel';
    element.setAttribute('role', 'dialog');
    const title = { menu: 'Context Menu', slash: 'Slash commands', tool: 'Semantic lookup' }[kind];
    element.setAttribute('aria-label', title);
    document.body.append(element);
    const panelLifetime = new AbortController();
    const options = { signal: panelLifetime.signal };
    const session = providers.session(panelLifetime.signal);
    const [rows, setRows] = createSignal([]);
    const [active, setActive] = createSignal(0);
    const [message, setMessage] = createSignal('');
    let field;
    let clearPreview = () => {};
    let resultLifetime;
    let matchCount = 0;
    let matchInvocation;
    let providerKey = providers.keys()[0];
    let choiceWasExplicit = false;
    let executing = false;
    const panel = {
      source,
      step(stepCount) {
        choiceWasExplicit = true;
        setActive((rowIndex) =>
          rows().length ? (rowIndex + stepCount + rows().length) % rows().length : 0,
        );
      },
      accept: acceptChoice,
    };
    panelsByElement.set(element, panel);
    popups.add(panel);
    // The mode frame owns the panel. Closing it first ends requests and
    // temporary ranges, then releases the DOM and conditionally restores focus.
    const close = gateway.enter(panel, kind, panel, (reason) => {
      const ownedFocus = element.contains(document.activeElement);
      panelLifetime.abort();
      clearPreview();
      dispose();
      element.remove();
      popups.delete(panel);
      if (
        ownedFocus &&
        !surfacePort.signal.aborted &&
        (reason === 'cancel' || reason === 'complete')
      ) {
        if (!surfacePort.editor && previousFocus?.isConnected) {
          previousFocus.focus();
        } else if (selectionValid) {
          restoreSourceFocus(source, capture.input);
        } else {
          surfacePort.element.focus();
        }
      }
    });
    panel.close = close;
    /** Enter a nested menu on the selected lookup result. Its action holds the result’s
     * original lifetime even if the parent panel issues a newer query. */
    panel.resultMenu = (event) => {
      const row = rows()[Number(event.target.closest('[data-result]')?.dataset.result ?? active())];
      if (!row || !matchInvocation) {
        return;
      }
      // A result menu may remain visible while the query changes. Keep its
      // original invocation and candidate lifetime together through acceptance.
      const captured = matchInvocation;
      const candidateLifetime = resultLifetime;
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
          } catch (error) {
            setMessage(error.message);
          }
          menu.close();
        };
        section.append(button);
      }
      element.append(section);
      menu.close = gateway.enter(panel, 'result-menu', menu, (reason) => {
        section.remove();
        if (reason !== 'parent closed') {
          field.focus();
        }
      });
      section.querySelector('button')?.focus();
    };
    /** A second slash in the empty command field commits one literal slash at the captured gap. */
    panel.literal = () => {
      if (field.value) {
        return false;
      }
      const gap = capture.input.head;
      capture.invocation.invoke('core/replace@1', { start: gap, end: gap, text: '/' });
      close('executed');
      restoreSourceFocus(source, { anchor: gap + 1, head: gap + 1 });
      return true;
    };
    surfacePort.signal.addEventListener('abort', () => close('disposed'), {
      ...options,
      once: true,
    });
    let committing = false;
    let selectionValid = true;
    const releaseSelection = surfacePort.editor?.subscribe((delta) => {
      if (delta.splice) {
        selectionValid = false;
      }
    });
    if (releaseSelection) {
      panelLifetime.signal.addEventListener('abort', releaseSelection, { once: true });
    }
    /** Re-read and preview only this explicitly selected expression. Capture a new versioned
     * invocation containing the current scalar match ranges. */
    function refreshSourceMatches() {
      clearPreview();
      const ranges = findLiteralMatches(surfacePort.editor, expression);
      matchCount = ranges.length;
      clearPreview = surfacePort.preview(ranges);
      matchInvocation = captureInvocation(
        lease,
        surfacePort.editor.target,
        { ...capture.input, ranges },
        surfacePort.signal,
      );
      setMessage(ranges.length + ' matching passages');
    }
    /** A changed query invalidates deliberate selection. Tool mode starts a superseding
     * provider search, while menu modes enumerate fresh command descriptors and explicit
     * arguments. */
    function refreshChoices() {
      choiceWasExplicit = false;
      setActive(0);
      setMessage('');
      if (kind === 'tool') {
        setRows([]);
        setMessage('Searching…');
        void session.search(
          providerKey,
          field.value,
          /** Retain the candidate lifetime alongside displayed rows. A later acceptance must
           * still validate this lifetime even when the source revision has not changed. */
          (candidates, lifetime) => {
            resultLifetime = lifetime;
            setRows(candidates);
            setMessage(
              !candidates.length
                ? 'No candidates'
                : matchInvocation
                  ? matchCount + ' matching passages'
                  : 'Refresh source matches',
            );
          },
          (error) => {
            setRows([]);
            setMessage(error.message);
          },
        );
      } else {
        try {
          const term = kind === 'slash' ? field.value.trim().split(/\s+/)[0] : '';
          const commands = capture.invocation.discover({ modality: kind, query: term });
          setRows(expandDiscoveredCommandRows(commands));
        } catch (error) {
          setRows([]);
          setMessage(error.message);
        }
      }
    }
    /** Consume a clicked row or the active row. Check ambiguous aliases and current
     * availability before dispatch. During async save, closing or leaving the panel prevents
     * stale focus restoration. */
    async function acceptChoice(rowIndex) {
      if (executing) {
        return;
      }
      const chosen = rowIndex !== undefined || choiceWasExplicit;
      rowIndex ??= active();
      const row = rows()[rowIndex];
      if (!row) {
        return;
      }
      executing = true;
      try {
        if (kind === 'tool') {
          if (!matchInvocation) {
            throw Error('Source changed. Refresh matches before applying.');
          }
          const [command] = matchInvocation.discover({ modality: 'tool' });
          if (!command || command.status !== 'available') {
            throw Error(command?.status ?? 'No matching source ranges');
          }
          committing = true;
          matchInvocation.invoke(command.key, { type: row.type }, undefined, resultLifetime);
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
          ) {
            throw Error('Choose a specific operation with an arrow key or click.');
          }
          const current = capture.invocation
            .discover({ modality: kind, query: row.key })
            .find((c) => c.key === row.key);
          if (!current || current.status !== 'available') {
            throw Error(current?.status ?? 'Command exposure withdrawn');
          }
          const args = resolveCommandArguments(row, field?.value);
          let receipt = capture.invocation.invoke(row.key, args, capture.origin);
          let restoreFocus = true;
          if (receipt instanceof Promise) {
            receipt = await receipt;
            if (panelLifetime.signal.aborted) {
              return;
            }
            restoreFocus = element.contains(document.activeElement);
          }
          close('executed');
          if (restoreFocus) {
            restoreAfterCommit(source, capture, receipt);
          }
        }
      } catch (error) {
        setMessage(error.message);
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
                onInput=${refreshChoices}
              />`
            : ''}
          ${kind === 'tool'
            ? html`<select
                aria-label="Lookup provider"
                onChange=${(eventData) => {
                  providerKey = eventData.currentTarget.value;
                  refreshChoices();
                }}
              >
                ${providers.keys().map((k) => html`<option>${k}</option>`)}
              </select>`
            : ''}
          <div class="interaction-results">
            ${() =>
              rows().map(
                (row, rowIndex) =>
                  html` ${row.categories?.[0] &&
                    rows()[rowIndex - 1]?.categories?.[0] !== row.categories[0]
                      ? html`<h4>${row.categories[0]}</h4>`
                      : ''}
                    <button
                      data-result=${rowIndex}
                      aria-current=${() => (active() === rowIndex ? 'true' : 'false')}
                      disabled=${row.status && row.status !== 'available'}
                      title=${row.status}
                      onMousedown=${(eventData) => eventData.preventDefault()}
                      onClick=${() => acceptChoice(rowIndex)}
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
      /** Any committed owner change expires the preview invocation immediately. Source matching
       * runs again only on explicit refresh; a local commit suppresses its own stale-source
       * notice. */
      const off = surfacePort.editor.subscribeOwner('revision', () => {
        if (!matchInvocation) {
          return;
        }
        clearPreview();
        clearPreview = () => {};
        matchInvocation = undefined;
        if (!committing) {
          setMessage('Source changed. Refresh matches before applying.');
        }
      });
      panelLifetime.signal.addEventListener('abort', off, { once: true });
      const retry = document.createElement('button');
      retry.textContent = 'Refresh matches';
      retry.onclick = () => {
        refreshSourceMatches();
        field.focus();
      };
      const toSource = document.createElement('button');
      toSource.textContent = 'Focus source';
      toSource.onclick = () =>
        selectionValid ? restoreSourceFocus(source, capture.input) : surfacePort.element.focus();
      element.append(toSource);
      refreshSourceMatches();
      element.append(retry);
    }
    refreshChoices();
    if (field) {
      field.focus();
      field.select();
    } else {
      element.tabIndex = -1;
      element.focus();
    }
  }
  gateway.bind('/', ({ source }) => {
    if (!source) {
      return 'delegate';
    }
    const selection = source.surfacePort.selection();
    if (selection?.head !== 0 || selection.anchor !== 0) {
      return 'delegate';
    }
    openPanel('slash', source);
    return 'consume';
  });
  // Mod+/ opens from other gaps. Shift+/ is ordinary punctuation.
  for (const [key, kind] of [
    ['Mod+/', 'slash'],
    ['contextmenu', 'menu'],
    ['Mod+Shift+e', 'tool'],
  ]) {
    gateway.bind(key, ({ source, event }) => {
      if (!source) {
        return 'delegate';
      }
      openPanel(kind, source, event);
      return 'consume';
    });
  }
  /** Resolve the closest registered input source for this physical event, preserve native
   * composition and route synchronously. Apply the gateway disposition to browser default
   * and propagation only here. */
  function routePhysicalEvent(event) {
    if (event.defaultPrevented) {
      return;
    }
    const target = event.target;
    if (!(target instanceof Element)) {
      return;
    }
    let source = sourcesByElement.get(target);
    const panel = source ? undefined : panelsByElement.get(target.closest('.interaction-panel'));
    if (!source && event.type === 'contextmenu' && !panel) {
      for (let node = target; node && !source; node = node.parentElement) {
        source = blockSources.get(node);
      }
    }
    if (event.isComposing || event.keyCode === 229 || source?.surfacePort.composing?.()) {
      return;
    }
    if (source && event.type === 'pointerdown') {
      pointerSelections.delete(source);
      if (event.button === 2 || (event.button === 0 && event.ctrlKey)) {
        pointerSelections.set(source, {
          selection: source.surfacePort.selection(),
          revision: source.mount.lease.revision,
          pointer: event.pointerId,
        });
      }
    }
    const key = classifyPhysicalGesture(event);
    try {
      const disposition = gateway.route({ gesture: key, event, source }, panel ?? source, () => {
        if (!source || event.type !== 'keydown') {
          return 'delegate';
        }
        source.surfacePort.keydown(event);
        return event.defaultPrevented ? 'consume' : 'native';
      });
      if (disposition === 'consume' || disposition === 'suppress') {
        event.preventDefault();
      }
      if (disposition !== 'delegate') {
        event.stopImmediatePropagation();
      }
    } catch (error) {
      event.preventDefault();
      event.stopImmediatePropagation();
      notice(error.message);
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
  ]) {
    document.addEventListener(name, routePhysicalEvent, { capture: true, signal: lifetime.signal });
  }
  return {
    gateway,
    surface: registerTextSurface,
    block: registerBlockMenuSource,
    mount: mountInteractionOccurrence,
    bindCommand,
    keyScope: (occurrence) => mountsByOccurrence.get(occurrence).token,
    restoreFocus(occurrence, bookmark) {
      mountsByOccurrence
        .get(occurrence)
        ?.fields.get(bookmark.id)
        ?.surfacePort.restore(bookmark.anchor, bookmark.head);
    },
    dispose() {
      for (const p of popups) {
        p.close('disposed');
      }
      lifetime.abort();
    },
  };
}
