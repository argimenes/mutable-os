import { watchSemanticChanges } from '../../feature-api/semantic-changes';
import { For, Show, createEffect, createMemo, createSignal, onCleanup, onMount, untrack } from 'solid-js';
import { Dynamic } from 'solid-js/web';
import type { ReactiveEditor } from '../../reactive-editor/editor';
import { ApplicationSurfacePortal } from '../../rendering/window-manager';
import { cardexRequest } from '../cardex/service';
import { resolveAnchor, sessionFor, type PivotAnchor, type PivotSession, type Edge } from './model';
import { anchorGeometry } from './geometry';
import { pivotLayout } from './layout';
import { pivotPanels, type Summary, type PivotPanelContribution } from './panels';
import './pivot.css';

function Instrument(props: { host: ReactiveEditor; session: PivotSession; anchor: PivotAnchor }) {
  const { host, session, anchor } = props;
  let root!: HTMLDivElement, actionsButton: HTMLButtonElement | undefined;
  const geometry = anchorGeometry(host, session, anchor, () => root);
  const [scope, setScope] = createSignal<'entity' | 'mention'>('entity'),
    [pinned, setPinned] = createSignal(false);
  const [open, setOpen] = createSignal<ReadonlySet<string>>(new Set()),
    [visited, setVisited] = createSignal<ReadonlySet<string>>(new Set());
  const [choices, setChoices] = createSignal<Partial<Record<Edge, string>>>({});
  const [vault, setVault] = createSignal(''),
    [summary, setSummary] = createSignal<Summary>(),
    [status, setStatus] = createSignal('');
  const [menuOpen, setMenuOpen] = createSignal(false);
  const [readError, setReadError] = createSignal(false);
  const entity = session.api.entities?.(anchor.nodeKey);
  const lifetime = new AbortController();
  if (anchor.runtimeId) {
    const lease = host.annotationIdentities.acquire(anchor.contentKey);
    onCleanup(lease.dispose);
  }
  let summaryRequest: AbortController | undefined;
  const notice = (s: string) => setStatus(s);
  const timed = async <T,>(name: string, work: () => Promise<T>) => {
    const start = performance.now();
    try {
      return await work();
    } finally {
      session.record(name, start);
    }
  };
  const verifyVault = async () => {
    const root = await entity?.historyScope?.();
    lifetime.signal.throwIfAborted();
    if (!root || (vault() && root !== vault()))
      throw Error('The anchor Vault changed. Reopen the Pivot in its current Vault.');
    if (!resolveAnchor(host, anchor)) throw Error('The original mention is unavailable.');
    return root;
  };
  const call = async (request: any, signal?: AbortSignal) => {
    const root = await verifyVault();
    signal?.throwIfAborted();
    const mutation = request.op === 'semantic' && request.command?.op !== 'get';
    const result = await timed(
      mutation ? 'mutation' : request.op === 'synopsis' ? 'synopsis' : 'workspace',
      () => cardexRequest(root, request, signal ?? lifetime.signal),
    );
    if (!mutation) {
      signal?.throwIfAborted();
      if ((await verifyVault()) !== root) throw Error('The anchor Vault changed during this read.');
    }
    return result;
  };
  const load = async () => {
    summaryRequest?.abort();
    const request = (summaryRequest = new AbortController());
    try {
      const root = await verifyVault();
      if (request.signal.aborted) return;
      setVault(root);
      const row = await call({ op: 'synopsis', id: anchor.entityId }, request.signal);
      if (request.signal.aborted) return;
      if (!row) throw Error('This linked entity is unavailable in the anchor Vault.');
      setSummary(row);
      setReadError(false);
    } catch (e) {
      if (!request.signal.aborted && !lifetime.signal.aborted) {
        setReadError(true);
        notice(String(e));
      }
    } finally {
      if (summaryRequest === request) summaryRequest = undefined;
    }
  };
  let refreshNeeded = true;
  createEffect(() => {
    if (session.visible() && refreshNeeded) {
      refreshNeeded = false;
      untrack(() => void load());
    } else if (!session.visible() && summaryRequest) {
      summaryRequest.abort();
      refreshNeeded = true;
    }
  });
  onCleanup(
    watchSemanticChanges((root, _kind, ids) => {
      if (root === vault() && (!ids || ids.includes(anchor.entityId))) {
        if (session.visible()) void load();
        else refreshNeeded = true;
      }
    }),
  );
  onCleanup(() => {
    lifetime.abort();
    summaryRequest?.abort();
    entity?.dispose();
  });
  const applicable = createMemo(() =>
    pivotPanels().filter(
      (p) => p.scope === scope() && (!p.supports || p.supports(anchor, summary()?.typename)),
    ),
  );
  const shown = createMemo(() =>
    applicable().filter(
      (p) => p.id === (choices()[p.edge] ?? applicable().find((v) => v.edge === p.edge)?.id),
    ),
  );
  const actionsPanel = () => shown()[0];
  const layout = createMemo(() => {
    const g = geometry();
    return (
      g &&
      pivotLayout(
        { left: g.passageLeft, top: g.passageTop, width: g.passageWidth, height: g.passageHeight },
        g.width,
        g.height,
        new Set(
          shown()
            .filter((p) => open().has(p.id) || (p === actionsPanel() && (menuOpen() || !!status())))
            .map((p) => p.edge),
        ),
      )
    );
  });
  const active = (p: PivotPanelContribution) =>
    session.visible() && !!geometry() && shown().includes(p) && open().has(p.id);
  const toggle = (id: string) => {
    const opening = !open().has(id),
      start = performance.now();
    setOpen((before) => {
      const next = new Set(before);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
    if (!visited().has(id)) setVisited((prev) => new Set([...prev, id]));
    if (opening) queueMicrotask(() => session.record('expansion', start));
  };
  const fold = (restore: boolean) => {
    session.fold();
    if (!restore) return;
    const handle = host.mounts.get(anchor.nodeKey),
      range = resolveAnchor(host, anchor);
    handle?.focus();
    if (range && !handle?.captureInlineSelection?.())
      handle?.restoreInlineSelection?.({ anchor: range.start, head: range.start });
  };
  const pick = (receive: (id: string) => void) => {
    setPinned(true);
    session.setPicking(() => (candidate: PivotAnchor) => {
      const selected = session.api.entities?.(candidate.nodeKey);
      void Promise.all([verifyVault(), selected?.historyScope?.()])
        .then(([expected, actual]) => {
          lifetime.signal.throwIfAborted();
          if (expected !== actual || !resolveAnchor(host, candidate))
            throw Error('Choose a linked entity in the same Vault.');
          receive(candidate.entityId);
          notice('');
        })
        .catch((e) => {
          if (!lifetime.signal.aborted) notice(String(e));
        })
        .finally(() => selected?.dispose());
    });
    notice('Select a linked mention in the document. Escape cancels selection.');
  };
  const handleEscape = (e: KeyboardEvent) => {
    if (e.key !== 'Escape' || e.isComposing || !session.visible()) return;
    if (
      e.target instanceof Element &&
      e.target.closest('input,textarea,select,[contenteditable=true]') &&
      root.contains(e.target)
    ) {
      e.stopPropagation();
      (e.target as HTMLElement).blur();
      actionsButton?.focus();
      return;
    }
    if (menuOpen()) {
      setMenuOpen(false);
      actionsButton?.focus({ preventScroll: true });
    } else if (session.picking()) {
      session.setPicking(undefined);
      notice('');
    } else if (open().size) {
      setOpen(new Set<string>());
      if (root.contains(e.target as Node)) actionsButton?.focus();
    } else fold(true);
    e.stopPropagation();
    e.preventDefault();
  };
  onMount(() => {
    const stop = host.mounts.register('pivot:' + anchor.nodeKey, {
      root,
      focusElement: root,
      inputPolicy: 'opaque-widget',
      editorInput: { ownership: 'self-managed', root, readContext: () => 'auxiliary' },
      focus: () => actionsButton?.focus(),
    });
    const outside = (e: PointerEvent) => {
      if (!session.visible()) return;
      const target = e.target;
      if (menuOpen() && !(target instanceof Element && target.closest('.pivot-menu, .pivot-actions-button')))
        setMenuOpen(false);
      if (pinned() || session.picking() || root.contains(target as Node) || e.altKey) return;
      const g = geometry(),
        opening = layout()?.opening;
      if (g && opening) {
        const x = e.clientX - g.left,
          y = e.clientY - g.top;
        if (
          x >= opening.left &&
          x <= opening.left + opening.width &&
          y >= opening.top &&
          y <= opening.top + opening.height
        ) {
          const hit = host.mounts.resolveEvent(e);
          if (hit && host.node(hit.nodeKey)?.viewId === anchor.viewId) return;
        }
      }
      fold(false);
    };
    const escape = (e: KeyboardEvent) => {
      if (!session.visible() || root.contains(e.target as Node)) return;
      if (host.mounts.resolveEvent(e)?.nodeKey === anchor.nodeKey) handleEscape(e);
    };
    document.addEventListener('pointerdown', outside, true);
    document.addEventListener('keydown', escape, true);
    const windowId = host.windowManager?.ownerForNode(anchor.nodeKey);
    const guard = () =>
      !session.writes.size &&
      (!session.drafts.size || window.confirm('Discard unfinished Pivot edits and close this window?'));
    if (windowId) onCleanup(host.windowManager!.lifecycle.guard(windowId, guard));
    // Flint tabs use the owning document session's slot for guarded closure.
    // Install only while work is pending so a clean folded Pivot permits host transfer.
    createEffect(() => {
      if (!session.hasWork()) return;
      const slot = host.documentSessions?.forNode(anchor.nodeKey)?.host.slotKey;
      if (!slot || slot === windowId) return;
      const previous = host.viewCloseGuards.get(slot);
      const combined = (signal?: AbortSignal) => {
        const allowed = previous?.(signal) ?? true;
        return allowed instanceof Promise
          ? allowed.then((ok) => ok && !signal?.aborted && guard())
          : allowed && guard();
      };
      host.viewCloseGuards.set(slot, combined);
      onCleanup(() => {
        if (host.viewCloseGuards.get(slot) === combined) {
          if (previous) host.viewCloseGuards.set(slot, previous);
          else host.viewCloseGuards.delete(slot);
        }
      });
    });
    const unload = (e: BeforeUnloadEvent) => {
      if (session.drafts.size || session.writes.size) {
        e.preventDefault();
        e.returnValue = '';
      }
    };
    window.addEventListener('beforeunload', unload);
    onCleanup(() => {
      stop();
      document.removeEventListener('pointerdown', outside, true);
      document.removeEventListener('keydown', escape, true);
      window.removeEventListener('beforeunload', unload);
    });
  });
  const panel = (p: PivotPanelContribution) => {
    const displayed = () => shown().includes(p);
    const box = () => layout()?.boxes.get(p.edge);
    return (
      <section
        class="pivot-panel"
        hidden={!displayed()}
        data-edge={p.edge}
        data-expanded={open().has(p.id) || (p === actionsPanel() && (menuOpen() || !!status()))}
        style={
          box()
            ? {
                position: 'absolute',
                left: box()!.left + 'px',
                top: box()!.top + 'px',
                width: box()!.width + 'px',
                height: box()!.height + 'px',
              }
            : undefined
        }
      >
        <button class="pivot-heading" aria-expanded={open().has(p.id)} onClick={() => toggle(p.id)}>
          <strong>{p.title}</strong>
          <span class="pivot-chevron" aria-hidden="true">
            {
              (open().has(p.id)
                ? { north: '⌄', south: '⌃', west: '›', east: '‹' }
                : { north: '⌃', south: '⌄', west: '‹', east: '›' })[p.edge]
            }
          </span>
          <small>{readError() && p.scope === 'entity' ? 'Counts unavailable' : p.synopsis(summary())}</small>
        </button>
        <Show when={p === actionsPanel()}>
          <button
            class="pivot-actions-button"
            ref={(el) => (actionsButton = el)}
            aria-label="Pivot actions"
            title="Pivot actions"
            aria-expanded={menuOpen()}
            onClick={() => setMenuOpen(!menuOpen())}
          >
            ⋯
          </button>
          <Show when={menuOpen()}>
            {' '}
            <div
              class="pivot-menu"
              role="group"
              aria-label="Pivot actions"
              onClick={(e) => {
                if ((e.target as Element).closest('button')) {
                  setMenuOpen(false);
                  if (session.visible()) actionsButton?.focus({ preventScroll: true });
                }
              }}
            >
              <button onClick={() => setScope(scope() === 'entity' ? 'mention' : 'entity')}>
                {scope() === 'entity' ? 'Inspect mention binding' : 'Show entity perspectives'}
              </button>
              <button onClick={() => fold(true)}>Fold away Pivot</button>
              <button aria-pressed={pinned()} onClick={() => setPinned(!pinned())}>
                Pin
              </button>
              <button
                title="Collapse all panels"
                aria-label="Collapse all panels"
                onClick={() => setOpen(new Set<string>())}
              >
                Collapse all panels
              </button>
              <button
                onClick={() =>
                  void verifyVault()
                    .then((vault) =>
                      host.commandRegistry.execute('cardex.entity.open', {
                        targetKey: anchor.nodeKey,
                        args: { id: anchor.entityId, vault },
                      }),
                    )
                    .catch((e) => notice(String(e)))
                }
              >
                Edit identity in CARDex
              </button>
              <For
                each={applicable().filter((p) => applicable().filter((q) => q.edge === p.edge).length > 1)}
              >
                {(p) => (
                  <button onClick={() => setChoices((v) => ({ ...v, [p.edge]: p.id }))}>{p.title}</button>
                )}
              </For>
            </div>
          </Show>
          <Show when={status() && !menuOpen()}>
            {' '}
            <aside class="pivot-status" role="status">
              {status()}{' '}
              <Show when={readError()}>
                <button onClick={() => void load()}>Retry</button>
              </Show>
              <button aria-label="Dismiss message" onClick={() => notice('')}>
                ×
              </button>
            </aside>
          </Show>
        </Show>
        <div class="pivot-body" hidden={!open().has(p.id) || (p === actionsPanel() && menuOpen())}>
          <Show when={visited().has(p.id)}>
            <Dynamic
              component={p.workspace}
              host={host}
              session={session}
              anchor={anchor}
              active={active(p)}
              vault={vault()}
              call={call}
              notice={notice}
              verifyVault={verifyVault}
              lookup={async (id: string) => {
                const root = await verifyVault();
                const result = await entity?.get(id);
                if ((await verifyVault()) !== root)
                  throw Error('The anchor Vault changed during entity lookup.');
                return result;
              }}
              pick={pick}
            />
          </Show>
        </div>
      </section>
    );
  };
  createEffect(() => {
    if (!session.visible()) setMenuOpen(false);
  });
  return (
    <div
      ref={root}
      class="pivot-layer"
      hidden={!geometry()}
      inert={!session.visible()}
      data-deployed={session.visible()}
      aria-label="The Pivot"
      role="region"
      data-native-context-menu
      data-native-input
      on:keydown={(e) => {
        handleEscape(e);
        e.stopPropagation();
      }}
      style={{
        left: (geometry()?.left ?? 0) + 'px',
        top: (geometry()?.top ?? 0) + 'px',
        width: (geometry()?.width ?? 0) + 'px',
        '--pivot-x': (geometry()?.x ?? 0) + 'px',
        '--pivot-y': (geometry()?.y ?? 0) + 'px',
        height: (geometry()?.height ?? 0) + 'px',
      }}
    >
      <div
        class="pivot-panels"
        data-docked={!!layout()?.dock}
        style={
          layout()?.dock
            ? {
                left: layout()!.dock!.left + 'px',
                top: layout()!.dock!.top + 'px',
                width: layout()!.dock!.width + 'px',
                'max-height': layout()!.dock!.height + 'px',
              }
            : undefined
        }
      >
        <For each={pivotPanels()}>{panel}</For>
      </div>
    </div>
  );
}
export function PivotLayer(props: { host: ReactiveEditor; viewId: string }) {
  const session = sessionFor(props.host);
  if (!session) return null;
  return (
    <Show when={session.anchor()?.viewId === props.viewId && session.anchor()} keyed>
      {(anchor) => (
        <ApplicationSurfacePortal editor={props.host} sourceViewId={props.viewId} ownerKey={anchor.nodeKey}>
          <Instrument host={props.host} session={session} anchor={anchor} />
        </ApplicationSurfacePortal>
      )}
    </Show>
  );
}
