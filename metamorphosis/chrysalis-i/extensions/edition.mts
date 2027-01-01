/** Mount a shared scholarly edition for any publishing application. Each independent view
 * registry shares the desktop rendering environment and owns its text/focus/ink handles.
 *
 * Glossary
 * [Occurrence](../../ontology/glossary.md#term-occurrence) — lifetime of one mounted editor and selection.
 */
import {subjectRule} from '../core/local-references.ts';
import {gloss} from './gloss.mts';
import { isNominated } from '../media/entity-qualification.mjs';
import {
  createViews,
  type PresentationInspection,
  type TextViewOptions,
  type TextSurface,
  type createRenderingEnvironments,
} from '../html.ts';
import type { InstalledVocabulary, Ref } from '../sdk.ts';
import type { Resource } from '../application/public.mts';
import { editionCapabilities, passageSource, type EditionSource } from './edition-context.mts';
import type { PassageCapture } from './edition-ports.mts';
export * from './edition-ports.mts';
export { commitCapturedRelationship } from './edition-relationship-authoring.mts';
export { approveCapturedProperty } from './edition-proposal-authoring.mts';
import {
  createTypographyThemes,
  mountReadingTypography,
  type TypographyDefaults,
} from './reading-typography.mts';
import { registerVenetianTypography, venetian } from './typography/venetian.mts';
import { registerContemporaryTypography, contemporary } from './typography/contemporary.mts';
export {
  createTypographyThemes,
  registerVenetianTypography,
  registerContemporaryTypography,
  venetian,
  contemporary,
};
export const editionThemes = createTypographyThemes();
registerVenetianTypography(editionThemes);
registerContemporaryTypography(editionThemes);
import { navigatorFor } from '@metamorphosis/chrysalis-i1/navigation';
import { installFoundationViews } from '@metamorphosis/chrysalis-i1/foundation/html';
import { installLegacyMediaViews } from '@metamorphosis/chrysalis-i1/media/providers';
import { installScholarlyBlockViews } from '../media/scholarly.mjs';
import { createInkEmphasis, installEditionInk } from './edition-ink.mjs';
import {
  isInspectableScholarlyHeader,
  openScholarlyInspection,
} from './edition-scholarly-inspection.mjs';
import { createOccurrenceInputModes } from './occurrence-input.mts';
import { entityReferenceKey } from '../media/knowledge-reference.mjs';
import { createMentionProjection, entityTypes } from './edition-mentions.mjs';
import { installFolioViews } from './folio-profile.mjs';
import { createConcertina } from './edition-concertina.mjs';
import { installContainerView } from './container-html.ts';
import { installInkRepertoireViews } from './ink-repertoire-html.mts';
import { createPageTabs } from './edition-page-tabs.mjs';
import { inkBlocks } from './ink-repertoire.mts';
import { installInkRichViews } from './ink-rich-views.mts';
import { blockBindingType, isBlockBindingAddress, type BlockBindingAddress } from './block-binding.mts';
import { createEditionStandoffSource } from './edition-standoff.mts';
import { createResidentEchoEditor } from './edition-echo.mts';
import type { BlockViewport } from '../html/block-viewport.ts';
import type { ResidentEcho } from '@metamorphosis/chrysalis-i1/application';
import type { StandoffEditionSource } from '../mutable/standoff-contracts.mts';
export { insertBlockBinding, unlinkBlockBinding, blockBindingType, isBlockBindingAddress,
  type BlockBindingAddress, type BlockBindingPanelPort } from './block-binding.mts';
export { blockCopyReaderForLease, captureBlockCopy, commitBlockCopy, readCopySourceBlocks } from './block-copy.mts';
/** Readers a publisher can lend to its edition for explicit inspection. The publisher
 * owns catalogue access. Each mounted occurrence owns delivery of its reading results. */
