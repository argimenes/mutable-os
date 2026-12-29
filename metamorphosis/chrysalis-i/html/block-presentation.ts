/** Bind the headless Block Property resolver to a mounted visual parent and its children.
 * The view registry owns effect factories. Each mount owns contributions, listeners and
 * their disposers. Live content and saved fragments use the same interpretation and DOM effects.
 *
 * Glossary
 * [Block](../../ontology/glossary.md#concept-block) — owner-qualified semantic source.
 * [Occurrence](../../ontology/glossary.md#term-occurrence) — one mounted presentation with its own overrides.
 * [Publication](../../ontology/glossary.md#term-publication) — observers read a coherent revision after installation.
 */
import { Channel } from '../shared/publication.ts';
import {
  equalSemanticValues,
  resolveBlockProperties,
  selectInheritableBlockProperties,
} from '../index.ts';
import type {
  BlockPresentationContext,
  Ref,
  InstalledVocabulary,
  ResolvedBlockProperty,
  RetrievedBlock,
  Runtime,
} from '../sdk.ts';

export type { BlockPresentationContext } from '../sdk.ts';

/** The content surface receives typography/colour. The semantic wrapper can express
 * heading level without replacing the editable surface's existing textbox role. */
export interface BlockEffectSurface {
  /** Actual content element, including the .flow element of the Text presenter. */
  readonly content: HTMLElement;
  /** Report a layout-affecting visual change to the owning Text occurrence after the effect writes. */
  invalidateLayout?(): void;
  /** If another consumer is measuring or painting, retain this effect update for
   * the next layout phase. False permits the existing immediate update. */
  deferLateLayout?(apply: () => void): boolean;
  /** Accessible wrapper for this occurrence. May equal content for a structural Block. */
  readonly semantics: HTMLElement;
}
/** Install one effective visual value. Provenance inspection uses the semantic resolver.
 * A same-value origin change updates semantic consumers without reinstalling geometry. */
export type BlockPropertyEffect = (
  surface: BlockEffectSurface,
  property: Pick<ResolvedBlockProperty, 'type' | 'group' | 'value'>,
) => () => void;

type PropertySource = Pick<Runtime, 'type'> &
  Partial<
    Pick<
      Runtime,
      | 'blockProperties'
      | 'subscribeBlockProperties'
      | 'blockPropertiesEnabled'
      | 'parent'
      | 'subscribeStructure'
    >
  > & {
    /** Pinned saved source available only in an independently mounted occurrence. */
    readonly retrieved?: RetrievedBlock;
  };
type InheritedChange = (changed: readonly ResolvedBlockProperty[]) => void;
type Own = (release: () => void) => void;

/** Equal visual values can carry different immutable source information. */
function sameVisualValue(a: ResolvedBlockProperty | undefined, b: ResolvedBlockProperty) {
  return a === b || (a?.type === b.type && equalSemanticValues(a.value, b.value));
}

/** Current inherited slots at a visual boundary. Notify children of the exact changing
 * contributions, including both sides of a replacement by a different type in one group. */
export class VisualPropertyParent {
  /** Only inheritable results are retained, in canonical group order. */
  #slots: readonly ResolvedBlockProperty[] = [];
  /** Only mounted immediate children or a direct source mount are listening. */
  #listeners = new Channel<readonly ResolvedBlockProperty[]>();
  /** Read the immutable, applicable contributions retained for visual children at this revision. */
  readInheritedProperties() {
    return this.#slots;
  }
  subscribeInheritedChanges(changed: InheritedChange) {
    return this.#listeners.registerListener(changed);
  }
  /** Notify mounted children only when meaning, value or provenance changes in an inheritable slot. */
  publishInheritedChanges(next: readonly ResolvedBlockProperty[]) {
    const changed: ResolvedBlockProperty[] = [];
    const previous = new Map(this.#slots.map((item) => [item.group, item]));
    for (const winner of next) {
      const prior = previous.get(winner.group);
      previous.delete(winner.group);
      if (
        sameVisualValue(prior, winner) &&
        JSON.stringify(prior?.provenance) === JSON.stringify(winner.provenance)
      )
        continue;
      if (prior && prior.type !== winner.type) changed.push(prior);
      changed.push(winner);
    }
    changed.push(...previous.values());
    this.#slots = next;
    if (changed.length)
      this.#listeners.notifyEligibleListeners(
        changed,
        () => {},
        () => {},
      );
  }
}

