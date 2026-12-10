/** Mount a shared scholarly edition for any publishing application. Each independent view
 * registry shares the desktop rendering environment and owns its text/focus/ink handles.
 *
 * Glossary
 * [Occurrence](../../ontology/glossary.md#term-occurrence) — lifetime of one mounted editor and selection.
 */
import {
  createViews,
  type PresentationInspection,
  type TextSurface,
  type createRenderingEnvironments,
} from '../html.ts';
import type { InstalledVocabulary, Ref } from '../sdk.ts';
import type { Resource } from '../application/public.mts';
import { editionCapabilities, type EditionSource } from './edition-context.mts';
export * from './edition-ports.mts';
import { navigatorFor } from '@metamorphosis/chrysalis-i1/navigation';
import { installFoundationViews } from '@metamorphosis/chrysalis-i1/foundation/html';
import { installLegacyMediaViews } from '@metamorphosis/chrysalis-i1/media/providers';
import { installScholarlyBlockViews } from '../media/scholarly.mjs';
import { createInkEmphasis, installEditionInk } from './edition-ink.mjs';
import { isInspectableScholarlyHeader, openScholarlyInspection } from './edition-scholarly-inspection.mjs';
import { entityTypes } from './edition-mentions.mjs';
/** Expose only source-local selection, live semantic reads, navigation and presentation
 * emphasis to instruments. Physical pointer hit testing uses the editing occurrence's port. */
export interface ScholarlyReaders {
  /** Optional independent exact-ID lookup for a historical Trait attribution. Called
   * on explicit inspection only. A missing reader leaves authored references usable. */
  readTrait?: (id: string) => Promise<{
    /** Stable original Claim ID. */ id: string;
    /** Catalogue subtype identifying a Trait. */ type: string;
    /** Original label, when present. */ name?: string | null;
  } | undefined>;
}
/** Services supplied by the Application that mounts the edition. Flint passes them
 * through to each occurrence without inspecting or resolving any scholarly type. */
export interface EditionPresentationServices extends ScholarlyReaders {
  /** Frame scheduling environment shared by all presenters in one host. */
  environment: ReturnType<typeof createRenderingEnvironments>;
}
export interface EditionOptions extends EditionPresentationServices {
  /** Installed Document vocabulary. */
  registry: InstalledVocabulary;
  /** Permit session-local entity targets in this unsavable demonstration. */
  demo?: boolean;
  /** Withhold the passage annotation capability from instrument borrowers. */
  readOnly?: boolean;
  /** Name presented by the optional document-summary capability. */
  title?: string;
}
export interface MountedEdition {
  /** Contracts offered by this source to independent applications. */
  capabilities: ReadonlyMap<string, unknown>;
  /** Release the projection, geometry and all derived capabilities. The caller still owns its lease. */
  close(): void;
  /** Last focused text Block for owner-authorised commands. */
  activeTarget(): Ref | undefined;
}
/** Mount the edition into an application's own scrolling surface and issue its
 * public cooperation contracts. Failed mount and close retire owned scopes. */
