/**
 * Mount registered Block views as an occurrence tree. The runtime owns Blocks and ordered
 * roles. Each occurrence owns DOM, subscriptions, editor access and navigation
 * registrations until its parent releases it. Structural notifications update affected
 * role lists while preserving surviving mounted identities.
 *
 * Glossary
 * [ViewPort](../../ontology/glossary.md#term-view-port) — capabilities borrowed by one registered view.
 * [Occurrence](../../ontology/glossary.md#term-occurrence) — one presentation of a semantic Block in a host surface.
 * [Role](../../ontology/glossary.md#term-role) — named relationship ordering the children to present.
 * [Release phase](../../ontology/glossary.md#term-release-phase) — remove departed children before the mount phase adds their new occurrences.
 */
import {
  mountPropertyPresentation,
  type BlockPresentationContext,
  type BlockPropertyEffect,
  type BlockEffectSurface,
  type VisualPropertyParent,
} from './block-presentation.ts';
import { createRenderingEnvironments, type FrameScope } from './frame-coordinator.ts';
import {
  StandoffRenderers,
  type RenderRegistration,
  type StandoffRenderer,
} from './standoff-rendering.ts';
import type { StandoffAuthority } from '../sdk.ts';
import type { MarkStyle } from './text-view.ts';
import { mountNavigation, type Activate, type CaretTarget } from './navigation.ts';
import { createOccurrenceEditorPort } from '../shared/borrowed-editor.ts';
import { navigationForTopology, type navigatorFor } from '../navigation.ts';
import { mountBlockViewport, type BlockViewport } from './block-viewport.ts';
import type {
  Editor,
  BlockAddress,
  IndependentBlock,
  CompositionBorrow,
  IndependentBlockReference,
  NavigationIntent,
  Ref,
  RetrievedBlock,
  InstalledVocabulary,
  RelationshipChange,
  Runtime,
  Topology,
} from '../sdk.ts';

// The HTML host binds a registered type to its view. A view receives only its
// own surface, text capability (on request), role traversal and disposal.
export interface ViewPort {
  /** Lazy scheduling capability owned by this mounted view. Child bindings acquire
   * independent reaction scopes in the same host registry and browser Window. */
  readonly frame: FrameScope;
  /** DOM element into which this particular Block occurrence renders. */
  host: HTMLElement;
  /** Root surface for this entire mounted occurrence tree, shared with descendant presenters. */
  occurrence: HTMLElement;
  /** Semantic Block presented by this port, qualified by owner. */
  readonly ref: Ref;
  /** Detached source snapshot for a read-only occurrence. Live views acquire editor() instead. */
  readonly retrieved?: RetrievedBlock;
  /** Choose the direct content and accessible semantic elements for Block Property effects.
   * Views that omit this use their occurrence wrapper. */
  presentBlockProperties?(surface: BlockEffectSurface): void;
  /** Read the Block’s immutable provider configuration while the occurrence is live. */
  settings(): Readonly<Record<string, unknown>>;
  /** Get ordered children in one declared role for this occurrence’s Block. */
  targets(role: string): readonly Ref[];
  /** Mount the nominated current child under the supplied host and return its disposer. A structural release may also detach it. */
  mountChild(role: string, child: Ref, host: HTMLElement): () => void;
  /** Register an occurrence-scoped callback after relationship changes have finished updating child roles. */
  onStructure(receive: () => void): void;
  /** The host supplied an actual move route for this mount. */
  readonly movable?: boolean;
  /** Request an authorised move into this Block’s role at the final zero-based sibling position. */
  moveChild(role: string, child: Ref, index: number): void;
  /** Focus broker for this mount, absent if the host supplied no navigation solver. */
  navigation?: {
    /** Resolve a boundary-navigation intent from this Block’s current scalar gap. True means claimed. */
    move(intent: NavigationIntent, gap: number, column?: number): boolean;
    /** Enter an immediate owned child using its registered entry policy. */
    enter(child: Ref): boolean;
    /** Offer a logical forward or backward transition from this composite to its enclosing domain. */
    leave(advance: boolean): boolean;
    /** Record this Block’s caret at a scalar gap for revision-checked re-entry. */
    remember(gap: number): void;
    /** Register the occurrence’s caret receiver and release it on unmount. */
    target(target: CaretTarget): void;
    /** Register the hook that activates a child presentation before a pending transfer sets focus. */
    gate(activate: Activate): void;
  };
  /** Read the styles installed by the host for use with this Block’s Property presentation. */
  markStyles(): readonly MarkStyle[];
  /** Renderer lookup and identified semantic reads scoped to this mount. Omitted when I5-C is disabled. */
  readonly standoffPresentation?: {
    /** Read this host’s current binding for the semantic type. */
    lookup(type: string): RenderRegistration | undefined;
    /** Join one active numeric Segment with its header inside this Block. */
    segment(id: number): ReturnType<StandoffAuthority['segment']>;
  };
  /** Dispose this stale surface and report a presentation failure after a committed change. */
  invalidate(reason: unknown): void;
  /** Present and reconcile this role’s ordered child occurrences under a host element. */
  children(role: string, host: HTMLElement): void;
  /** Get or create an occurrence-checked text editor port for this Block. */
  editor(): Editor;
  /** Attach cleanup to this particular Block occurrence. */
  onClose(dispose: () => void): void;
}
/** One role's retained DOM and child lifetime. Reordering keeps both identities. */
type SwapResult = 'applied' | 'stale' | 'busy';
type ReplaceChild<A> = (oldRef: A, newRef: A) => SwapResult;

