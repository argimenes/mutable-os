/**
 * Edition I displays authored native text at imported page coordinates.
 * Flint and the spatial frames share the same editor; the evidence file is read only when tracing a selection back to PDF items.
 *
 * Glossary
 * [Source run](../../metamorphosis/ontology/glossary.md#term-source-run) — A standoff Property connecting reconstructed text to one item in the PDF extraction evidence.
 * [Frame](../../metamorphosis/ontology/glossary.md#term-layout-frame) — One placed image, text slice or rule within an imported page layout.
 * [Flint](../../metamorphosis/ontology/glossary.md#term-flint) — The continuous authoring view of the canonical document used alongside the spatial reader.
 */
import { For, Show, createMemo, createSignal } from 'solid-js';
import { render } from 'solid-js/web';
import { WorkspaceSession } from '../../src/application/workspace-session';
import { WorkspacePresentationView } from '../../src/application/workspace-presentation-view';
import { nativeDocumentSession } from '../../src/persistence/native-session';
import { materializeLocalWorkspace } from '../../src/reactive-editor/workspace-manifest';
import { inlineText, logicalInline } from '../../src/block-tree/inline-sequence';
import {
  selectionInFrame as captureFrameSelection,
  readSource as loadVerifiedSourceEvidence,
} from './selection.mjs';
import { corpus } from './corpus.mjs';
import '../../src/index.css';
import '../../src/demo/workspace-demo.css';
import './viewer.css';
const params = new URLSearchParams(location.search);
const paper = corpus.find((p) => p.id === params.get('paper')) ?? corpus[0];
const formatCssPixels = (v) => v + 'px';
const metrics = {
  frameReads: new Map(),
};
const session = new WorkspaceSession(
  materializeLocalWorkspace({
    type: 'workspace-block',
    children: [
      {
        type: 'workspace-object-bank-block',
        children: [],
      },
    ],
  }),
  {
    features: {
      nativeKnowledge: false,
      sqliteKnowledge: false,
      sqliteEntities: false,
      semanticRetrieval: false,
      desktopApplicationIcons: false,
      flintProbe: false,
      flintMaterialChrome: false,
    },
  },
);
const editor = session.editor;
const repository = editor.repository;
const state = repository.state;
const host = document.querySelector('#folio');
const started = performance.now();
/**
 * Partition the canonical block’s scalar text at inclusive style endpoints.
 * Count frame reads and resolve live gloss annotations for the emitted text spans.
 */
function projectFrameTextRuns(content) {
  metrics.frameReads.set(content.key, (metrics.frameReads.get(content.key) ?? 0) + 1);
  // Subscribe to just this canonical block, including resident-backed splices.
  void content.revision;
  const blockScalars = Array.from(inlineText(logicalInline(state, content)));
  const styles = (content.payload.standoffProperties ?? []).filter(
    (p) =>
      !p.isDeleted &&
      (p.type === 'style/bold' || p.type === 'style/italics' || p.type === 'mutable/gloss'),
  );
  const cuts = [
    ...new Set([0, blockScalars.length, ...styles.flatMap((p) => [p.start, p.end + 1])]),
  ].sort((a, b) => a - b);
  return cuts.slice(1).map((end, i) => {
    const start = cuts[i];
    const active = styles.filter((p) => p.start <= start && p.end >= start);
    const gloss = active.find(
      (p) => p.type === 'mutable/gloss' && !editor.gloss.resolveContent(p, content.key).isDeleted,
    );
    return {
      text: blockScalars.slice(start, end).join(''),
      bold: active.some((p) => p.type === 'style/bold'),
      italic: active.some((p) => p.type === 'style/italics'),
      gloss: gloss?.annotationId,
      title: gloss ? editor.gloss.resolveContent(gloss, content.key).value : undefined,
    };
  });
}
/**
 * Mount one image or text block from its source-page rectangle.
 * Text runs depend on this content record and its annotations.
 */