export interface ScholarlyReaders {
  /** Optional edition-owned interpretation of a date under its durable scholarly binding. */
  readDate?: typeof import('../media/tei-date.mjs').readTeiDate;
  /** Canonical reader for one explicit historical inspection. The dialog owns
   * the result lifetime and stops delivery when it closes. */
  readKnowledge?: (source: 'codex/claim-reference' | 'codex/trait-reference' | undefined,
    target: string | import('../mutable/knowledge-contracts.mts').KnowledgeTarget,
    lifetime: AbortSignal) => Promise<import('../mutable/knowledge-contracts.mts').KnowledgeInspection>;
  /** Resolve one explicit directional citation within the borrowed Cabinet lifetime. */
  readRelationship?: (target: unknown, lifetime: AbortSignal) =>
    Promise<import('../mutable/knowledge-contracts.mts').KnowledgeInspection>;
  /** Independent historical label catalogue for publishers without a canonical
   * reader. A catalogue label supplies no joined record or attribution. */
  readTrait?: (id: string) => Promise<
    | {
        /** Stable original Claim ID. */ id: string;
        /** Catalogue subtype identifying a Trait. */ type: string;
        /** Original label, when present. */ name?: string | null;
      }
    | undefined
  >;
}
/** Services supplied by the Application that mounts the edition. Flint passes them
 * through to each occurrence without inspecting or resolving any scholarly type. */