export function mountEditionOccurrence(
  lease: Resource,
  scroll: HTMLElement,
  context: EditionOptions,
): MountedEdition {
  const lifetime = new AbortController();
  /* <site id="edition.ink-lifetime" contributes="assertion:InkRegistrationContinuity"/> */
  const ink = createInkEmphasis(lifetime.signal),
    surfaces = new Map<string, TextSurface>(),
    presentations = new Map<string, PresentationInspection>(),
    order = new Map<string, number>(),
    pointer = Symbol();
  let selected: TextSurface | undefined;
  const view: EditionSource = {
    lease,
    scroll,
    surfaces,
    order,
    presentations,
    signal: lifetime.signal,
    selected: () => selected ?? surfaces.values().next().value,
    environment: context.environment,
    title: context.title ?? lease.key,
    demonstration: !!context.demo,
    authoring: !context.readOnly,
    resonance: false,
    emphasise(owner, properties) {
      ink.request(owner, properties ? [...properties] : []);
    },
  };
  let previousPointer: string | undefined;
  function explore(surface: TextSurface, gap: number | undefined) {
    if (gap === undefined) {
      previousPointer = undefined;
      surface.element.removeAttribute('title');
      ink.request(pointer);
      return;
    }
    const hits = lease.semantics.query(surface.editor.target.id, { kind: 'at', at: gap });
    const ids = hits.map((h) => h.header.id);
    const key = [lease.revision, surface.editor.target.id, view.resonance, ...ids].join('/');
    if (key === previousPointer) return;
    previousPointer = key;
    if (hits.some(hit => isInspectableScholarlyHeader(hit.header)))
      surface.element.title = 'Inspect scholarly annotation (Alt+click or Alt+Enter)';
    else surface.element.removeAttribute('title');
    if (view.resonance)
      for (const hit of hits.filter((h) => entityTypes.includes(h.header.type)))
        for (const type of entityTypes)
          for (const h of lease.semantics.headers(type))
            if (h.value === hit.header.value) ids.push(h.id);
    ink.request(pointer, ids);
  }
  const views = createViews(
    (graph, root) => navigatorFor(context.registry, graph, root),
    undefined,
    { environments: context.environment },
  );
  installFoundationViews(views, context.registry, {
    showOwnerStatus: false,
    navigationScrollport: scroll,
    clipboard: navigator.clipboard,
    presentation(inspection, id) {
      presentations.set(id, inspection);
    },
    surface(s) {
      surfaces.set(s.editor.target.id, s);
      order.set(s.editor.target.id, order.size);
      function on<K extends keyof HTMLElementEventMap>(
        name: K,
        fn: (event: HTMLElementEventMap[K]) => void,
      ) {
        s.element.addEventListener(name, fn, { signal: s.signal });
      }
      on('focus', () => {
        selected = s;
      });
      /** Inspect only the headers at this occurrence's scalar gap. Ordinary character
       * keys bypass the query, the catalogue and all dialog construction. */
      function inspectAt(gap: number | undefined) {
        if (gap === undefined) return false;
        const hits = lease.semantics.query(s.editor.target.id, { kind: 'at', at: gap });
        return openScholarlyInspection(scroll, hits, s.signal, context.readTrait);
      }
      s.element.setAttribute('aria-keyshortcuts', 'Alt+Enter');
      s.element.addEventListener('keydown', e => {
        if (e.altKey && e.key === 'Enter' && !e.isComposing && inspectAt(s.selection()?.head)) {
          e.preventDefault();
          e.stopImmediatePropagation();
        }
      }, {capture: true, signal: s.signal});
      on('click', e => {
        if (e.altKey) inspectAt(s.hit(e.clientX, e.clientY));
      });
      on('pointermove', (e) => {
        if (e.pointerType !== 'touch') explore(s, s.hit(e.clientX, e.clientY));
      });
      // A touchscreen releases pointer capture after each tap. Keep explicit inspection until the next tap or blur.
      on('pointerleave', (e) => {
        if (e.pointerType !== 'touch') explore(s, undefined);
      });
      on('pointerup', (e) => {
        if (e.pointerType === 'touch')
          explore(s, s.hit(e.clientX, e.clientY) ?? s.selection()?.head);
      });
      on('keyup', (e) => {
        if (
          ['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown', 'Home', 'End', 'F6'].includes(e.key)
        )
          explore(s, s.selection()?.head);
      });
      on('blur', () => explore(s, undefined));
      const id = s.editor.target.id;
      s.signal.addEventListener(
        'abort',
        () => {
          if (selected === s) selected = undefined;
          surfaces.delete(id);
          presentations.delete(id);
        },
        { once: true },
      );
    },
  });
  installLegacyMediaViews(views, ink);
  installScholarlyBlockViews(views, context.registry);
  installEditionInk(views, ink);
  const release = views.mount(lease, lease.root, scroll);
  // The foundation mounts children in reconciliation order. Instruments read the
  // edition in DOM order. Sorting node positions once at mount performs no layout.
  const ordered = [...surfaces].sort(([, a], [, b]) =>
    a.element === b.element
      ? 0
      : a.element.compareDocumentPosition(b.element) & Node.DOCUMENT_POSITION_FOLLOWING
        ? -1
        : 1,
  );
  surfaces.clear();
  order.clear();
  for (const [id, s] of ordered) {
    surfaces.set(id, s);
    order.set(id, order.size);
  }
  const stop = lease.onClose(closeOccurrence);
  function closeOccurrence() {
    if (lifetime.signal.aborted) return;
    lifetime.abort();
    stop();
    release();
  }
  return {
    capabilities: editionCapabilities(view),
    activeTarget: () => selected?.editor.target,
    close: closeOccurrence,
  };
}