/** Private Edition policy for a single live content role. HTML retains the
 * mounted wrappers, full navigation order and all disposal authority. */
interface ContentPresentation {
  /** Select displayed slots after a native structural publication. */
  project(children: readonly Ref[]): readonly Ref[];
  /** Eligible children keep a stable body even through singleton changes. */
  panel(child: Ref): boolean;
  /** Install controls outside the native body, returning scoped cleanup. */
  decorate(child: Ref, body: HTMLElement): () => void;
  /** Select an exact native child on the existing authoring path. */
  enter(child: Ref): SwapResult;
  /** Drop only this role binding on parent release. */
  close(): void;
}

interface MountedChild {
  /** Parent-local DOM wrapper which moves when this child changes sibling position. */
  element: HTMLElement;
  /** Expire the child view and its descendants. The owner of the wrapper removes it. */
  releaseOccurrence: () => void;
}

/** Own the DOM ordering for one live role of one mounted parent. A release notification
 * detaches departing occurrences before another parent can mount them. A mount notification
 * reconciles the remaining sequence against its end marker. Parent lifetime and recursive
 * view construction stay with the caller. Initialisation and each update read this role once. */
function mountOrderedRoleChildren<A extends BlockAddress>(
  role: string,
  element: HTMLElement,
  readChildren: () => readonly A[],
  mountChildWrapper: (ref: A, before: ChildNode) => MountedChild,
  publishOrder?: (children: readonly A[], ordinals: ReadonlyMap<string, number>) => void,
  bindSwap?: (replace: ReplaceChild<A>) => void,
) {
  const roleEnd = element.ownerDocument.createComment(role);
  element.append(roleEnd);
  const mountedChildren = new Map<string, MountedChild>();
  /** Reconcile one role in its runtime order. Release departing children first; in the mount
   * phase reuse retained wrappers and insert missing ones backwards from the role-end
   * sentinel. */
  function reconcileRoleChildren(change?: RelationshipChange) {
    const children = readChildren();
    const next = new Map<string, number>();
    for (let i = 0; i < children.length; i++) {
      const r = children[i];
      next.set(JSON.stringify([r.owner, r.id]), i);
    }
    publishOrder?.(children, next);
    for (const [id, item] of mountedChildren) {
      if (!next.has(id)) {
        item.releaseOccurrence();
        item.element.remove();
        mountedChildren.delete(id);
      }
    }
    // Finish releasing moved children everywhere before creating new
    // occurrences. A retained child keeps its wrapper and local state.
    if (change?.phase === 'release') {
      return;
    }
    let before: ChildNode = roleEnd;
    for (const child of [...children].reverse()) {
      const identity = JSON.stringify([child.owner, child.id]);
      let item = mountedChildren.get(identity);
      if (!item) {
        item = mountChildWrapper(child, before);
        mountedChildren.set(identity, item);
      }
      if (item.element.nextSibling !== before) {
        // A connected move preserves native focus, IME and the Text node's selection.
        if (
          element.isConnected &&
          'moveBefore' in element &&
          typeof element.moveBefore === 'function'
        ) {
          element.moveBefore(item.element, before);
        } else {
          element.insertBefore(item.element, before);
        }
      }
      before = item.element;
    }
  }
  // A local Page selection is not an authored structural publication.
  // Replace one wrapper at the same boundary without reading sibling order.
  bindSwap?.((oldRef, newRef) => {
    const oldKey = JSON.stringify([oldRef.owner, oldRef.id]);
    const newKey = JSON.stringify([newRef.owner, newRef.id]);
    const item = mountedChildren.get(oldKey);
    if (!item || item.element.parentElement !== element || mountedChildren.has(newKey) ||
        oldRef.owner !== newRef.owner) return 'stale';
    const before = item.element.nextSibling ?? roleEnd;
    item.releaseOccurrence();
    item.element.remove();
    mountedChildren.delete(oldKey);
    mountedChildren.set(newKey, mountChildWrapper(newRef, before));
    return 'applied';
  });
  reconcileRoleChildren();
  return reconcileRoleChildren;
}

type View = (port: ViewPort) => void;

/** A Container needs ordered content and observation. Editing is conditional
 * on the caller actually offering a move operation in this occurrence. */
interface OrderedPort<A extends BlockAddress> extends Pick<ViewPort, 'host' | 'settings' | 'children' | 'onStructure' | 'onClose'> {
  /** Ordered active members within this host's actual topology. */
  targets(role: string): readonly A[];
  /** Move an actual active child to the requested zero-based final slot. */
  moveChild?(role: string, child: A, index: number): void;
}
type OrderedView = <A extends BlockAddress>(port: OrderedPort<A>) => void;

/** An independent Text borrows native editing without a Document command target.
 * Only a real containing graph can provide boundary navigation. */
