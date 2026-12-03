import { createEffect, createMemo, createSignal, For, onCleanup, onMount, Show } from 'solid-js';
import {
  IconFolder,
  IconFile,
  IconSearch,
  IconX,
  IconPlus,
  IconChevronUp,
  IconArrowLeft,
} from '@tabler/icons-solidjs';
import {
  bytesOf,
  enumerate,
  filePickers,
  folderUpload,
  formatOf,
  type WorkingFolder,
  prefer,
  preference,
  remember,
  remembered,
  type MaterialEntry,
  type MaterialFiles,
} from './material-files';
export type Pick = { entry: MaterialEntry; card: boolean; importMarkdown?: boolean };
type Scope = 'folder' | 'descendants' | 'locations';

export function MaterialBrowser(props: {
  files: MaterialFiles;
  workingFolder(signal: AbortSignal): Promise<WorkingFolder | undefined>;
  search: boolean;
  initial?: MaterialEntry[];
  indexStatus?: string;
  present(entry: MaterialEntry): boolean;
  reveal(entry: MaterialEntry, signal: AbortSignal): Promise<void>;
  drag(transfer: DataTransfer, apply: () => void): void;
  endDrag(): void;
  close(): void;
  add(
    items: Pick[],
    signal: AbortSignal,
  ): Promise<{ added: string[]; rejected: string[]; available?: string[] }>;
}) {
  const files = props.files;
  const [managed, setManaged] = createSignal<MaterialEntry>();
  const [lastTrail, setLastTrail] = createSignal<MaterialEntry[]>();
  let folderScope: string | undefined;
  let successfulTrail: MaterialEntry[] | undefined;
  const recent: MaterialEntry = { key: 'recent', name: 'Recent', path: 'Recent', directory: true };
  const [history, trail] = createSignal<MaterialEntry[]>([recent]),
    [prior, backlog] = createSignal<MaterialEntry[][]>([]);
  const current = () => history().at(-1)!;
  const [query, search] = createSignal(''),
    [filter, filterBy] = createSignal('All'),
    [scope, setScope] = createSignal<Scope>('folder');
  const [rows, setRows] = createSignal<MaterialEntry[]>([]),
    [loading, busy] = createSignal(false),
    [issues, problem] = createSignal('');
  const [selected, select] = createSignal<Pick[]>(
    (props.initial ?? []).map((entry) => ({ entry, card: false })),
  );
  const [revision, refresh] = createSignal(0),
    [applying, apply] = createSignal(false),
    [notice, tell] = createSignal('');
  const [pins, setPins] = createSignal(preference<{ key: string; name: string }[]>('pinned-folders', []));
  const [limit, more] = createSignal(150),
    [preview, showPreview] = createSignal('');
  const life = new AbortController();
  let dialog!: HTMLDialogElement,
    input!: HTMLInputElement,
    nativeInput!: HTMLInputElement,
    folderInput!: HTMLInputElement;
  let listing: AbortController | undefined,
    userNavigated = false;
  const cached = new Map<string, MaterialEntry[]>();
  const directoryTrails = new Map<string, MaterialEntry[]>();
  const generation = () => {
    cached.clear();
    refresh((v) => v + 1);
  };
  let previewGeneration = 0;
  async function previewFile(entry: MaterialEntry) {
    const gen = ++previewGeneration;
    showPreview('Reading preview…');
    try {
      const f = formatOf(entry.name);
      if (!f || (entry.managed && f === 'native')) {
        showPreview(entry.path + ' · Document');
        return;
      }
      const file = await bytesOf(entry, life.signal);
      const summary =
        f === 'text'
          ? await file.slice(0, 2400).text()
          : entry.name + ' · ' + f + ' · ' + file.size.toLocaleString() + ' bytes';
      if (!life.signal.aborted && gen === previewGeneration) showPreview(summary);
    } catch (e) {
      if (!life.signal.aborted && gen === previewGeneration) showPreview(String(e));
    }
  }
  function navigate(path: MaterialEntry[], record = true) {
    userNavigated = true;
    if (record) backlog((v) => [...v.slice(-29), history()]);
    previewGeneration++;
    search('');
    trail(path);
    showPreview('');
    tell('');
  }
  function rememberFolder(path: MaterialEntry[]) {
    successfulTrail = path;
    if (!folderScope || files.last?.trail === path) return;
    files.last = { scope: folderScope, trail: path };
    setLastTrail(path);
    // FileList uploads are session-only. Persist grants and logical paths, never file bytes.
    if (!path[0].children) void remember('last-trail:' + folderScope, path);
  }
  async function openFolder() {
    try {
      const picker = filePickers().showDirectoryPicker;
      if (!picker) {
        folderInput.click();
        return;
      }
      const h = await picker({ mode: 'read', id: 'scroll-materials' });
      if (!life.signal.aborted) navigate([await files.registerFolder(h)]);
    } catch (e) {
      if ((e as Error).name !== 'AbortError') tell(String(e));
    }
  }
  function pin() {
    const dir = current();
    if (!dir.handle) return;
    const exists = pins().some((p) => p.key === dir.key);
    const next = exists
      ? pins().filter((p) => p.key !== dir.key)
      : [...pins(), { key: dir.key, name: dir.name }];
    if (!exists) void remember('folder:' + dir.key, dir.handle);
    setPins(next);
    prefer('pinned-folders', next);
  }
  async function visitPin(p: { key: string; name: string }) {
    const h = await remembered('folder:' + p.key);
    if (!h) {
      tell('Folder permission unavailable. Choose the folder again.');
      return;
    }
    navigate([await files.registerFolder(h)]);
  }
  onMount(() => {
    const trigger = document.activeElement as HTMLElement;
    dialog.show();
    if (props.search) input.focus();
    else queueMicrotask(() => rowList.focus());
    void (async () => {
      let working: WorkingFolder | undefined;
      try {
        working = await props.workingFolder(life.signal);
      } catch (e) {
        if (!life.signal.aborted) tell('Working folder unavailable. ' + (e as Error).message);
      }
      if (life.signal.aborted) return;
      folderScope = working?.scope ?? 'external';
      if (successfulTrail) rememberFolder(successfulTrail);
      if (working) {
        setManaged(working.root);
        if (!userNavigated) trail([working.root]);
      }
      let previous =
        files.last?.scope === folderScope
          ? files.last.trail
          : await remembered<MaterialEntry[]>('last-trail:' + folderScope);
      // Migrate the older bookmark only when the user already granted access.
      if (!previous && preference('last-folder', false)) {
        const handle = await remembered('last-folder');
        if (handle && (await handle.queryPermission?.({ mode: 'read' })) === 'granted') {
          previous = [await files.registerFolder(handle)];
        }
      }
      if (life.signal.aborted || !previous?.length || userNavigated) return;
      setLastTrail(previous);
      if (!working) trail(previous);
    })();
    onCleanup(() => {
      dialog.close();
      if (trigger?.isConnected) trigger.focus();
    });
  });
  onCleanup(() => {
    life.abort();
    listing?.abort();
  });
  const queryWords = createMemo(() => query().trim().toLowerCase().split(/\s+/).filter(Boolean));
  const matchesPath = (entry: MaterialEntry, words: string[]) => {
    const path = entry.path.toLowerCase();
    return words.every((word) => path.includes(word));
  };
  createEffect(() => {
    revision();
    const path = history();
    const dir = current(),
      mode = scope(),
      words = mode === 'folder' ? [] : queryWords();
    const controller = new AbortController();
    listing = controller;
    onCleanup(() => controller.abort());
    const signal = controller.signal;
    busy(true);
    problem('');
    setRows([]);
    more(150);
    void (async () => {
      const pending =
        mode === 'locations' && words.length ? [...(managed() ? [managed()!] : []), ...files.locations] : [dir];
      if (!pending.length) pending.push(dir);
      const seen = new Set<string>(),
        out: MaterialEntry[] = [],
        errors: string[] = [];
      let visited = 0;
      for (let i = 0; i < pending.length; i++) {
        if (i > 0 && i % 12 === 0) {
          await new Promise((resolve) => setTimeout(resolve, 0));
          signal.throwIfAborted();
        }
        const folder = pending[i];
        if (seen.has(folder.key)) continue;
        seen.add(folder.key);
        try {
          const list =
            folder.key === 'recent'
              ? files.recent
              : (cached.get(folder.key) ?? (await enumerate(folder, signal)));
          if (folder.key !== 'recent' && !signal.aborted) {
            cached.set(folder.key, list);
            if (folder === dir && userNavigated) rememberFolder(path);
          }
          signal.throwIfAborted();
          const parents = folder === dir ? path : (directoryTrails.get(folder.key) ?? [folder]);
          for (const entry of list) {
            if (++visited > 20000) break;
            if (entry.directory) {
              directoryTrails.set(entry.key, [...parents, entry]);
              if (words.length) pending.push(entry);
            }
            if (!words.length || matchesPath(entry, words)) out.push(entry);
          }
          if (i === 0 || i % 12 === 0) setRows([...out]);
          if (visited > 20000) {
            errors.push('Search limit reached. Narrow the folder or query.');
            break;
          }
        } catch (e) {
          signal.throwIfAborted();
          errors.push(folder.name + ' · ' + (e as Error).message);
        }
      }
      signal.throwIfAborted();
      setRows(out);
      problem(errors.join(' · '));
      busy(false);
    })().catch((e) => {
      if (!signal.aborted) {
        problem(String(e));
        busy(false);
      }
    });
  });
  const matches = createMemo(() => {
    const words = scope() === 'folder' ? queryWords() : [];
    const type = filter().toLowerCase().replace('images', 'image');
    if (!words.length && type === 'all') return rows();
    return rows().filter((entry) => {
      if (words.length && !matchesPath(entry, words)) return false;
      if (entry.directory || type === 'all') return true;
      const format = formatOf(entry.name);
      return (format === 'native' ? 'text' : format) === type;
    });
  });
  const has = (e: MaterialEntry) => selected().some((p) => p.entry.key === e.key);
  function toggle(e: MaterialEntry) {
    select((prev) =>
      prev.some((p) => p.entry.key === e.key)
        ? prev.filter((p) => p.entry.key !== e.key)
        : [...prev, { entry: e, card: false }],
    );
  }
  async function append(entries: MaterialEntry[]) {
    const next = [...selected()];
    for (const entry of entries) {
      let exists = false;
      for (const prev of next)
        if (
          prev.entry.key === entry.key ||
          (prev.entry.handle && entry.handle && (await entry.handle.isSameEntry(prev.entry.handle)))
        ) {
          exists = true;
          break;
        }
      if (!exists) next.push({ entry, card: false });
    }
    if (!life.signal.aborted) select(next);
  }
  async function chooseFiles(startIn?: string) {
    const picker = filePickers().showOpenFilePicker;
    if (!picker) {
      nativeInput.click();
      return;
    }
    try {
      const hs = await picker({
        multiple: true,
        id: startIn ? 'scroll-' + startIn : 'scroll-files',
        ...(startIn ? { startIn } : {}),
      });
      await append(hs.map((h) => ({ key: crypto.randomUUID(), name: h.name, path: h.name, handle: h })));
    } catch (e) {
      if ((e as Error).name !== 'AbortError') tell(String(e));
    }
  }
  const [reviewed, review] = createSignal<{ selection: Pick[]; available: string[] }>();
  const availablePicks = () =>
    reviewed()?.selection === selected()
      ? selected().filter((p) => reviewed()?.available.includes(p.entry.key))
      : [];
  async function confirm(picks = selected()) {
    if (applying() || !picks.length) return;
    apply(true);
    tell('');
    try {
      const result = await props.add(picks, life.signal);
      if (life.signal.aborted) return;
      if (result.available) {
        review({ selection: selected(), available: result.available });
        tell(result.rejected.join(' · '));
        return;
      }
      const done = new Set(result.added);
      select((xs) => xs.filter((x) => !done.has(x.entry.key)));
      if (!result.rejected.length && !selected().length) props.close();
      else if (!result.rejected.length)
        tell('Available materials added. Remove unavailable selections or retry.');
      else tell(result.rejected.join(' · '));
    } catch (e) {
      if (!life.signal.aborted) tell(String(e));
    } finally {
      apply(false);
    }
  }
  let dragging = false;
  function beginDrag(event: DragEvent, entry: MaterialEntry) {
    if (entry.directory || !event.dataTransfer || applying()) {
      event.preventDefault();
      return;
    }
    const picks = has(entry) ? selected() : [{ entry, card: false }];
    if (!has(entry)) select(picks);
    dragging = true;
    props.drag(event.dataTransfer, () => void confirm(picks));
    requestAnimationFrame(() => {
      if (!dragging || life.signal.aborted) return;
      dialog.classList.add('scroll-dragging');
    });
  }
  function endDrag() {
    dragging = false;
    props.endDrag();
    if (life.signal.aborted) return;
    dialog.classList.remove('scroll-dragging');
  }
  function stopSearch() {
    listing?.abort();
    busy(false);
    problem('Search stopped. Results are partial.');
  }
  let rowList!: HTMLDivElement;
  return (
    <dialog
      class="scroll-material-dialog"
      aria-label="Add to Space"
      ref={dialog}
      onKeyDown={(e) => {
        if (e.key === 'Escape' && !e.isComposing) {
          e.preventDefault();
          e.stopPropagation();
          props.close();
        }
      }}
      onCancel={(e) => {
        e.preventDefault();
        props.close();
      }}
    >
      <header>
        <h2>Add to Space</h2>
        <button aria-label="Close Add to Space" onClick={props.close}>
          <IconX />
        </button>
      </header>
      <div class="scroll-file-query">
        <IconSearch />
        <input
          ref={input}
          type="search"
          aria-label="Search files"
          placeholder={'Search ' + current().name}
          value={query()}
          onInput={(e) => {
            more(150);
            search(e.currentTarget.value);
          }}
          onKeyDown={(e) => {
            if (e.isComposing) return;
            if (e.key === 'ArrowDown') {
              e.preventDefault();
              rowList.querySelector<HTMLButtonElement>('button:not(:disabled)')?.focus();
            } else if (e.key === 'Enter' && selected().length) {
              e.preventDefault();
              void confirm();
            }
          }}
        />
      </div>
      <div class="scroll-file-options">
        <span>Files</span>
        <label>
          Scope{' '}
          <select value={scope()} onChange={(e) => setScope(e.currentTarget.value as Scope)}>
            <option value="folder">Current folder</option>
            <option value="descendants">Folder and descendants</option>
            <option value="locations">Authorised locations</option>
          </select>
        </label>
        <label>
          Type{' '}
          <select value={filter()} onChange={(e) => filterBy(e.currentTarget.value)}>
            {['All', 'Text', 'PDF', 'Images', 'Audio', 'Video'].map((t) => (
              <option>{t}</option>
            ))}
          </select>
        </label>
      </div>
      <div class="scroll-file-columns">
        <aside aria-label="Locations">
          <Show when={managed()}>
            {(root) => (
              <button
                title="Default working folder"
                aria-current={current().key === root().key ? 'location' : undefined}
                onClick={() => navigate([root()])}
              >
                <IconFolder />
                {root().name}
              </button>
            )}
          </Show>
          <Show when={lastTrail()?.at(-1)?.key !== managed()?.key && lastTrail()}>
            {(path) => (
              <button title="Last browsed folder" onClick={() => navigate(path())}>
                Last folder · {path().at(-1)!.name}
              </button>
            )}
          </Show>
          <button onClick={() => navigate([recent])}>Recent</button>
          <Show when={filePickers().showOpenFilePicker}>
            {['Documents', 'Desktop', 'Downloads'].map((n) => (
              <button title={'Choose files in ' + n} onClick={() => void chooseFiles(n.toLowerCase())}>
                {n}…
              </button>
            ))}
          </Show>
          <button onClick={() => void openFolder()}>Choose folder…</button>
          <For each={pins()}>{(p) => <button onClick={() => void visitPin(p)}>{p.name}</button>}</For>
        </aside>
        <section>
          <nav aria-label="Folder navigation">
            <button
              aria-label="Back"
              disabled={!prior().length}
              onClick={() => {
                const p = prior();
                backlog(p.slice(0, -1));
                navigate(p.at(-1)!, false);
              }}
            >
              <IconArrowLeft />
            </button>
            <button
              aria-label="Up one folder"
              disabled={history().length < 2}
              onClick={() => navigate(history().slice(0, -1))}
            >
              <IconChevronUp />
            </button>
            <For each={history()}>
              {(d, i) => <button onClick={() => navigate(history().slice(0, i() + 1))}>{d.name}</button>}
            </For>
            <Show when={current().handle}>
              <button onClick={pin}>{pins().some((p) => p.key === current().key) ? 'Unpin' : 'Pin'}</button>
            </Show>
            <button onClick={generation}>Refresh</button>
          </nav>
          <div
            role="region"
            class="scroll-file-list"
            tabindex="-1"
            ref={rowList}
            aria-label="Files"
            onKeyDown={(e) => {
              if (e.isComposing) return;
              if (e.key === 'Enter' && (e.ctrlKey || e.metaKey)) {
                e.preventDefault();
                void confirm();
                return;
              }
              if (!['ArrowDown', 'ArrowUp'].includes(e.key)) return;
              const buttons = [...rowList.querySelectorAll<HTMLButtonElement>('button:not(:disabled)')],
                i = buttons.indexOf(e.target as HTMLButtonElement);
              e.preventDefault();
              buttons[
                Math.max(0, Math.min(buttons.length - 1, i + (e.key === 'ArrowDown' ? 1 : -1)))
              ]?.focus();
            }}
          >
            <For each={matches().slice(0, limit())}>
              {(entry) => (
                <button
                  class="scroll-file-row"
                  draggable={!entry.directory}
                  onDragStart={(e) => beginDrag(e, entry)}
                  onDragEnd={endDrag}
                  disabled={
                    !entry.directory &&
                    !formatOf(entry.name) &&
                    !(entry.managed && /\.json$/i.test(entry.name))
                  }
                  aria-pressed={entry.directory ? undefined : has(entry)}
                  title={entry.path}
                  onKeyDown={(e) => {
                    if (entry.directory || e.key !== 'Enter' || e.isComposing || e.ctrlKey || e.metaKey) return;
                    e.preventDefault();
                    if (e.repeat || applying()) return;
                    if (!selected().length) toggle(entry);
                    void confirm();
                  }}
                  onClick={() =>
                    entry.directory
                      ? navigate(directoryTrails.get(entry.key) ?? [...history(), entry])
                      : toggle(entry)
                  }
                >
                  {entry.directory ? <IconFolder /> : <IconFile />}
                  <span>
                    {entry.name}
                    <Show when={query() && scope() !== 'folder'}>
                      <small>{entry.path}</small>
                    </Show>
                  </span>
                  <b>{has(entry) ? '✓' : ''}</b>
                </button>
              )}
            </For>
            <Show when={matches().length > limit()}>
              <button onClick={() => more((v) => v + 150)}>Show more files</button>
            </Show>
            <Show when={loading()}>
              <p role="status">
                Reading folders… <button onClick={stopSearch}>Cancel search</button>
              </p>
            </Show>
            <Show when={issues()}>
              <p role="status">
                Incomplete listing. {issues()} <button onClick={generation}>Retry</button>
              </p>
            </Show>
            <Show when={!loading() && !issues() && !matches().length}>
              <p role="status">
                {query()
                  ? 'No matching files in this scope.'
                  : current().key === 'recent'
                    ? 'Choose files or a folder to begin.'
                    : 'No files in this view.'}
              </p>
            </Show>
          </div>
        </section>
      </div>
      <Show when={selected().length}>
        <details class="scroll-file-tray" open={!!props.initial?.length}>
          <summary>{selected().length} selected</summary>
          <For each={selected()}>
            {(pick) => (
              <div>
                <span>
                  {pick.entry.path}
                  <Show
                    when={
                      !pick.entry.managed ||
                      (formatOf(pick.entry.name) !== 'native' && !/\.(md|json)$/i.test(pick.entry.name))
                    }
                  >
                    <small>Linked original · Read-only</small>
                  </Show>
                </span>
                <Show when={pick.entry.managed && formatOf(pick.entry.name) === 'native'}>
                  <select
                    aria-label={'Presentation for ' + pick.entry.name}
                    onChange={(e) => {
                      const card = e.currentTarget.value === 'card';
                      select((xs) => xs.map((v) => (v === pick ? { ...v, card } : v)));
                    }}
                    value={pick.card ? 'card' : 'scroll'}
                  >
                    <option value="scroll">Unfurled Scroll</option>
                    <option value="card">Resource Card</option>
                  </select>
                </Show>
                <Show when={pick.entry.managed && /\.md$/i.test(pick.entry.name)}>
                  <select
                    aria-label={'Acquisition for ' + pick.entry.name}
                    value={pick.importMarkdown ? 'import' : 'link'}
                    onChange={(e) => {
                      const importMarkdown = e.currentTarget.value === 'import';
                      select((xs) => xs.map((v) => (v === pick ? { ...v, importMarkdown } : v)));
                    }}
                  >
                    <option value="link">Link original Markdown</option>
                    <option value="import">Import into a new native Document</option>
                  </select>
                </Show>
                <Show when={props.present(pick.entry)}>
                  <button
                    onClick={() =>
                      void props
                        .reveal(pick.entry, life.signal)
                        .then(props.close)
                        .catch((e) => {
                          if (!life.signal.aborted) tell(String(e));
                        })
                    }
                  >
                    Reveal in Space
                  </button>
                </Show>
                <button onClick={() => void previewFile(pick.entry)}>Preview</button>
                <button aria-label={'Remove ' + pick.entry.name} onClick={() => toggle(pick.entry)}>
                  Remove
                </button>
              </div>
            )}
          </For>
          <button onClick={() => select([])}>Clear selection</button>
        </details>
      </Show>
      <Show when={preview()}>
        <aside class="scroll-file-preview" aria-label="Read-only preview">
          <button
            onClick={() => {
              previewGeneration++;
              showPreview('');
            }}
          >
            Close preview
          </button>
          <pre>{preview()}</pre>
        </aside>
      </Show>
      <Show when={notice()}>
        <p class="scroll-file-notice" role="alert">
          {notice()}
        </p>
      </Show>
      <footer>
        <small>
          {props.indexStatus
            ? props.indexStatus + ' · Browsing available'
            : !loading() && current().hasMutableMetadata
              ? 'Mutable folder · Filename search available'
              : 'Filename search · No index required'}
        </small>
        <Show when={availablePicks().length}>
          <button disabled={applying()} onClick={() => void confirm(availablePicks())}>
            Add available ({availablePicks().length})
          </button>
        </Show>
        <button onClick={() => void chooseFiles()}>Choose files…</button>
        <button
          class="scroll-primary"
          disabled={applying() || !selected().length}
          onClick={() => void confirm()}
        >
          <IconPlus />
          {applying() ? 'Adding…' : 'Add selected'}
        </button>
      </footer>
      <input
        hidden
        ref={nativeInput}
        type="file"
        multiple
        onChange={(e) => {
          void append(
            Array.from(e.currentTarget.files ?? [], (file) => ({
              key: crypto.randomUUID(),
              name: file.name,
              path: file.name,
              file,
            })),
          );
          e.currentTarget.value = '';
        }}
      />
      <input
        hidden
        ref={folderInput}
        type="file"
        multiple
        {...{ webkitdirectory: '' }}
        onChange={(e) => {
          const list = Array.from(e.currentTarget.files ?? []);
          if (list.length) {
            const dir = folderUpload(list);
            files.locations.push(dir);
            navigate([dir]);
          }
          e.currentTarget.value = '';
        }}
      />
    </dialog>
  );
}