function Frame(props) {
  const getFrameContent = () => state.contents[props.contentKey];
  const getFrameMetadata = () => getFrameContent()?.payload.metadata;
  const layout = () => getFrameMetadata()?.folio;
  const composeFrameStyle = () => {
    const f = layout().frame;
    return {
      left: formatCssPixels(f.x),
      top: formatCssPixels(f.y),
      width: formatCssPixels(f.width + 0.8),
      'white-space': layout().lineCount === 1 ? 'nowrap' : 'normal',
      'font-family': layout().family,
      'font-size': formatCssPixels(layout().fontSize),
      'text-align': layout().align,
      'line-height': formatCssPixels(layout().leading),
    };
  };
  if (getFrameContent().viewType === 'image-block') {
    return (
      <img
        class="folio-image"
        style={{
          ...composeFrameStyle(),
          height: formatCssPixels(layout().frame.height),
        }}
        src={getFrameMetadata().url}
        alt={getFrameMetadata().alt}
      />
    );
  }
  const styledSegments = createMemo(() => projectFrameTextRuns(getFrameContent()));
  return (
    <div
      class="folio-frame"
      data-content={getFrameContent().key}
      data-frame={getFrameContent().payload.id}
      data-kind={layout().kind}
      data-height={layout().frame.height}
      style={composeFrameStyle()}
    >
      <For each={styledSegments()}>
        {(run) => (
          <span
            data-gloss={run.gloss}
            title={run.title}
            style={{
              'font-weight': run.bold ? 'bold' : undefined,
              'font-style': run.italic ? 'italic' : undefined,
            }}
          >
            {run.text}
          </span>
        )}
      </For>
    </div>
  );
}
/**
 * Open the selected native document, attach the input gateway and mount page, source and Flint views.
 * The pagehide handler disposes the Solid tree and editor session.
 */
