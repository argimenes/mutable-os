/**
 * Mount one semantic publication into a standalone page or desktop iframe.
 * The session owns the canonical native document.
 * Views project shared blocks into a spatial spread and Flint, while selection, focus, navigation, geometry and previews are occurrence-local.
 * Manual save is the persistence boundary.
 *
 * Glossary
 * [Mention](../../../metamorphosis/ontology/glossary.md#concept-entity) — An occurrence of an entity reference in canonical text, potentially spanning multiple ranges.
 * [Continuation](../../../metamorphosis/ontology/glossary.md#term-continuation) — A second or subsequent frame displaying another slice of the same canonical text block.
 * [Scry](../../../metamorphosis/ontology/glossary.md#term-scry) — The panel that searches entities and publication text from a captured selection and binds selected mentions.
 * [Flint](../../../metamorphosis/ontology/glossary.md#term-flint) — The continuous authoring view of the canonical document used alongside the spatial reader.
 */
import {
  createEffect,
  createMemo,
  createSignal,
  For,
  Show,
  onCleanup,
  onMount,
  untrack,
} from 'solid-js';
import { render } from 'solid-js/web';
import { PdfActions } from './pdf-actions';
import { admitNative } from '../../../src/persistence/native-resource';
import { WorkspaceSession } from '../../../src/application/workspace-session';
import { WorkspacePresentationView } from '../../../src/application/workspace-presentation-view';
import { materializeLocalWorkspace } from '../../../src/reactive-editor/workspace-manifest';
import { nativeDocumentSession } from '../../../src/persistence/native-session';
import { ReactiveViewProvider } from '../../../src/reactive-editor/context';
import { FolioReaders } from '../../../src/rendering/folio-manifestation';
import { SpreadBlockView } from '../../../src/rendering/spread-block';
import { annotationCapabilities } from '../../../src/application/annotation-capabilities';
import { DocumentEntityList } from '../../../src/features/entity-references/document-entity-list';
import { inlineText, logicalInline } from '../../../src/block-tree/inline-sequence';
import {
  compositionLeaf as createCompositionLeafComponent,
  pdfLeaf as createPdfLeafComponent,
} from '../ii/leaves';
import {
  legalBreak as findGraphemeSafePageBreak,
  spatialSelection as captureCanonicalPageSelection,
} from './ranges.mjs';
import { spatialGeometry as createMountedFrameGeometry } from './geometry';
import { Scry, lookup as requestScopedEntityOperation } from './scry';
import '../../../src/index.css';
import '../../../src/demo/workspace-demo.css';
import '../viewer.css';
import '../ii/viewer.css';
import './viewer.css';
let host;
let readVaultSettings;
let disposeReader = () => {};
window.addEventListener('pagehide', () => disposeReader(), {
  once: true,
});
/**
 * Propose a case-insensitively unused .ink filename in the supplied vault listing.
 * Limit the sanitized title stem to 55 code points before adding collision suffixes.
 */
