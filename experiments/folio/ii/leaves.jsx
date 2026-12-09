/**
 * Spread occupants for the original PDF and the editable publication.
 * Each occurrence owns a viewport and navigation lease.
 * Composition reads canonical blocks through imported page slices; PDF.js receives managed source bytes.
 * Edition III adds its interactions through the supplied publication adapter.
 *
 * Glossary
 * [Continuation](../../../metamorphosis/ontology/glossary.md#term-continuation) — A second or subsequent frame displaying another slice of the same canonical text block.
 * [Leaf](../../../metamorphosis/ontology/glossary.md#term-folio-leaf) — One occupant of a Folio spread, showing the original or the composed publication.
 * [Navigation intent](../../../metamorphosis/ontology/glossary.md#term-navigation-intent) — Permission for the leaf handling a user gesture to publish navigation updates to its partner.
 * [Page progress](../../../metamorphosis/ontology/glossary.md#term-page-progress) — The scroll offset as a fraction of the currently displayed page’s scrollable viewport height.
 */
import { createEffect, createMemo, createSignal, For, onCleanup, onMount, Show } from 'solid-js';
import { useReactiveView } from '../../../src/reactive-editor/context';
import { useSpreadLeaf } from '../../../src/rendering/spread-block';
import { mountPdfViewer } from '../../../src/pdf/viewer';
import { inlineText, logicalInline } from '../../../src/block-tree/inline-sequence';
const formatCssPixels = (value) => value + 'px';
const resolveAssetUrl = (asset) =>
  '/api/assets/' +
  encodeURIComponent(asset.assetId) +
  '/content?cavernId=' +
  encodeURIComponent(asset.cavernId);
const navigationDescriptors = (pagination) => [
  {
    type: 'navigation/progress',
    version: 1,
  },
  {
    type: 'navigation/page',
    version: 1,
    pagination,
  },
];

// Each occupant interprets progress within its own current page viewport. Browser scroll
// notifications carry no cause. Only a live user gesture may publish, and applying a
// remote position revokes that gesture before touching scrollTop.
/**
 * Register page navigation only when pagination identities agree.
 * Progress is a fraction of the current viewport’s scrollable height.
 * Store page and position in occurrence memory on release.
 */
