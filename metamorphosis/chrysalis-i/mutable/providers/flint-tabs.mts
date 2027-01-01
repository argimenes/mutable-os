/** Own one Window’s tab membership, selection, pending I/O and retirement. The
 * resource service owns each canonical lease. A tab publishes only its edition capabilities.
 * Closing a Window evaluates one coherent version across all of its remaining tab leases.
 *
 * Glossary
 * [Lifetime-scoped observation](../../../ontology/glossary.md#concept-lifetime-scoped-observation) — independently revocable entry to an observer during one client lifetime.
 * [Occurrence](../../../ontology/glossary.md#term-occurrence) — an independently mounted Document view.
 * [Workspace](../../../ontology/glossary.md#term-workspace-layout) — owner of durable participation routes.
 */
import { createFlintNotes } from './flint-notes.mts';
import type {
  ParticipantResources,
  ResourceClient,
  ResourceRequest,
} from '@metamorphosis/chrysalis-i1/desktop/resources';
import type {
  ApplicationContext,
  LaunchInput,
  ApplicationInstance,
} from '@metamorphosis/chrysalis-i1/desktop';
import {
  mountEditionOccurrence, walkOwnedEditionBlocks, blockCopyReaderForLease, captureBlockCopy, commitBlockCopy,
  blockBindingType, isBlockBindingAddress, readCopySourceBlocks,
  type BlockBindingPanelPort,
  type MountedEdition,
  type EditionPresentationServices,
} from '@metamorphosis/chrysalis-i1/edition';
import { sourceKind, takeSource, matchesDocument, locationFailure, type SourceOffer } from './source-navigation.mts';
import { dialog } from '../../host/window-controls.mjs';
import { action, el, report } from '../ui.mjs';
import type { FlintWindow } from './flint-window.mts';
import { createFlintBlockBindings, unlinkFlintBlockBinding } from './flint-block-bindings.mts';
import { readFlintState, readResourceOffer } from './flint-state.mts';
import { createFlintPivot } from './pivot-context.mts';
import { describeFlintScry } from './scry-publication.mts';
import { createContextMenu } from './context-menu.mts';
import { bindGhostPeeks } from './flint-ghost-peek.mts';
import { bindFlintContextMenu } from './flint-context-menu.mts';
import { bindInlineEntityLinking } from './inline-scry.mts';
import { createFlintPaneLayout, type FlintSplitDirection } from './flint-panes.mts';
/** One bound file operation. Save/Adoption can borrow this handle without access to
 * the tab collection, DOM projection or public context publication. */
interface FlintFile {
  /** Resource client still owned by the tab. */ client: ResourceClient;
  /** True during an accepted Save or Adoption request. */ busy: boolean;
  /** Previously acknowledged native copy awaiting a successful tab handover. */ adopted?: {
    /** Native binding that accepted the copy. */ key: string;
    /** Exact source revision copied. Later changes require a new decision. */ revision: number;
  };
}
interface FlintTab {
  /** Resource and file-operation state. */ file: FlintFile;
  /** The tab's transient layout. Mounts share exactly one file client. */ layout: HTMLElement;
  /** Active occurrence's scrolling container. */ readonly pane: HTMLElement;
  /** Active occurrence's presentation and logical caret. */ readonly view: MountedEdition;
  /** Independent session mounts and their active Edition. */ panes: ReturnType<typeof createFlintPaneLayout>;
  /** Revokes this tab's admission callback before its client retires. */ cancelAdmission?: () => void;
  /** Releases this source's availability to borrowers before the tab lease closes. */
  withdrawBindingSource?: () => void;
  /** This tab's selectable title. */ button: HTMLButtonElement;
  /** Saved presentation offset in CSS pixels. Apply after this folio first has layout. */
  pendingScroll?: number;
}
/** Build an empty tab owner. Subsequent restore or open attempts enrol cleanup before
 * publishing a ready occurrence. Another instance cannot access this private collection. */
