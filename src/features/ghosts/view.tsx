import { indexedResourceLookup, resourceOwner } from '../../block-tree/resource-identity';
import { For, Show, createEffect, createMemo, createSignal, onCleanup } from 'solid-js';
import type { BlockNode, JsonObject } from '../../block-tree/types';
import { contentLength, contentSlice, inlineText } from '../../block-tree/inline-sequence';
import { useReactiveView } from '../../reactive-editor/context';
import { BlockOutlet } from '../../rendering/block-outlet';
import { flowCellAt, retainInlineMarkers } from '../../rendering/character-address';
import type { ReactiveEditor } from '../../reactive-editor/editor';
import { deleteGhost, detach, documentOf, ghostAnchors, ghostEntries, restore } from './commands';
import { ghostMetadata, isGhostAnchor } from './model';
import { ghostSession, viewGhost } from './presentation';
import './view.css';

function preview(editor: ReactiveEditor, node: BlockNode, limit = 80) {
  const state = editor.repository.readState(),
    record = state.contents[node.contentKey];
  return inlineText(contentSlice(state, record, 0, Math.min(limit, contentLength(record))));
}

export function GhostDrawer(props: { doc: BlockNode }) {
  const { editor } = useReactiveView(),
    state = ghostSession(editor, props.doc);
  const [query, setQuery] = createSignal(''),
    [notice, setNotice] = createSignal('');
  const entries = createMemo(() => ghostEntries(editor, props.doc));
  const selected = createMemo(() => entries().find((n) => n.key === state.selected[0]()));
  const run = (action: () => void) => {
    try {
      action();
      setNotice('');
    } catch (e) {
      setNotice(String((e as Error).message));
    }
  };
  const matches = (node: BlockNode) => {
    const needle = query().trim().toLowerCase();
    if (!needle) return true;
    const p = (node.payload.standoffProperties as JsonObject[]) ?? [];
    return (
      preview(editor, node, Infinity).toLowerCase().includes(needle) ||
      p.some((a) =>
        [a.type, a.value, (a.metadata as JsonObject)?.entityName].some((v) =>
          String(v ?? '')
            .toLowerCase()
            .includes(needle),
        ),
      )
    );
  };
  return (
    <aside class="ghost-drawer" aria-label="Ghosts">
      <button aria-expanded={state.open[0]()} onClick={() => state.open[1]((v) => !v)}>
        Ghosts ({entries().length})
      </button>
      <Show when={state.open[0]()}>
        <section>
          <label>
            <input
              type="checkbox"
              checked={state.visible[0]()}
              onChange={(e) => state.visible[1](e.currentTarget.checked)}
            />{' '}
            Show Ghost Anchors
          </label>
          <input
            type="search"
            aria-label="Search retired text and annotations"
            placeholder="Find retired text, entities or claims"
            value={query()}
            onInput={(e) => setQuery(e.currentTarget.value)}
          />
          <Show when={state.insertion[0]()}>
            <p>
              Place the caret in the active text, then choose the Ghost action in its context menu.{' '}
              <button onClick={() => state.insertion[1](undefined)}>Cancel</button>
            </p>
          </Show>
          <ul>
            <For each={entries().filter(matches)}>
              {(node) => {
                const anchors = createMemo(() => ghostAnchors(editor, props.doc, String(node.payload.id)));
                return (
                  <li>
                    <button
                      aria-pressed={selected()?.key === node.key}
                      onClick={() => viewGhost(editor, props.doc, node.key)}
                    >
                      {preview(editor, node)}
                    </button>
                    <small>
                      {!anchors().length
                        ? 'Detached'
                        : anchors().some((a) => ghostMetadata(a.node.payload))
                          ? 'Nested'
                          : 'Anchored'}
                    </small>
                  </li>
                );
              }}
            </For>
          </ul>
          <Show when={selected()} keyed>
            {(node) => {
              const anchors = createMemo(() => ghostAnchors(editor, props.doc, String(node.payload.id)));
              const position = (ref: ReturnType<typeof anchors>[number]) => {
                const p = (
                  editor.repository.readState().contents[ref.node.contentKey].payload
                    .standoffProperties as JsonObject[]
                ).find((a) => isGhostAnchor(a) && a.id === ref.id);
                if (!p) throw Error('This anchor has moved.');
                return Number(p.start);
              };
              return (
                <article>
                  <header>Retired text · {ghostMetadata(node.payload)?.retiredAt.slice(0, 10)}</header>
                  <BlockOutlet nodeKey={node.key} />
                  <details>
                    <summary>Annotation history</summary>
                    <small>Source Block {ghostMetadata(node.payload)?.sourceBlockId}</small>
                    <ul>
                      <For
                        each={((node.payload.standoffProperties as JsonObject[]) ?? []).filter(
                          (p) => !p.isDeleted && !isGhostAnchor(p),
                        )}
                      >
                        {(p) => (
                          <li>
                            {String(p.type)} ·{' '}
                            {p.ghostOrigin
                              ? (p.ghostOrigin as JsonObject).clipped
                                ? 'Inherited fragment'
                                : 'Inherited'
                              : 'Retrospective'}
                          </li>
                        )}
                      </For>
                    </ul>
                  </details>
                  <For each={anchors()}>
                    {(ref) => (
                      <>
                        <button
                          onClick={() =>
                            run(() => {
                              const at = position(ref);
                              if (ghostMetadata(ref.node.payload)) viewGhost(editor, props.doc, ref.node.key);
                              editor.focus.request(ref.node.key, {
                                caret: { start: at, end: at, direction: 'none' },
                                reveal: true,
                              });
                            })
                          }
                        >
                          Go to anchor
                        </button>
                        <button onClick={() => run(() => detach(editor, ref.node.key, ref.id))}>
                          Detach anchor
                        </button>
                        <Show when={!ghostMetadata(ref.node.payload)}>
                          <button
                            onClick={() => run(() => restore(editor, node.key, ref.node.key, position(ref)))}
                          >
                            Restore at anchor
                          </button>
                        </Show>
                      </>
                    )}
                  </For>
                  <Show when={!anchors().length}>
                    <button onClick={() => state.insertion[1]({ key: node.key, action: 'attach' })}>
                      Reattach at caret…
                    </button>
                  </Show>
                  <button onClick={() => state.insertion[1]({ key: node.key, action: 'restore' })}>
                    Restore at caret…
                  </button>
                  <button
                    onClick={() => run(() => deleteGhost(editor, node.key, (msg) => window.confirm(msg)))}
                  >
                    Delete Ghost Block…
                  </button>
                </article>
              );
            }}
          </Show>
          <Show when={notice()}>
            <p role="status">{notice()}</p>
          </Show>
        </section>
      </Show>
    </aside>
  );
}