function mountLeafNavigation(props, metrics, composition) {
  const { editor, projection } = useReactiveView();
  const node = projection.state.nodes[props.nodeKey];
  const metadata = node.payload.metadata;
  const scope = useSpreadLeaf(props.nodeKey);
  const memory = scope?.memory ?? new Map();
  const getPageCount = () => (composition ? composition().pages.length : metadata.pages);
  const pageDomain = createMemo(() => {
    if (!composition) {
      return metadata.original.assetId === 'sha256:' + metadata.pagination
        ? metadata.pagination
        : undefined;
    }
    const { pages, original } = composition();
    if (
      original.assetId === 'sha256:' + metadata.pagination &&
      pages.length === metadata.pages &&
      pages.every((p, i) => p.number === i + 1)
    ) {
      return metadata.pagination;
    }
  });
  const [page, setPage] = createSignal(Math.min(getPageCount(), memory.get('page') ?? 1));
  let viewport;
  let hasLocalIntent = false;
  let position = memory.get('position') ?? 0;
  let awaitingPageLayout = true;
  let appliedTop;
  let root;
  let live = true;
  const getScrollableHeightPx = () => Math.max(0, viewport.scrollHeight - viewport.clientHeight);
  /** Apply the saved fractional position to the current viewport. Record its actual clamped pixel offset so the resulting browser scroll event cannot echo to the partner. */
  const restoreViewportProgress = () => {
    if (!live || !viewport) {
      return;
    }
    hasLocalIntent = false;
    viewport.scrollTop = position * getScrollableHeightPx();
    appliedTop = viewport.scrollTop;
    awaitingPageLayout = false;
  };
  /**
   * Change the one-based page and reset local progress.
   * Defer applying scrollTop until the new page has rendered.
   */
  function selectLocalPage(pageNumber) {
    if (pageNumber === page()) {
      return;
    }
    hasLocalIntent = false;
    position = 0;
    awaitingPageLayout = true;
    setPage(pageNumber);
  }
  let lease;
  createEffect(() => {
    const descriptors = navigationDescriptors(pageDomain()).filter(
      (d) => d.type !== 'navigation/page' || d.pagination,
    );
    lease = scope?.register({
      publishes: descriptors,
      subscribes: descriptors,
      /** Revoke local intent before applying a partner event. A page change defers progress until the new layout is ready. */
      receive(event) {
        const t = performance.now();
        metrics.received++;
        hasLocalIntent = false;
        if (event.type === 'navigation/page') {
          selectLocalPage(Math.min(getPageCount(), event.page));
        } else {
          position = event.position;
          if (!awaitingPageLayout) {
            restoreViewportProgress();
          }
        }
        metrics.deliveryMs += performance.now() - t;
      },
    });
  });
  createEffect(() => {
    if (page() > getPageCount()) {
      selectLocalPage(Math.max(1, getPageCount()));
    }
  });
  const claimNavigationIntent = () => {
    lease?.intent();
    hasLocalIntent = true;
  };
  const selectAndPublishPage = (pageNumber) => {
    claimNavigationIntent();
    selectLocalPage(pageNumber);
    lease?.publish({
      type: 'navigation/page',
      page: pageNumber,
    });
  };
  /** Publish page-relative progress only while this leaf owns the user gesture. Ignore a scroll echo at the last programmatically applied offset. */
  const publishOwnedScrollProgress = () => {
    if (!awaitingPageLayout && hasLocalIntent && lease?.currentIntent()) {
      const top = viewport.scrollTop;
      if (top === appliedTop) {
        return;
      }
      appliedTop = undefined;
      const extent = getScrollableHeightPx();
      position = extent ? top / extent : 0;
      metrics.published++;
      lease.publish({
        type: 'navigation/progress',
        position,
      });
    }
  };
  onMount(() => {
    metrics.live++;
    onCleanup(
      editor.mounts.register(props.nodeKey, {
        root,
        focusElement: viewport,
        inputPolicy: 'opaque-widget',
        focus: () => viewport.focus(),
      }),
    );
  });
  onCleanup(() => {
    live = false;
    metrics.live--;
    memory.set('page', page());
    memory.set('position', position);
  });
  return {
    /** Reactive current one-based page number, local to this mounted leaf. */
    page,
    /** Claim user intent, select this page and publish it to compatible leaves. */
    choose: selectAndPublishPage,
    /** Canonical metadata of this leaf’s occupant, borrowed from the projection. */
    metadata,
    /** Apply stored progress after the new page has rendered and has a scrollable extent. */
    ready: restoreViewportProgress,
    /** Render the owned page selector and viewport around the supplied leaf contents. */
    view: (title, contents) => (
      <div
        class="folio-reader"
        ref={root}
        data-runtime-key={props.nodeKey}
        data-pagination-domain={pageDomain()}
      >
        <header>
          <strong>{title}</strong>
          <label>
            Page{' '}
            <select
              aria-label={title + ' page'}
              value={page()}
              onChange={(e) => selectAndPublishPage(+e.currentTarget.value)}
            >
              <For
                each={Array.from(
                  {
                    length: getPageCount(),
                  },
                  (_, i) => i + 1,
                )}
              >
                {(n) => <option value={n}>{n}</option>}
              </For>
            </select>{' '}
            / {getPageCount()}
          </label>
        </header>
        <div
          tabindex="0"
          ref={viewport}
          class="folio-viewport"
          aria-label={title}
          onWheel={claimNavigationIntent}
          onPointerDown={claimNavigationIntent}
          onKeyDown={(e) => {
            if (
              ['PageDown', 'PageUp', 'Home', 'End', 'ArrowDown', 'ArrowUp', ' '].includes(e.key)
            ) {
              claimNavigationIntent();
            }
          }}
          onScroll={publishOwnedScrollProgress}
        >
          {contents}
        </div>
      </div>
    ),
  };
}
/**
 * Create an original-source component factory.
 * Its optional byte budget controls a single verified source cache shared across mounts of this reader.
 */
