/** Mount an ordinary Flint occurrence over its resource lease. Each independent view
 * registry shares the desktop rendering environment and owns its text/focus/ink handles.
 *
 * Glossary
 * [Occurrence](../../ontology/glossary.md#term-occurrence) — lifetime of one mounted editor and selection.
 */
import { createViews } from '@metamorphosis/chrysalis-i1/html';
import { installFoundationViews } from '@metamorphosis/chrysalis-i1/foundation/html';
import { installLegacyMediaViews } from '../media/legacy-providers.mjs';
import { installScholarlyBlockViews } from '../media/scholarly.mjs';
import { createInkEmphasis, installEditionInk } from './ink.mjs';
import { entityTypes } from './mentions.mjs';
/** Expose only source-local selection, live semantic reads, navigation and presentation
 * emphasis to instruments. Physical pointer hit testing uses the editing occurrence's port. */
export function mountFlintOccurrence(lease, scroll, context) {
  const ink = createInkEmphasis(),
    surfaces = new Map(),
    presentations = new Map(),
    order = new Map(),
    pointer = Symbol(),
    navigation = Symbol();
  const view = {
    lease,
    scroll,
    ink,
    surfaces,
    presentations,
    order,
    environment: context.environment,
    demo: context.demo,
    resonance: false,
    navigate(block, anchor, property) {
      const s = surfaces.get(block);
      if (!s) return;
      s.element.scrollIntoView({ block: 'center' });
      s.restore(anchor.start ?? anchor.at, anchor.end ?? anchor.at);
      ink.request(navigation, [property]);
    },
  };
  let previousPointer;
  function explore(surface, gap) {
    if (gap === undefined) {
      previousPointer = undefined;
      ink.request(pointer);
      return;
    }
    const hits = lease.semantics.query(surface.editor.target.id, { kind: 'at', at: gap });
    const ids = hits.map((h) => h.header.id);
    const key = [lease.revision, surface.editor.target.id, view.resonance, ...ids].join('/');
    if (key === previousPointer) return;
    previousPointer = key;
    if (view.resonance)
      for (const hit of hits.filter((h) => entityTypes.includes(h.header.type)))
        for (const type of entityTypes)
          for (const h of lease.semantics.headers(type))
            if (h.value === hit.header.value) ids.push(h.id);
    ink.request(pointer, ids);
  }
  const views = createViews(undefined, undefined, { environments: context.environment });
  installFoundationViews(views, context.registry, {
    showOwnerStatus: false,
    clipboard: navigator.clipboard,
    presentation(inspection, id) {
      presentations.set(id, inspection);
    },
    surface(s) {
      surfaces.set(s.editor.target.id, s);
      order.set(s.editor.target.id, order.size);
      const on = (name, fn) => s.element.addEventListener(name, fn, { signal: s.signal });
      on('focus', () => {
        view.activeSurface = s;
      });
      on('pointermove', (e) => {
        if (e.pointerType !== 'touch') explore(s, s.hit(e.clientX, e.clientY));
      });
      // A touchscreen releases pointer capture after each tap. Keep explicit inspection until the next tap or blur.
      on('pointerleave', e => {if(e.pointerType!=='touch')explore(s,undefined);});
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
          surfaces.delete(id);
          presentations.delete(id);
        },
        { once: true },
      );
    },
  });
  installLegacyMediaViews(views);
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
  return Object.assign(view, { close: release });
}
