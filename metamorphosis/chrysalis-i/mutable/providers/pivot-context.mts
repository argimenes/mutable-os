/** Pin Pivot to a single Flint publication. Only the issuing pane can
 * resolve the native binding. The participant borrows its own Graph reader.
 * Glossary. [Occurrence](../../../ontology/glossary.md#term-occurrence) is
 * one mounted presentation. A [Segment](../../../ontology/glossary.md#term-segment)
 * has a live handle. [Text gaps](../../../ontology/glossary.md#term-text-gap)
 * below count Unicode scalars in one Block with an exclusive end. */
import { isNominated } from '../../media/entity-qualification.mjs';
import type { Resource } from '@metamorphosis/chrysalis-i1/application';
import type { ApplicationContext, ApplicationDefinition } from '@metamorphosis/chrysalis-i1/desktop';
import type { PresentationInspection, TextSurface } from '@metamorphosis/chrysalis-i1/html';
import { editionPorts } from '@metamorphosis/chrysalis-i1/edition';
import { entityTypes } from '../../extensions/edition-mentions.mjs';
import { entityReferenceKey } from '../../media/knowledge-reference.mjs';
import { qualifyLiveEntityTarget } from '../document-gateway.mts';
import type { KnowledgeReader, KnowledgeTarget } from '../knowledge-contracts.mts';
import { action, el, report } from '../ui.mjs';
import type { ContextControl } from './context-menu.mts';
import { followPivotRange } from './pivot-placement.mts';
import { createPivotPerspectives } from './pivot-perspectives.mts';
import { requestSource } from './source-navigation.mts';

const pivotKey = 'mutable/pivot@1';
const offerKey = Symbol('Flint Pivot');
interface Access {
  /** Contextual participant, never the Flint grant. */ context: ApplicationContext;
  /** Independent scoped reader. */ reader: KnowledgeReader;
  /** Qualified Cabinet identity for this borrow. */ cabinet: string;
  /** Combined publication and reader lifetime. */ signal: AbortSignal;
  /** End this contextual participant only. */ close(): void;
}
interface Offer {
  /** Local menu action until successful handover. */ signal: AbortSignal;
  /** Perform final synchronous capture checks at the issuing pane. */ accept(access: Access): void;
}

/** Accept one private offer under a current source publication. Menu expiry
 * before acceptance refuses it. Later menu dismissal cannot revoke the slot. */
export function createPivotDefinition(borrow: (context: ApplicationContext, signal: AbortSignal) => KnowledgeReader,
  installation: AbortSignal): ApplicationDefinition {
  return { key: pivotKey, title: 'Pivot', launcher: false, persistent: false, presentation: 'optional',
    requires: [editionPorts.passages.key],
    async start(context, intent) {
      const take = (intent.argument as { [offerKey]?: () => Offer })?.[offerKey];
      if (!intent.sourceId || !take) throw Error('Choose a Mention in Flint.');
      const offer = take();
      const local = new AbortController();
      const lifetime = AbortSignal.any([context.signal, context.sourceSignal, installation, local.signal]);
      const reader = borrow(context, lifetime);
      const signal = reader.lifetime ? AbortSignal.any([reader.lifetime, lifetime]) : lifetime;
      const admission = AbortSignal.any([offer.signal, signal]);
      const cabinet = await reader.referenceCabinet?.(admission);
      admission.throwIfAborted();
      if (!cabinet) throw Error('Cabinet reference authority unavailable.');
      offer.accept({ context, reader, cabinet, signal, close: () => local.abort() });
      signal.addEventListener('abort', () => {
        if (!context.signal.aborted) void context.close().catch(report);
      }, { once: true });
      return {};
    },
  };
}

interface Session {
  /** Exact invoking logical scrollport. */ pane: HTMLElement;
  /** Original owned Block. */ block: string;
  /** Attach only a replacement in this continuing Edition. */ attach(surface: TextSurface, inspection: PresentationInspection): void;
  /** Reproject after local contextual space is released. */ conceal(hidden: boolean): void;
  /** Terminal withdrawal. */ close(): void;
}
interface Origin {
  /** Native authoring owner held inside Flint. */ lease: Resource;
  /** Scrollport belonging to this mount. */ pane: HTMLElement;
  /** Whether legacy references inherit the current Cabinet. */ bound(): boolean;
  /** The active Edition must still be this exact one. */ active(): boolean;
  /** Inspect the private Drawer without dismissing drafts. */ drawerOpen(): boolean;
}

/** Own one deployment per Flint instance. Dormant surface registration does
 * no reads. Only the invoking pane can reconnect a recycled Text mount. */