export interface IndependentTextPort extends Pick<ViewPort,
  'frame' | 'host' | 'occurrence' | 'markStyles' | 'presentBlockProperties' | 'onClose' | 'invalidate'> {
  /** Discriminator keeps Document-only surface exports out of this occurrence. */
  independent: true;
  /** Actual address of the singleton or current graph member. */
  ref: IndependentBlockReference;
  /** Live Text only. There is no retrieved snapshot or enclosing scope. */
  retrieved?: never;
  /** Absent for the singleton. A graph supplies its actual navigation scope. */
  navigation?: Pick<NonNullable<ViewPort['navigation']>, 'move' | 'remember' | 'target'>;
  /** Borrow the writer only while this occurrence is live. */
  editor(): Editor<IndependentBlockReference>;
  /** Existing renderer registry joined with this Block's own annotations. */
  standoffPresentation?: {
    lookup(type: string): RenderRegistration | undefined;
    segment(id: number): ReturnType<StandoffAuthority<null>['segment']>;
  };
}
type IndependentTextView = (port: IndependentTextPort, styles: readonly MarkStyle[],
  options: { readOnly: boolean; showOwnerStatus: boolean }) => void;
/** Expire an independent occurrence before callbacks. Attempt every release
 * even when a presenter fails. Child scopes unlink on early retirement. */
function occurrenceLifetime() {
  const cleanups = new Set<() => void>();
  let live = true;
  function requireLive() {
    if (!live) throw Error('Independent occurrence closed');
  }
  function onClose(release: () => void) {
    if (live) cleanups.add(release);
    else release();
    return () => { cleanups.delete(release); };
  }
  function dispose() {
    if (!live) return;
    live = false;
    const errors: unknown[] = [];
    for (const release of [...cleanups].reverse()) {
      try { release(); } catch (error) { errors.push(error); }
    }
    cleanups.clear();
    if (errors.length) throw new AggregateError(errors, 'Independent presentation release failed');
  }
  return { add: onClose, check: requireLive, close: dispose };
}

/** Create a host-local registry of Block views and highlight styles. An optional solver
 * enables navigation for mounts with a topology provider. */