export interface EditionPresentationServices extends ScholarlyReaders {
  /** Explicit native review effects this publisher allows under a fresh approval. */
  approvedCaptureEffects?: readonly import('./edition-ports.mts').CapturedPropertyEffect[];
  /** Context supplies optional scope defaults and a replaceable personal preference reader. */
  typography?: TypographyDefaults;
  /** An independent publisher may supply its own registered typography themes. */
  themes?: ReturnType<typeof createTypographyThemes>;
  /** Frame scheduling environment shared by all presenters in one host. */
  environment: ReturnType<typeof createRenderingEnvironments>;
}
export interface EditionOptions extends EditionPresentationServices {
  /** Optional publisher-supplied Drawer. Registration adds no closed-drawer observations. */
  /** Bind optional publisher gestures as each eligible native Text occurrence mounts. */
  bindTextSurface?: (surface: TextSurface, inspection?: PresentationInspection) => void;
  /** Optional publisher controls for readers retaining the original inline view. */
  bindRetained?: (port: import('../html.ts').ViewPort) => void;
  /** Flint supplies secondary access to retained Text outside the reading sequence. */
  retainedPeeks?: boolean;
  annotationDrawer?: (source: DrawerEditionSource) => { toggle(): boolean; close(): void };
  /** Optional subtree root for a separately mounted source occurrence. */
  root?: Ref;
  /** Bind this single ordinary Text occurrence to its scoped native Echo. */
  echo?: ResidentEcho;
  /** Use whole-Block viewport demand in this native Document occurrence. */
  virtualizeDocument?: boolean;
  /** Retain the last native input position while this pane is inactive. */
  retainPanePosition?: boolean;
  /** Borrow one live source presentation under the publisher life and Cabinet scope. */
  blockBinding?: {
    observe(binding: Ref, address: BlockBindingAddress, mount: (source: BoundEditionPresentation) => () => void,
      unavailable: (diagnostic?: string) => void): () => void;
    unlink(binding: Ref): unknown;
    /** Copy the selected live source into this receiving placement. */
    detach(binding: Ref, source: Resource, root: Ref): unknown;
  };
  /** Installed Document vocabulary. */
  registry: InstalledVocabulary;
  /** Permit session-local entity targets in this unsavable demonstration. */
  demo?: boolean;
  /** Withhold the passage annotation capability from instrument borrowers. */
  readOnly?: boolean;
  /** Read live native text through a scoped lease without activating the editing gateway. */
  nativeReadOnly?: boolean;
  /** Name presented by the optional document-summary capability. */
  title?: string;
  /** Saved Cabinet binding supplied by the publishing Application. */
  savedReferenceSource?: () => { key: string; activation: string; token: string } | undefined;
}
/** One eligible bound presentation, owned by its receiving occurrence. */
export interface BoundEditionPresentation {
  /** Source read capabilities and independent detach capture. */ lease: Resource;
  /** Qualified source Text or legacy composed root. */ target: Ref;
  /** Scoped connection for ordinary resident Text. */ echo?: ResidentEcho;
  /** Read-only source mode at mount. */ readOnly: boolean;
  /** Source's acknowledged saved location when its publisher has one. */ savedSource?: EditionOptions['savedReferenceSource'];
}
export interface MountedEdition {
  /** Workspace scroll in ordinary CSS pixels, excluding temporary Page offsets. */
  ordinaryScroll?(): number;
  /** Mount one retained Text with this Edition's native read-only view. Release on peek withdrawal. */
  mountRetained?(fragment: Ref, body: HTMLElement): () => void;
  /** Borrow a mounted local surface for a preview without hoisting or moving focus. */
  surfaceFor(block: string): TextSurface | undefined;
  /** Switch or retire the optional Drawer owned by this mount. */
  annotationDrawer?: ReturnType<NonNullable<EditionOptions['annotationDrawer']>>;
  /** Contracts offered by this source to independent applications. */
  capabilities: ReadonlyMap<string, unknown>;
  /** Direct Standoff reader for this mounted source, lent only by an owning Edition. */
  standoff: StandoffEditionSource;
  /** Release the projection, geometry and all derived capabilities. The caller still owns its lease. */
  close(): void;
  /** Change the reading policy of this mount only. Undefined selects its contextual fallback. */
  setTypography(theme?: string, scale?: number): void;
  /** Change personal magnification while preserving this occurrence’s selected theme. */
  setReadingScale(scale: number): void;
  /** Ask whether the focused editable passage can inspect its current scholarly selection. */
  canInspect(fromInspectionControl?: boolean): boolean;
  /** Read scholarly information at the current selection through the Application command. */
  inspectSelection(): boolean;
  /** Last focused text Block for owner-authorised commands. */
  activeTarget(): Ref | undefined;
  /** Restore the last eligible pane-local position without moving its scrollport. */
  restorePanePosition(): boolean;
  /** Capture the current native scalar selection for a publisher-owned command. */
  captureSelection(signal: AbortSignal): PassageCapture;
  /** Focus one exact mounted source Block at its first scalar gap. */
  focusBlock(target: Ref): boolean;
}
/** Exact owner and presentation capabilities that a publisher lends to its Drawer. */
export interface DrawerEditionSource {
  /** Last focused editable surface in this Edition. */
  selected(): TextSurface | undefined;
  /** Resolve another exact live Text target for an explicit Show in text action. */
  surfaceFor(block: string): TextSurface | undefined;
  /** Report a logical Text destination without activating its occurrence. */
  canRevealBlock?(block: string): boolean;
  /** Hoist an exact destination for the explicit Show in text action. */
  revealBlock?(block: string): TextSurface | undefined;
  /** Geometry belonging to the supplied exact mounted surface. */
  inspection(surface: TextSurface): PresentationInspection | undefined;
  /** Native writer and reader of the active Document. */
  lease: Resource;
  /** Edition retirement revokes the captured occurrence. */
  signal: AbortSignal;
  /** Reading viewport for placement and input scope. */
  scroll: HTMLElement;
  /** Registered human-readable annotation type. */
  annotationLabel(type: string): string;
  /** Passive rendering declaration. A detached label can use only declared visual inputs. */
  visual: ReturnType<typeof createViews>['standoffVisual'];
  /** Existing narrow input borrower for eligible Text focus. */
  borrowInput: EditionSource['borrowInput'];
}
/** Visit live owned Blocks in authored order, starting at the requested subtree.
 * Consumers can pause between visits. They own revision checks across any yield.
 * Reference edges and dependent Editions never lend additional participants. */