function createPdfLeafComponent(metrics, { cacheBytes = 0 } = {}) {
  let cached; // One verified source per publication reader. PDF.js takes ownership of its input.
  /**
   * Load source bytes for this occurrence, cancel loading on unmount and pass a disposable copy of cached bytes to PDF.js.
   * Suppress results for superseded page requests.
   */
  return function Original(props) {
    const n = mountLeafNavigation(props, metrics);
    const [viewer, setViewer] = createSignal();
    const [status, setStatus] = createSignal('Opening source…');
    const abort = new AbortController();
    let host;
    onCleanup(() => abort.abort());
    onMount(async () => {
      try {
        const asset = n.metadata.original;
        const url = resolveAssetUrl(asset);
        let bytes;
        if (cached?.url === url) {
          bytes = cached.bytes.slice();
        } else {
          const response = await fetch(url, {
            signal: abort.signal,
          });
          if (!response.ok) {
            throw Error('Managed PDF unavailable');
          }
          bytes = new Uint8Array(await response.arrayBuffer());
          if (cacheBytes && bytes.length <= cacheBytes) {
            const digest = new Uint8Array(await crypto.subtle.digest('SHA-256', bytes));
            if (
              asset.assetId !==
              'sha256:' + Array.from(digest, (v) => v.toString(16).padStart(2, '0')).join('')
            ) {
              throw Error('Managed PDF digest mismatch');
            }
            abort.signal.throwIfAborted();
            cached = {
              url,
              bytes: bytes.slice(),
            };
          }
        }
        const instance = await mountPdfViewer(host, bytes, undefined, abort.signal, () => {});
        if (!abort.signal.aborted) {
          setViewer(instance);
        }
      } catch (error) {
        if (!abort.signal.aborted) {
          setStatus(error.message);
        }
      }
    });
    createEffect(() => {
      const v = viewer();
      const page = n.page();
      if (!v) {
        return;
      }
      let current = true;
      onCleanup(() => (current = false));
      setStatus('Rendering page…');
      v.page(page - 1, 1.15)
        .then(() => {
          if (current) {
            setStatus('');
            n.ready();
          }
        })
        .catch((e) => {
          if (current) {
            setStatus(e.message);
          }
        });
    });
    return n.view(
      'Original PDF',
      <>
        <Show when={status()}>
          <output>{status()}</output>
        </Show>
        <div class="folio-pdf" ref={host} />
      </>,
    );
  };
}

// Original whitespace is a minimum gap. A growing frame pushes its lane and following
// bands through normal block flow, without measuring a single character in JavaScript.
/**
 * Convert imported PDF-point frames to document-flow bands and lanes.
 * A frame crossing the page midpoint owns a band.
 * Original gaps are minima so growing text pushes subsequent content down.
 */
function groupFramesIntoFlowBands(page) {
  const rules = page.rules
    .filter((r) => r.width > 0)
    .map((frame) => ({
      kind: 'rule',
      frame: {
        ...frame,
        height: Math.max(0.7, frame.height ?? 0),
      },
    }));
  const middle = page.width / 2;
  const sorted = [...page.frames, ...rules].sort(
    (a, b) => a.frame.y - b.frame.y || a.frame.x - b.frame.x,
  );
  const groups = [];
  let group;
  for (const f of sorted) {
    const wide = f.frame.x < middle && f.frame.x + f.frame.width > middle;
    if (wide || !group) {
      group = {
        top: f.frame.y,
        lanes: [[], []],
      };
      groups.push(group);
    }
    group.lanes[!wide && f.frame.x >= middle ? 1 : 0].push(f);
    if (wide) {
      group = undefined;
    }
  }
  let bottom = 0;
  return groups.map((g) => {
    const gap = Math.max(0, g.top - bottom);
    bottom = Math.max(bottom, ...g.lanes.flat().map((f) => f.frame.y + f.frame.height));
    return {
      gap,
      lanes: g.lanes.map((lane) => {
        let end = g.top;
        return lane.map((f) => {
          const gap = Math.max(0, f.frame.y - end);
          end = f.frame.y + f.frame.height;
          return {
            f,
            gap,
          };
        });
      }),
    };
  });
}
/**
 * Create the composition reader and its per-publication serialized image queue.
 * The caller supplies canonical block access and optional spatial interactions.
 */