/* <site id="flint.offer-pivot" contributes="assertion:ContextMenuInvocationIdentity assertion:ContextMenuScopedLifetime"/> */
export function createFlintPivot(context: ApplicationContext) {
  let session: Session | undefined;
  let menu = false;
  // Each hosted ELW holds the space only during its own active presentation.
  const windows = new Set<AbortSignal>();
  const concealed = () => menu || windows.size > 0;
  function hold(lifetime: AbortSignal) {
    if (lifetime.aborted) return;
    windows.add(lifetime);
    session?.conceal(true);
    lifetime.addEventListener('abort', () => {
      windows.delete(lifetime);
      session?.conceal(concealed());
    }, { once: true });
  }
  function close() { session?.close(); }
  function remount(pane: HTMLElement, surface: TextSurface, inspection: PresentationInspection) {
    if (session?.pane === pane && session.block === surface.editor.target.id) session.attach(surface, inspection);
  }
  function controls(origin: Origin, surface: TextSurface, inspection: PresentationInspection, hit: number,
    pointer?: { x: number; y: number }): ContextControl[] {
    const { lease, pane } = origin;
    const block = surface.editor.target.id;
    const revision = lease.revision;
    const choices: ContextControl[] = [];
    for (const { header, segment } of lease.semantics.query(block, { kind: 'at', at: hit })) {
      const range = segment.anchor;
      if (range.kind !== 'range' || hit < range.start || hit >= range.end || !entityTypes.includes(header.type) || !isNominated(header)) continue;
      const property = lease.semantics.authoredId(header.id);
      if (!property) continue;
      const excerpt = surface.editor.readRange(range.start, Math.min(range.end, range.start + 36));
      choices.push({ kind: 'action', id: 'pivot/' + segment.id,
        label: excerpt + ' [' + range.start + ', ' + range.end + ') · ' + property + ' / ' + segment.id,
        async run(signal) {
          if (origin.drawerOpen()) throw Error('Close Annotations to unfold Pivot');
          let offered = true;
          const offer: Offer = { signal,
            accept(access) {
              const now = lease.semantics.segment(segment.id);
              if (!origin.active() || surface.signal.aborted || surface.composing() || origin.drawerOpen() ||
                  lease.revision !== revision || now?.header.id !== header.id || !pane.isConnected ||
                  pane.closest('[hidden],[inert]')) throw Error('Source changed. Reopen the menu.');
              const target = qualifyLiveEntityTarget(header.value, access.cabinet, origin.bound());
              if (!target) throw Error('This mark has no eligible Entity in the current Cabinet.');
              const binding = { target, block, property, hit, pointer, type: header.type, handle: header.id, segment: segment.id };
              const next = deployPivot(origin, binding, access);
              next.attach(surface, inspection);
              next.conceal(concealed());
              close();
              session = next;
              access.signal.addEventListener('abort', () => { if (session === next) session = undefined; }, { once: true });
            },
          };
          await context.launch(pivotKey, { sourceId: context.id, argument: { [offerKey]: () => {
            signal.throwIfAborted();
            if (!offered) throw Error('Pivot offer expired.');
            offered = false;
            return offer;
          } } });
        },
      });
    }
    const label = 'Unfold Pivot';
    if (!choices.length) return [];
    return [choices.length === 1 ? { ...choices[0], label } :
      { id: 'pivot/choose', label, kind: 'children', items: () => choices }];
  }
  return { controls, remount, close, hold, conceal(hidden: boolean) {
    menu = hidden;
    session?.conceal(concealed());
  } };
}

interface Binding {
  /** Gap admitted at invocation, measured in Block scalars. */ hit: number;
  /** Initial viewport CSS point, used only to choose a side of a seam. */ pointer?: { x: number; y: number };
  /** Qualified Entity at capture. */ target: KnowledgeTarget;
  /** Local Text identity. */ block: string;
  /** Authored mark identity, available even before first Save. */ property: string;
  /** Registered reference type. */ type: string;
  /** Exact live Property handle. */ handle: number;
  /** Exact live Segment handle. */ segment: number;
}

/** Follow one live mark. An owner revision checks one Segment, regardless
 * of sibling count. Loss retires before an Undo can recreate that mark. */
