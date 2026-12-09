/**
 * Host edition II with separate publication and layout documents.
 * The composition leaf and Flint share publication content; the spread editor owns the two leaf placements and their bindings.
 *
 * Glossary
 * [Spread](../../../metamorphosis/ontology/glossary.md#term-spread) — A presentation block arranging two reader leaves and their navigation bindings.
 * [Leaf](../../../metamorphosis/ontology/glossary.md#term-folio-leaf) — One occupant of a Folio spread, showing the original or the composed publication.
 * [Flint](../../../metamorphosis/ontology/glossary.md#term-flint) — The continuous authoring view of the canonical document used alongside the spatial reader.
 */
import { createSignal, For, Show } from 'solid-js';
import { render } from 'solid-js/web';
import { WorkspaceSession } from '../../../src/application/workspace-session';
import { WorkspacePresentationView } from '../../../src/application/workspace-presentation-view';
import { materializeLocalWorkspace } from '../../../src/reactive-editor/workspace-manifest';
import { ReactiveViewProvider } from '../../../src/reactive-editor/context';
import { BlockOutlet } from '../../../src/rendering/block-outlet';
import { nativeDocumentSession } from '../../../src/persistence/native-session';
import { chooseEntity } from '../../../src/features/entity-references/entity-search';
import {
  compositionLeaf as createCompositionLeafComponent,
  pdfLeaf as createPdfLeafComponent,
} from './leaves';
import { corpus } from '../corpus.mjs';
import '../../../src/index.css';
import '../../../src/demo/workspace-demo.css';
import '../viewer.css';
import './viewer.css';
const host = document.querySelector('#folio');
/**
 * Open the publication and its paired spread, register their leaf projections, mount the spread shell and install manual saving for the current documents.
 */