export function createViews(
  solver?: (graph: Topology, root: Ref) => ReturnType<typeof navigatorFor>,
  mountedBlock?: (host: HTMLElement, occurrence: HTMLElement, ref: Ref) => () => void,
  options: {
    /** Enable registered semantic drawing and native run styles. Defaults to true. */
    semanticPresentation?: boolean;
    /** Host-owned Window cadences shared with independently configured registries. */
    environments?: ReturnType<typeof createRenderingEnvironments>;
    /** Enable demand at the native Document root's content role in this mount. */
    documentViewport?: (viewport: BlockViewport) => void;
    /** Optional private sibling presentation, only for live owned content. */
    contentPresentation?: (parent: Ref, replace: ReplaceChild<Ref>) => ContentPresentation | undefined;
  } = {},
) {
  const views = new Map<string, View>();
  const orderedViews = new Map<string, OrderedView>();
  const independentViews = new Map<string, IndependentTextView>();
  const styles = new Map<string, MarkStyle>();
  // Two registries can represent independent applications in one browsing context.
  // Within this registry every live or detached mount in a Window shares a clock.
  const environments = options.environments ?? createRenderingEnvironments();
  const renderers = new StandoffRenderers();
  // Providers finish declaring static drawing assets before mounting a registry.
  const presentationAssets = new Set<import('./presentation-styles.ts').PresentationStylesheet>();
  const effects = new Map<string, BlockPropertyEffect>();
  let semantics: InstalledVocabulary | undefined;
  const registry = {
    /** Declare trusted SVG-only CSS for roots subsequently mounted in this registry.
     * Each root acquires shared environment assets and releases them during disposal. */
    registerDrawingStylesheet(asset: import('./presentation-styles.ts').PresentationStylesheet) {
      // Read independent getters once, before checking the exact captured scope.
      const {id,scope,rules} = asset;
      if (scope !== 'drawing') throw Error('Expected drawing stylesheet');
      presentationAssets.add(Object.freeze({id,scope,rules}));
    },
    /** Declare Block and Property CSS for subsequent live and saved roots. The
     * same mount cleanup stack releases all acquisitions on refusal or retirement. */
    registerComponentStylesheet(asset: import('./presentation-styles.ts').PresentationStylesheet) {
      const { id, scope, rules } = asset;
      if (scope !== 'component') throw Error('Expected component stylesheet');
      presentationAssets.add(Object.freeze({ id, scope, rules }));
    },
    /** Register one semantic presentation under its versioned type. The returned
     * operation retires this provider's active drawing and run bindings. */
    registerStandoffRenderer(type: string, provider: StandoffRenderer) {
      return renderers.register(type, provider);
    },
    /** Read a visual registration without running authored callbacks. A detached
     * sample uses only declared constant styling and its own presentation. */
    standoffVisual(type: string) {
      return renderers.lookup(type);
    },
    /** Bind a registered semantic type to one HTML effect used for live and retrieved occurrences.
     * One view registry shares one semantic registry, preventing conflicting type interpretations. */
    registerBlockEffect(provider: InstalledVocabulary, type: string, effect: BlockPropertyEffect) {
      if (!provider.blockProperty(type)) throw Error('Unknown Block Property type: ' + type);
      if (semantics && semantics !== provider) throw Error('Conflicting Block Property registry');
      if (effects.has(type)) throw Error('Duplicate Block Property effect: ' + type);
      semantics = provider;
      effects.set(type, effect);
    },
    /** Copy the annotation descriptor at installation so later provider mutations cannot change
     * the style applied to existing occurrences. */
    registerMark(style: MarkStyle) {
      if (styles.has(style.type.key)) {
        throw Error('duplicate mark style');
      }
      styles.set(
        style.type.key,
        Object.freeze({ ...style, type: Object.freeze({ ...style.type }) }),
      );
    },
    /** Bind the same ordered provider to both live topology contexts. */
    registerOrdered(type: string, view: OrderedView) {
      registry.register(type, port => view({
        host: port.host, settings: port.settings, targets: port.targets,
        children: port.children, onClose: port.onClose, onStructure: port.onStructure,
        moveChild: port.movable ? port.moveChild : undefined,
      }));
      orderedViews.set(type, view);
    },
    /** Opt in an existing Text presenter without exposing structural ports. */
    registerIndependentText(type: string, view: IndependentTextView) {
      if (independentViews.has(type)) throw Error('duplicate independent Text view');
      independentViews.set(type, view);
    },
    /** Present a live independent component at any eligible member. The graph
     * supplies all addresses. Closing this tree leaves its writer untouched.
     * Pass false to avoid stealing focus from another live occurrence. */
    mountComposition(graph: CompositionBorrow, root: IndependentBlockReference, surface: HTMLElement,
      focus?: IndependentBlockReference | false) {
      type Address = IndependentBlockReference;
      const doc = surface.ownerDocument;
      const browser = doc.defaultView;
      if (!browser) throw Error('A live Window is required');
      graph.type(root);
      const host = doc.createElement('div');
      const scope = occurrenceLifetime();
      function fail(reason: unknown) {
        scope.close();
        console.error('Composition presentation failed', reason);
      }
      const navigation = semantics && !graph.readOnly
        ? mountNavigation(graph, navigationForTopology(semantics, graph, root), host, fail)
        : undefined;

      /** Reuse native role reconciliation. Only child wrappers that disappear
       * are released. A new activation always gets a fresh occurrence scope. */
      function present(ref: Address, element: HTMLElement, parent: ReturnType<typeof occurrenceLifetime>,
        inherited?: readonly import('../sdk.ts').ResolvedBlockProperty[]): () => void {
        const local = occurrenceLifetime();
        const forget = parent.add(local.close);
        local.add(forget);
        const type = graph.type(ref);
        const close = ref === root ? scope.close : local.close;
        local.add(graph.onClose(ref, close));
        const frame = environments.scope(browser!, fail);
        local.add(frame.dispose);
        element.dataset.block = ref.id;
        const properties = semantics && mountPropertyPresentation(semantics, effects, {
          independent: { target: ref, blockType: type, entity: graph.blockProperties(ref), inherited },
        }, local.add, fail);
        const ordered = orderedViews.get(type);
        const text = independentViews.get(type);
        if (ordered) {
          properties?.present({ content: element, semantics: element });
          ordered<Address>({
            host: element,
            onClose: local.add,
            settings() { local.check(); return graph.settings(ref); },
            targets(role) { local.check(); return graph.targets(ref, role); },
            moveChild: graph.readOnly ? undefined : (role, child, index) => {
              local.check();
              if (role !== 'content' || graph.parent(child)?.parent !== ref)
                throw Error('Expected a current content child');
              graph.dispatch({ kind: 'move', child, parent: ref, index }, graph.revision);
            },
            onStructure(notify) {
              local.check();
              local.add(graph.subscribeStructure(ref, event => {
                if (event.phase !== 'release') notify();
              }, fail));
            },
            children(role, list) {
              local.check();
              let forgetOrder: (() => void) | undefined;
              local.add(() => forgetOrder?.());
              const sync = mountOrderedRoleChildren(role, list, () => graph.targets(ref, role),
                (child, before) => {
                  const wrapper = doc.createElement('div');
                  list.insertBefore(wrapper, before);
                  return { element: wrapper, releaseOccurrence: present(child, wrapper, local, properties?.inherited()) };
                },
                (children, ordinals) => {
                  forgetOrder?.();
                  forgetOrder = navigation?.rememberMountedRole(ref, role, children, ordinals);
                });
              local.add(graph.subscribeStructure(ref, sync, fail));
            },
          });
        } else if (text) {
          const editor = createOccurrenceEditorPort(graph.editor(ref), local.check, local.add, fail, close, graph.readOnly);
          const port: IndependentTextPort = {
            independent: true, ref, host: element, occurrence: host, frame,
            onClose: local.add, invalidate: fail,
            editor: () => editor, markStyles: () => [...styles.values()],
            presentBlockProperties: properties?.present,
            navigation: navigation && {
              move(intent, gap, column) { local.check(); return navigation.move(ref, intent, gap, column); },
              remember(gap) { local.check(); navigation.remember(ref, gap, graph.revision); },
              target(target) { local.check(); local.add(navigation.target(ref, target)); },
            },
            standoffPresentation: options.semanticPresentation === false ? undefined : {
              lookup(key) { local.check(); return renderers.lookup(key); },
              segment(id) {
                local.check();
                const hit = graph.segment(id);
                return hit?.segment.block === ref.id ? hit : undefined;
              },
            },
          };
          text(port, port.markStyles(), { readOnly: graph.readOnly, showOwnerStatus: false });
        } else throw Error('Missing composition presentation: ' + type);
        local.check();
        return local.close;
      }
      try {
        scope.add(() => host.remove());
        if (navigation) scope.add(navigation.dispose);
        surface.append(host);
        for (const asset of presentationAssets) scope.add(environments.acquireStylesheet(host, asset));
        present(root, host, scope);
        if (focus !== false && navigation) {
          if (focus) graph.type(focus);
          navigation.enter(focus || root);
        }
        scope.check();
        return scope.close;
      } catch (error) {
        scope.close();
        throw error;
      }
    },
    /** Present a live independent Text in this Window. The caller owns the
     * individual. Closing a view never closes its writer. Conversely disposal
     * or adoption closes even a static provider through the manager's own
     * terminal registration. Each occurrence owns its inner host and leases. */
    mountIndependentText(block: IndependentBlock, surface: HTMLElement, readOnly = false) {
      const source = block.editor;
      if (!source || source.target.owner !== null || block.reference.owner !== null)
        throw Error('Root is not an independent Text');
      const view = independentViews.get(block.type);
      if (!view) throw Error('missing independent Text view: ' + block.type);
      const window = surface.ownerDocument.defaultView;
      if (!window) throw Error('A live Window is required');
      const host = surface.ownerDocument.createElement('div');
      const { add: onClose, check: requireLive, close: dispose } = occurrenceLifetime();
      onClose(() => host.remove());
      function invalidate(reason: unknown) {
        dispose();
        console.error('Independent Text presentation failed', reason);
      }
      try {
        const frame = environments.scope(window, invalidate);
        onClose(frame.dispose);
        // Independent Text exposes closure on its existing delta channel.
        // Pay one empty delivery per changed Text per mount. A presenter may
        // observe nothing, or withdraw its own subscriptions at any time.
        onClose(source.subscribe(() => {}, dispose));
        surface.append(host);
        // Unlike the exclusive owned surface, this caller's surface can
        // contain siblings. Limit eligibility to our own removable subtree.
        for (const asset of presentationAssets) {
          onClose(environments.acquireStylesheet(host, asset));
        }
        requireLive();
        const editor = createOccurrenceEditorPort(source, requireLive, onClose, invalidate, dispose, readOnly);
        const properties = semantics && mountPropertyPresentation(semantics, effects, {
          independent: { target: source.target, blockType: block.type, entity: block.blockProperties },
        }, onClose, invalidate);
        const port: IndependentTextPort = {
          independent: true, ref: source.target, host, occurrence: surface, frame,
          onClose, invalidate, editor: () => editor, markStyles: () => [...styles.values()],
          presentBlockProperties: properties?.present,
          standoffPresentation: options.semanticPresentation === false ? undefined : {
            lookup(type) { requireLive(); return renderers.lookup(type); },
            segment(id) { requireLive(); return block.semantics.segment(id); },
          },
        };
        requireLive();
        view(port, port.markStyles(), { readOnly, showOwnerStatus: false });
        requireLive();
        return dispose;
      } catch (error) {
        try {
          dispose();
        } catch (cleanup) {
          throw new AggregateError([error, cleanup], 'Independent presentation and cleanup failed');
        }
        throw error;
      }
    },
    register(type: string, view: View) {
      if (views.has(type)) {
        throw Error('duplicate view');
      }
      views.set(type, view);
    },
    /** Present a retrieved passage through its ordinary registered Block view. A read-only
     * port supplies the captured settings and source extents. No editor, child graph or
     * navigation session is acquired. Releasing this occurrence only removes its own effects. */
    mountRetrieved(
      snapshot: RetrievedBlock,
      surface: HTMLElement,
      context?: BlockPresentationContext,
    ): () => void {
      return registry.mount(
        {
          retrieved: snapshot,
          type: () => snapshot.type,
          settings: () => snapshot.settings,
          targets: () => [],
          editor() {
            throw Error('Retrieved Block is read-only');
          },
        },
        snapshot.ref,
        surface,
        context,
      );
    },
    /** Mount a root reference into a supplied surface. Return a disposer. Failed installation
     * unwinds acquired resources; a later projection failure invalidates this surface. */
    mount(
      runtime: Pick<Runtime, 'editor' | 'targets' | 'type'> &
        Partial<
          Pick<
            Runtime,
            | 'parent'
            | 'settings'
            | 'subscribeStructure'
            | 'blockProperties'
            | 'subscribeBlockProperties'
            | 'blockPropertiesEnabled'
            | 'documentAuthority'
          >
        > & {
          /** Present this immutable Block independently of a live Document or input session. */
          readonly retrieved?: RetrievedBlock;
          /** A resource lease supplies the same identified reads under its own lifetime. */
          readonly semantics?: Pick<StandoffAuthority, 'segment'>;
          /** Optional owner lifetime hook. The returned unregister releases the mount’s callback. */
          onClose?(dispose: () => void): () => void;
          /** Optional owner revision for remembering and revalidating navigation carets. */
          readonly revision?: number;
          /** Optional structural writer for moving a child into the parent’s role at its final index. */
          moveChild?(parent: Ref, role: string, child: Ref, index: number): void;
        },
      root: Ref,
      surface: HTMLElement,
      context?: BlockPresentationContext,
    ) {
      let live = true;
      let staleNotice: HTMLElement | undefined;
      const cleanups = new Set<() => void>();
      if (!runtime.retrieved && solver && (!runtime.parent || !runtime.settings)) {
        throw Error('Navigation requires a topology provider');
      }
      const graph = runtime as Topology;
      const navigationSession =
        !runtime.retrieved && solver
          ? mountNavigation(graph, solver(graph, root), surface, disposeFailedSurface)
          : undefined;
      if (navigationSession) {
        cleanups.add(navigationSession.dispose);
      }

      /** Instantiate one view under its parent cleanup scope. An ancestor identity check rejects
       * recursive presentation while allowing independent occurrences elsewhere. */
      function mount(
        ref: Ref,
        host: HTMLElement,
        ancestors: ReadonlySet<string>,
        parentScope: Set<() => void>,
        visualParent?: VisualPropertyParent,
      ) {
        const key = JSON.stringify([ref.owner, ref.id]);
        if (ancestors.has(key)) {
          throw Error('recursive presentation');
        }
        const childAncestors = new Set(ancestors).add(key);
        const view = views.get(runtime.type(ref));
        if (!view) {
          throw Error('missing view: ' + runtime.type(ref));
        }
        const occurrenceCleanups = new Set<() => void>();
        let mounted = true;
        let localFrame: FrameScope | undefined;
        function requireMounted() {
          if (!live || !mounted) {
            throw Error('unmounted editor');
          }
        }
        function onClose(fn: () => void) {
          requireMounted();
          occurrenceCleanups.add(fn);
          return () => occurrenceCleanups.delete(fn);
        }
        /** Expire this occurrence before releasing child views and hooks. Remove its parent cleanup
         * entry so explicit unmount and parent disposal compose. */
        function unmount() {
          if (!mounted) {
            return;
          }
          mounted = false;
          // Revoke scheduled and exact reactions before any provider cleanup can re-enter.
          localFrame?.dispose();
          parentScope.delete(unmount);
          release(occurrenceCleanups);
        }
        parentScope.add(unmount);
        if (mountedBlock && !runtime.retrieved) {
          onClose(mountedBlock(host, surface, ref));
        }
        /** Obtain this occurrence's share of the registry/Window frame only on demand. */
        function acquireFrameScope() {
          requireMounted();
          if (!localFrame) {
            const window = host.ownerDocument?.defaultView;
            if (!window) throw Error('Deferred presentation requires a mounted browser Window');
            localFrame = environments.scope(window, disposeFailedSurface);
          }
          return localFrame;
        }
        const propertyLayoutKey = {};
        const overrideTarget = context?.occurrence?.target ?? root;
        const useOverride = ref.id === overrideTarget.id && ref.owner === overrideTarget.owner;
        const properties =
          semantics &&
          host.ownerDocument &&
          runtime.blockPropertiesEnabled !== false &&
          runtime.retrieved?.blockPropertiesEnabled !== false &&
          (runtime.retrieved || runtime.blockProperties)
            ? mountPropertyPresentation(
                semantics,
                effects,
                {
                  runtime,
                  ref,
                  parent: visualParent,
                  deferLateLayout(apply) {
                    const phase = environments.phase(host.ownerDocument.defaultView!);
                    if (phase !== 'measure' && phase !== 'paint') return false;
                    acquireFrameScope().enqueue('layout', propertyLayoutKey, apply);
                    return true;
                  },
                  context: useOverride ? context : { defaults: context?.defaults },
                },
                onClose,
                disposeFailedSurface,
              )
            : undefined;
        let hasPresentationSurface = false;
        let cachedEditor: Editor | undefined;
        const targets = (role: string) => {
          requireMounted();
          return runtime.targets(ref, role);
        };
        /** Mount one child at the caller's sibling boundary, or append by default.
         * Insert the wrapper before mounting the child so its live DOM ranges
         * start in their final position. The parent scope owns occurrence cleanup. */
        function mountChildInNewWrapper(child: Ref, element: HTMLElement, before: ChildNode | null = null) {
          const wrapper = host.ownerDocument.createElement('div');
          wrapper.dataset.block = child.id;
          element.insertBefore(wrapper, before);
          return {
            element: wrapper,
            releaseOccurrence: mount(
              child,
              wrapper,
              childAncestors,
              occurrenceCleanups,
              properties?.descendants,
            ),
          };
        }
        // One subscription coordinates all role lists of this parent occurrence.
        // A move publishes both endpoints together, including the inverse during Undo.
        type RoleListener = (change: RelationshipChange) => void;
        let structure:
          | {
              /** Per-role callbacks reconciling changed child sequences in this parent occurrence. */
              roles: Map<string, Set<RoleListener>>;
              /** Occurrence callbacks notified after the relationship’s release and mount handling. */
              observers: Set<() => void>;
            }
          | undefined;
        /** Lazily subscribe once per parent occurrence. Notify listeners only for affected roles,
         * and run general observers after release-phase updates finish. */
        function structureListeners() {
          requireMounted();
          if (structure) {
            return structure;
          }
          const roles = new Map<string, Set<RoleListener>>();
          const observers = new Set<() => void>();
          structure = { roles, observers };
          if (runtime.subscribeStructure) {
            onClose(
              runtime.subscribeStructure(
                ref,
                /** Route a move by its two endpoint parents. An assembly already provides
                 * affected roles and an explicit release/mount phase. Running general
                 * observers after release would expose an incomplete DOM transition. */
                (change) => {
                  navigationSession?.cancel();
                  const affected = new Set<string>(change.phase ? change.roles : []);
                  if (!change.phase) {
                    for (const endpoint of [change.from, change.to]) {
                      if (endpoint.parent.owner === ref.owner && endpoint.parent.id === ref.id) {
                        affected.add(endpoint.role);
                      }
                    }
                  }
                  for (const role of affected) {
                    for (const update of roles.get(role) ?? []) {
                      update(change);
                    }
                  }
                  if (change.phase === 'release') {
                    return;
                  }
                  for (const fn of [...observers]) {
                    if (!live || !mounted) {
                      return;
                    }
                    fn();
                  }
                },
                disposeFailedSurface,
              ),
            );
          }
          return structure;
        }
        function subscribeRole(role: string, receive: RoleListener) {
          const { roles } = structureListeners();
          const listeners = roles.get(role) ?? new Set<RoleListener>();
          listeners.add(receive);
          roles.set(role, listeners);
          return () => listeners.delete(receive);
        }
        // Compose the host's selection gate with the registered provider's
        // entry obligation. The solver continues to validate the native path.
        let roleGate: Activate | undefined, providerGate: Activate | undefined;
        let registered = false;
        function registerEntryGate() {
          if (!navigationSession || registered) return;
          registered = true;
          onClose(navigationSession.gate(ref, async (child, signal) => {
            if (signal.aborted) return;
            if (roleGate) await roleGate(child, signal);
            if (!signal.aborted) await providerGate?.(child, signal);
          }));
        }
        view({
          get frame() {
            return acquireFrameScope();
          },
          host,
          occurrence: surface,
          presentBlockProperties(target) {
            requireMounted();
            properties?.present(target);
            hasPresentationSurface = true;
          },
          ref,
          retrieved: runtime.retrieved,
          targets,
          onStructure: (fn) => {
            structureListeners().observers.add(fn);
          },
          settings: () => {
            requireMounted();
            return runtime.settings?.(ref) ?? {};
          },
          navigation: navigationSession && {
            move(intent, gap, column) {
              requireMounted();
              return navigationSession.move(ref, intent, gap, column);
            },
            leave(advance) {
              requireMounted();
              return navigationSession.move(
                ref,
                { direction: advance ? 'right' : 'left', advance },
                0,
              );
            },
            enter(child) {
              requireMounted();
              const parent = child.owner === ref.owner && graph.parent(child)?.parent;
              if (!parent || parent.id !== ref.id || parent.owner !== ref.owner) {
                throw Error('Entry requires a direct child of the invoking Block');
              }
              return navigationSession.enter(child, runtime.revision, ref);
            },
            remember(gap) {
              requireMounted();
              navigationSession.remember(ref, gap, runtime.revision ?? -1);
            },
            gate(activate) {
              requireMounted();
              providerGate = activate;
              registerEntryGate();
            },
            target(target) {
              requireMounted();
              onClose(navigationSession.target(ref, target));
            },
          },
          movable: !runtime.retrieved && !!runtime.moveChild,
          moveChild(role, child, index) {
            requireMounted();
            if (!runtime.moveChild) {
              throw Error('Structural editing unavailable');
            }
            runtime.moveChild(ref, role, child, index);
          },
          /** Validate the child is still in this role before creating a wrapper. Detach the
           * individual mount both on explicit release and on a later role change that removes
           * it. */
          mountChild(role, child, element) {
            if (!targets(role).some((r) => r.id === child.id && r.owner === child.owner)) {
              throw Error('Child outside declared role');
            }
            const mountedChild = mountChildInNewWrapper(child, element);
            function releaseChild() {
              try {
                mountedChild.releaseOccurrence();
              } finally {
                mountedChild.element.remove();
              }
            }
            if (!runtime.subscribeStructure) {
              return releaseChild;
            }
            const forget = subscribeRole(role, (change) => {
              if (change.phase) {
                if (change.phase === 'release' && !targets(role).some((r) => r.id === child.id)) {
                  detach();
                }
              } else if (
                change.child.id === child.id &&
                change.child.owner === child.owner &&
                (change.to.role !== role ||
                  change.to.parent.id !== ref.id ||
                  change.to.parent.owner !== ref.owner)
              ) {
                detach();
              }
            });
            function detach() {
              forget();
              releaseChild();
            }
            return detach;
          },
          markStyles: () => [...styles.values()],
          standoffPresentation:
            options.semanticPresentation === false
              ? undefined
              : {
                  lookup(type) {
                    requireMounted();
                    return renderers.lookup(type);
                  },
                  segment(id) {
                    requireMounted();
                    const semantic =
                      runtime.semantics ?? runtime.documentAuthority?.(ref).semantics;
                    const hit = semantic?.segment(id);
                    return hit?.segment.block === ref.id ? hit : undefined;
                  },
                },
          invalidate: (reason) => {
            if (mounted) {
              disposeFailedSurface(reason);
            }
          },
          /** Create one occurrence-checked editor lazily. The runtime retains authoritative
           * text and history when this occurrence unmounts. */
          editor: () => {
            requireMounted();
            return (cachedEditor ??= createOccurrenceEditorPort(
              runtime.editor(ref),
              requireMounted,
              onClose,
              disposeFailedSurface,
              dispose,
            ));
          },
          onClose,
          /** Populate a role inside this element. A static runtime mounts once. A live runtime
           * reconciles wrappers by qualified child identity up to a role-specific sentinel and
           * subscribes only to this parent/role. */
          children(role, element) {
            // Keep the established stripped-down host contract for static I1 views.
            if (!runtime.subscribeStructure || !element.ownerDocument) {
              for (const child of targets(role)) {
                mount(child, element, childAncestors, occurrenceCleanups, properties?.descendants);
              }
              return;
            }
            let releaseOrder: (() => void) | undefined;
            onClose(() => releaseOrder?.());
            const publishOrder = navigationSession?.rememberMountedRole
              ? (children: readonly Ref[], ordinals: ReadonlyMap<string, number>) => {
                  releaseOrder?.();
                  releaseOrder = navigationSession.rememberMountedRole(ref, role, children, ordinals);
                }
              : undefined;
            let swap: ReplaceChild<Ref> | undefined;
            const policy = role === 'content' && !runtime.retrieved
              ? options.contentPresentation?.(ref, (from, to) => swap?.(from, to) ?? 'stale') : undefined;
            if (policy) onClose(() => { swap = undefined; policy.close(); });
            const readDisplayed = () => {
              const all = targets(role);
              publishOrder?.(all, new Map(all.map((child, i) => [JSON.stringify([child.owner, child.id]), i])));
              return policy?.project(all) ?? all;
            };
            function mountDisplayed(child: Ref, parent: HTMLElement, before: ChildNode | null) {
              if (!policy?.panel(child)) return mountChildInNewWrapper(child, parent, before);
              const shell = parent.ownerDocument.createElement('div');
              parent.insertBefore(shell, before);
              const body = mountChildInNewWrapper(child, shell);
              const release = policy.decorate(child, body.element);
              return { element: shell, releaseOccurrence() { release(); body.releaseOccurrence(); } };
            }
            /* <site id="viewport.root-content-role-demand" contributes="assertion:ViewportWholeBlockPresentation"/> */
            if (options.documentViewport && typeof ResizeObserver !== 'undefined' &&
                ref.owner === root.owner && ref.id === root.id && role === 'content' &&
                runtime.type(root) === 'core/document@1') {
              const viewport = mountBlockViewport({
                host: element, scroll: surface, frame: acquireFrameScope(), mountChild: mountDisplayed,
              });
              swap = viewport.replacePresentedChild;
              onClose(viewport.close);
              roleGate = child => {
                if (!policy || policy.enter(child) === 'applied') viewport.reveal(child);
              };
              registerEntryGate();
              const sync = (change?: RelationshipChange) =>
                viewport.setChildren(readDisplayed(), change?.phase === 'release');
              options.documentViewport(viewport);
              sync();
              subscribeRole(role, sync);
              return;
            }
            if (policy) {
              roleGate = child => { policy.enter(child); };
              registerEntryGate();
            }
            const reconcileRoleChildren = mountOrderedRoleChildren(
              role,
              element,
              policy ? readDisplayed : () => targets(role),
              (child, before) => mountDisplayed(child, element, before),
              policy ? undefined : publishOrder,
              policy ? replace => { swap = replace; } : undefined,
            );
            subscribeRole(role, reconcileRoleChildren);
          },
        });
        if (properties && !hasPresentationSurface)
          properties.present({ content: host, semantics: host });
        return unmount;
      }
      /** Unwind acquired resources in reverse order. Attempt all disposals and aggregate failures
       * after clearing the scope. */
      function release(occurrenceCleanups: Set<() => void>) {
        const failures: unknown[] = [];
        for (const fn of [...occurrenceCleanups].reverse()) {
          try {
            fn();
          } catch (reason) {
            failures.push(reason);
          }
        }
        occurrenceCleanups.clear();
        if (failures.length) {
          throw new AggregateError(failures, 'view disposal failed');
        }
      }
      /** A failed projection may be stale despite a committed Document revision. Dispose it and
       * show a recovery notice even if a cleanup fails. */
      function disposeFailedSurface(reason: unknown) {
        if (!live) {
          return;
        }
        try {
          dispose();
        } finally {
          const alert = surface.ownerDocument.createElement('p');
          alert.setAttribute('role', 'alert');
          alert.textContent = 'Editor view is stale. Reopen it to recover. ' + String(reason);
          staleNotice = alert;
          surface.replaceChildren(alert);
        }
      }
      /** Mark the whole mount expired before nested cleanup and DOM removal. A repeated
       * disposal also removes any stale-view notice left by a prior error. */
      function dispose() {
        if (!live) {
          staleNotice?.remove();
          staleNotice = undefined;
          return;
        }
        live = false;
        try {
          release(cleanups);
        } finally {
          surface.replaceChildren();
        }
      }
      try {
        if (runtime.onClose) {
          cleanups.add(runtime.onClose(dispose));
        }
        for (const asset of presentationAssets) cleanups.add(environments.acquireStylesheet(surface, asset));
        mount(root, surface, new Set(), cleanups);
      } catch (error) {
        dispose();
        throw error;
      }
      return dispose;
    },
  };
  return registry;
}