/** Release every acquisition in reverse order, including when another provider's cleanup fails. */
function releasePresentationResources(releases: (() => void)[]) {
  const failures: unknown[] = [];
  while (releases.length) {
    try {
      releases.pop()!();
    } catch (error) {
      failures.push(error);
    }
  }
  if (failures.length)
    throw new AggregateError(failures, 'Block Property presentation release failed');
}

interface MountPropertySource {
  /** Shared layout-phase safeguard for structural views without a Text coordinator. */
  deferLateLayout?(apply: () => void): boolean;
  /** Borrow only while the parent view's lifetime is live. */
  readonly runtime: PropertySource;
  /** Source being presented, possibly as an isolated root. */
  readonly ref: Ref;
  /** Effective context of the actual visual parent for nested occurrences. */
  readonly parent?: VisualPropertyParent;
  /** Mount defaults plus overrides for this occurrence, when supplied. */
  readonly context?: BlockPresentationContext;
}

/** Observe one current Block. Cache the entity list until its own change signal. Recompute
 * inherited winners only for applicable incoming groups not masked by intrinsic, entity or
 * occurrence values. Reuse this operation for a mounted view and for an unmounted ancestor
 * on the path of an independently mounted live Block. */
function observeEffectiveProperties(
  registry: InstalledVocabulary,
  source: MountPropertySource,
  receive: (winners: readonly ResolvedBlockProperty[]) => void,
  own: Own,
  fail: (reason: unknown) => void,
) {
  const { runtime, ref, parent, context } = source;
  const descendants = new VisualPropertyParent();
  const blockType = runtime.type(ref);
  const capabilities = registry.block(blockType).capabilities;
  const readEntity = () =>
    runtime.retrieved?.blockProperties ?? runtime.blockProperties?.(ref) ?? [];
  let entity = readEntity();
  // Intrinsic, entity and placement winners shield this group from changes in the parent.
  let masked = new Set<string>();
  let live = true;
  own(() => {
    live = false;
  });

  function resolveCurrentOccurrence() {
    if (!live) return;
    const placement = context?.occurrence;
    const winners = resolveBlockProperties(registry, {
      target: ref,
      blockType,
      entity,
      inherited: parent?.readInheritedProperties() ?? runtime.retrieved?.inheritedBlockProperties,
      defaults: context?.defaults,
      onIntrinsicFailure: context?.onProviderFailure,
      occurrence: placement && { id: placement.id, properties: placement.properties() },
    });
    if (!live) return;
    masked = new Set(
      winners
        .filter((winner) => ['intrinsic', 'entity', 'occurrence'].includes(winner.provenance.layer))
        .map((item) => item.group),
    );
    receive(winners);
    if (live)
      descendants.publishInheritedChanges(selectInheritableBlockProperties(registry, winners));
  }
  function refreshObservedSource() {
    try {
      resolveCurrentOccurrence();
    } catch (error) {
      fail(error);
    }
  }
  if (parent)
    own(
      parent.subscribeInheritedChanges((changes) => {
        if (
          changes.some(
            (item) =>
              !masked.has(item.group) &&
              registry
                .blockProperty(item.type)
                ?.appliesTo.some((capability) => capabilities.includes(capability)),
          )
        ) {
          refreshObservedSource();
        }
      }),
    );
  if (runtime.subscribeBlockProperties)
    own(
      runtime.subscribeBlockProperties(
        ref,
        () => {
          entity = readEntity();
          refreshObservedSource();
        },
        fail,
      ),
    );
  if (context?.occurrence?.subscribe) own(context.occurrence.subscribe(refreshObservedSource));
  resolveCurrentOccurrence();
  return descendants;
}