async function openAndMountReconstruction() {
  const native = nativeDocumentSession(editor);
  const id = await native.open({
    folder: '.',
    filename: paper.id + '.ink',
  });
  const root = Object.values(repository.readState().contents).find((c) => c.payload.id === id);
  const pages = createMemo(() =>
    state.contents[root.key].children
      .map((p) => state.placements[p].contentKey)
      .filter((key) => state.contents[key]?.payload.metadata?.folio?.number),
  );
  const [number, setNumber] = createSignal(
    Math.max(1, Math.min(pages().length, Number(params.get('page')) || 1)),
  );
  const [view, setView] = createSignal('Folio');
  const [flint, setFlint] = createSignal(false);
  const isSpatialViewVisible = () => view() === 'Folio' || view() === 'Compare';
  const getCurrentPageContent = () => state.contents[pages()[number() - 1] ?? pages()[0]];
  const layout = () => getCurrentPageContent()?.payload.metadata.folio;
  const [selection, setSelection] = createSignal();
  const [notice, setNotice] = createSignal('');
  let evidence;
  const captureSelectedPassage = () => {
    const picked = captureFrameSelection(window.getSelection());
    setSelection(picked);
    setNotice('');
  };
  /**
   * Resolve a saved frame selection against immutable source items.
   * After awaiting evidence, recheck the page, selection and current text before showing PDF point coordinates.
   */
  async function revealSourceEvidence() {
    const picked = selection();
    if (!picked) {
      return;
    }
    const pageNumber = number();
    const provenance = root.payload.metadata.folio;
    try {
      evidence ??= await loadVerifiedSourceEvidence(
        'generated/' + provenance.evidence,
        provenance.evidenceSha256,
      );
      if (picked !== selection() || pageNumber !== number()) {
        return;
      }
      const content = state.contents[picked.key];
      if (
        !content ||
        [...inlineText(logicalInline(state, content))].slice(picked.start, picked.end).join('') !==
          picked.text
      ) {
        throw Error('The passage changed. Select the current text to trace it.');
      }
      const links = content.payload.standoffProperties.filter(
        (p) =>
          p.type === 'spatial/source-run' &&
          !p.isDeleted &&
          p.start < picked.end &&
          p.end >= picked.start,
      );
      const locations = links.map((p) => {
        const [, pageNo, itemNo] = /^p(\d+)-i(\d+)$/.exec(p.value);
        const item = evidence.pages[Number(pageNo) - 1].items[Number(itemNo)];
        return (
          'p. ' +
          pageNo +
          ' · item ' +
          itemNo +
          ' · (' +
          [item.x, item.y, item.width, item.height].map((n) => n.toFixed(1)).join(', ') +
          ') pt'
        );
      });
      setNotice(locations.join(' | ') || 'This selection has no surviving source range.');
    } catch (error) {
      setNotice(error.message);
    }
  }
  const getOriginalPdfPageUrl = () => 'sources/' + paper.id + '.pdf#page=' + number();
  const gateway = editor.installGateway(document);
  const openFlintOccurrence = async (mode) => {
    if (!flint()) {
      await editor.commandRegistry.execute('flint.open', {
        targetKey: session.projection.state.rootKey,
        args: undefined,
      });
      setFlint(true);
    }
    setView(mode);
  };
  /**
   * Open Flint beside the spatial view, find its occurrence by block ID and verify the saved scalar slice before moving the caret.
   */
  async function revealSelectionInFlint() {
    const picked = selection();
    if (!picked) {
      return;
    }
    await openFlintOccurrence('Compare');
    const block = document.querySelector(
      '.folio-flint [data-block-id="' + CSS.escape(picked.id) + '"] .reactive-standoff-flow',
    );
    const key = block && editor.mounts.resolveElement(block)?.nodeKey;
    const mount = key && editor.mounts.get(key);
    if (
      !mount ||
      [...mount.captureText()].slice(picked.start, picked.end).join('') !== picked.text
    ) {
      setNotice('The selected passage is unavailable in this Flint occurrence.');
      return;
    }
    block.scrollIntoView({
      block: 'center',
    });
    mount.focus();
    mount.restoreInlineSelection({
      anchor: picked.start,
      head: picked.end,
    });
    setNotice('');
    setSelection();
  }
  const dispose = render(
    () => (
      <>
        <header class="folio-bar">
          <strong>Folio</strong>
          <select
            aria-label="Publication"
            value={paper.id}
            onChange={(e) => {
              location.href = '?paper=' + e.currentTarget.value;
            }}
          >
            <For each={corpus}>{(p) => <option value={p.id}>{p.title}</option>}</For>
          </select>
          <label hidden={view() === 'Flint'}>
            Page{' '}
            <select
              aria-label="Source page"
              value={number()}
              onChange={(e) => {
                setNumber(+e.currentTarget.value);
                setSelection();
                setNotice('');
              }}
            >
              <For each={pages()}>{(_, i) => <option value={i() + 1}>{i() + 1}</option>}</For>
            </select>
          </label>
          <nav aria-label="Manifestation">
            <For each={['Folio', 'Flint', 'Compare', 'Source PDF']}>
              {(v) => (
                <button
                  aria-pressed={view() === v}
                  onClick={() =>
                    v === 'Flint' || v === 'Compare' ? openFlintOccurrence(v) : setView(v)
                  }
                >
                  {v}
                </button>
              )}
            </For>
          </nav>
        </header>
        <Show when={isSpatialViewVisible() && getCurrentPageContent()}>
          <section
            class="folio-stage"
            classList={{
              split: view() === 'Compare',
            }}
            onPointerUp={captureSelectedPassage}
            onKeyUp={captureSelectedPassage}
          >
            <Show when={selection()}>
              <aside class="folio-selection">
                <button onClick={revealSelectionInFlint}>Select in Flint</button>
                <button onClick={revealSourceEvidence}>Trace to source</button>
              </aside>
            </Show>
            <article
              aria-label={'Composed page ' + number()}
              style={{
                width: formatCssPixels(layout().width),
                height: formatCssPixels(layout().height),
              }}
            >
              <For each={layout().rules}>
                {(box) => (
                  <div
                    class="folio-rule"
                    style={{
                      left: formatCssPixels(box.x),
                      top: formatCssPixels(box.y),
                      width: formatCssPixels(box.width),
                    }}
                  />
                )}
              </For>
              <For each={getCurrentPageContent().children}>
                {(placement) => (
                  <Show
                    when={
                      state.contents[state.placements[placement].contentKey]?.payload.metadata
                        ?.folio?.frame
                    }
                  >
                    <Frame contentKey={state.placements[placement].contentKey} />
                  </Show>
                )}
              </For>
            </article>
          </section>
        </Show>
        <div
          class="folio-flint workspace-demo workspace-demo--canonical compact-document-workspace"
          data-window-work-area=""
          classList={{
            split: view() === 'Compare',
          }}
          hidden={view() !== 'Flint' && view() !== 'Compare'}
        >
          <Show when={flint()}>
            <WorkspacePresentationView session={session} />
          </Show>
        </div>
        <Show when={notice()}>
          <output class="folio-notice">{notice()}</output>
        </Show>
        <Show when={view() === 'Source PDF'}>
          <iframe class="folio-source" title="Original publication" src={getOriginalPdfPageUrl()} />
        </Show>
      </>
    ),
    host,
  );
  // Instrumentation for the disposable browser qualification only.
  window.folio = {
    session,
    editor,
    native,
    id,
    metrics,
    number,
    view,
  };
  window.addEventListener('beforeunload', (event) => {
    if (native.isDirty(id)) {
      event.preventDefault();
      event.returnValue = '';
    }
  });
  requestAnimationFrame(() =>
    requestAnimationFrame(() => {
      metrics.openAndSpatialMs = performance.now() - started;
    }),
  );
  window.addEventListener(
    'pagehide',
    () => {
      gateway?.();
      dispose();
      session.dispose();
    },
    {
      once: true,
    },
  );
}
openAndMountReconstruction().catch((error) => {
  host.textContent = 'Unable to open publication. ' + error.message;
  console.error(error);
});