async function openAndMountSpread() {
  const started = performance.now();
  const settings = await fetch('./session.json').then((r) => r.json());
  const paper =
    corpus.find((p) => p.id === new URLSearchParams(location.search).get('paper')) ?? corpus[2];
  const createStudyWorkspaceSession = () =>
    new WorkspaceSession(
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
  const publication = createStudyWorkspaceSession();
  const layout = createStudyWorkspaceSession();
  const editor = publication.editor;
  editor.setAssetContext(() => settings);
  const nativePublicationSession = nativeDocumentSession(editor);
  const nativeLayoutSession = nativeDocumentSession(layout.editor);
  const [id, layoutId] = await Promise.all([
    nativePublicationSession.open({
      folder: '.',
      filename: paper.id + '.ink',
    }),
    nativeLayoutSession.open({
      folder: '.',
      filename: paper.id + '-spread.ink',
    }),
  ]);
  const state = editor.repository.state;
  const byId = new Map(
    Object.values(editor.repository.readState().contents).map((c) => [c.payload.id, c.key]),
  );
  const root = state.contents[byId.get(id)];
  const metrics = {
    /** Enable collection of per-frame read and derived-summary work during the measured interval. */
    record: false,
    /** Append the canonical content key on every recorded frame text projection; repeated keys count repeated work. */
    frameReads: [],
    /** Navigation events delivered to a registered leaf, counted before applying page or progress. */
    received: 0,
    /** Owned scroll progress events submitted for publication, excluding applied-scroll echoes and page changes. */
    published: 0,
    /** Cumulative synchronous elapsed milliseconds inside received navigation handlers. */
    deliveryMs: 0,
    /** Currently mounted leaf navigation instances; increment at mount and decrement at cleanup. */
    live: 0,
  };
  layout.editor.registry.register({
    type: 'folio/pdf-leaf',
    view: createPdfLeafComponent(metrics),
    capabilities: ['opaque-widget'],
  });
  layout.editor.registry.register({
    type: 'folio/composition-leaf',
    view: createCompositionLeafComponent(
      {
        state,
        root,
        byId,
        editor,
      },
      metrics,
    ),
    capabilities: ['opaque-widget'],
  });
  const spread = Object.values(layout.projection.state.nodes).find(
    (n) => n.viewType === 'spread-block',
  );
  const [flint, setFlint] = createSignal(false);
  const [notice, setNotice] = createSignal('');
  let opened = false;
  /**
   * Open Flint on first use, then toggle visibility of that publication occurrence.
   */
  async function toggleFlintOccurrence() {
    if (!opened) {
      await editor.commandRegistry.execute('flint.open', {
        targetKey: publication.projection.state.rootKey,
        args: undefined,
      });
      opened = true;
    }
    setFlint(!flint());
  }
  /**
   * Capture the current Flint scalar selection and bind the fixture entity supplied by the study host, reporting a stale or missing selection to the view.
   */
  function bindSelectedPassageToFixtureEntity() {
    try {
      const mount = editor.mounts.resolveElement(document.activeElement);
      const selection = mount?.handle.captureInlineSelection?.();
      if (!selection || selection.anchor === selection.head) {
        throw Error('Select a mention in Flint first.');
      }
      const range = editor.textRanges.snapshot(
        mount.nodeKey,
        Math.min(selection.anchor, selection.head),
        Math.max(selection.anchor, selection.head),
      );
      chooseEntity(
        {
          revision: () => state.revision,
          annotate: (...args) => editor.linkedAnnotations.createBatch(...args),
        },
        {
          entityRevision: state.revision,
          entityRanges: [range],
        },
        settings.entity,
      );
      setNotice('');
    } catch (error) {
      setNotice(error.message);
    }
  }
  const releaseGateway = editor.installGateway(document);
  const handleManualSaveShortcut = (e) => {
    if (
      (e.metaKey || e.ctrlKey) &&
      e.key.toLowerCase() === 's' &&
      !e.altKey &&
      !e.target.closest('.folio-flint')
    ) {
      e.preventDefault();
      e.stopImmediatePropagation();
      void nativeLayoutSession.save(layoutId).catch((error) => setNotice(error.message));
    }
  };
  window.addEventListener('keydown', handleManualSaveShortcut, true);
  const guardUnsavedSpread = (e) => {
    if (nativePublicationSession.isDirty(id) || nativeLayoutSession.isDirty(layoutId)) {
      e.preventDefault();
      e.returnValue = '';
    }
  };
  window.addEventListener('beforeunload', guardUnsavedSpread);
  const beforeMount = performance.now();
  const dispose = render(
    () => (
      <>
        <header class="folio-bar">
          <strong>Folio II</strong>
          <select
            aria-label="Publication"
            value={paper.id}
            onChange={(e) => {
              location.href = '?paper=' + e.currentTarget.value;
            }}
          >
            <For each={corpus}>{(p) => <option value={p.id}>{p.title}</option>}</For>
          </select>
          <nav>
            <a
              class="folio-import-notes"
              href={'generated/' + paper.id + '.diagnostics.json'}
              target="_blank"
              rel="noreferrer"
            >
              Import notes
            </a>
            <button aria-pressed={flint()} onClick={toggleFlintOccurrence}>
              {flint() ? 'Close Flint' : 'Open Flint'}
            </button>
            <Show when={flint()}>
              <button
                onPointerDown={(e) => e.preventDefault()}
                onClick={bindSelectedPassageToFixtureEntity}
              >
                Bind selection to BERT
              </button>
            </Show>
            <button
              onClick={() => nativeLayoutSession.save(layoutId).catch((e) => setNotice(e.message))}
            >
              Save spread{nativeLayoutSession.isDirty(layoutId) ? ' *' : ''}
            </button>
          </nav>
        </header>
        <main
          class="folio-spread-host"
          classList={{
            editing: flint(),
          }}
        >
          <ReactiveViewProvider editor={layout.editor} projection={layout.projection}>
            <BlockOutlet nodeKey={spread.key} />
          </ReactiveViewProvider>
        </main>
        <div
          class="folio-flint split workspace-demo workspace-demo--canonical compact-document-workspace"
          data-window-work-area=""
          hidden={!flint()}
        >
          <Show when={flint()}>
            <WorkspacePresentationView session={publication} />
          </Show>
        </div>
        <Show when={notice()}>
          <output class="folio-notice">{notice()}</output>
        </Show>
      </>
    ),
    host,
  );
  metrics.mountMs = performance.now() - beforeMount;
  requestAnimationFrame(() =>
    requestAnimationFrame(() => {
      // Elapsed milliseconds from the start of opening to the reader’s scheduled ready sample.
      metrics.openMs = performance.now() - started;
    }),
  );
  window.folioII = {
    publication,
    layout,
    native: nativePublicationSession,
    layouts: nativeLayoutSession,
    id,
    layoutId,
    metrics,
    entity: settings.entity,
  };
  window.addEventListener(
    'pagehide',
    () => {
      dispose();
      releaseGateway();
      publication.dispose();
      layout.dispose();
      window.removeEventListener('keydown', handleManualSaveShortcut, true);
      window.removeEventListener('beforeunload', guardUnsavedSpread);
    },
    {
      once: true,
    },
  );
}
openAndMountSpread().catch((error) => {
  host.textContent = 'Could not open publication. ' + error.message;
  console.error(error);
});
