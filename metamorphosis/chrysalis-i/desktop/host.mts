/** Host provider-defined instances with optional surfaces, scoped commands and revocable
 * contextual exports. The host's only persistent knowledge is instance identity, routes,
 * placement and provider-owned JSON. Source and keyboard focus have separate lifetimes.
 *
 * Glossary
 * [Application](../../ontology/glossary.md#concept-application) — independent runtime participant.
 * [Lease](../../ontology/glossary.md#term-lease) — access expiring with its owner.
 */
import { validateArrangement } from './arrangement.mts';
import { commandRegistry } from '../application/commands.mts';
import { inputGateway } from '../application/input.ts';
import type {
  ApplicationContext,
  ApplicationDefinition,
  ApplicationInstance,
  Arrangement,
  EndReason,
  HostedWindow,
  HostOptions,
  LaunchInput,
  OpenRequest,
  SavedInstance,
} from './contracts.mts';
// Only the host can exchange a published handle for a port under a borrower's actual
// lifetime. Weak keys release factories with their last publication or registration.
const scopedFactories = new WeakMap<object, (lifetime: AbortSignal) => unknown>();
export type * from './contracts.mts';
/** Create an empty host. Registration never allocates a Document, starts a provider or mounts a Window. */
export function createApplicationHost(options: HostOptions = {}) {
  const definitions = new Map<string, ApplicationDefinition>();
  const dormant = new Map<string, SavedInstance>();
  const catalogue = commandRegistry(),
    gateway = inputGateway<
      {
        /** Normalised physical key packet admitted by the shell. */
        gesture: string;
      },
      string
    >();
  const registrations = new Map<string, symbol>();
  const shortcuts = new Map<string, ApplicationDefinition[]>();
  const report = options.report ?? ((reason: unknown) => console.error(reason));
  type Resident = {
    /** Stable arrangement identity, reusable only after this generation retires. */
    id: string;
    /** Definition admitted at launch. */
    definition: ApplicationDefinition;
    /** Cancels this instance, including an unfinished start. */
    life: AbortController;
    /** Cancels the pinned publication independently of a guarded participant's own work. */
    borrowing: AbortController;
    /** Expires all optional inspectors of this publication when the source changes. */
    publication: AbortController;
    /** Instance-owned cleanup in acquisition order. */
    releases: Array<() => void>;
    /** Registry scope grants command entry to this instance only. */
    commands: ReturnType<typeof catalogue.applicationScope>;
    /** Physical gesture to local command key, queried only for focus and source. */
    gestures: Map<string, string>;
    /** Initial arrangement and optional transient provider arguments. */
    input: LaunchInput;
    /** Present only after successful startup. */
    instance?: ApplicationInstance;
    /** One optional primary presentation. */
    window?: HostedWindow;
    /** Current publication, staged until startup commits. */
    ports?: ReadonlyMap<string, unknown>;
    /** Exact source generation captured at launch. */
    pinned?: Resident;
  };
  const live = new Map<string, Resident>();
  let focused: string | undefined,
    source: Resident | undefined,
    closing = false;
  const discover = () => [...definitions.values()];
  function requireLive(row: Resident) {
    row.life.signal.throwIfAborted();
    if (live.get(row.id) !== row) throw Error('Application expired');
  }

  /** Detach one provider's JSON at a publication boundary. The host never interprets it. */
  function capture(row: Resident): SavedInstance {
    const state = row.instance?.capture ? row.instance.capture() : row.input.state;
    return {
      id: row.id,
      definition: row.definition.key,
      state: state === undefined ? undefined : JSON.parse(JSON.stringify(state)),
      routes: [...(row.instance?.routes?.() ?? row.input.routes ?? [])],
      bounds: row.window?.bounds() ?? row.input.bounds,
      sourceId: row.pinned?.id ?? row.input.sourceId,
      ...(row.borrowing.signal.aborted ? { sourceExpired: true } : {}),
    };
  }

  /** Revoke the outgoing publication before freeing its backing surface. A borrower with
   * a close guard keeps its independent work and sees its borrowed operations expire. */
  function expireBorrowers(publisher: Resident) {
    publisher.publication.abort();
    publisher.publication = new AbortController();
    for (const peer of [...live.values()]) {
      if (peer.pinned !== publisher || peer.borrowing.signal.aborted) continue;
      peer.borrowing.abort();
      try {
        if (!peer.instance?.canClose && !peer.instance?.dirty?.()) retire(peer, 'source');
      } catch (error) {
        report(error);
      } // A failed guard keeps the independent instance alive.
    }
  }

  /** Release one admitted generation. Group closure calls this in dependent-first order. */
  function retire(row: Resident, reason: EndReason) {
    if (live.get(row.id) !== row) return;
    live.delete(row.id);
    expireBorrowers(row);
    if (source === row) source = undefined;
    if (focused === row.id) focused = undefined;
    row.borrowing.abort();
    row.life.abort();
    const releases = [() => row.instance?.dispose?.(reason), ...row.releases.reverse()];
    for (const release of releases)
      try {
        release();
      } catch (error) {
        report(error);
      }
    row.ports = undefined;
  }
  function selectSource(next: Resident | undefined) {
    if (source === next) return;
    const previous = source;
    source = next;
    if (previous) expireBorrowers(previous);
  }
  function focus(id: string) {
    const row = live.get(id);
    if (!row?.instance) return;
    const changed = focused !== id;
    focused = id;
    if (row.ports) selectSource(row);
    if (changed) row.window?.activate();
  }
  function own(row: Resident, release: () => void) {
    if (row.life.signal.aborted) release();
    else row.releases.push(release);
  }
  async function execute(key: string, id = focused) {
    const row = id && live.get(id);
    const owner = row && row.commands.available(key) ? row : source;
    if (!owner || !owner.commands.available(key)) throw Error('Unavailable command: ' + key);
    return owner.commands.execute(key);
  }

  /** Dispatch physical input in the established gateway fallback. Each packet looks up at
   * most two resident scopes, regardless of the number of unrelated Documents or instances. */
  function route(gesture: string) {
    return gateway.route({ gesture }, focused ?? '', () => {
      for (const row of [focused ? live.get(focused) : undefined, source]) {
        const key = row?.gestures.get(gesture);
        if (!row || !key || !row.commands.available(key)) continue;
        try {
          void Promise.resolve(row.commands.execute(key)).catch(report);
        } catch (error) {
          report(error);
        }
        return 'consume';
      }
      const launchable = shortcuts
        .get(gesture)
        ?.find((def) => !def.requires?.some((key) => !source?.ports?.has(key)));
      if (!launchable) return 'delegate';
      void launch(launchable.key).catch(report);
      return 'consume';
    });
  }

  /** Reserve identity synchronously. Until start returns, publication and focus are staged.
   * A late provider result is disposed without reviving an already cancelled generation. */
  function launch(key: string, input: LaunchInput = {}) {
    return startApplication(key, input, true);
  }
  /** Recovery starts all publishers and borrowers in the background, then installs the
   * saved context once. Intermediate presentation order must never expire restored peers. */
  async function startApplication(
    key: string,
    input: LaunchInput,
    takeFocus: boolean,
  ): Promise<string> {
    if (closing) throw Error('Application host is closing');
    const definition = definitions.get(key);
    if (!definition) throw Error('Unavailable Application: ' + key);
    const id = input.id ?? crypto.randomUUID();
    if (!id || (dormant.has(id) && dormant.get(id)?.definition !== key))
      throw Error('Reserved Application identity');
    const retained = dormant.get(id);
    if (retained) input = structuredClone(retained);
    const existing =
      definition.singleton && [...live.values()].find((r) => r.definition === definition);
    if (existing) {
      if (input.id && input.id !== existing.id)
        throw Error('Conflicting singleton instance identity');
      if (!existing.instance) throw Error('Application is starting');
      if (takeFocus) focus(existing.id);
      return existing.id;
    }
    if (live.has(id)) throw Error('Duplicate Application instance');
    const pinned = definition.requires?.length
      ? input.sourceId
        ? live.get(input.sourceId)
        : source
      : undefined;
    if (
      !input.sourceExpired &&
      definition.requires?.some((k) => !pinned?.instance || !pinned.ports?.has(k))
    )
      throw Error('Unavailable contextual capabilities: ' + definition.requires.join(', '));
    const row: Resident = {
      id,
      input,
      definition,
      life: new AbortController(),
      borrowing: new AbortController(),
      publication: new AbortController(),
      releases: [],
      commands: catalogue.applicationScope(),
      gestures: new Map(),
      pinned,
    };
    if (input.sourceExpired) row.borrowing.abort();
    live.set(id, row);
    own(row, () => row.window?.close());
    const ctx: ApplicationContext = {
      id,
      signal: row.life.signal,
      get sourceSignal() {
        return !definition.requires?.length && source
          ? AbortSignal.any([row.life.signal, source.publication.signal])
          : row.borrowing.signal;
      },
      discover,
      window(bounds) {
        requireLive(row);
        if (!options.present) throw Error('No presentation host');
        if (!row.window) {
          // A presenter may synchronously report activation while mounting. Only the
          // published surface of this exact generation may deliver physical events.
          let mounted: HostedWindow | undefined;
          const isMounted = () => !!mounted && live.get(id) === row && row.window === mounted;
          mounted = options.present({
            id,
            title: definition.title,
            icon: definition.icon,
            bounds: input.bounds ?? bounds,
            focus: () => {
              if (isMounted()) focus(id);
            },
            close: () => {
              if (isMounted()) void close(id).catch(report);
            },
          });
          row.window = mounted;
        }
        const surface = row.window;
        return {
          body: surface.body,
          bounds: () => surface.bounds(),
          activate() {
            requireLive(row);
            if (row.instance && row.window === surface) focus(id);
          },
          close() {
            if (row.window !== surface) return;
            row.window = undefined;
            surface.close();
          },
        };
      },
      own(release) {
        own(row, release);
      },
      bind(command) {
        requireLive(row);
        if (command.gesture && row.gestures.has(command.gesture))
          throw Error('Duplicate scoped gesture');
        own(row, row.commands.register(command.key, command));
        if (command.gesture) row.gestures.set(command.gesture, command.key);
      },
      execute: async (k) => {
        requireLive(row);
        return row.commands.execute(k);
      },
      publish(ports) {
        requireLive(row);
        if (
          ports &&
          row.ports &&
          ports.size === row.ports.size &&
          [...ports].every(([key, entry]) => row.ports!.has(key) && row.ports!.get(key) === entry)
        )
          return;
        if (row.instance) expireBorrowers(row);
        row.ports = ports && new Map(ports);
        if (!row.instance) return;
        if (ports) selectSource(row);
        else if (source === row) selectSource(undefined);
      },
      capability(name) {
        requireLive(row);
        if (row.borrowing.signal.aborted) return undefined;
        const offer = (row.pinned ?? source)?.ports?.get(name);
        const factory =
          typeof offer === 'object' && offer !== null ? scopedFactories.get(offer) : undefined;
        return factory ? factory(ctx.sourceSignal) : offer;
      },
      launch: (k, i) => {
        requireLive(row);
        return launch(k, i);
      },
      open: (request) => {
        requireLive(row);
        return open(request);
      },
      close: async () => {
        requireLive(row);
        return close(id);
      },
    };
    try {
      const instance = await definition.start(ctx, input);
      if (row.life.signal.aborted) {
        instance.dispose?.('failed');
        throw Error('Application startup cancelled');
      }
      row.instance = instance;
      dormant.delete(id);
      if (takeFocus) focus(id);
      return id;
    } catch (error) {
      retire(row, 'failed');
      if (focused) live.get(focused)?.window?.activate();
      throw error;
    }
  }
  /** Select among declared resource handlers. Prefer the focused participant, then the source, then registration order. */
  async function open(request: OpenRequest) {
    const candidates = discover().filter((d) => d.handles?.includes(request.kind));
    if (!candidates.length) throw Error('No installed handler for ' + request.kind);
    let row = [focused ? live.get(focused) : undefined, source, ...live.values()].find(
      (r): r is Resident => !!r?.instance && candidates.includes(r.definition),
    );
    if (!row) row = live.get(await launch(candidates[0].key));
    if (!row?.instance?.open) throw Error('Resource handler unavailable');
    focus(row.id);
    await row.instance.open(request);
  }
  function snapshot(): Arrangement {
    const records = new Map(dormant);
    for (const row of live.values())
      if (row.definition.persistent !== false && row.instance) records.set(row.id, capture(row));
    return {
      schema: 2,
      instances: structuredClone([...records.values()]),
      focused,
      sourceId: source?.id,
    };
  }
  /** Discover the transitive dependants at a lifecycle boundary. Children retire before
   * their publishers so provider cleanup may still use local presentation data. */
  function dependentClosure(roots: Resident[]) {
    const visited = new Set<Resident>(),
      ordered: Resident[] = [];
    function visit(row: Resident) {
      if (visited.has(row)) return;
      visited.add(row);
      for (const child of live.values())
        if (child.pinned === row && !child.borrowing.signal.aborted) visit(child);
      ordered.push(row);
    }
    roots.forEach(visit);
    return ordered;
  }
  /** Capture guards' decision inputs before awaiting the first participant. Recheck
   * synchronously at retirement, including after any Workspace publication. A provider
   * that can change while already dirty supplies its own closeRevision. */
  async function approve(rows: Resident[]) {
    const ids = new Set(rows.map((r) => r.id));
    const decisions = rows.map((row) => ({
      row,
      instance: row.instance,
      dirty: row.instance?.dirty?.(),
      revision: row.instance?.closeRevision?.(),
    }));
    for (const row of rows) {
      const participant = row.instance;
      if (participant?.canClose ? !(await participant.canClose(ids)) : participant?.dirty?.())
        return undefined;
    }
    return () =>
      decisions.every(
        ({ row, instance, dirty, revision }) =>
          row.instance === instance &&
          instance?.dirty?.() === dirty &&
          instance?.closeRevision?.() === revision,
      );
  }
  /** Serialize vetoable group changes. A late cleanup handle cannot participate in a
   * newer generation while a guard or persistence operation awaits external work. */
  async function close(id: string) {
    if (closing) throw Error('Host lifecycle operation in progress');
    const row = live.get(id);
    if (!row) return true;
    closing = true;
    try {
      const rows = dependentClosure([row]);
      const approved = await approve(rows);
      if (!approved?.()) return false;
      for (const peer of rows) {
        retire(peer, 'close');
        dormant.delete(peer.id);
      }
      if (!focused) {
        const fallback = [...live.values()].filter((r) => r.instance).at(-1);
        if (fallback) focus(fallback.id);
      }
      return true;
    } finally {
      closing = false;
    }
  }
  async function shutdown(beforeRelease?: () => Promise<void>) {
    if (closing) throw Error('Shutdown in progress');
    closing = true;
    try {
      const rows = dependentClosure([...live.values()]);
      const approved = await approve(rows);
      if (!approved?.()) return false;
      if (beforeRelease) {
        await beforeRelease();
        if (!approved()) return false;
      }
      for (const row of rows) retire(row, 'shutdown');
      dormant.clear();
      return true;
    } finally {
      closing = false;
    }
  }
  /** Retry retained records after installation. Each failed or unsupported instance
   * remains recoverable. Presentation depth is restored without changing context. */
  async function retryUnavailable() {
    const started = await startRetainedApplications();
    if (!focused && started.length) focus(started.at(-1)!);
  }
  async function startRetainedApplications() {
    const started: string[] = [];
    const pending = new Map(dormant);
    while (pending.size) {
      const ready = [...pending.values()].filter(
        (r) => !r.sourceId || r.sourceExpired || !pending.has(r.sourceId),
      );
      if (!ready.length) {
        report(Error('Circular saved Application sources'));
        break;
      }
      for (const r of ready) {
        pending.delete(r.id);
        if (dormant.get(r.id) !== r || !definitions.has(r.definition)) continue;
        try {
          started.push(await startApplication(r.definition, r, false));
        } catch (error) {
          report(error);
        }
      }
    }
    return started;
  }
  /** Validate the entire incoming identity set before changing dormant state. */
  async function restore(layout: Arrangement) {
    validateArrangement(layout);
    const staged = new Map<string, SavedInstance>();
    for (const r of layout.instances) {
      if (dormant.has(r.id) || live.has(r.id)) throw Error('Invalid saved Application identity');
      staged.set(r.id, structuredClone(r));
    }
    for (const r of staged.values()) dormant.set(r.id, r);
    const started = await startRetainedApplications();
    if (layout.sourceId && live.get(layout.sourceId)?.ports)
      selectSource(live.get(layout.sourceId));
    if (layout.focused && live.has(layout.focused)) focus(layout.focused);
    else if (!focused && started.length) focus(started.at(-1)!);
    for (const r of staged.values())
      if (r.bounds) live.get(r.id)?.window?.restoreDepth?.(r.bounds.z);
  }
  async function withdraw(key: string) {
    const def = definitions.get(key);
    if (!def) return true;
    if (closing) throw Error('Host lifecycle operation in progress');
    closing = true;
    try {
      const rows = dependentClosure([...live.values()].filter((r) => r.definition === def));
      const approved = await approve(rows);
      if (!approved?.()) return false;
      const retained = rows
        .filter((r) => r.instance && r.definition.persistent !== false)
        .map(capture);
      for (const r of retained) dormant.set(r.id, r);
      definitions.delete(key);
      registrations.delete(key);
      if (def.launchGesture) {
        const remaining = shortcuts.get(def.launchGesture)?.filter((d) => d !== def) ?? [];
        if (remaining.length) shortcuts.set(def.launchGesture, remaining);
        else shortcuts.delete(def.launchGesture);
      }
      for (const row of rows) retire(row, 'withdraw');
      options.changed?.();
      return true;
    } finally {
      closing = false;
    }
  }
  function register(definition: ApplicationDefinition) {
    if (
      !definition.key ||
      !definition.title ||
      typeof definition.start !== 'function' ||
      definitions.has(definition.key)
    )
      throw Error('Invalid Application registration');
    definition = Object.freeze({
      key: definition.key,
      title: definition.title,
      icon: definition.icon,
      launcher: definition.launcher,
      singleton: definition.singleton,
      persistent: definition.persistent,
      launchGesture: definition.launchGesture,
      start: definition.start.bind(definition),
      requires: definition.requires && Object.freeze([...definition.requires]),
      handles: definition.handles && Object.freeze([...definition.handles]),
    });
    const generation = Symbol();
    registrations.set(definition.key, generation);
    definitions.set(definition.key, definition);
    if (definition.launchGesture)
      shortcuts.set(definition.launchGesture, [
        ...(shortcuts.get(definition.launchGesture) ?? []),
        definition,
      ]);
    options.changed?.();
    return () =>
      registrations.get(definition.key) === generation
        ? withdraw(definition.key)
        : Promise.resolve(true);
  }
  return {
    register,
    discover,
    launch,
    focus,
    close,
    open,
    snapshot,
    restore,
    retryUnavailable,
    withdraw,
    shutdown,
    execute,
    route,
    dirty: () => [...live.values()].some((r) => r.instance?.dirty?.()),
    running: (key: string) => [...live.values()].some((r) => r.definition.key === key),
  };
}
export { reconcileArrangement } from './arrangement.mts';
/** Define one interoperable port. The producer supplies a statically checked value;
 * the reader validates the value again when borrowing from an independent provider. */
export function defineCapability<T>(key: string, accepts: (value: unknown) => value is T) {
  return Object.freeze({
    key,
    provide(value: T): readonly [string, T] {
      if (!accepts(value)) throw Error('Invalid capability: ' + key);
      return [key, value];
    },
    read(ctx: Pick<ApplicationContext, 'capability'>) {
      const value = ctx.capability(key);
      if (value === undefined) return undefined;
      if (!accepts(value)) throw Error('Invalid capability: ' + key);
      return value;
    },
  });
}

/** Publish a callable port whose authority expires with its borrower and its exact
 * source publication. The host alone supplies the lifetime to the publisher. The
 * publisher checks it at entry and again before committing asynchronous results. */
export function defineScopedCapability<T>(key: string, accepts: (value: unknown) => value is T) {
  const token = defineCapability(key, accepts);
  return Object.freeze({
    key,
    read: token.read,
    provide(open: (lifetime: AbortSignal) => T): readonly [string, object] {
      const handle = Object.freeze({});
      scopedFactories.set(handle, (lifetime) => {
        lifetime.throwIfAborted();
        const port = open(lifetime);
        if (!accepts(port)) throw Error('Invalid capability: ' + key);
        return port;
      });
      return [key, handle];
    },
  });
}