export function createFlintTabs(
  ctx: ApplicationContext,
  resources: ParticipantResources,
  presentation: EditionPresentationServices,
  window: FlintWindow,
  initialRoutes: readonly string[] = [],
  annotationDrawer?: import('@metamorphosis/chrysalis-i1/edition').EditionOptions['annotationDrawer'],
) {
  const { tabbar, reading, title, fidelity } = window;
  const tabs = new Set<FlintTab>(),
    unresolved = new Set(initialRoutes ?? []);
  const bindings = createFlintBlockBindings();
  let active: FlintTab | undefined;
  /** The single open Gloss panel releases its native mounts before a tab change. */
  let withdrawGloss: (() => void) | undefined;
  // Only explicit tab choices and open requests advance this sequence. A late
  // acquisition can supply a background tab without reversing a newer user choice.
  let selectionRequest = 0;
  // Counts accepted asynchronous operations still owned by this instance, including
  // file prompts and acquisition. A nested operation has a separate completion.
  let pending = 0;
  // Cumulative changes of operation lifetime; asynchronous close guards compare this
  // with current membership and resource revisions only at lifecycle boundaries.
  let operationRevision = 0;
  async function performFileWork<T>(operation: () => Promise<T>): Promise<T> {
    ctx.signal.throwIfAborted();
    pending++;
    operationRevision++;
    try {
      return await operation();
    } finally {
      pending--;
      operationRevision++;
    }
  }
  /** Identify the work a discard decision covers. Individual tab prompts cover the
   * local revision. A host close also depends on who would keep each dirty writer
   * outside the proposed group. Releasing a sibling tab can change that answer
   * without editing this Document. These reads run only at closure boundaries. */
  /* <site id="flint.close-revision" contributes="assertion:DirtyLastOwnerClose"/> */
  function closeRevision(closing?: ReadonlySet<string>) {
    return JSON.stringify([
      operationRevision,
      pending,
      ...[...tabs].map((t) => [
        t.file.client.route,
        t.file.client.lease.epoch,
        t.file.client.lease.revision,
        t.file.client.lease.dirty,
        t.file.busy,
        closing ? resources.wouldDiscard(t.file.client, closing) : undefined,
      ]),
    ]);
  }
  function current() {
    if (!active) throw Error('Open a Document in Flint first');
    return active;
  }
  /** Move selection within this instance and revoke the old occurrence generation. */
  function select(tab: FlintTab) {
    if (active && active !== tab) {
      withdrawGloss?.();
      peeks.get(active.view)?.dismiss();
      showMenu.closeInstrument();
      active.view.annotationDrawer?.close();
      active.layout.hidden = true;
    }
    active = tab;
    tab.layout.hidden = false;
    if (tab.pendingScroll !== undefined) {
      tab.pane.scrollTop = tab.pendingScroll;
      tab.pendingScroll = undefined;
    }

    for (const t of tabs) t.button.classList.toggle('current', t === tab);
    title.textContent = tab.file.client.name;
    fidelity.textContent = tab.file.client.fidelity ?? '';
    ctx.publish(describeFlintScry(tab.view.capabilities));
  }
  /** Acquire first, then mount and publish. Failure releases partially acquired leases. */
  function openTab(request: ResourceRequest, scroll = 0) {
    const requestedSelection = ++selectionRequest;
    return performFileWork(() => acquireTab(request, scroll, requestedSelection));
  }
  // Installed vocabulary belongs to the resource composition. Existing
  // delivered clients can retain their presenters during Gateway replacement.
  const registry = resources.media.registry;
  const notes = createFlintNotes(registry, ctx.signal);
  const pivot = createFlintPivot(ctx);
  // Pane identity also distinguishes split occurrences of the same Document.
  const peeks = new WeakMap<MountedEdition, ReturnType<typeof bindGhostPeeks>>();
  const showMenu = createContextMenu(reading.ownerDocument, ctx.signal, pivot.conceal);
  /** One callback per eligible mounted native Text. Weak keys and surface
   * withdrawal retire the toolbar route with the existing occurrence. */
  const entityLinkInvocations = new WeakMap<HTMLElement, () => boolean>();
  /** Only occurrences with a physical pending symbol are resident here. Save
   * settles those of its exact currently selected file without scanning panes. */
  const pendingInline = new Map<ResourceClient,Map<HTMLElement,()=>void>>();


  /** Mount only after acquisition succeeds; a failed presenter releases its partially opened client. */
  /* <site id="flint.acquire-tab" consumes="concept:AcquireClient"/> */
  async function acquireTab(request: ResourceRequest, scroll: number, requestedSelection: number, source?: SourceOffer) {
    let client: ResourceClient | undefined;
    let constructing: FlintTab | undefined;
    let priorSelection: FlintTab | undefined;
    let panes: ReturnType<typeof createFlintPaneLayout> | undefined;
    const layout = el('section', 'flint-pane-layout');
    const editions = new WeakMap<HTMLElement, MountedEdition>();
    layout.hidden = true;
    try {
      client = await resources.acquire({
        grant: ctx.grant, negotiation: source?.signal,
        request,

        present(lease, ref, element) {
          if (!client) throw Error('Resource client unavailable for mounting');
          const mounted = mountEditionOccurrence(lease, element, {
            ...presentation,
            virtualizeDocument: true,
            retainPanePosition: true,
            annotationDrawer,
            retainedPeeks: true,
            bindTextSurface: (surface, inspection) => {
              if (inspection) pivot.remount(element, surface, inspection);
              const invoke = bindFlintContextMenu(ctx, lease, surface, element, showMenu, {
                inspection, notes,
                revealGhost: (id, opener, input, segment) => peeks.get(mounted)?.inspect(id, opener, input, segment),
                activeNoteSource: () => active?.view === mounted,
                holdContextSpace: pivot.hold,
                pivotControls: (hit, pointer) => inspection && ctx.discover().some(item => item.key === 'mutable/pivot@1')
                  ? pivot.controls({ lease, pane: element, bound: () => !!client?.blockBindingScope,
                      active: () => active?.view === mounted,
                      drawerOpen: () => {
                        const drawer = mounted.annotationDrawer;
                        return !!drawer && 'isOpen' in drawer && !!drawer.isOpen;
                      },
                    }, surface, inspection, hit, pointer) : [],
                walk: root => walkOwnedEditionBlocks(lease, registry, root),
                surfaceFor: block => mounted.surfaceFor(block),
                legacyCabinetBound: () => !!client?.blockBindingScope,
              });
              entityLinkInvocations.set(surface.element, invoke);
              if (client && inspection && surface.inputEffects && ctx.discover().some(definition=>definition.key==='mutable/scry-contextual@1')) {
                const receiver=client;
                bindInlineEntityLinking(ctx,lease,surface,inspection,settle=>{
                  const entries=pendingInline.get(receiver);
                  if(settle){
                    const current=entries??new Map();
                    current.set(surface.element,settle);
                    pendingInline.set(receiver,current);
                  }else if(entries){
                    entries.delete(surface.element);
                    if(!entries.size)pendingInline.delete(receiver);
                  }
                });
              }
              surface.signal.addEventListener('abort', () => entityLinkInvocations.delete(surface.element), { once: true });
            },
            registry,
            demo: !!client.draft && !client.draft.adoptable,
            title: client.name,
            savedReferenceSource: () => client?.savedSource,
            blockBinding: client.blockBindingScope ? {
              observe: (binding, address, mount, unavailable) => bindings.observe(address, {
                receiver: client!,
                binding,
                connect: resources.connectBlockEcho,
                borrow: client && resources.borrowBlockSource
                  ? lifetime => resources.borrowBlockSource!(client!, address, lifetime) : undefined,
                mount, unavailable,
              }),
              unlink: binding => unlinkFlintBlockBinding(lease, binding),
              detach(binding, source, root) {
                return commitBlockCopy(lease, captureBlockCopy(blockCopyReaderForLease(source), root), binding);
              },
            } : undefined,
          });
          if (mounted.mountRetained) peeks.set(mounted, bindGhostPeeks(lease, element, mounted,
            () => active?.view === mounted, showMenu));
          editions.set(element, mounted);
          return () => {
            peeks.get(mounted)?.dispose();
            editions.delete(element);
            mounted.close();
          };
        },
      });
      ctx.signal.throwIfAborted();
      if (source) {
        source.signal.throwIfAborted();
        if (requestedSelection !== selectionRequest) throw Error('A newer tab selection superseded this request.');
        if (!matchesDocument(client, source.row))
          throw Error('The opened resource cannot establish the indexed Document identity and format.');
      }
      reading.append(layout);
      /* <site id="flint.mount-client" contributes="concept:PresentationIndependentAcquisition"/> */
      const acquired = client;
      const readingPanes = createFlintPaneLayout(layout, surface => {
        const release = acquired.session.mount(surface, acquired.lease.root);
        const view = editions.get(surface);
        if (view) return { view, release };
        release();
        throw Error('Edition presenter did not mount');
      }, () => {
        if (constructing && active === constructing && !ctx.signal.aborted) {
          selectionRequest++;
          ctx.publish(describeFlintScry(constructing.view.capabilities));
        }
      });
      panes = readingPanes;
      readingPanes.addPane();
      const tab: FlintTab = {
        file: { client, busy: false },
        layout,
        panes: readingPanes,
        get pane() { return readingPanes.active!.surface; },
        get view() { return readingPanes.active!.view; },
        pendingScroll: scroll,
        button: action(client.name, () => {
          selectionRequest++;
          select(tab);
          ctx.selectContext();
        }),
      };
      constructing = tab;
      const label = el('span');
      tab.button.replaceChildren(label);
      if (client.onRouteAdmitted) {
        const membership = el('small', 'route-membership');
        membership.setAttribute('aria-hidden', 'true');
        tab.button.append(membership);
        function showMembership(text: string) {
          membership.textContent = text;
          tab.button.setAttribute('aria-description', text);
        }
        showMembership(
          client.draft ? 'Session only' : client.route ? 'Route assigned' : 'Awaiting route',
        );
        /* <site id="flint.observe-admission" consumes="concept:ObserveRouteAdmission"/> */
        tab.cancelAdmission = client.onRouteAdmitted(() => showMembership('Route assigned'));
      }
      tabbar.append(tab.button);
      tabs.add(tab);
      tab.withdrawBindingSource = bindings.register(client);
      const showDirty = () => {
        label.textContent = tab.file.client.name + (tab.file.client.lease.dirty ? ' •' : '');
      };
      client.lease.subscribeOwner('dirty', showDirty);
      showDirty();
      priorSelection = active;
      if (!active || selectionRequest === requestedSelection) select(tab);
      if (client.route) unresolved.delete(client.route);
      return tab;
    } catch (error) {
      constructing?.cancelAdmission?.();
      constructing?.withdrawBindingSource?.();
      if (constructing) {
        if (active === constructing) {
          active = priorSelection;
          if (active) {
            active.layout.hidden = false;
            active.button.classList.add('current');
          }
          title.textContent = active?.file.client.name ?? 'Flint';
          fidelity.textContent = active?.file.client.fidelity ?? '';
        }
        tabs.delete(constructing);
        constructing.button.remove();
      }
      try { panes?.close(); }
      finally {
        layout.remove();
        client?.release(!!request.route);
      }
      if (error instanceof Error && 'code' in error && error.code === 'protected') {
        await dialog(error.message, ['Close']);
        return;
      }
      throw error;
    }
  }
  function releaseTab(t: FlintTab, keep = false) {
    if (t === active) {
      withdrawGloss?.();
      ctx.signal.aborted || ctx.publish(undefined);
      active = undefined;
    }
    t.cancelAdmission?.();
    t.withdrawBindingSource?.();
    tabs.delete(t);
    try { t.panes.close(); }
    finally {
      try { t.file.client.release(keep); }
      finally {
        t.button.remove();
        t.layout.remove();
      }
    }
  }
  async function closeTab(t: FlintTab | undefined, force = false) {
    if (!t) return;
    if (t.file.busy) throw Error('Wait for the accepted file operation');
    if (!force && t.file.client.lease.needsCloseDecision) {
      const version = closeRevision();
      if (
        (
          await dialog('Discard unsaved changes to ' + t.file.client.name + '?', [
            'Keep editing',
            'Discard',
          ])
        ).choice !== 'Discard'
      )
        return;
      if (version !== closeRevision()) throw Error('Document changed during the close decision');
    }
    if (!tabs.has(t)) return;
    releaseTab(t);
    if (!active) {
      const next = [...tabs].at(-1);
      if (next) select(next);
      else {
        title.textContent = 'Flint';
        fidelity.textContent = '';
      }
    }
  }
  // Failed/aborted initialization releases all acquired clients without deleting stored routes.
  ctx.own(() => {
    for (const t of [...tabs]) releaseTab(t, true);
  });

  /** Reacquire each canonical route using the instance grant. Unavailable members stay
   * in the unresolved set. The provider's saved selection is applied after the opens. */
  async function restoreTabs(input: LaunchInput) {
    const saved = readFlintState(input.state);
    for (const id of [...unresolved])
      try {
        await openTab({ route: id }, saved.tabs.find((s) => s.id === id)?.scroll ?? 0);
      } catch (error) {
        report(error);
      }
    if (input.argument) await openTab(readResourceOffer(input.argument));
    const selected = [...tabs].find((t) => t.file.client.route === saved.active);
    if (selected) select(selected);
  }
  /** Resolve only one editor among matching live presentations. Multiple
   * panes or clients of A are equivalent here. Independent B is ambiguous. */
  function uniqueEditorTab(matches: (client: ResourceClient) => boolean, requireUnique = false) {
    let found: FlintTab | undefined;
    for (const tab of tabs) {
      if (!matches(tab.file.client)) continue;
      if (found && found.file.client.lease.epoch !== tab.file.client.lease.epoch) {
        if (requireUnique) throw Error('Ambiguous live Document source. Select the intended editor.');
        return undefined;
      }
      found ??= tab;
    }
    return found;
  }
  /** Select a successfully mounted native binding when Adoption resumes a handover. */
  function selectStoredBinding(key: string) {
    const existing = uniqueEditorTab(client => !client.draft && client.key === key);
    if (existing) select(existing);
    return !!existing;
  }
  /** Activate a matching live tab, or negotiate the observed key through
   * Flint's existing grant. Publishing the new tab can itself retire Pivot.
   * Only the destination owner resolves selection after that handover. */
  /* <site id="flint.follow-saved-source" contributes="assertion:SavedEntityCorpusDiscovery"/> */
  async function followSavedSource(source: SourceOffer) {
    const { row, target, locate } = source;
    let tab = uniqueEditorTab(client => matchesDocument(client, row), locate);
    if (tab && locate) {
      const failure = locationFailure(tab.file.client, source);
      if (failure) throw Error('Mention location unavailable. ' + failure + ' Choose Open document to continue.');
    }
    const serial = ++selectionRequest;
    if (!tab) {
      tab = await performFileWork(() => acquireTab({ key: row.path }, 0, serial, source));
    } else if (tab !== active) select(tab);
    if (!tab || active !== tab || serial !== selectionRequest) return;
    ctx.selectContext();
    if (!locate) return;
    const failure = locationFailure(tab.file.client, source);
    if (failure) throw Error('Document open · location unavailable. ' + failure);
    tab.view.standoff.navigate({ document: row.document, property: row.property }, target.cabinet);
    // Withdraw only an earlier location refusal, leaving unrelated notices intact.
    const notice = reading.ownerDocument.querySelector('#notice');
    if (notice?.textContent?.startsWith('Mention location unavailable.')) notice.textContent = '';
  }
  const instance: ApplicationInstance = {
    open: async (request) => {
      if (request.kind === sourceKind) return followSavedSource(takeSource(request.value));
      await openTab(readResourceOffer(request.value));
    },
    routes: () => [
      ...unresolved,
      ...[...tabs]
        .filter((t) => t.file.client.route && t.file.client.lease.stored)
        .map((t) => t.file.client.route!),
    ],
    capture: () => ({
      version: 1,
      tabs: [...tabs]
        .filter((t) => t.file.client.route && t.file.client.lease.stored)
        .map((t) => ({ id: t.file.client.route, scroll: t.pendingScroll ?? t.panes.first.view.ordinaryScroll?.() ?? t.panes.first.surface.scrollTop })),
      active: active?.file.client.route,
    }),
    dirty: () => pending > 0 || [...tabs].some((t) => t.file.busy || t.file.client.lease.dirty),
    closeRevision,
    async canClose(closing, reason = 'close') {
      if (pending || [...tabs].some((t) => t.file.busy) || resources.busy) return false;
      const discardsEdits = [...tabs].some((t) => resources.wouldDiscard(t.file.client, closing));
      // Only explicit Application retirement abandons its reading set. This count
      // comes from failed or pending restoration, so no Cabinet listing is needed.
      /* <site id="flint.confirm-unavailable" checks="assertion:UnavailableMembershipNotice"/> */
      if (reason === 'close' && unresolved.size) {
        const members = unresolved.size === 1 ? 'resource' : 'resources';
        const consequence = 'Closing Flint will forget ' + unresolved.size + ' unavailable ' + members + ' in this reading set.';
        const decision = await dialog(
          consequence + (discardsEdits ? ' Unsaved changes will also be discarded.' : ''),
          ['Keep Flint open', 'Close and forget'],
        );
        return decision.choice === 'Close and forget';
      }
      if (!discardsEdits) return true;
      return (
        (await dialog('Discard unsaved changes and close Flint?', ['Keep editing', 'Discard']))
          .choice === 'Discard'
      );
    },
    dispose(reason) {
      for (const t of [...tabs]) releaseTab(t, reason !== 'close');
    },
  };
  /** A completed Adoption may close only its original, still-owned file handle. */
  async function finishAdoption(file: FlintFile) {
    const tab = [...tabs].find((t) => t.file === file);
    if (tab) await closeTab(tab, true);
  }
  /** Resolve a local ID against the active receiving composition before
   * lending any command to its alternate presenter. */
  function selectedPlacement(placement: string) {
    const client = current().file.client;
    const lease = client.lease, ref = { owner: lease.owner, id: placement };
    if (lease.type(ref) !== blockBindingType) throw Error('Choose an active receiving binding');
    const address = lease.settings(ref);
    if (!isBlockBindingAddress(address)) throw Error('Invalid source address');
    return { client, lease, ref, address };
  }
  const bindingControls: BlockBindingPanelPort = {
    selectSource() {
      const { file, view } = current();
      return bindings.select(file.client, view.activeTarget(), false);
    },
    receiving() {
      const { client } = current().file;
      const { lease } = client;
      const placements = lease.targets(lease.root, 'content')
        .filter(ref => lease.type(ref) === blockBindingType).map(ref => ref.id);
      return { owner: lease.owner, label: client.name, placements };
    },
    placementSource(placement) { return selectedPlacement(placement).address; },
    async inspectSource(source, lifetime) {
      const ref = { owner: source.owner, id: source.block };
      const opened = uniqueEditorTab(client =>
        client.blockBindingScope === source.scope && client.lease.owner === source.owner, true);
      if (opened) {
        readCopySourceBlocks(opened.file.client.lease, ref);
        return { readOnly: false };
      }
      if (!resources.borrowBlockSource) throw Error('Source reader unavailable');
      const reader = await resources.borrowBlockSource(current().file.client, source, lifetime);
      try { readCopySourceBlocks(reader, ref); return { readOnly: true }; }
      finally { reader.close(); }
    },
    navigateSource(source) {
      const tab = uniqueEditorTab(client =>
        client.blockBindingScope === source.scope && client.lease.owner === source.owner, true);
      if (!tab) throw Error('Open the source Document to navigate to its authoring surface');
      const sourceRef = { owner: source.owner, id: source.block };
      const [root, leaf] = readCopySourceBlocks(tab.file.client.lease, sourceRef);
      select(tab);
      if (!tab.view.focusBlock(leaf ?? root)) throw Error('Source Block has no current surface');
    },
    bind() { return bindings.insert(current().file.client); },
    duplicate() { return bindings.duplicate(current().file.client); },
    unlink(placement) {
      const { lease, ref } = selectedPlacement(placement);
      return unlinkFlintBlockBinding(lease, ref);
    },
    async detach(placement, lifetime) {
      const { client, lease, ref, address } = selectedPlacement(placement);
      if (!resources.borrowBlockSource) throw Error('Source reader unavailable');
      const revision = lease.revision, epoch = lease.epoch;
      const reader = await resources.borrowBlockSource(client, address, lifetime);
      try {
        lifetime.throwIfAborted();
        if (current().file.client !== client || lease.epoch !== epoch || lease.revision !== revision)
          throw Error('Receiving placement changed before copying');
        return commitBlockCopy(lease, captureBlockCopy(blockCopyReaderForLease(reader),
          { owner: address.owner, id: address.block }), ref);
      } finally { reader.close(); }
    },
  };

  return {
    closePivot: pivot.close,
    closeContextInstrument: showMenu.closeInstrument,
    settleInlineInput() {
      if(!active)return;
      for(const settle of [...(pendingInline.get(active.file.client)?.values()??[])])settle();
    },
    /** Restore the current pane's eligible selection before selecting the
     * exact mounted Text callback. Keyboard toolbar focus is independent of the source. */
    openEntityLink() {
      const tab = active;
      if (!tab || !tab.view.restorePanePosition()) return false;
      const element = reading.ownerDocument.activeElement;
      return element instanceof HTMLElement && tab.pane.contains(element)
        ? entityLinkInvocations.get(element)?.() ?? false : false;
    },
    instance,
    bindingControls,
    restoreTabs,
    openTab,
    performFileWork,
    selectStoredBinding,
    finishAdoption,
    selectBindingSource(composed: boolean) {
      const { file, view } = current();
      bindings.select(file.client, view.activeTarget(), composed);
    },
    insertBinding: () => bindings.insert(current().file.client),
    duplicateBlock: () => bindings.duplicate(current().file.client),
    registry, notes,
    onGlossWithdrawal(release:()=>void) {
      withdrawGloss=release;
      return () => { if (withdrawGloss===release) withdrawGloss=undefined; };
    },
    /** Lend the same native writer and presentation to a container occurrence.
     * The invoking panel owns this mount and must close it on withdrawal. */
    mountGlossContainer: (element:HTMLElement,root:import('../../sdk.ts').Ref) =>
      mountEditionOccurrence(current().file.client.lease,element,{...presentation,registry,root}),
    currentFile: () => current().file,
    currentEdition: () => active?.view,
    inspectRetained: (opener: HTMLElement) => peeks.get(current().view)?.inventory(opener),
    currentTarget: () => current().view.activeTarget(),
    paneCount: () => active?.panes.count ?? 0,
    addPane: (split: FlintSplitDirection) => current().panes.addPane(split),
    focusNextPane: () => current().panes.focusNextPane(),
    closePane: () => current().panes.closeSelectedPane(),
    hasSelection: () => !!active,
    closeSelected: () => closeTab(active),
  };
}
export type FlintTabs = ReturnType<typeof createFlintTabs>;