/** A directly mounted live Block takes its source ownership path as its initial visual
 * context. Replacing an edge rebuilds that path only. Other structural publications do
 * not cause a cascade. An already mounted visual child or saved fragment bypasses this lookup. */
function observeSourceAncestors(
  registry: InstalledVocabulary,
  source: MountPropertySource,
  own: Own,
  fail: (reason: unknown) => void,
) {
  const { runtime, ref, context } = source;
  const effective = new VisualPropertyParent();
  const releases: (() => void)[] = [];
  own(() => releasePresentationResources(releases));
  const ownEdge: Own = (release) => {
    releases.push(release);
  };
  function bindSourceOwnershipPath() {
    releasePresentationResources(releases);
    const ancestry: Ref[] = [];
    let child = ref;
    for (
      let owner = runtime.parent?.(child)?.parent;
      owner;
      owner = runtime.parent?.(child)?.parent
    ) {
      if (owner.owner !== ref.owner) break;
      const edgeChild = child;
      const edgeParent = owner;
      ancestry.push(owner);
      if (runtime.subscribeStructure)
        ownEdge(
          runtime.subscribeStructure(
            owner,
            (change) => {
              if (!change.phase && change.child.id !== edgeChild.id) return;
              const current = runtime.parent?.(edgeChild)?.parent;
              if (current?.id !== edgeParent.id || current.owner !== edgeParent.owner)
                bindSourceOwnershipPath();
            },
            fail,
          ),
        );
      child = owner;
    }
    let parent: VisualPropertyParent | undefined;
    for (const ancestor of ancestry.reverse()) {
      parent = observeEffectiveProperties(
        registry,
        { runtime, ref: ancestor, parent, context: { defaults: context?.defaults } },
        () => {},
        ownEdge,
        fail,
      );
    }
    effective.publishInheritedChanges(parent?.readInheritedProperties() ?? []);
    if (parent) {
      const nearest = parent;
      ownEdge(
        nearest.subscribeInheritedChanges(() =>
          effective.publishInheritedChanges(nearest.readInheritedProperties()),
        ),
      );
    }
  }
  bindSourceOwnershipPath();
  return effective;
}

/** Attach shared effects to one live or detached Block. A presenter chooses the direct
 * content and semantic surface after building its DOM. Acquire cleanup before invoking
 * any external provider so a failing mount relinquishes its previously installed effects. */