/* <site id="edition.walk-owned-blocks" contributes="concept:DocumentIdentity"/> */
export function* walkOwnedEditionBlocks(lease: Resource, registry: InstalledVocabulary, root: Ref) {
  const pending = [root];
  while (pending.length) {
    const ref = pending.pop()!;
    if (ref.owner !== lease.owner) throw Error('Owned Block outside this Document');
    const key = lease.type(ref);
    const type = registry.block(key);
    const roles = type.roles.filter(role => role.kind === 'owned' && role.end === 'subject' && !subjectRule(role));
    yield { ref, key, text: type.capabilities.includes('standoff.text'), parent: roles.length > 0 };
    for (const role of roles.reverse())
      for (const child of [...lease.targets(ref, role.name)].reverse()) pending.push(child);
  }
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
  // A Block can be placed more than once. Instrument lookup by Block ID cannot
  // enumerate every mounted geometry owner when this edition changes typography.
  const typographicOccurrences = new Set<PresentationInspection>();
  const geometryBySurface = new WeakMap<HTMLElement, PresentationInspection>();
  let viewport: BlockViewport | undefined;
  /** Find the native Document role child that owns this descendant's view. */
  function findViewportChild(target: Ref): Ref | undefined {
    let child = target;
    for (let placement = lease.parent(child); placement; placement = lease.parent(child)) {
      if (placement.parent.id === lease.root.id) return child;
      child = placement.parent;
    }
  }
  /** Raise the owning root child for an explicitly requested logical target.
   * Nested topology stays with the native lease and its registered views. */
  function revealTextBlock(id: string) {
    view.concertina?.reveal(id);
    const existing = surfaces.get(id);
    if (existing || (!viewport && !pageTabs)) return existing;
    const path: Ref[] = [];
    for (let ref: Ref | undefined = { owner: lease.owner, id }; ref && ref.id !== lease.root.id;
         ref = lease.parent(ref)?.parent) path.unshift(ref);
    for (const ref of path) {
      if (pageTabs && pageTabs.enter(ref) !== 'applied') return;
      if (ref === path[0]) viewport?.reveal(ref);
    }
    return surfaces.get(id);
  }
  /** Enumerate the authored Text and container references only for explicit
   * whole-edition instruments. Ordinary demand frames never call this. */
  function readLogicalTextTree() {
    if (!viewport) return;
    const text: Ref[] = [], parents: Ref[] = [];
    for (const block of walkOwnedEditionBlocks(lease, context.registry, lease.root)) {
      if (block.text) text.push(block.ref);
      if (block.parent) parents.push(block.ref);
    }
    return { text, parents };
  }
  // The navigation map chooses one surface per Block. Membership demand must
  // see each mounted peer so one occurrence's retirement cannot remove the
  // last observation while a different occurrence of the Block still edits.
  const surfacePeers = new Map<string, Set<TextSurface>>();
  let resonance = false;
  // Preference observers are independent from membership and excerpt demand.
  const resonanceObservers = new Set<(enabled: boolean) => void>();
  let selected: TextSurface | undefined;
  /** Borrowed readers indexed by source Document while their placements mount. */
  const boundStandoff = new Map<string, Map<StandoffEditionSource, string>>();
  /** Reader owning the last text focus if it was inside a borrowed placement. */
  let focusedBoundStandoff: StandoffEditionSource | undefined;
  /** Live dependent Edition that can restore its own pane-local input. */
  let focusedBinding: MountedEdition | undefined;
  const view: EditionSource = {
    lease,
    scroll,
    surfaces,
    readLogicalTextTree,
    revealTextBlock,
    readTextEditor(block) {
      const current = surfaces.get(block);
      if (current || (!viewport && !pageTabs)) return current?.editor;
      const ref = { owner: lease.owner, id: block };
      try {
        if (context.registry.block(lease.type(ref)).capabilities.includes('standoff.text')) return lease.editor(ref);
      } catch {
        // A retired or non-Text reference has no logical Text projection.
      }
    },
    order,
    presentations,
    *mentionSurfaces() {
      for (const peers of surfacePeers.values()) yield* peers;
    },
    signal: lifetime.signal,
    selected: () => selected ?? surfaces.values().next().value,
    focusedBoundStandoff: () => focusedBoundStandoff,
    // Address-only navigation may choose among occurrences of one editor.
    // With competing source epochs, even a matching mark ID is ambiguous.
    boundStandoffFor(owner) {
      const readers = boundStandoff.get(owner);
      if (!readers || new Set(readers.values()).size !== 1) return [];
      return readers.keys();
    },
    borrowInput: createOccurrenceInputModes(scroll, () => selected),
    environment: context.environment,
    title: context.title ?? lease.key,
    savedReferenceSource: context.savedReferenceSource,
    demonstration: !!context.demo,
    authoring: !context.readOnly,
    approvedCaptureEffects: context.approvedCaptureEffects,
    get resonance() { return resonance; },
    set resonance(enabled) {
      if (resonance === enabled) return;
      resonance = enabled;
      mentions.setResonance(enabled);
      previousPointer = undefined;
      if (!enabled) ink.request(pointer);
      for (const observe of [...resonanceObservers]) observe(enabled);
    },
    observeResonance(changed, scope) {
      scope.throwIfAborted();
      const observe = (value: boolean) => { if (!scope.aborted) changed(value); };
      const release = () => resonanceObservers.delete(observe);
      resonanceObservers.add(observe);
      scope.addEventListener('abort', release, { once: true });
      try { observe(resonance); }
      catch (error) { release(); scope.removeEventListener('abort', release); throw error; }
    },
    emphasise(owner, properties) {
      ink.request(owner, properties ? [...properties] : []);
    },
  };
  /* <site id="edition.own-resonance-demand" contributes="assertion:MentionProjectionConsumerIndependence"/> */
  const mentions = createMentionProjection(view);
  view.mentions = mentions;
  // Use the exact native traversal roles, including the independent
  // resident Gloss sequence after principal content, even before ELW opens.
  const rootType = lease.type(lease.root);
  const pageTabs: ReturnType<typeof createPageTabs> | undefined = context.root || context.echo ? undefined :
    createPageTabs(lease, scroll, lifetime.signal, (key: string) => {
      const roles = context.registry.block(key).roles
        .filter(role => role.kind === 'owned' && role.end === 'subject' && !subjectRule(role))
        .map(role => role.name);
      if (key === rootType && context.registry.blockProperty(gloss.type) && !roles.includes(gloss.role))
        roles.push(gloss.role);
      return roles;
    }, {
      omitted: (id: string) => concertina.omitted(id),
      manual: (id: string) => concertina.manualPage(id),
    });
  const concertina: ReturnType<typeof createConcertina> = createConcertina(view, {
    viewport: () => viewport, geometryBySurface, surfacePeers, pageTabs,
    // A local Gloss is another native root of this exact lease. A later
    // selection in Flint must never redirect its input or its lifetime.
    mountGloss: (host: HTMLElement, root: Ref) => views.mount(lease, root, host),
    documentRoot: !context.root && !context.echo,
    hasGloss: !!context.registry.blockProperty(gloss.type),
    walk: (root: Ref) => walkOwnedEditionBlocks(lease, context.registry, root),
  });
  view.concertina = concertina;
  view.onPlacementDelta = concertina.placement;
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
    const inventory = mentions.groups;
    const cabinet = mentions.cabinet;
    const key = [lease.revision, surface.editor.target.id, view.resonance, cabinet, ...ids].join('/');
    if (key === previousPointer) return;
    previousPointer = key;
    if (hits.some((hit) => isInspectableScholarlyHeader(hit.header)))
      surface.element.title = 'Inspect scholarly annotation (Alt+click or Alt+Enter)';
    else surface.element.removeAttribute('title');
    if (view.resonance) {
      const targets = new Set(hits.filter(hit => entityTypes.includes(hit.header.type) && isNominated(hit.header))
        .map(hit => entityReferenceKey(hit.header.value, cabinet)));
      targets.delete(undefined);
      for (const target of targets)
        if (target !== undefined)
          for (const id of inventory?.get(target)?.keys() ?? []) ids.push(id);
    }
    ink.request(pointer, ids);
  }
  /** Query only the addressed scalar gap. The semantic command and pointer gesture
   * share this operation, and the surface lifetime owns late lookup results. */
  function inspectAt(surface: TextSurface, gap: number | undefined) {
    if (gap === undefined || surface.signal.aborted || surface.composing()) return false;
    const hits = lease.semantics.query(surface.editor.target.id, { kind: 'at', at: gap });
    return openScholarlyInspection(
      scroll,
      hits,
      surface.signal,
      context.readTrait,
      context.readDate,
      context.readKnowledge,
      context.readRelationship,
    );
  }
  function canInspect(fromInspectionControl = false) {
    if (
      !selected ||
      selected.signal.aborted ||
      selected.composing() ||
      (!fromInspectionControl && scroll.ownerDocument.activeElement !== selected.element)
    )
      return false;
    const gap = selected.selection()?.head;
    return (
      gap !== undefined &&
      lease.semantics
        .query(selected.editor.target.id, { kind: 'at', at: gap })
        .some((hit) => isInspectableScholarlyHeader(hit.header))
    );
  }
  const views: ReturnType<typeof createViews> = createViews(
    (graph, root) => navigatorFor(context.registry, graph, root),
    concertina.mountedBlock,
    {
      environments: context.environment,
      contentPresentation: pageTabs?.bind,
      documentViewport: context.virtualizeDocument ? mounted => { viewport = mounted; } : undefined,
    },
  );
  // Existing measured fragments paint the source without occupying a Cell.
  if (context.registry.blockProperty(gloss.type)) views.registerStandoffRenderer(gloss.use, {
    render(slice, drawing) {
      for (const box of slice.fragments)
        drawing.path(box.key, 'M ' + box.x + ' ' + box.laneY + ' h ' + box.width, '#927125');
    },
  });
  const textOptions: TextViewOptions = {
    showOwnerStatus: false,
    readOnly: context.nativeReadOnly,
    restrictedCommands: !!context.echo,
    permitsMountedEditing: context.echo && (() => {
      const echo = context.echo!;
      return !echo.signal.aborted && echo.permission === 'read-write';
    }),
    rememberSelectionOnBlur: !context.readOnly || context.retainPanePosition,
    retainSelectionThroughEdits: context.retainPanePosition,
    navigationScrollport: scroll,
    clipboard: navigator.clipboard,
    presentation(inspection, id) {
      presentations.set(id, inspection);
      geometryBySurface.set(inspection.surface, inspection);
      typographicOccurrences.add(inspection);
      inspection.frame.own(() => {
        typographicOccurrences.delete(inspection);
      });
    },
    surface(s, inspection) {
      const id = s.editor.target.id;
      const peers = surfacePeers.get(id) ?? new Set<TextSurface>();
      peers.add(s);
      surfacePeers.set(id, peers);
      surfaces.set(id, s);
      order.set(id, order.size);
      mentions.observeSurface(s);
      function on<K extends keyof HTMLElementEventMap>(
        name: K,
        fn: (event: HTMLElementEventMap[K]) => void,
      ) {
        s.element.addEventListener(name, fn, { signal: s.signal });
      }
      on('focus', () => {
        selected = s;
        focusedBoundStandoff = undefined;
        focusedBinding = undefined;
        if (context.retainPanePosition && viewport)
          viewport.keepReadingPosition(findViewportChild(s.editor.target));
      });
      s.element.setAttribute('aria-keyshortcuts', 'Alt+Enter');
      if (!context.readOnly && !context.nativeReadOnly) context.bindTextSurface?.(s, inspection);
      on('click', (e) => {
        if (e.altKey && !e.defaultPrevented && !s.composing())
          inspectAt(s, s.hit(e.clientX, e.clientY));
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
      s.signal.addEventListener(
        'abort',
        () => {
          if (selected === s) {
            selected = undefined;
            if (context.retainPanePosition && !focusedBinding) viewport?.keepReadingPosition();
          }
          peers.delete(s);
          if (surfaces.get(id) === s) {
            const peer = peers.values().next().value;
            if (peer) surfaces.set(id, peer);
            else surfaces.delete(id);
          }
          if (!peers.size) {
            surfacePeers.delete(id);
            presentations.delete(id);
          }
        },
        { once: true },
      );
    },
  };
  installFoundationViews(views, context.registry, textOptions);
  installContainerView(views, concertina.reveal);
  // A panel may lend an explicit container root. The ordinary view mount
  // follows its live content sequence, including replay and reordering.
  if (context.registry.blockProperty(gloss.type))
    installGlossView(views);
  installFolioViews(views);
  views.register(blockBindingType, port => {
    const address = port.settings();
    const status = port.host.ownerDocument.createElement('p');
    status.setAttribute('role', 'status');
    status.textContent = 'Bound Block';
    const body = port.host.ownerDocument.createElement('div');
    body.className = 'block-binding-body';
    port.host.append(status, body);
    function unavailable(diagnostic?: string) {
      body.replaceChildren();
      status.textContent = 'Bound Block unavailable. ' +
        (diagnostic ?? 'Open its source Document in this Window.');
    }
    if (!context.blockBinding || !isBlockBindingAddress(address)) {
      unavailable();
      return;
    }
    const unlink = port.host.ownerDocument.createElement('button');
    unlink.type = 'button';
    unlink.textContent = 'Unlink Block';
    unlink.onclick = () => {
      try { context.blockBinding?.unlink(port.ref); }
      catch (error) { status.textContent = error instanceof Error ? error.message : String(error); }
    };
    const detach = port.host.ownerDocument.createElement('button');
    detach.type = 'button';
    detach.textContent = 'Detach Block';
    detach.disabled = true;
    port.host.append(unlink, detach);
    port.onClose(context.blockBinding.observe(port.ref, address, ({ lease: source, target: root, readOnly, echo, savedSource }) => {
      body.classList.toggle('resident-text-echo', !!echo);
      const borrowing = mountEditionOccurrence(source, body, {
        ...context, root, echo, blockBinding: undefined, bindRetained: undefined, retainedPeeks: undefined,
        bindTextSurface: undefined, savedReferenceSource: savedSource,
        virtualizeDocument: false,
        readOnly: readOnly || !!echo, nativeReadOnly: readOnly,
      });
      const peers = boundStandoff.get(source.owner) ?? new Map();
      boundStandoff.set(source.owner, peers);
      peers.set(borrowing.standoff, source.epoch);
      const selectBorrowedStandoff = () => {
        focusedBoundStandoff = borrowing.standoff;
        if (context.retainPanePosition) {
          selected = undefined;
          focusedBinding = borrowing;
          if (viewport) viewport.keepReadingPosition(findViewportChild(port.ref));
        }
      };
      body.addEventListener('focusin', selectBorrowedStandoff);
      detach.disabled = false;
      detach.onclick = () => {
        try { context.blockBinding?.detach(port.ref, source, root); }
        catch (error) { status.textContent = error instanceof Error ? error.message : String(error); }
      };
      status.textContent = echo ? (readOnly ? 'Text Echo · read only' : 'Text Echo')
        : (readOnly ? 'Bound Block · read only' : 'Bound Block');
      return () => {
        body.removeEventListener('focusin', selectBorrowedStandoff);
        if (focusedBoundStandoff === borrowing.standoff) focusedBoundStandoff = undefined;
        if (focusedBinding === borrowing) {
          focusedBinding = undefined;
          viewport?.keepReadingPosition();
        }
        peers.delete(borrowing.standoff);
        if (!peers.size) boundStandoff.delete(source.owner);
        detach.disabled = true;
        detach.onclick = null;
        body.classList.remove('resident-text-echo');
        borrowing.close();
      };
    }, unavailable));
  });
  installLegacyMediaViews(views, ink);
  installScholarlyBlockViews(views, context.registry);
  installInkRepertoireViews(views, context.registry, concertina.reveal, concertina.registerSwitch, concertina.manualPage);
  const peeks = context.retainedPeeks && !context.readOnly && !context.nativeReadOnly && !context.echo;
  installInkRichViews(views, context.registry, lease, textOptions,
    peeks || context.readOnly || context.nativeReadOnly ? undefined : context.bindRetained, peeks, concertina.registerSwitch);
  installEditionInk(views, ink);
  const typography = mountReadingTypography(
    scroll,
    context.environment,
    context.themes ?? editionThemes,
    context.typography ?? {},
    () => {
      concertina.layout();
      for (const inspection of typographicOccurrences) inspection.invalidateLayout();
    },
  );
  let release: () => void;
  try {
    const echo = context.echo;
    const root = context.root ?? lease.root;
    // Only the view mount receives this shadowed editor. Other Edition reads
    // use the source's existing leases, coordinate and semantic indices.
    const presentationLease = echo ? Object.create(lease, {
      editor: { value: (target: Ref) => createResidentEchoEditor(lease.editor(target), echo) },
    }) as Resource : lease;
    release = views.mount(presentationLease, root, scroll);
  } catch (error) {
    lifetime.abort();
    typography.close();
    throw error;
  }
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
    typography.close();
  }
  return {
    mountRetained: peeks ? (fragment, body) => {
      lifetime.signal.throwIfAborted();
      if (fragment.owner !== lease.owner || lease.type(fragment) !== inkBlocks.retainedText)
        throw Error('Expected a retained passage in this Document.');
      return views.mount(lease, fragment, body);
    } : undefined,
    surfaceFor: block => surfaces.get(block),
    ordinaryScroll: concertina.ordinaryScroll,
    capabilities: editionCapabilities(view),
    annotationDrawer: !context.readOnly && !context.nativeReadOnly ? context.annotationDrawer?.({
      selected: () => selected,
      surfaceFor: block => surfaces.get(block),
      canRevealBlock: block => !!view.readTextEditor?.(block),
      revealBlock: revealTextBlock,
      inspection: surface => geometryBySurface.get(surface.element),
      lease,
      signal: lifetime.signal,
      scroll,
      borrowInput: view.borrowInput,
      annotationLabel: type => context.registry.annotation(type).label,
      visual: views.standoffVisual,
    }) : undefined,
    standoff: createEditionStandoffSource(view),
    setTypography: typography.select,
    setReadingScale: typography.setScale,
    canInspect,
    inspectSelection: () => !!selected && inspectAt(selected, selected.selection()?.head),
    captureSelection: signal => passageSource(view).capture(signal),
    activeTarget: () => selected?.editor.target,
    /* <site id="edition.restore-pane-position" contributes="assertion:SplitViewSharedAuthorship"/> */
    restorePanePosition() {
      if (lifetime.signal.aborted) return false;
      if (focusedBinding) return focusedBinding.restorePanePosition();
      if (!selected || selected.signal.aborted || selected.composing()) return false;
      const position = selected.selection();
      if (!position) return false;
      selected.restore(position.anchor, position.head, true);
      return true;
    },
    focusBlock(target) {
      if (target.owner !== lease.owner) return false;
      const surface = revealTextBlock(target.id);
      if (!surface) return false;
      surface.restore(0, 0);
      return true;
    },
    close: closeOccurrence,
  };
}

/** Use the same ordered content provider for a resident or independent Gloss. */
export function installGlossView(views: ReturnType<typeof createViews>) {
  views.registerOrdered(gloss.container, port => port.children('content', port.host));
}