export function GhostMarkers(props: {
  source: BlockNode;
  flow: HTMLElement;
  annotations: readonly JsonObject[];
  presented: (i: number) => number;
}) {
  const { editor } = useReactiveView(),
    doc = documentOf(editor, props.source);
  if (!doc) return null;
  const state = ghostSession(editor, doc),
    buttons = new Map<string, HTMLButtonElement>();
  const [active, setActive] = createSignal<string>(),
    [error, setError] = createSignal('');
  const groups = createMemo(() => {
    const list = new Map<number, JsonObject[]>();
    if (state.visible[0]())
      for (const p of props.annotations)
        if (isGhostAnchor(p)) {
          const index = props.presented(Number(p.start));
          const group = list.get(index) ?? [];
          group.push(p);
          list.set(index, group);
        }
    return [...list].map(([index, items]) => ({ index, items, key: String(items[0].id) }));
  });
  const resolve = (p: JsonObject) => {
    // Transcluded paragraphs can be displayed in another Document. Resolve
    // their canonical registry only when the reader inspects the marker.
    const local = ghostEntries(editor,doc).find(n=>n.payload.id===p.value);
    if (local) return local;
    const repo = editor.repository;
    const owner = resourceOwner(repo.readState(), props.source.contentKey, indexedResourceLookup(repo));
    if (!owner || owner.key===doc.contentKey) return;
    for (const view of editor.projections.values()) {
      for (const sourceDoc of view.nodesForContent(owner.key)) {
        const ghost = ghostEntries(editor,sourceDoc).find(n=>n.payload.id===p.value);
        if (ghost) return ghost;
      }
    }
  };
  const release = retainInlineMarkers(props.flow);
  createEffect(() => {
    const retained = new Set<string>();
    for (const { index, items, key } of groups()) {
      retained.add(key);
      let button = buttons.get(key);
      if (!button) {
        button = document.createElement('button');
        button.type = 'button';
        button.contentEditable = 'false';
        button.className = 'ghost-marker';
        button.dataset.inlineMarker = '';
        button.onpointerdown = (e) => e.stopPropagation();
        button.onkeydown = (e) => {
          if ([' ', 'Enter'].includes(e.key)) {
            e.preventDefault();
            e.stopPropagation();
            button!.click();
          }
        };
        buttons.set(key, button);
      }
      const label = `Retired text · ${items.length} Ghost Block${items.length === 1 ? '' : 's'}`;
      button.setAttribute('aria-label', label);
      button.onpointerenter = button.onfocus = () => {
        const n = resolve(items[0]);
        button!.title = label + (n ? ' · ' + preview(editor, n) : '');
      };
      button.onclick = (e) => {
        e.stopPropagation();
        setError('');
        setActive((v) => (v === key ? undefined : key));
      };
      const next = flowCellAt(props.flow, index) ?? null;
      if (button.parentNode !== props.flow || button.nextElementSibling !== next)
        props.flow.insertBefore(button, next);
    }
    for (const [key, button] of buttons)
      if (!retained.has(key)) {
        button.remove();
        buttons.delete(key);
      }
  });
  onCleanup(() => {
    for (const button of buttons.values()) button.remove();
    release();
  });
  return (
    <Show when={groups().find((g) => g.key === active())}>
      {(group) => (
        <aside
          class="ghost-popover"
          aria-label="Ghost Anchor actions"
          onKeyDown={(e) => {
            if (e.key === 'Escape') {
              buttons.get(group().key)?.focus();
              setActive(undefined);
            }
          }}
        >
          <For each={group().items}>
            {(p) => (
              <Show when={resolve(p)} keyed fallback={<p>Open the source Document to inspect this Ghost Block.</p>}>
                {(node) => (
                  <div>
                    <span>{preview(editor, node)}</span>
                    <button
                      onClick={() => {
                        viewGhost(editor, documentOf(editor,node)!, node.key);
                        setActive(undefined);
                      }}
                    >
                      View Ghost Block
                    </button>
                    <button onClick={() => detach(editor, props.source.key, String(p.id))}>
                      Detach Ghost Anchor
                    </button>
                    <button
                      onClick={() => {
                        try {
                          deleteGhost(editor, node.key, (msg) => window.confirm(msg));
                        } catch (e) {
                          setError((e as Error).message);
                        }
                      }}
                    >
                      Delete Ghost Block and anchor…
                    </button>
                  </div>
                )}
              </Show>
            )}
          </For>
          <button
            onClick={() => {
              buttons.get(group().key)?.focus();
              setActive(undefined);
            }}
          >
            Close
          </button>
          <span role="status">{error()}</span>
        </aside>
      )}
    </Show>
  );
}