function findAvailablePublicationFilename(title, files) {
  const base =
    Array.from(title.replace(/[\x00-\x1f/\\:*?"<>|]/g, '-').replace(/^[.\s]+|[.\s]+$/g, ''))
      .slice(0, 55)
      .join('') || 'Publication';
  const used = new Set(files.map((f) => f.toLowerCase()));
  let name = base + '.ink';
  for (let n = 2; used.has(name.toLowerCase()); n++) {
    name = base + ' (' + n + ').ink';
  }
  return name;
}
/**
 * Dispose the prior view and mount the PDF chooser and list of available files in the shared host.
 */
function mountPublicationChooser(message, files = []) {
  disposeReader();
  disposeReader = render(
    () => (
      <div class="folio-app">
        <header class="folio-top">
          <strong>Folio</strong>
          <PdfActions open={openAndMountPublication} />
        </header>
        <main class="folio-landing">
          <p>{message}</p>
          <For each={files}>
            {(f) => (
              <p>
                <a href={'?file=' + encodeURIComponent(f)}>{f}</a>
              </p>
            )}
          </For>
        </main>
      </div>
    ),
    host,
  );
}
/**
 * Resolve settings, admit an imported candidate or open a saved native document, locate the publication and create its reader projection.
 * Replace the prior mount after preparing the session and install its cleanup.
 */
async function openAndMountPublication(imported) {
  const settings = await readVaultSettings();
  const file = imported
    ? findAvailablePublicationFilename(imported.title, settings.files)
    : (new URLSearchParams(location.search).get('file') ??
      (settings.vaultName
        ? undefined
        : settings.files.includes('bert.ink')
          ? 'bert.ink'
          : settings.files[0]));
  if (!imported && !settings.files.includes(file)) {
    mountPublicationChooser(
      settings.vaultName
        ? 'Open a PDF or choose a saved publication in ' + settings.vaultName + '.'
        : 'Choose a PDF or open a saved publication.',
      settings.files,
    );
    return;
  }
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
  if (!editor.features.folioSemanticReading) {
    throw Error('Folio reading is disabled.');
  }
  editor.setAssetContext(() => settings);
  const native = nativeDocumentSession(editor);
  const openStartedAt = performance.now();
  let id;
  try {
    if (imported) {
      const bank = Object.values(editor.repository.readState().contents).find(
        (c) => c.viewType === 'workspace-object-bank-block',
      );
      admitNative(editor.repository, new TextEncoder().encode(imported.wire), bank.key);
      id = imported.id;
      native.trackCandidate(id);
    } else {
      id = await native.open({
        folder: settings.folder ?? '.',
        filename: file,
      });
    }
  } catch (error) {
    session.dispose();
    throw error;
  }
  const projection = editor.createView('folio-reader');
  const state = editor.repository.state;
  const rootNode = Object.values(projection.state.nodes).find((n) => n.payload.id === id);
  const root = state.contents[rootNode.contentKey];
  const spread = rootNode.children
    .map((k) => projection.state.nodes[k])
    .find((n) => n.viewType === 'spread-block');
  const pub = spread?.children
    .flatMap((k) => projection.state.nodes[k].children)
    .map((k) => projection.state.nodes[k])
    .find((n) => n.viewType === 'folio-publication-block');
  if (!pub) {
    session.dispose();
    mountPublicationChooser(
      'This file has no Folio publication. Choose another file.',
      settings.files,
    );
    return;
  }
  const metrics = {
    /** Append the canonical content key on every recorded frame text projection; repeated keys count repeated work. */
    frameReads: [],
    /** Enable collection of per-frame read and derived-summary work during the measured interval. */
    record: false,
    /** Currently mounted leaf navigation instances; increment at mount and decrement at cleanup. */
    live: 0,
    /** Owned scroll progress events submitted for publication, excluding applied-scroll echoes and page changes. */
    published: 0,
    /** Navigation events delivered to a registered leaf, counted before applying page or progress. */
    received: 0,
    /** Cumulative synchronous elapsed milliseconds inside received navigation handlers. */
    deliveryMs: 0,
    /** Geometry frames that evaluated focused thread endpoints against the current stage. */
    threadFrames: 0,
    /** DOM Range.getClientRects calls for intersecting spans during fragment measurement. */
    rangeReads: 0,
  };
  let api;
  const disposeFeature = editor.featureHost.activate({
    id: 'folio-reader',
    activate: (scope) => {
      api = annotationCapabilities(editor, scope);
    },
  });
  const gateway = editor.installGateway(document);
  /**
   * Own the mounted reading UI and its disposable page/mention indexes, selection and active commands.
   * Canonical mutations cross through the editor; navigation and focus use transient range decorations.
   */
  function App() {
    const [selection, setSelection] = createSignal();
    const [scry, setScry] = createSignal();
    const [notice, setNotice] = createSignal('');
    const [focus, setFocus] = createSignal('');
    const [active, setActive] = createSignal('');
    const [zoom, setZoom] = createSignal(1);
    const [gallery, setGallery] = createSignal(false);
    const [filtered, setFiltered] = createSignal(false);
    const [inspector, setInspector] = createSignal(true);
    const [filter, setFilter] = createSignal('');
    const [threads, setThreads] = createSignal(false);
    const [spotlight, setSpotlight] = createSignal(false);
    const [minimap, setMinimap] = createSignal(true);
    const [flint, setFlint] = createSignal(false);
    const [nav, setNav] = createSignal();
    const getPublicationPages = () => root.payload.metadata.folio.pages;
    const getCurrentPageNumber = () => nav()?.page() ?? 1;
    const nodeKeyByBlockId = createMemo(
      () =>
        new Map(
          projection.state.nodes[pub.key].children.map((k) => [
            projection.state.nodes[k].payload.id,
            k,
          ]),
        ),
    );
    const findContentKeyForBlock = (id) =>
      projection.state.nodes[nodeKeyByBlockId().get(id)]?.contentKey;
    const readCanonicalBlockText = (k) => inlineText(logicalInline(state, state.contents[k]));
    const index = createMemo(() => {
      const m = new Map();
      for (const p of getPublicationPages()) {
        for (const f of p.frames) {
          if (!m.has(f.id)) {
            m.set(f.id, []);
          }
          m.get(f.id).push({
            page: p.number,
            f,
          });
        }
      }
      return m;
    });
    const unplaced = createMemo(() =>
      [...nodeKeyByBlockId().keys()].filter((id) => !index().has(id)),
    );
    const inventory = new DocumentEntityList(api, async (ids, signal) =>
      Promise.all(
        ids.map(async (id) => {
          const { entity } = await requestScopedEntityOperation(
            {
              op: 'get',
              id,
            },
            signal,
          );
          return {
            id,
            name: entity?.name ?? id,
          };
        }),
      ),
    );
    onMount(() => inventory.open(pub.key, true));
    onCleanup(() => inventory.close(false));
    const geometry = createMountedFrameGeometry(
      editor,
      nodeKeyByBlockId,
      zoom,
      threads,
      focus,
      metrics,
    );
    const findFocusedEntityRow = () => inventory.state.rows.find((r) => r.id === focus());
    const findCurrentMentionProperty = (r) =>
      state.contents[r.contentKey]?.payload.standoffProperties?.find(
        (p) => p.id === r.propertyId && !p.isDeleted,
      );
    /**
     * Find page frames that intersect a current half-open scalar range.
     * Read the block text lazily only if a continuation boundary requires a grapheme-safe cut.
     */
    function findComposedRangeLocations(range) {
      const content = state.contents[range.contentKey];
      if (!content) return [];
      const frames = index().get(content.payload.id) ?? [];
      const intersectingFrames = [];
      let blockText;
      for (const { f: frame, page } of frames) {
        const frameStart = frame.start
          ? findGraphemeSafePageBreak(
              (blockText ??= readCanonicalBlockText(content.key)),
              frame.start,
            )
          : 0;
        const frameEnd =
          frame.end === undefined
            ? Infinity
            : findGraphemeSafePageBreak(
                (blockText ??= readCanonicalBlockText(content.key)),
                frame.end,
              );
        if (range.start < frameEnd && range.end > frameStart)
          intersectingFrames.push({ page, f: frame });
      }
      return intersectingFrames;
    }
    /** Resolve a durable Property ID at the instant a caller needs its location.
     * The native end includes its last scalar. Navigation and decoration snapshots
     * use a half-open range and carry the block's current inline revision. */
    function resolveCurrentMentionRange(inventoryRange) {
      const liveProperty = findCurrentMentionProperty(inventoryRange);
      if (!liveProperty) return liveProperty;
      return {
        ...inventoryRange,
        start: liveProperty.start,
        end: liveProperty.end + 1,
        version: state.contents[inventoryRange.contentKey].inlineRevision,
      };
    }
    // The inventory owns membership. A shift in an existing reference's scalar
    // offsets should affect its on-demand location, without rebuilding these groups.
    const mentions = createMemo(() => {
      const rangesByMentionId = new Map();
      for (const range of findFocusedEntityRow()?.ranges ?? []) {
        if (!rangesByMentionId.has(range.mentionId)) rangesByMentionId.set(range.mentionId, []);
        rangesByMentionId.get(range.mentionId).push(range);
      }
      return [...rangesByMentionId].map(([id, segments]) => {
        const locations = createMemo(
          () =>
            segments.flatMap((segment) => {
              const frames = index().get(state.contents[segment.contentKey]?.payload.id) ?? [];
              // A frame without cuts displays the whole block. No scalar edit can
              // move this occurrence to another page while its frame stays in place.
              if (frames.length === 1 && !frames[0].f.start && frames[0].f.end === undefined)
                return frames;
              const range = resolveCurrentMentionRange(segment);
              return range ? findComposedRangeLocations(range) : [];
            }),
          [],
          {
            equals: (previous, next) =>
              previous.length === next.length &&
              previous.every((location, index) => location.f === next[index].f),
          },
        );
        return {
          id,
          get ranges() {
            return segments.map(resolveCurrentMentionRange).filter(Boolean);
          },
          get locations() {
            return locations();
          },
        };
      });
    });
    const counts = createMemo(() => {
      if (metrics.record) {
        // Count each recorded recomputation of the per-page entity-mention totals.
        metrics.summaryBuilds++;
      }
      const result = new Map();
      for (const mention of mentions()) {
        for (const page of new Set(mention.locations.map((l) => l.page))) {
          result.set(page, (result.get(page) ?? 0) + 1);
        }
      }
      return result;
    });
    const findActiveMentionIndex = () => mentions().findIndex((m) => m.id === active());
    /**
     * Focus an entity and clear the active mention so navigation starts afresh for that entity.
     */
    function focusEntityAndResetMention(id) {
      setFocus(id);
      setActive('');
    }
    /**
     * Send a one-based page choice to the current composition navigator.
     * A collapsed leaf has no mounted navigator.
     */
    function selectCompositionPage(pageNumber) {
      if (!nav()) {
        setNotice('Reveal the Mutable Leaf to navigate.');
        return;
      }
      nav().choose(pageNumber);
    }
    let navigationPreviewPage;
    /**
     * Validate the current snapshot, select its first composed page and paint a transient navigation range.
     * Scroll the mounted frame into view after rendering.
     */
    function revealAndHighlightRange(currentRangeSnapshot) {
      try {
        editor.textRanges.validate([currentRangeSnapshot]);
        const firstFrameLocation = findComposedRangeLocations(currentRangeSnapshot)[0];
        if (!firstFrameLocation) {
          throw Error('This passage needs a composition frame. Open it in Flint.');
        }
        navigationPreviewPage = firstFrameLocation.page;
        selectCompositionPage(firstFrameLocation.page);
        editor.decorations.attachRanges('folio-navigation', [currentRangeSnapshot], {
          fill: '#edb74c',
        });
        requestAnimationFrame(() =>
          host
            .querySelector('[data-frame="' + CSS.escape(firstFrameLocation.f.id) + '"][data-start]')
            ?.scrollIntoView({
              block: 'center',
              inline: 'nearest',
            }),
        );
      } catch (e) {
        setNotice(e.message);
      }
    }
    /**
     * Delete a shared annotation through its owner or remove a standalone Property with the editor command.
     * Clear the active occurrence only after the mutation.
     */
    function deleteActiveMention() {
      const mention = mentions()[findActiveMentionIndex()];
      const mentionRange = mention?.ranges[0];
      const liveProperty = mentionRange && findCurrentMentionProperty(mentionRange);
      if (!liveProperty) {
        return;
      }
      try {
        if (liveProperty.annotationId) {
          editor.linkedAnnotations.deleteAll(
            liveProperty.annotationId,
            liveProperty,
            mentionRange.contentKey,
          );
        } else {
          const index =
            state.contents[mentionRange.contentKey].payload.standoffProperties.indexOf(
              liveProperty,
            );
          editor.commands.editStandoffProperty(mentionRange.nodeKey, index, liveProperty, 'delete');
        }
        setActive('');
      } catch (e) {
        setNotice(e.message);
      }
    }
    /**
     * Activate an existing mention and navigate to its first current range.
     */
    function activateAndRevealMention(mention) {
      if (!mention) {
        return;
      }
      setActive(mention.id);
      revealAndHighlightRange(mention.ranges[0]);
    }
    const cycleActiveMention = (direction) => {
      const entityMentions = mentions();
      if (entityMentions.length) {
        activateAndRevealMention(
          entityMentions[
            (Math.max(direction < 0 ? 0 : -1, findActiveMentionIndex()) +
              direction +
              entityMentions.length) %
              entityMentions.length
          ],
        );
      }
    };
    createEffect(() => {
      const n = getCurrentPageNumber();
      const rs = mentions().flatMap((m) => (m.locations.some((l) => l.page === n) ? m.ranges : []));
      untrack(() =>
        editor.decorations.attachRanges('folio-focus', rs, {
          fill: '#79a889',
        }),
      );
    });
    createEffect(() => {
      if (getCurrentPageNumber() !== navigationPreviewPage) {
        untrack(() => editor.decorations.clearHighlights('folio-navigation'));
      }
    });
    const interaction = {
      ...geometry,
      cut: findGraphemeSafePageBreak,
      zoom,
      connect: (n) => setNav(n),
      disconnect: (n) => {
        if (nav() === n) {
          setNav();
        }
      },
    };
    const readers = {
      publication: createCompositionLeafComponent(
        {
          state,
          root,
          byId: {
            get: findContentKeyForBlock,
          },
          editor,
          interaction,
        },
        metrics,
      ),
      original: createPdfLeafComponent(metrics, {
        cacheBytes: 8 * 1024 * 1024,
      }),
    };
    /**
     * Convert the browser selection to current scalar snapshots, clearing an invalid selection and showing its error.
     */
    function captureCurrentPageSelection() {
      try {
        const capturedSelection = captureCanonicalPageSelection(
          getSelection(),
          editor,
          nodeKeyByBlockId,
        );
        setSelection(capturedSelection);
        setNotice('');
      } catch (e) {
        setSelection();
        setNotice(e.message);
      }
    }
    /**
     * Validate the captured selection before opening Scry or a single-paragraph gloss, or committing a highlight.
     */
    function applySelectionAction(action) {
      try {
        const capturedSelection = selection();
        if (!capturedSelection) {
          throw Error('Select a passage on the Mutable page.');
        }
        editor.textRanges.validate(capturedSelection.ranges, 'cell');
        if (action === 'Scry') {
          setScry(capturedSelection);
        } else if (action === 'Gloss') {
          if (capturedSelection.ranges.length !== 1) {
            throw Error('Select one logical paragraph for a Gloss.');
          }
          if (!editor.gloss.openSpatial(capturedSelection.ranges[0], capturedSelection.anchor)) {
            throw Error('Finish the open Gloss first.');
          }
        } else {
          editor.rangeAnnotations.apply(capturedSelection.ranges, 'style/highlight', '#ffe69b');
        }
      } catch (e) {
        setNotice(e.message);
      }
    }
    /**
     * Open the authoring view through the editor command on first activation and toggle its displayed state.
     */
    async function toggleFlintOccurrence() {
      if (!flint()) {
        await editor.commandRegistry.execute('flint.open', {
          targetKey: session.projection.state.rootKey,
          args: undefined,
        });
      }
      setFlint(!flint());
    }
    const [galleryStart, setGalleryStart] = createSignal(0);
    const galleryPages = createMemo(() =>
      filtered()
        ? getPublicationPages().filter((p) => counts().has(p.number))
        : getPublicationPages(),
    );
    /**
     * Select the one-based page and bring its group of eight thumbnails into the gallery window.
     */
    function jumpToPage(pageNumber) {
      selectCompositionPage(pageNumber);
      setGalleryStart(Math.floor((pageNumber - 1) / 8) * 8);
    }
    const [openedFile, setOpenedFile] = createSignal(file);
    const getVisibleThumbnails = () =>
      settings.files.includes(openedFile()) ? settings.files : [...settings.files, openedFile()];
    /**
     * Save the open native document on explicit request.
     * Prompt an imported unsaved candidate for its destination, then update the address only after the native save succeeds.
     */
    async function savePublication() {
      try {
        let destinationFilename;
        if (imported && native.needsSaveDestination(id)) {
          const choice = window
            .prompt(
              settings.vaultName
                ? 'Save publication in ' + settings.vaultName
                : 'Save publication as',
              openedFile(),
            )
            ?.trim();
          if (!choice) {
            return;
          }
          destinationFilename = {
            folder: settings.folder ?? '.',
            filename: /\.ink$/i.test(choice) ? choice : choice + '.ink',
          };
        }
        const result = await native.save(id, destinationFilename);
        if (result?.phase !== 'saved') {
          throw Error(result?.error ?? native.notice ?? 'Check the save status.');
        }
        if (imported) {
          const name = native.location(id).filename;
          setOpenedFile(name);
          history.replaceState(null, '', '?file=' + encodeURIComponent(name));
        }
        setNotice('');
      } catch (error) {
        setNotice(error.message);
      }
    }
    /**
     * Resolve a dirty-document prompt before starting another imported publication.
     */
    async function confirmAndOpenImportedPdf(candidate) {
      if (native.isDirty(id) && !window.confirm('Discard unsaved changes and open the PDF?')) {
        return;
      }
      await openAndMountPublication(candidate);
    }
    /**
     * Handle the reader’s save shortcut and prevent the browser default for that command.
     */
    function handleManualSaveShortcut(e) {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 's') {
        e.preventDefault();
        e.stopImmediatePropagation();
        void savePublication();
      }
    }
    /**
     * Consult the dirty-state prompt when the parent window requests closure.
     */
    function guardUnsavedPublication(e) {
      if (native.isDirty(id) && !window.confirm('Discard unsaved changes and close Folio?')) {
        e.preventDefault();
      }
    }
    document.addEventListener('folio-request-close', guardUnsavedPublication);
    onCleanup(() => document.removeEventListener('folio-request-close', guardUnsavedPublication));
    window.addEventListener('keydown', handleManualSaveShortcut, true);
    onCleanup(() => window.removeEventListener('keydown', handleManualSaveShortcut, true));
    window.folioIII = {
      editor,
      native,
      id,
      metrics,
      projection,
      inventory,
      selection,
      mentions,
      nav,
      save: savePublication,
      file,
    };
    requestAnimationFrame(() =>
      requestAnimationFrame(() => {
        // Elapsed milliseconds from the start of opening to the reader’s scheduled ready sample.
        metrics.openMs = performance.now() - openStartedAt;
      }),
    );
    return (
      <div class="folio-app">
        <header class="folio-top">
          <strong>Folio</strong>
          <h1>{root.payload.metadata.title ?? root.payload.metadata.name}</h1>
          <PdfActions open={confirmAndOpenImportedPdf} />
          <select
            aria-label="Open publication"
            value={openedFile()}
            onChange={(e) => {
              location.href = '?file=' + encodeURIComponent(e.currentTarget.value);
            }}
          >
            <For each={getVisibleThumbnails()}>
              {(f) => (
                <option value={f} selected={openedFile() === f}>
                  {f}
                </option>
              )}
            </For>
          </select>
          <button onClick={savePublication}>Save{native.isDirty(id) ? ' *' : ''}</button>
          <button onClick={toggleFlintOccurrence}>
            {flint() ? 'Close Flint' : 'Open in Flint'}
          </button>
        </header>
        <nav class="reading-tools">
          <For each={['Bind entity', 'Scry', 'Gloss', 'Highlight']}>
            {(label) => (
              <button
                onPointerDown={(e) => e.preventDefault()}
                onClick={() => applySelectionAction(label === 'Bind entity' ? 'Scry' : label)}
              >
                {label}
              </button>
            )}
          </For>
          <button disabled={!mentions().length} onClick={() => cycleActiveMention(-1)}>
            Previous reference
          </button>
          <button disabled={!mentions().length} onClick={() => cycleActiveMention(1)}>
            Next reference
          </button>
          <label>
            Zoom{' '}
            <select value={zoom()} onChange={(e) => setZoom(+e.currentTarget.value)}>
              {[0.8, 1, 1.25, 1.5].map((z) => (
                <option value={z}>{z * 100}%</option>
              ))}
            </select>
          </label>
          <For
            each={[
              [gallery, setGallery, 'Gallery'],
              [minimap, setMinimap, 'Minimap'],
              [spotlight, setSpotlight, 'Spotlight'],
              [threads, setThreads, 'Threads'],
              [inspector, setInspector, 'References'],
            ]}
          >
            {([v, set, label]) => (
              <button aria-pressed={v()} onClick={() => set(!v())}>
                {label}
              </button>
            )}
          </For>
        </nav>
        <section
          ref={geometry.setStage}
          class="reading-stage"
          classList={{
            spotlight: spotlight() && !!focus(),
            editing: flint(),
          }}
        >
          <Show when={gallery()}>
            <aside class="page-gallery">
              <h2>Pages</h2>
              <label>
                <input
                  type="checkbox"
                  checked={filtered()}
                  onChange={(e) => {
                    setFiltered(e.currentTarget.checked);
                    setGalleryStart(0);
                  }}
                />{' '}
                With mentions
              </label>
              <For each={galleryPages().slice(galleryStart(), galleryStart() + 8)}>
                {(p) => (
                  <button
                    aria-label={'Gallery page ' + p.number}
                    aria-current={p.number === getCurrentPageNumber() ? 'page' : undefined}
                    onClick={() => selectCompositionPage(p.number)}
                  >
                    <svg viewBox={'0 0 ' + p.width + ' ' + p.height} aria-hidden="true">
                      <For each={p.frames}>
                        {(f) => (
                          <rect
                            x={f.frame.x}
                            y={f.frame.y}
                            width={f.frame.width}
                            height={f.frame.height}
                            fill={
                              mentions().some((m) => m.locations.some((l) => l.f.id === f.id))
                                ? '#70987e'
                                : '#c8cec7'
                            }
                          />
                        )}
                      </For>
                    </svg>
                    Page {p.number} · {counts().get(p.number) ?? 0}
                  </button>
                )}
              </For>
              <button
                disabled={galleryStart() === 0}
                onClick={() => setGalleryStart(Math.max(0, galleryStart() - 8))}
              >
                Earlier pages
              </button>
              <button
                disabled={galleryStart() + 8 >= galleryPages().length}
                onClick={() => setGalleryStart(galleryStart() + 8)}
              >
                Later pages
              </button>
            </aside>
          </Show>
          <div
            class="reader-spread"
            onPointerUp={captureCurrentPageSelection}
            onKeyUp={captureCurrentPageSelection}
            onClick={(e) => {
              const id = e.target.closest('[data-entity]')?.dataset.entity;
              if (id) {
                focusEntityAndResetMention(id);
              }
            }}
          >
            <ReactiveViewProvider editor={editor} projection={projection}>
              <FolioReaders.Provider value={readers}>
                <SpreadBlockView nodeKey={spread.key} />
              </FolioReaders.Provider>
            </ReactiveViewProvider>
          </div>
          <nav class="semantic-spine" aria-label="Semantic spine">
            <For each={getPublicationPages()}>
              {(p) => (
                <button
                  title={'Page ' + p.number + ' · ' + (counts().get(p.number) ?? 0) + ' mentions'}
                  aria-label={'Spine page ' + p.number}
                  data-marked={counts().has(p.number)}
                  aria-current={getCurrentPageNumber() === p.number ? 'page' : undefined}
                  onClick={() => jumpToPage(p.number)}
                >
                  {p.number}
                </button>
              )}
            </For>
          </nav>
          <Show when={inspector()}>
            <aside class="semantic-inspector">
              <h2>Linked references</h2>
              <input
                aria-label="Filter entities"
                placeholder="Filter entities"
                value={filter()}
                onInput={(e) => setFilter(e.currentTarget.value)}
              />
              <button onClick={() => inventory.sortBy('name')}>Name</button>
              <button onClick={() => inventory.sortBy('document')}>Mentions</button>
              <For
                each={inventory
                  .sortedRows()
                  .filter((r) => r.name.toLowerCase().includes(filter().toLowerCase()))}
                fallback={<p>No linked entities in this view.</p>}
              >
                {(r) => (
                  <button
                    class="entity-row"
                    aria-pressed={focus() === r.id}
                    onClick={() => focusEntityAndResetMention(r.id)}
                  >
                    {r.name}
                    <b>{r.documentMentions}</b>
                  </button>
                )}
              </For>
              <Show when={findFocusedEntityRow()}>
                {(r) => (
                  <>
                    <h3 ref={geometry.setInspector}>{r().name}</h3>
                    <p>
                      {findActiveMentionIndex() + 1} / {mentions().length} references
                    </p>
                    <button onClick={() => focusEntityAndResetMention('')}>Clear focus</button>
                    <button disabled={findActiveMentionIndex() < 0} onClick={deleteActiveMention}>
                      Remove reference
                    </button>
                  </>
                )}
              </Show>
              <Show when={minimap()}>
                <h3>On this page</h3>
                <div class="page-markers">
                  <For
                    each={mentions().filter((m) =>
                      m.locations.some((l) => l.page === getCurrentPageNumber()),
                    )}
                  >
                    {(m) => (
                      <button
                        title={'Reference ' + (mentions().indexOf(m) + 1)}
                        style={{
                          top:
                            (100 *
                              m.locations.find((l) => l.page === getCurrentPageNumber()).f.frame
                                .y) /
                              getPublicationPages()[getCurrentPageNumber() - 1].height +
                            '%',
                        }}
                        onClick={() => activateAndRevealMention(m)}
                      >
                        {mentions().indexOf(m) + 1}
                      </button>
                    )}
                  </For>
                </div>
              </Show>
            </aside>
          </Show>
          <Show when={threads() && inspector()}>
            <svg class="folio-threads" aria-hidden="true">
              <For each={geometry.paths()}>{(p) => <path d={p.path} data-kind={p.kind} />}</For>
            </svg>
          </Show>
        </section>
        <Show when={flint()}>
          <div
            class="folio-flint split workspace-demo workspace-demo--canonical compact-document-workspace"
            data-window-work-area=""
          >
            <WorkspacePresentationView session={session} />
          </div>
        </Show>
        <footer>
          Page {getCurrentPageNumber()} of {getPublicationPages().length} ·{' '}
          {findFocusedEntityRow()?.name ?? 'No entity focused'}{' '}
          <Show when={selection()}> · Passage selected</Show>
          <Show when={unplaced().length}>
            {' '}
            · {unplaced().length} blocks need frames{' '}
            <button onClick={() => !flint() && toggleFlintOccurrence()}>
              Read unplaced content in Flint
            </button>
          </Show>
          <output>{notice()}</output>
        </footer>
        <Show when={scry()} keyed>
          {(s) => (
            <Scry
              selection={s}
              editor={editor}
              api={api}
              inventory={inventory}
              text={readCanonicalBlockText}
              property={findCurrentMentionProperty}
              navigate={revealAndHighlightRange}
              focus={focusEntityAndResetMention}
              close={() => setScry()}
            />
          )}
        </Show>
      </div>
    );
  }
  disposeReader();
  if (imported) {
    history.replaceState(null, '', location.pathname);
  }
  const dispose = render(App, host);
  const guardBrowserUnload = (e) => {
    if (native.isDirty(id)) {
      e.preventDefault();
      e.returnValue = '';
    }
  };
  window.addEventListener('beforeunload', guardBrowserUnload);
  disposeReader = () => {
    window.removeEventListener('beforeunload', guardBrowserUnload);
    dispose();
    disposeFeature();
    gateway();
    session.dispose();
  };
}
/**
 * Install the supplied settings loader and host, begin opening the publication and return a disposer for the current mount.
 */
export function mountFolio(element, settings) {
  host = element;
  readVaultSettings = settings;
  openAndMountPublication().catch((e) => {
    mountPublicationChooser(e.message);
    console.error(e);
  });
  return () => disposeReader();
}