function deployPivot(origin: Origin, binding: Binding, access: Access): Session {
  const { pane, lease } = origin;
  const { signal, close, reader, context } = access;
  const { property, block, segment, target } = binding;
  const epoch = lease.epoch;
  let mount: TextSurface | undefined;
  let placement: ReturnType<typeof followPivotRange> | undefined;
  let pinned = false, concealed = false, visible = false;
  const root = el('aside', 'pivot');
  root.hidden = true;
  root.dataset.property = property;
  root.dataset.segment = String(segment);
  root.setAttribute('aria-label', 'Pivot');
  const shell = pane.closest<HTMLElement>('.pane');
  if (!shell) throw Error('Pivot needs a visible Flint Window.');

  function liveRange() {
    if (signal.aborted || lease.closed || lease.epoch !== epoch || !origin.active()) return;
    const hit = lease.semantics.segment(segment);
    if (!hit || hit.header.id !== binding.handle || hit.header.type !== binding.type || hit.segment.block !== block ||
        entityReferenceKey(qualifyLiveEntityTarget(hit.header.value, access.cabinet, origin.bound())) !== entityReferenceKey(target)) return;
    const range = hit.segment.anchor;
    if (range.kind === 'range' && range.start < range.end) return range;
  }
  function current() {
    if (liveRange()) return true;
    close();
    return false;
  }
  const entityKind = 'mutable/knowledge-entity@1';
  const panel = createPivotPerspectives({ reader, target, signal, current,
    inspectEntity: context.discover().some(app => app.handles?.includes(entityKind))
      ? async value => { if (current() && !root.hidden) await context.open({ kind: entityKind, value }); }
      : undefined,
    follow: async offer => { if (current() && !root.hidden) await requestSource(context, offer); } });
  const tools = el('div', 'pivot-tools');
  const pin = action('Pin', () => {
    pinned = !pinned;
    pin.setAttribute('aria-pressed', String(pinned));
    if (!pinned && outside) close();
  });
  pin.setAttribute('aria-pressed', 'false');
  function compact(label: string, glyph: string, run: () => void) {
    const control = action(glyph, run);
    control.setAttribute('aria-label', label);
    control.title = label;
    return control;
  }
  const collapse = compact('Collapse', '−', () => {
    panel.views.forEach(view => view.fold());
    placement?.schedule();
  });
  function restore() {
    if (!current() || !mount || mount.composing()) return;
    const selection = mount.selection();
    if (selection) mount.restore(selection.anchor, selection.head, true);
    else mount.element.focus({ preventScroll: true });
  }
  const dismiss = () => { if (root.contains(document.activeElement)) restore(); close(); };
  tools.append(el('span', 'pivot-clip', 'Start offscreen'), panel.heading, panel.retry,
    pin, collapse, compact('Return to text', '↩', restore), compact('Close', '×', dismiss));

  // The same focusable headings own the same live bodies across a change
  // of fit. CSS changes their positions without reparenting a focused input
  // or recreating an observation, draft or scrollport.
  const startCue = el('span', 'pivot-start');
  const warning = el('small', 'pivot-warning');
  warning.setAttribute('role', 'status');
  root.append(startCue, warning);
  // Five focusable disclosures share four physical boxes. The west bar
  // changes neither edge order nor the fit calculation on a shelf refit.
  for (const view of panel.views) {
    const title = view.toggle.textContent!;
    view.toggle.setAttribute('aria-label', title);
    view.toggle.className = 'pivot-heading pivot-heading-' + title.toLowerCase();
    view.toggle.addEventListener('click', () => placement?.schedule(), { signal });
  }
  const statements = el('div', 'pivot-statements');
  statements.setAttribute('role', 'group');
  statements.setAttribute('aria-label', 'Statements');
  statements.append(panel.claims.toggle, panel.traits.toggle);

  /** Mount each edge once. Placement observes only the outer body’s fold. */
  function mountEdge(direction: string, heading: HTMLElement, body: HTMLElement) {
    const edge = el('section', 'pivot-edge pivot-' + direction);
    if (direction === 'north') edge.append(tools);
    edge.append(heading, body);
    root.append(edge);
    return { edge, body };
  }
  const edges = [
    mountEdge('north', panel.mentions.toggle, panel.mentions.body),
    mountEdge('west', statements, panel.westBody),
    mountEdge('east', panel.relations.toggle, panel.relations.body),
    mountEdge('south', panel.provenance.toggle, panel.provenance.body),
  ];
  root.title = property + ' / ' + segment;
  shell.append(root);
  root.addEventListener('keydown', event => {
    if (event.key !== 'Escape' || event.isComposing) return;
    event.stopPropagation();
    event.preventDefault();
    const focused = panel.views.find(view => view.toggle === event.target || view.body.contains(event.target as Node));
    if (!focused?.escape() && !panel.views.some(view => view.escape())) dismiss();
    else placement?.schedule();
  }, { signal });

  /** Only explicit navigation gestures in native Text imply departure.
   * Control focus, selection restoration and ordinary input never do. */
  let outside = false;
  function departure(event: Event) {
    if (mount?.composing()) return;
    if (!mount) {
      outside = true;
      if (!pinned) close();
      return;
    }
    const range = liveRange();
    if (!range) return close();
    const head = mount.selection()?.head;
    outside = !mount.element.contains(event.target as Node) || head === undefined || head < range.start || head >= range.end;
    if (outside && !pinned) close();
  }
  pane.addEventListener('pointerup', event => {
    if (event.button === 0 && (event.target as Element).closest('.flow')) departure(event);
  }, { signal });
  pane.addEventListener('keyup', event => {
    if (!event.isComposing && /^(Arrow|Home|End|Page)/.test(event.key)) departure(event);
  }, { signal });
  // During refit a pending geometry frame briefly hides the same controls.
  // Chromium drops their focus to the document body. Remember the exact
  // node for one intervening paint only. A longer suspension, replacement,
  // native input or application change must never recover old focus.
  let refitFocus: HTMLElement | undefined;
  function show(shown: boolean) {
    const doc = root.ownerDocument;
    const active = doc.activeElement;
    if (concealed || !mount) refitFocus = undefined;
    else if (!shown && !root.hidden && active instanceof HTMLElement && root.contains(active)) {
      refitFocus = active;
      // Expire after the next frame's read/paint callbacks regardless of
      // scheduling order. Neither callback reads geometry or the Graph.
      requestAnimationFrame(() => requestAnimationFrame(() => {
        if (refitFocus === active) refitFocus = undefined;
      }));
    }
    visible = shown;
    root.hidden = concealed || !visible;
    panel.visibility(!root.hidden);
    if (!root.hidden && refitFocus) {
      const control = refitFocus;
      refitFocus = undefined;
      if (active === doc.body && doc.hasFocus() && root.contains(control) &&
          shell?.dataset.active === 'true' && !mount?.composing() && current())
        control.focus({ preventScroll: true });
    }
  }
  function refresh() {
    const range = liveRange();
    if (!range) return close();
    if (!mount) return;
    const wording = mount.editor.readRange(range.start, Math.min(range.end, range.start + 96));
    const text = 'Here · live · ' + (lease.dirty ? 'unsaved' : 'saved') + ' · ' + block + ' [' +
      range.start + ', ' + range.end + ') · ' + wording + (range.end - range.start > 96 ? '…' : '');
    if (panel.here.textContent !== text) panel.here.textContent = text;
    return range;
  }
  // This position belongs to the invocation, independently of the caret.
  // A skipped interval without a mounted editor destroys splice continuity.
  const tracking: { scalar?: number; pointer?: { x: number; y: number } } =
    { scalar: binding.hit, pointer: binding.pointer };
  const stopRevision = lease.subscribeOwner('revision', () => {
    if (!mount) tracking.scalar = undefined;
    const range = refresh();
    if (range) placement?.update(range);
  });
  const stopDirty = lease.subscribeOwner('dirty', () => { refresh(); });
  signal.addEventListener('abort', () => {
    stopRevision();
    stopDirty();
    root.remove();
  }, { once: true });
  return { pane, block, close,
    conceal(hidden) {
      concealed = hidden;
      if (hidden) show(visible);
      else if (current()) placement?.schedule();
    },
    attach(surface, inspection) {
      if (mount && !mount.signal.aborted) return close();
      mount = surface;
      const range = refresh();
      if (!range) return;
      const lifetime = AbortSignal.any([surface.signal, signal]);
      // Follow the admitted scalar through ordered preimages, including Undo.
      // Insertion exactly there moves the old scalar right. A replacement
      // consuming it cannot establish that the new text is the same referent.
      const unsubscribe = surface.editor.subscribe(delta => {
        for (const change of delta.splices ?? (delta.splice ? [delta.splice] : [])) {
          const gap = tracking.scalar;
          if (gap === undefined) break;
          if (change.at + change.removedScalars <= gap)
            tracking.scalar = gap + change.insertedScalars - change.removedScalars;
          else if (change.at <= gap) tracking.scalar = undefined;
        }
        // Block delivery precedes the owner revision. The latter repins
        // both demands once, with the final range and this rebased gap.
      }, close, close);
      lifetime.addEventListener('abort', unsubscribe, { once: true });
      placement = followPivotRange({ inspection, pane, root, edges, startCue, warning, tracking,
        signal: lifetime, show, retire: close }, range);
      lifetime.addEventListener('abort', () => {
        if (mount !== surface) return;
        placement = mount = undefined;
        show(false);
      }, { once: true });
    },
  };
}