export function mountPropertyPresentation(
  registry: InstalledVocabulary,
  effects: ReadonlyMap<string, BlockPropertyEffect>,
  source: MountPropertySource | {
    /** A singleton has immutable entity values and no inherited parent. */
    independent: import('../sdk.ts').BlockPropertyResolutionInput;
    context?: never;
    deferLateLayout?: never;
  },
  onClose: Own,
  fail: (reason: unknown) => void,
) {
  const installed = new Map<
    string,
    {
      /** Latest offered value, retained after provider failure to avoid unrelated retries. */
      property: ResolvedBlockProperty;
      /** Cleanup of a successfully installed binding. */
      release?: () => void;
    }
  >();
  let winners: readonly ResolvedBlockProperty[] = [];
  let surface: BlockEffectSurface | undefined;
  let closed = false;
  onClose(() => {
    closed = true;
    const all = Array.from(installed.values(), (entry) => () => entry.release?.());
    installed.clear();
    releasePresentationResources(all);
  });
  /** Diagnostics observe a retired or uninstalled effect. They cannot dispose an unrelated view. */
  function reportEffectFailure(type: string, error: unknown) {
    try {
      source.context?.onProviderFailure?.(type, error);
    } catch {
      // The diagnostic hook is an observer of this provider-local failure.
    }
  }
  function paintWinners() {
    if (!surface || closed) return;
    function signalMetricDamage(key: string) {
      if (registry.blockProperty(key)?.invalidates?.includes('geometry'))
        surface?.invalidateLayout?.();
    }
    const remaining = new Set(installed.keys());
    for (const winner of winners) {
      const effect = effects.get(winner.type);
      if (!effect) continue;
      remaining.delete(winner.group);
      const previous = installed.get(winner.group);
      if (sameVisualValue(previous?.property, winner)) continue;
      installed.delete(winner.group);
      if (previous) signalMetricDamage(previous.property.type);
      signalMetricDamage(winner.type);
      try {
        previous?.release?.();
      } catch (error) {
        reportEffectFailure(previous!.property.type, error);
      }
      if (closed) return;
      let release: () => void;
      try {
        release = effect(surface, winner);
      } catch (error) {
        // Retain the failed value as a comparison key. Unrelated refreshes do not
        // retry it. A different value or a new occurrence gets a fresh binding.
        if (!closed) installed.set(winner.group, { property: winner });
        reportEffectFailure(winner.type, error);
        continue;
      }
      if (closed) {
        release();
        return;
      }
      installed.set(winner.group, { property: winner, release });
    }
    for (const group of remaining) {
      const prior = installed.get(group)!;
      installed.delete(group);
      signalMetricDamage(prior.property.type);
      try {
        prior.release?.();
      } catch (error) {
        reportEffectFailure(prior.property.type, error);
      }
    }
  }
  /** Preserve the synchronous visual contract outside a running read/paint phase.
   * During either phase, declare metric damage before deferring the DOM writes so
   * another consumer cannot mistake the superseded projection for current geometry. */
  function reconcileWinnerEffects() {
    if (!surface || closed) return;
    if (!(surface.deferLateLayout ?? source.deferLateLayout)?.(paintWinners)) {
      paintWinners();
      return;
    }
    if (!surface.invalidateLayout) return;
    const contributesMetrics = (type: string) =>
      effects.has(type) && registry.blockProperty(type)?.invalidates?.includes('geometry');
    const remaining = new Map(installed);
    for (const winner of winners) {
      const previous = remaining.get(winner.group);
      remaining.delete(winner.group);
      if (
        !sameVisualValue(previous?.property, winner) &&
        (contributesMetrics(winner.type) ||
          (previous && contributesMetrics(previous.property.type)))
      ) {
        surface.invalidateLayout();
        return;
      }
    }
    if ([...remaining.values()].some((entry) => contributesMetrics(entry.property.type)))
      surface.invalidateLayout();
  }
  // Independent descriptors have no structural parent or change feed.
  // Resolve once, then use the ordinary winner paint and cleanup path.
  function observeProperties(input: MountPropertySource) {
    const parent = input.parent ??
      (!input.runtime.retrieved && input.runtime.blockProperties
        ? observeSourceAncestors(registry, input, onClose, fail)
        : undefined);
    return observeEffectiveProperties(registry, { ...input, parent }, next => {
      winners = next;
      reconcileWinnerEffects();
    }, onClose, fail);
  }
  const descendants = 'independent' in source
    ? new VisualPropertyParent() : observeProperties(source);
  if ('independent' in source) winners = resolveBlockProperties(registry, source.independent);
  return {
    descendants,
    /** Read inherited effects for a newly mounted independent child. Its
     * parent has immutable descriptors until this placement is withdrawn. */
    inherited: () => selectInheritableBlockProperties(registry, winners),
    /** Select the direct content and accessible wrapper exactly once for this view. */
    present(target: BlockEffectSurface) {
      if (surface) throw Error('Block Property surface already selected');
      surface = target;
      reconcileWinnerEffects();
    },
  };
}
