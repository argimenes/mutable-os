import { createEffect, createSignal, onCleanup, Show } from 'solid-js';
import type { SpaceResource } from './manifest';
import { filePickers, type MaterialFiles, type MaterialEntry } from './material-files';
import type { PdfViewer } from '../../pdf/viewer';

export function MaterialView(props: { resource: SpaceResource; files: MaterialFiles }) {
  const [retry, setRetry] = createSignal(0),
    [error, fail] = createSignal(''),
    [url, setUrl] = createSignal(''),
    [text, showText] = createSignal('');
  const [pdf, setPdf] = createSignal<PdfViewer>(),
    [page, setPage] = createSignal(0);
  let pdfHost!: HTMLDivElement, input!: HTMLInputElement, located: MaterialEntry | undefined;
  const pageSize = 32000;
  const displayPage = () => text().slice(page() * pageSize, (page() + 1) * pageSize);
  const format = () => props.resource.file!.format;
  createEffect(() => {
    retry();
    const r = props.resource,
      controller = new AbortController(),
      signal = controller.signal;
    let objectUrl = '';
    setPdf(undefined);
    setPage(0);
    fail('');
    showText('');
    setUrl('');
    onCleanup(() => {
      controller.abort();
      if (objectUrl) URL.revokeObjectURL(objectUrl);
    });
    void (async () => {
      const file = await props.files.read(r, signal, located);
      signal.throwIfAborted();
      if (r.file!.format === 'text') {
        const value = await file.text();
        signal.throwIfAborted();
        showText(value);
      } else if (r.file!.format === 'native') {
        const { parseNativeEnvelope } = await import('../../persistence/native-resource');
        const envelope = parseNativeEnvelope(new Uint8Array(await file.arrayBuffer()));
        signal.throwIfAborted();
        showText(
          envelope.document.blocks
            .map((b) => b.inline?.map((a) => (a.kind === 'text' ? a.text : '')).join(''))
            .filter(Boolean)
            .join('\n\n'),
        );
      } else if (r.file!.format === 'pdf') {
        const { mountPdfViewer } = await import('../../pdf/viewer');
        const bytes = new Uint8Array(await file.arrayBuffer());
        signal.throwIfAborted();
        const viewer = await mountPdfViewer(pdfHost, bytes, undefined, signal, () => {});
        signal.throwIfAborted();
        setPdf(viewer);
        await viewer.page(0, 1);
      } else {
        objectUrl = URL.createObjectURL(file);
        setUrl(objectUrl);
      }
    })().catch((e) => {
      if (!signal.aborted) fail(String(e.message ?? e));
    });
  });
  function locate(entry: MaterialEntry) {
    located = entry;
    setRetry((n) => n + 1);
  }
  async function choose() {
    try {
      const picker = filePickers().showOpenFilePicker;
      if (!picker) {
        input.click();
        return;
      }
      const [h] = await picker({ multiple: false });
      if (h) locate({ key: crypto.randomUUID(), handle: h, name: h.name, path: h.name });
    } catch (e) {
      if ((e as Error).name !== 'AbortError') fail(String(e));
    }
  }
  async function turn(i: number) {
    try {
      await pdf()?.page(i, 1);
      setPage(i);
    } catch (e) {
      fail(String(e));
    }
  }
  return (
    <section class="scroll-file-view" aria-label={props.resource.file!.name}>
      <Show when={format() === 'pdf'}>
        <div ref={pdfHost} />
        <Show when={pdf()}>
          {(v) => (
            <nav>
              <button disabled={page() === 0} onClick={() => void turn(page() - 1)}>
                Previous page
              </button>{' '}
              {page() + 1} / {v().pageCount}{' '}
              <button disabled={page() + 1 === (v().pageCount ?? 0)} onClick={() => void turn(page() + 1)}>
                Next page
              </button>
            </nav>
          )}
        </Show>
      </Show>
      <Show when={text()}>
        <pre>{displayPage()}</pre>
        <Show when={text().length > pageSize}>
          <nav>
            <button disabled={page() === 0} onClick={() => setPage((p) => p - 1)}>
              Previous part
            </button>{' '}
            {page() + 1} / {Math.ceil(text().length / pageSize)}{' '}
            <button disabled={(page() + 1) * pageSize >= text().length} onClick={() => setPage((p) => p + 1)}>
              Next part
            </button>
          </nav>
        </Show>
      </Show>
      <Show when={url()}>
        {(src) =>
          format() === 'image' ? (
            <img
              src={src()}
              alt={props.resource.file!.name}
              onError={() => fail('Image could not be displayed.')}
            />
          ) : format() === 'audio' ? (
            <audio controls src={src()} onError={() => fail('Audio format unavailable.')} />
          ) : (
            <video controls src={src()} onError={() => fail('Video format unavailable.')} />
          )
        }
      </Show>
      <Show when={error()}>
        <p role="alert">{error()}</p>
        <button onClick={() => setRetry((n) => n + 1)}>Retry</button>{' '}
        <button onClick={() => void choose()}>Locate file…</button>
      </Show>
      <input
        hidden
        ref={input}
        type="file"
        onChange={(e) => {
          const f = e.currentTarget.files?.[0];
          if (f) locate({ key: crypto.randomUUID(), file: f, name: f.name, path: f.name });
          e.currentTarget.value = '';
        }}
      />
    </section>
  );
}
