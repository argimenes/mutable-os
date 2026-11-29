import { For, Show, createEffect, createSignal, untrack, onCleanup, type Component } from 'solid-js';
import type { ReactiveEditor } from '../../reactive-editor/editor';
import { CardexDetailPane } from '../cardex/details';
import { collectDocumentEntities } from '../entity-references/document-entities';
import { searchEntities } from '../entity-references/read-only-search';
import { captureTextSelection } from '../../runtime/selection-snapshot';
import { rangesToPositionMarkers } from '../../feature-api';
import type { CanonicalEntity } from '../../feature-api/entities';
import type { Edge, PivotAnchor, PivotSession } from './model';
import { anchorAt, resolveAnchor } from './model';

export interface PivotContext {
  host: ReactiveEditor;
  session: PivotSession;
  anchor: PivotAnchor;
  vault: string;
  active: boolean;
  call: (request: unknown, signal?: AbortSignal) => Promise<any>;
  notice: (message: string) => void;
  verifyVault: () => Promise<string>;
  lookup: (id: string) => Promise<CanonicalEntity | undefined>;
  pick: (receive: (id: string) => void) => void;
}
export interface PivotPanelContribution {
  id: string;
  title: string;
  edge: Edge;
  scope: 'entity' | 'mention';
  supports?: (anchor: PivotAnchor, entityType?: string) => boolean;
  synopsis: (row: Summary | undefined) => string;
  workspace: Component<PivotContext>;
}
const count = (n: number, one: string, many = one + 's') => n + ' ' + (n === 1 ? one : many);
export interface Summary {
  name: string;
  displayName: string;
  typename?: string;
  mentions: number;
  documents: number;
  claims: number;
  relationships: number;
  traits: number;
  deletedUtc?: string;
}
function SearchTarget(props: { context: PivotContext; choose: (id: string) => void }) {
  const [query, setQuery] = createSignal(''),
    [rows, setRows] = createSignal<{ id: string; name: string }[]>([]),
    [open, setOpen] = createSignal(false);
  const service = props.context.session.api.entities?.(props.context.anchor.nodeKey);
  let controller: AbortController | undefined;
  onCleanup(() => {
    controller?.abort();
    service?.dispose();
  });
  createEffect(() => {
    if (!props.context.active || !open()) controller?.abort();
  });
  const search = async () => {
    controller?.abort();
    const request = (controller = new AbortController());
    setRows([]);
    try {
      if (!service) throw Error('Entity search unavailable.');
      const r = await searchEntities(
        service,
        { query: query().trim(), stream: 'name', scope: 'vault', match: 'partial' },
        request.signal,
      );
      if (!request.signal.aborted) {
        setRows(r.candidates.slice(0, 30));
        if (!r.candidates.length) props.context.notice('No matching entities.');
      }
    } catch (e) {
      if (!request.signal.aborted) props.context.notice(String(e));
    }
  };
  return (
    <div>
      <button type="button" aria-expanded={open()} onClick={() => setOpen(!open())}>
        Find entity by name
      </button>
      <Show when={open()}>
        <label>
          Entity name
          <input
            value={query()}
            onInput={(e) => {
              controller?.abort();
              setRows([]);
              setQuery(e.currentTarget.value);
            }}
          />
        </label>
        <button type="button" disabled={!query().trim()} onClick={() => void search()}>
          Search Vault
        </button>
        <For each={rows()}>
          {(r) => (
            <button
              type="button"
              title={r.id}
              onClick={() => {
                props.choose(r.id);
                setOpen(false);
              }}
            >
              {r.name}
            </button>
          )}
        </For>
      </Show>
    </div>
  );
}
function LiveMentions(props: PivotContext) {
  const api = props.session.api;
  const owner = 'pivot-concertina:' + props.anchor.nodeKey;
  const [presenting, setPresenting] = createSignal(false);
  const [localRows, setLocalRows] = createSignal<
    ReturnType<typeof collectDocumentEntities>['rows'][number]['ranges']
  >([]);
  const [local, setLocal] = createSignal(false),
    [page, setPage] = createSignal(0);
  const current = () =>
    collectDocumentEntities(api, props.anchor.nodeKey).rows.find((row) => row.id === props.anchor.entityId)
      ?.ranges ?? [];
  const highlight = api.decorations(owner);
  const stop = () => {
    api.concertina.clear(owner);
    highlight.clear();
    setPresenting(false);
  };
  onCleanup(() => {
    stop();
    highlight.dispose();
  });
  const action = (fn: () => void) => {
    try {
      fn();
    } catch (e) {
      props.notice(String(e));
    }
  };
  const present = () => {
    const scope = api.scope(props.anchor.nodeKey, 'page');
    const ranges = current().filter((r) => api.scope(r.nodeKey, 'page').rootKey === scope.rootKey);
    if (!ranges.length) throw Error('No live mentions on this page.');
    const markers = rangesToPositionMarkers(props.anchor.entityId, ranges);
    api.concertina.activate(owner, scope, markers, markers[0].id, () => {
      highlight.clear();
      setPresenting(false);
    });
    highlight.ranges(ranges, { type: 'editor/entity-concertina', fill: '#ffe34d', priority: 19 });
    setPresenting(true);
  };
  const toggle = () => (presenting() ? stop() : present());
  let resume = false;
  createEffect(() => {
    const active = props.active;
    untrack(() => {
      if (!active) {
        resume = presenting();
        stop();
      } else if (resume) {
        resume = false;
        action(present);
      }
    });
  });
  const addSelection = () => {
    const selection = captureTextSelection(
      document,
      props.host.mounts,
      props.host.crossText,
      props.host.textRanges,
    );
    if (!selection?.ranges.length) throw Error('Pin the Pivot and select text in this document first.');
    const scope = api.scope(props.anchor.nodeKey, 'document');
    if (selection.ranges.some((r) => api.scope(r.nodeKey, 'document').rootKey !== scope.rootKey))
      throw Error('Choose text in the anchor document.');
    api.annotate(
      [selection.ranges],
      'codex/entity-reference',
      props.anchor.entityId,
      { entityId: props.anchor.entityId },
      api.revision(),
      'Link selection to Pivot entity',
    );
  };
  return (
    <>
      <div class="pivot-actions">
        <button onClick={() => action(toggle)} aria-pressed={presenting()}>
          Concertina
        </button>
        <button onPointerDown={(e) => e.preventDefault()} onClick={() => action(addSelection)}>
          Link selected text
        </button>
        <button
          onClick={() =>
            action(() => {
              setLocalRows(current());
              setPage(0);
              setLocal(!local());
            })
          }
        >
          Current document
        </button>
      </div>
      <Show when={local()}>
        <p>{localRows().length} live ranges</p>
        <For each={localRows().slice(page() * 20, page() * 20 + 20)}>
          {(r) => (
            <button
              onClick={() =>
                action(() => {
                  const fresh = current().find(
                    (v) => v.nodeKey === r.nodeKey && v.propertyId === r.propertyId,
                  );
                  if (!fresh) throw Error('This occurrence has changed.');
                  highlight.ranges([fresh], {
                    type: 'editor/entity-list-preview',
                    fill: '#ffe34d',
                    priority: 20,
                  });
                  void api.revealMarker(
                    rangesToPositionMarkers(props.anchor.entityId, [fresh])[0],
                    () => props.active,
                  );
                })
              }
            >
              Show passage · {r.start + 1}–{r.end}
            </button>
          )}
        </For>
        <button disabled={!page()} onClick={() => setPage(page() - 1)}>
          Previous
        </button>
        <button disabled={(page() + 1) * 20 >= localRows().length} onClick={() => setPage(page() + 1)}>
          Next
        </button>
      </Show>
    </>
  );
}
function Detail(props: PivotContext & { tab: string; claimType?: string }) {
  const follow = async (id: string) => {
    try {
      const vault = await props.verifyVault();
      if (!props.active || props.session.picking()) return;
      const api = props.session.api;
      const ranges =
        collectDocumentEntities(api, props.anchor.nodeKey).rows.find((row) => row.id === id)?.ranges ?? [];
      for (const range of ranges) {
        const target = anchorAt(props.host, range.nodeKey, range.start, undefined, id);
        if (!target) continue;
        const entity = api.entities?.(target.nodeKey);
        try {
          if ((await entity?.historyScope?.()) !== vault) continue;
        } finally {
          entity?.dispose();
        }
        if (!props.active || (await props.verifyVault()) !== vault || !resolveAnchor(props.host, target))
          return;
        props.session.open(target);
        const selected = props.session.anchor();
        if (selected?.nodeKey === target.nodeKey && selected.propertyId === target.propertyId)
          await api.revealMarker(
            rangesToPositionMarkers(id, [range])[0],
            () => props.session.anchor() === selected,
          );
        return;
      }
      await props.host.commandRegistry.execute('cardex.entity.open', {
        targetKey: props.anchor.nodeKey,
        args: { id, vault },
      });
    } catch (error) {
      props.notice(String(error));
    }
  };

  return (
    <>
      <Show when={props.tab === 'Mentions'}>
        <LiveMentions {...props} />
      </Show>
      <CardexDetailPane
        host={props.host}
        id={props.anchor.entityId}
        vault={props.vault}
        tab={props.tab}
        active={props.active}
        call={props.call}
        notice={props.notice}
        claimType={props.claimType}
        anchorLocked
        pickTarget={props.pick}
        followEntity={(id) => void follow(id)}
        targetSearch={(choose) => <SearchTarget context={props} choose={choose} />}
        pendingChanged={(value) => {
          props.session.work('draft', props.claimType ?? props.tab, value);
        }}
        writingChanged={(value) => {
          props.session.work('write', props.claimType ?? props.tab, value);
        }}
      />
    </>
  );
}
function Binding(props: PivotContext) {
  const [target, setTarget] = createSignal(''),
    [busy, setBusy] = createSignal(false);
  const set = (value: string) => {
    setTarget(value);
    props.session.work('draft', 'binding', !!value);
  };
  const edit = async (unbind: boolean) => {
    if (busy()) return;
    setBusy(true);
    props.session.work('write', 'binding', true);
    try {
      const entity = !unbind ? await props.lookup(target()) : undefined;
      if (!unbind && (!entity || entity.deletedUtc)) throw Error('Choose an active entity in this Vault.');
      const a = props.anchor,
        r = resolveAnchor(props.host, a);
      if (!r) throw Error('The original mention has changed.');
      if (props.host.mounts.get(a.nodeKey)?.inputPolicy !== 'standoff')
        throw Error('This passage is read-only.');
      if (
        !unbind &&
        r.raw.annotationId &&
        !window.confirm('Re-link all segments sharing this annotation definition in the document?')
      )
        return;
      props.host.linkedAnnotations.edit(
        a.nodeKey,
        r.index,
        r.raw,
        unbind
          ? 'delete'
          : {
              start: r.start,
              end: r.end - 1,
              value: entity!.id,
              metadata: {
                ...(props.host.linkedAnnotations.resolve(r.raw, a.contentKey).metadata as object),
                entityId: entity!.id,
                entityName: entity!.name,
              },
            },
      );
      set('');
      props.session.fold();
      props.host.mounts.get(a.nodeKey)?.focus();
    } catch (e) {
      props.notice(String(e));
    } finally {
      setBusy(false);
      props.session.work('write', 'binding', false);
    }
  };
  return (
    <div>
      <p>Document annotation · {props.anchor.propertyId}</p>
      <p>Unbinding keeps the text and graph entity. Document Undo restores the link.</p>
      <button disabled={busy()} onClick={() => void edit(true)}>
        Unbind this occurrence
      </button>
      <label>
        Replacement entity GUID
        <input value={target()} onInput={(e) => set(e.currentTarget.value)} />
      </label>
      <SearchTarget context={props} choose={set} />
      <button onClick={() => props.pick(set)}>Choose a linked mention</button>
      <button disabled={busy() || !target()} onClick={() => void edit(false)}>
        Re-link annotation
      </button>
    </div>
  );
}
const [contributions, setContributions] = createSignal<readonly PivotPanelContribution[]>([]);
export const pivotPanels = contributions;
export function registerPivotPanel(panel: PivotPanelContribution) {
  if (contributions().some((p) => p.id === panel.id))
    throw Error('Pivot perspective already registered: ' + panel.id);
  setContributions((list) => [...list, panel]);
  return () => setContributions((list) => list.filter((p) => p !== panel));
}
for (const [id, title, edge, key, tab] of [
  ['mentions', 'Mentions', 'north', 'mentions', 'Mentions'],
  ['claims', 'Claims', 'west', 'claims', 'Claims'],
  ['relations', 'Relations', 'east', 'relationships', 'Relationships'],
  ['sources', 'Provenance', 'south', 'documents', 'Documents'],
] as const)
  registerPivotPanel({
    id,
    title,
    edge,
    scope: 'entity',
    synopsis: (r) =>
      r
        ? id === 'mentions'
          ? `${r.mentions} · ${count(r.documents, 'document')}`
          : id === 'sources'
            ? count(r.documents, 'source')
            : count(r[key], key === 'claims' ? 'statement' : 'connection')
        : 'Loading…',
    workspace: (p) => <Detail {...p} tab={tab} />,
  });
registerPivotPanel({
  id: 'traits',
  title: 'Traits',
  scope: 'entity',
  edge: 'west',
  synopsis: (r) => (r ? count(r.traits, 'claim') + ' of type Trait' : 'Loading…'),
  workspace: (p) => <Detail {...p} tab="Claims" claimType="Trait" />,
});
registerPivotPanel({
  id: 'binding',
  title: 'Binding',
  scope: 'mention',
  edge: 'south',
  synopsis: () => 'This textual occurrence',
  workspace: Binding,
});