function createCompositionLeafComponent(publication, metrics) {
  // Keep managed figure reads within the store's foreground concurrency limit alongside the PDF.
  let imageQueue = Promise.resolve();
  /**
   * Fetch a managed image through the shared queue and expose a local object URL.
   * Unmount aborts the request and revokes the occurrence’s URL.
   */
  function FigureImage(props) {
    const [src, setSrc] = createSignal();
    const [error, setError] = createSignal('');
    let url;
    let abort = new AbortController();
    /**
     * Queue the figure fetch or retry.
     * Check cancellation before starting and before publishing the object URL.
     */
    function loadFigureImage() {
      setError('');
      imageQueue = imageQueue.then(async () => {
        if (abort.signal.aborted) {
          return;
        }
        try {
          const response = await fetch(resolveAssetUrl(props.c.payload.asset), {
            signal: abort.signal,
          });
          if (!response.ok) {
            throw Error('Managed figure unavailable');
          }
          const blob = await response.blob();
          abort.signal.throwIfAborted();
          url = URL.createObjectURL(blob);
          setSrc(url);
        } catch (e) {
          if (!abort.signal.aborted) {
            setError(e.message);
          }
        }
      });
    }
    onMount(loadFigureImage);
    onCleanup(() => {
      abort.abort();
      if (url) {
        URL.revokeObjectURL(url);
      }
    });
    return (
      <Show when={!error()} fallback={<button onClick={loadFigureImage}>{error()} · Retry</button>}>
        <img
          width={props.box.width}
          height={props.box.height}
          src={src()}
          alt={props.c.payload.metadata.alt}
        />
      </Show>
    );
  }
  /**
   * Validate the publication identity, attach this occurrence’s navigator and derive flow bands for its current page.
   */
  return function Composition(props) {
    const { state, root, byId } = publication;
    const nav = mountLeafNavigation(props, metrics, () => root.payload.metadata.folio);
    if (root.payload.id !== nav.metadata.publicationId) {
      throw Error('Unknown publication identity');
    }
    const interaction = publication.interaction;
    // The publication adapter owns the geometry observer and chooses legal scalar cuts.
    const {
      mount: registerFrameGeometry,
      overlay: renderFrameRangeOverlay,
      cut: findGraphemeSafeBoundary,
    } = interaction ?? {};
    if (interaction) {
      interaction.connect(nav);
      onCleanup(() => interaction.disconnect(nav));
    }
    const current = createMemo(() => root.payload.metadata.folio.pages[nav.page() - 1]);
    const groups = createMemo(() => (current() ? groupFramesIntoFlowBands(current()) : []));
    createEffect(() => {
      current();
      queueMicrotask(nav.ready);
    });
    /**
     * Translate one placement’s frame and lane-relative gap to CSS and look up its canonical content ID.
     * The frame may instead be a horizontal rule.
     */
    function Frame({ item, side }) {
      const { f: frameDescriptor, gap } = item;
      const b = frameDescriptor.frame;
      const style = {
        'margin-top': formatCssPixels(gap),
        'margin-left': formatCssPixels(b.x - (side * current().width) / 2),
        width: formatCssPixels(b.width + 1),
        'min-height': formatCssPixels(b.height),
        'font-family': frameDescriptor.family,
        'font-size': formatCssPixels(frameDescriptor.fontSize ?? 12),
        'line-height': formatCssPixels(frameDescriptor.leading ?? 14),
        'text-align': frameDescriptor.align,
      };
      if (frameDescriptor.kind === 'rule') {
        return <hr class="composed-rule" style={style} />;
      }
      const findFrameContentKey = () => byId.get(frameDescriptor.id);
      return (
        <Show
          when={state.contents[findFrameContentKey()]}
          keyed
          fallback={<aside style={style}>Frame content unavailable</aside>}
        >
          {(c) => <ContentFrame c={c} f={frameDescriptor} style={style} />}
        </Show>
      );
    }
    /**
     * Render this canonical block through one frame’s half-open scalar slice.
     * Partition text at inclusive Property boundaries and register the resulting span geometry for this occurrence when interactions are enabled.
     */
    function ContentFrame({ c: canonicalContent, f: frameDescriptor, style }) {
      const frameBounds = frameDescriptor.frame;
      if (canonicalContent.viewType === 'image-block') {
        return (
          <figure class="composed-figure" style={style}>
            <Show
              when={interaction && canonicalContent.payload.asset}
              fallback={
                <img
                  width={frameBounds.width}
                  height={frameBounds.height}
                  src={
                    interaction
                      ? undefined
                      : canonicalContent.payload.asset
                        ? resolveAssetUrl(canonicalContent.payload.asset)
                        : canonicalContent.payload.metadata.url
                  }
                  alt={canonicalContent.payload.metadata.alt}
                />
              }
            >
              <FigureImage c={canonicalContent} box={frameBounds} />
            </Show>
            <Show when={canonicalContent.payload.metadata.labels}>
              <details>
                <summary>Figure labels</summary>
                <For each={canonicalContent.payload.metadata.labels}>
                  {(label) => <p>{label}</p>}
                </For>
              </details>
            </Show>
          </figure>
        );
      }
      const slice = createMemo(() => {
        void canonicalContent.revision;
        const text = inlineText(logicalInline(state, canonicalContent));
        const chars = Array.from(text);
        const resolveSliceBoundary = (value) =>
          interaction
            ? findGraphemeSafeBoundary.call(interaction, text, value)
            : Math.min(chars.length, value ?? chars.length);
        return {
          chars,
          start: resolveSliceBoundary(frameDescriptor.start ?? 0),
          end: resolveSliceBoundary(frameDescriptor.end),
        };
      });
      const runs = createMemo(() => {
        if (metrics.record) {
          metrics.frameReads.push(canonicalContent.key);
        }
        const { chars, start, end } = slice();
        const properties = (canonicalContent.payload.standoffProperties ?? [])
          .filter((p) => !p.isDeleted && p.end >= start && p.start < end)
          .map((p) =>
            p.annotationId
              ? publication.editor.linkedAnnotations.resolve(p, canonicalContent.key)
              : p,
          )
          .filter((p) => !p.isDeleted);
        // Native Property ends are inclusive. Partition this half-open slice at
        // every style transition. Each output run becomes one span with one text
        // child, the DOM shape used by the III reader's Range measurement.
        const boundaries = new Set([start, end]);
        for (const property of properties) {
          boundaries.add(Math.max(start, property.start));
          boundaries.add(Math.min(end, property.end + 1));
        }
        const cuts = [...boundaries].sort((a, b) => a - b);
        return cuts.slice(1).map((stop, i) => {
          const runStart = cuts[i];
          const active = properties.filter((p) => p.start <= runStart && p.end >= runStart);
          return {
            text: chars.slice(runStart, stop).join(''),
            entity: active.find((p) => p.type === 'codex/entity-reference'),
            highlight: active.find((p) => p.type === 'style/highlight')?.value,
            gloss: active.find((p) => p.type === 'mutable/gloss'),
            bold: active.some((p) => p.type === 'style/bold'),
            italic: active.some((p) => p.type === 'style/italics'),
          };
        });
      });
      let frame;
      if (interaction) {
        onMount(() =>
          onCleanup(
            registerFrameGeometry.call(
              interaction,
              frame,
              canonicalContent,
              frameDescriptor,
              slice,
            ),
          ),
        );
      }
      return (
        <div
          ref={frame}
          class="composed-frame"
          style={style}
          data-frame={frameDescriptor.id}
          data-content={canonicalContent.key}
          data-start={slice().start}
        >
          <span class="folio-ink">
            <For each={runs()}>
              {(r) => (
                <span
                  data-reference={r.entity?.id}
                  data-entity={r.entity?.value}
                  data-gloss={r.gloss?.annotationId}
                  title={r.entity?.metadata?.entityName ?? r.gloss?.value}
                  style={{
                    'background-color': r.highlight,
                    'font-weight': r.bold ? 'bold' : undefined,
                    'font-style': r.italic ? 'italic' : undefined,
                  }}
                >
                  {r.text}
                </span>
              )}
            </For>
          </span>
          <Show when={interaction}>
            {(adapter) => renderFrameRangeOverlay.call(adapter(), canonicalContent, slice)}
          </Show>
        </div>
      );
    }
    return nav.view(
      'Mutable Folio',
      <article
        class="folio-sheet"
        style={{
          zoom: interaction?.zoom(),
          width: formatCssPixels(current()?.width ?? 0),
          'min-height': formatCssPixels(current()?.height ?? 0),
        }}
      >
        <For each={groups()}>
          {(g) => (
            <div
              class="folio-band"
              style={{
                'padding-top': formatCssPixels(g.gap),
              }}
            >
              <For each={g.lanes}>
                {(lane, i) => (
                  <div class="folio-lane">
                    <For each={lane}>{(item) => <Frame item={item} side={i()} />}</For>
                  </div>
                )}
              </For>
            </div>
          )}
        </For>
      </article>,
    );
  };
}

// Retain the established module names used by external consumers.
export { createPdfLeafComponent as pdfLeaf, createCompositionLeafComponent as compositionLeaf };
