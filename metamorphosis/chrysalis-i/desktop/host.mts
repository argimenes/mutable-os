/** Host provider-defined instances with optional surfaces, scoped commands and revocable
 * contextual exports. The host's only persistent knowledge is instance identity, routes,
 * placement and provider-owned JSON. Source and keyboard focus have separate lifetimes.
 *
 * Glossary
 * [Application](../../ontology/glossary.md#concept-application) — independent runtime participant.
 * [Lease](../../ontology/glossary.md#term-lease) — access expiring with its owner.
 */
import { createArrangementStore } from './arrangement.mts';
import { createDefinitionCatalogue } from './catalogue.mts';
import { createActivation } from './activation.mts';
import { createCommandRouter } from './command-routing.mts';
import { createPublications } from './publications.mts';
import { startServiceBoot } from './service-boot.mts';
import { serviceFactoryRequiresGrant } from './capabilities.mts';
export { defineCapability, defineScopedCapability, defineServiceCapability } from './capabilities.mts';
import type {
  ApplicationContext,
  ApplicationDefinition,
  ApplicationGrant,
  CommandTarget,
  ApplicationInstance,
  ServiceCapabilityFactory,
  ServiceStatus,
  Arrangement,
  EndReason,
  HostedWindow,
  HostOptions,
  LaunchInput,
  OpenRequest,
  SavedInstance,
} from './contracts.mts';
export type * from './contracts.mts';
/** Create an empty host. Registration never allocates a Document, starts a provider or mounts a Window. */
export function createApplicationHost(options: HostOptions = {}) {
  const arrangement = createArrangementStore();
  const report = options.report ?? ((reason: unknown) => console.error(reason));
  const definitions = createDefinitionCatalogue(withdraw, options.changed);
  const router = createCommandRouter(report);
  type Resident = {
    /** Stable arrangement identity, reusable only after this generation retires. */
    id: string;
    /** Definition admitted at launch. */
    definition: ApplicationDefinition;
    /** Cancels this instance, including an unfinished start. */
    life: AbortController;
    /** Cancels the pinned publication independently of a guarded participant's own work. */
    borrowing: AbortController;
    /** Fresh host-local proof, valid only for this resident generation. */
    grant: ApplicationGrant;
    /** Independently shareable generation-specific command address. */
    target: CommandTarget;
    /** Routes admitted from a retained record before any provider code ran. */
    admittedRoutes: ReadonlySet<string>;
    /** Instance-owned cleanup in acquisition order. */
    releases: Array<() => void>;
    /** Registry scope grants command entry to this instance only. */
    commands: ReturnType<typeof router.scope>;
    /** Initial arrangement and optional transient provider arguments. */
    input: LaunchInput;
    /** Present only after successful startup. */
    instance?: ApplicationInstance;
    /** Runtime capability eligibility belongs to this exact resident generation. */
    service?: {
      /** Required provider generations pinned at admission, by capability key. */
      dependencies: ReadonlyMap<string, Resident>;
      /** Authority grants enrolled during startup, grouped by required capability. */
      requiredGrants: Map<string, Set<AbortSignal>>;
      /** Expires at retirement, required provider loss or enrolled grant withdrawal. */
      signal: AbortSignal;
      /** Validated factory snapshot installed only after successful startup. */
      factories?: ReadonlyMap<string, ServiceCapabilityFactory>;
    };
    /** Host-owned identity for this mount. A presenter may reuse its adapter on a later mount. */
    window?: {
      /** Adapter operations valid for the lifetime of this mount. */ surface: HostedWindow;
    };
    /** Exact source generation captured at launch. */
    pinned?: Resident;
  };
  const live = new Map<string, Resident>();
  /** Resident generations indexed by declaration for admission and discovery.
   * Ordinary applications and editor operations never maintain this index. */
  const serviceGenerations = new Map<ApplicationDefinition, Set<Resident>>();
  const grants = new WeakMap<ApplicationGrant, Resident>();
  const targets = new WeakMap<CommandTarget | ApplicationGrant, Resident>();
  const publications = createPublications<Resident>();
  const activation = createActivation<Resident>(
    (row) => row.window?.surface,
    (row) => {
      if (row.definition.suppliesContext || publications.publishing(row)) publications.select(row);
    },
    !options.present,
  );
  let closing = false;
  /** The current boot pass, shared by concurrent callers and revoked by accepted runtime shutdown. */
  let serviceBoot: { controller: AbortController; ready: Promise<void> } | undefined;
  const discover = definitions.discover;
  function requireTarget(id: string | ApplicationGrant | CommandTarget) {
    const row = typeof id === 'string' ? live.get(id) : targets.get(id);
    if (!row?.instance || live.get(row.id) !== row) throw Error('Unavailable Application target');
    return row;
  }
  /** Return detached facts about one live grant. A foreign host or forged object
   * cannot authenticate. A starter may use its grant during resource acquisition. */
  function authenticate(grant: ApplicationGrant) {
    const row = grants.get(grant);
    if (!row || live.get(row.id) !== row) return undefined;
    return Object.freeze({
      id: row.id,
      definition: row.definition.key,
      signal: row.life.signal,
      routes: Object.freeze({ has: (id: string) => row.admittedRoutes.has(id) }),
    });
  }
  function requireLive(row: Resident) {
    row.life.signal.throwIfAborted();
    if (live.get(row.id) !== row) throw Error('Application expired');
  }

  /** Detach one provider's JSON at a publication boundary. The host never interprets it. */
  function capture(row: Resident): SavedInstance {
    const state = row.instance?.capture ? row.instance.capture() : row.input.state;
    // Runtime identity ends with the host. A Workspace can preserve the
    // borrower's own state with an expired source, never pin a future runtime.
    const runtimeSource = row.pinned?.definition.resident !== undefined;
    return {
      id: row.id,
      definition: row.definition.key,
      state: state === undefined ? undefined : JSON.parse(JSON.stringify(state)),
      routes: [...(row.instance?.routes?.() ?? row.input.routes ?? [])],
      bounds: row.window?.surface.bounds(),
      sourceId: runtimeSource ? undefined : row.pinned?.id ?? row.input.sourceId,
      ...(runtimeSource || row.borrowing.signal.aborted ? { sourceExpired: true } : {}),
    };
  }

  /** Release one admitted generation. Group closure calls this in dependent-first order. */
  function retire(row: Resident, reason: EndReason) {
    if (live.get(row.id) !== row) return;
    live.delete(row.id);
    const services = serviceGenerations.get(row.definition);
    if (services?.delete(row) && !services.size) serviceGenerations.delete(row.definition);
    grants.delete(row.grant);
    targets.delete(row.target);
    targets.delete(row.grant);
    publications.retire(row);
    activation.release(row);
    row.borrowing.abort();
    row.life.abort(reason);
    const releases = [() => row.instance?.dispose?.(reason), ...row.releases.reverse()];
    for (const release of releases)
      try {
        release();
      } catch (error) {
        report(error);
      }
  }
  /** Choose a publisher without moving either the active Window or its keyboard focus. */
  function selectContext(id: string | undefined) {
    const row = id === undefined ? undefined : requireTarget(id);
    if (row && !row.definition.suppliesContext && !publications.publishing(row))
      throw Error('Application offers no context');
    activation.beginIntent();
    publications.select(row);
  }
  function focus(id: string) {
    const row = requireTarget(id);
    if (row.definition.presentation !== 'headless') activation.focus(row);
  }
  function activate(id: string) {
    const row = requireTarget(id);
    if (row.definition.presentation !== 'headless') activation.activate(row);
  }
  function raise(id: string) {
    requireTarget(id).window?.surface.raise?.();
  }
  function own(row: Resident, release: () => void) {
    if (row.life.signal.aborted) release();
    else row.releases.push(release);
  }
  async function executeFocused(key: string) {
    const row = activation.focused;
    if (!row) throw Error('No focused Application');
    return row.commands.execute(key);
  }
  async function executeContextual(key: string) {
    const row = publications.selected;
    if (!row) throw Error('No contextual Application');
    return row.commands.execute(key);
  }
  async function execute(key: string, id?: string | ApplicationGrant | CommandTarget) {
    return id === undefined ? executeFocused(key) : requireTarget(id).commands.execute(key);
  }
  function route(gesture: string) {
    const source = publications.selected;
    return router.route(gesture, activation.focused?.commands, source?.commands, () => {
      const launchable = definitions
        .shortcuts(gesture)
        .find((def) => !def.requires?.some((key) => !publications.available(source, key)));
      if (!launchable) return false;
      void launch(launchable.key).catch(report);
      return true;
    });
  }
  /** Reserve identity synchronously. Until start returns, publication and focus are staged.
   * A late provider result is disposed without reviving an already cancelled generation. */
  function launch(key: string, input: LaunchInput = {}) {
    return startApplication(key, input, true);
  }

  /** Select the first eligible generation for the registered capability. A
   * retained borrow keeps that exact generation when other peers start. */
  function readyServiceProvider(capability: string) {
    const definition = definitions.serviceProvider(capability);
    if (!definition) return;
    for (const row of serviceGenerations.get(definition) ?? [])
      if (row.service?.factories?.has(capability) && !row.service.signal.aborted) return row;
  }

  /** Expose availability separately from installed declarations or live shells. */
  function serviceStatus(capability: string): ServiceStatus {
    const definition = definitions.serviceProvider(capability);
    if (!definition) return 'unregistered';
    if (readyServiceProvider(capability)) return 'ready';
    for (const row of serviceGenerations.get(definition) ?? [])
      if (row.service && !row.service.signal.aborted) return 'starting';
    if (serviceGenerations.has(definition) ||
        definition.resident?.requires?.some(key => !readyServiceProvider(key))) return 'blocked';
    return 'registered';
  }

  /** Start only boot-activated residents. Concurrent callers share a pass. */
  /* <site id="service.start-runtime-providers" contributes="assertion:ResidentServiceRegistration assertion:ResidentServiceConsumerIndependence"/> */
  function startServices() {
    if (serviceBoot) return serviceBoot.ready;
    const controller = new AbortController();
    const ready = Promise.resolve().then(() => startServiceBoot({
      definitions: definitions.residents().filter(definition =>
        definition.resident?.activation === 'boot' && !serviceGenerations.has(definition)),
      provider: definitions.serviceProvider,
      start: async definition => {
        if (definitions.get(definition.key) === definition) await startApplication(definition.key, {}, false);
      },
      report,
      signal: controller.signal,
    })).finally(() => {
      if (serviceBoot?.controller === controller) serviceBoot = undefined;
    });
    serviceBoot = { controller, ready };
    return ready;
  }

  /** Recovery starts all publishers and borrowers in the background, then installs the
   * saved context once. Intermediate presentation order must never expire restored peers. */
  async function startApplication(
    key: string,
    input: LaunchInput,
    requestFocus: boolean,
  ): Promise<string> {
    if (closing) throw Error('Application host is closing');
    const definition = definitions.get(key);
    if (!definition) throw Error('Unavailable Application: ' + key);
    const takeFocus = requestFocus && definition.presentation !== 'headless';
    const ticket = takeFocus ? activation.beginIntent() : undefined;
    const id = input.id ?? crypto.randomUUID();
    if (!id) throw Error('Invalid Application identity');
    const retained = definition.resident ? undefined : arrangement.claim(id, key);
    if (retained) input = retained;
    const existing =
      definition.singleton && [...live.values()].find((r) => r.definition === definition);
    if (existing) {
      if (input.id && input.id !== existing.id)
        throw Error('Conflicting singleton instance identity');
      if (existing.service?.signal.aborted)
        throw Error('Service is blocked. Close this generation before launching again: ' + key);
      if (!existing.instance || (existing.service && !existing.service.factories))
        throw Error('Application is starting');
      if (takeFocus) focus(existing.id);
      return existing.id;
    }
    if (live.has(id)) throw Error('Duplicate Application instance');
    const pinned = definition.requires?.length
      ? input.sourceId
        ? live.get(input.sourceId)
        : input.sourceExpired ? undefined : publications.selected
      : undefined;
    if (
      !input.sourceExpired &&
      definition.requires?.some((k) => !pinned?.instance || !publications.available(pinned, k))
    )
      throw Error('Unavailable contextual capabilities: ' + definition.requires.join(', '));
    const life = new AbortController();
    let service: Resident['service'];
    if (definition.resident) {
      const dependencies = new Map<string, Resident>();
      for (const required of definition.resident.requires ?? []) {
        const provider = readyServiceProvider(required);
        if (!provider) throw Error('Required Service unavailable: ' + required);
        dependencies.set(required, provider);
      }
      /* <site id="service.pin-required-generations" contributes="assertion:ResidentServiceRegistration assertion:ResidentServiceConsumerIndependence"/> */
      service = {
        dependencies,
        requiredGrants: new Map(),
        signal: AbortSignal.any([life.signal, ...[...dependencies.values()].map(provider => provider.service!.signal)]),
      };
    }
    const allowedRoutes = new Set(retained?.routes ?? []);
    const row: Resident = {
      id,
      input,
      definition,
      life,
      service,
      borrowing: new AbortController(),
      grant: Object.freeze({}) as ApplicationGrant,
      target: Object.freeze({}) as CommandTarget,
      admittedRoutes: allowedRoutes,
      releases: [],
      commands: router.scope(),
      pinned,
    };
    if (input.sourceExpired) row.borrowing.abort();
    live.set(id, row);
    if (service) {
      const generations = serviceGenerations.get(definition) ?? new Set<Resident>();
      generations.add(row);
      serviceGenerations.set(definition, generations);
    }
    grants.set(row.grant, row);
    targets.set(row.target, row);
    targets.set(row.grant, row);
    const pinnedLifetime = publications.signal(pinned);
    if (pinnedLifetime && !row.borrowing.signal.aborted) {
      const expire = () => {
        row.borrowing.abort();
        try {
          if (!row.instance?.canClose && !row.instance?.dirty?.()) retire(row, 'source');
        } catch (error) {
          report(error);
        }
      };
      pinnedLifetime.addEventListener('abort', expire, { once: true });
      own(row, () => pinnedLifetime.removeEventListener('abort', expire));
    }
    own(row, () => row.window?.surface.close());
    const ctx: ApplicationContext = {
      id,
      signal: row.life.signal,
      grant: row.grant,
      selectContext() {
        requireLive(row);
        selectContext(row.id);
      },
      get sourceSignal() {
        const followed =
          !row.definition.requires?.length && publications.signal(publications.selected);
        return followed ? AbortSignal.any([row.life.signal, followed]) : row.borrowing.signal;
      },
      discover,
      window(bounds) {
        requireLive(row);
        if (definition.presentation === 'headless') throw Error('Application is headless');
        if (!options.present) throw Error('No presentation host');
        if (!row.window) {
          // A presenter may synchronously report activation while mounting. Only the
          // published surface of this exact generation may deliver physical events.
          let mounted: Resident['window'];
          const isMounted = () => !!mounted && live.get(id) === row && row.window === mounted;
          const surface = options.present({
            id,
            title: definition.title,
            icon: definition.icon,
            bounds: input.bounds ?? bounds,
            focus: () => {
              if (isMounted() && row.instance) activation.physical(row);
            },
            blur: () => {
              if (isMounted()) activation.blur(row);
            },
            activate: () => {
              if (isMounted() && row.instance) activation.interact(row);
            },
            close: () => {
              if (isMounted()) void close(id).catch(report);
            },
          });
          // A presenter can synchronously retire its owner while constructing the surface.
          if (live.get(id) !== row) {
            surface.close();
            throw Error('Application expired during presentation');
          }
          mounted = { surface };
          row.window = mounted;
          if (row.instance) surface.ready?.();
          if (!isMounted()) throw Error('Window expired during presentation');
        }
        const mount = row.window;
        const { surface } = mount;
        return {
          body: surface.body,
          preferFocus: (target) => {
            requireLive(row);
            if (row.window !== mount) throw Error('Expired Window');
            surface.preferFocus?.(target);
          },
          bounds: () => surface.bounds(),
          activate() {
            requireLive(row);
            if (row.instance && row.window === mount) activate(id);
          },
          close() {
            if (row.window !== mount) return;
            row.window = undefined;
            activation.blur(row);
            surface.close();
          },
        };
      },
      own(release) {
        own(row, release);
      },
      bind(command) {
        requireLive(row);
        own(row, row.commands.bind(command));
      },
      execute: async (k) => {
        requireLive(row);
        return row.commands.execute(k);
      },
      publish(ports) {
        requireLive(row);
        publications.publish(row, ports);
      },
      capability(name) {
        requireLive(row);
        return publications.read(row.pinned ?? publications.selected, name, ctx.sourceSignal);
      },
      /** Acquire a ready port from the pinned required provider or the current
       * eligible provider. Domain grants remain with the issuing authority. */
      /* <site id="service.borrow-from-live-provider" contributes="assertion:ResidentServiceRegistration assertion:ResidentServiceConsumerIndependence"/> */
      service(name, lifetime) {
        requireLive(row);
        lifetime?.throwIfAborted();
        const required = service?.dependencies.get(name);
        const provider = (required ?? readyServiceProvider(name))?.service;
        if (!provider?.factories?.has(name) || provider.signal.aborted) return;
        const signal = AbortSignal.any([row.life.signal, provider.signal, ...(lifetime ? [lifetime] : [])]);
        const prepareRequiredGrant = required && service ? (grant: AbortSignal) => {
          const enrolled = service.requiredGrants.get(name);
          if (service.factories && !enrolled?.has(grant))
            throw Error('A required Service grant must be enrolled during startup: ' + name);
          return () => {
            const grants = service.requiredGrants.get(name) ?? new Set<AbortSignal>();
            grants.add(grant);
            service.requiredGrants.set(name, grants);
          };
        } : undefined;
        const acquired = provider.factories.get(name)!({ grant: row.grant, signal, prepareRequiredGrant });
        signal.throwIfAborted();
        return acquired;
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
    let instance: ApplicationInstance | undefined;
    try {
      instance = await definition.start(ctx, input);
      if (row.life.signal.aborted) throw Error('Application startup cancelled');
      let factories: Map<string, ServiceCapabilityFactory> | undefined;
      if (service && definition.resident) {
        const declared = definition.resident.provides;
        const admittedFactories = new Map(instance.services);
        if (admittedFactories.size !== declared.length ||
            declared.some(name => typeof admittedFactories.get(name) !== 'function'))
          throw Error('Service factories differ from the declared capabilities');
        if (service.signal.aborted) throw Error('Required Service retired during startup');
        factories = admittedFactories;
      }
      row.instance = instance;
      arrangement.forget(id);
      row.window?.surface.ready?.();
      if (takeFocus && ticket === activation.intent()) focus(id);
      if (row.life.signal.aborted) throw Error('Application startup cancelled');
      if (service) {
        const requiredGrants = [...service.requiredGrants.values()].flatMap(grants => [...grants]);
        if (requiredGrants.length) service.signal = AbortSignal.any([service.signal, ...requiredGrants]);
        if (service.signal.aborted) throw Error('Required Service retired during startup');
        for (const [dependency, provider] of service.dependencies) {
          const factory = provider.service!.factories!.get(dependency)!;
          if (serviceFactoryRequiresGrant(factory) && !service.requiredGrants.has(dependency))
            throw Error('Acquire required Service grant during startup: ' + dependency);
        }
        /* <site id="service.publish-ready-generation" contributes="assertion:ResidentServiceRegistration"/> */
        service.factories = factories;
      }
      return id;
    } catch (error) {
      const rejected = row.instance ? undefined : instance;
      retire(row, 'failed');
      try { rejected?.dispose?.('failed'); }
      catch (cleanupError) { report(cleanupError); }
      throw error;
    }
  }
  /** Select among declared resource handlers. Prefer the focused participant, then the source, then registration order. */
  async function open(request: OpenRequest) {
    const candidates = discover().filter((d) => d.handles?.includes(request.kind));
    if (!candidates.length) throw Error('No installed handler for ' + request.kind);
    let row = [activation.focused, publications.selected, ...live.values()].find(
      (r): r is Resident => !!r?.instance && !!r.definition.handles?.includes(request.kind),
    );
    if (!row) row = live.get(await launch(candidates[0].key));
    else focus(row.id);
    if (!row?.instance?.open) throw Error('Resource handler unavailable');
    await row.instance.open(request);
  }
  /** Runtime-resident windows have their own identity outside the Workspace image. */
  function workspaceIdentity(row: Resident | undefined) {
    return row?.definition.resident ? undefined : row?.id;
  }
  function snapshot(): Arrangement {
    const persistent = [...live.values()].filter(
      (row) => row.instance && row.definition.persistent !== false,
    );
    return {
      schema: 2,
      instances: arrangement.snapshot(persistent.map(capture)),
      focused: workspaceIdentity(activation.focused),
      active: workspaceIdentity(activation.active),
      sourceId: workspaceIdentity(publications.selected),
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
  /** Give every provider the same closing identities without exposing the host's
   * mutable Set. Build once per lifecycle attempt. Membership checks take one Set
   * lookup, and iteration (including forEach's receiver) grants read access only. */
  function describeClosingApplications(rows: readonly Resident[]): ReadonlySet<string> {
    const ids = new Set(rows.map((row) => row.id));
    const group: ReadonlySet<string> = {
      size: ids.size,
      has: (id) => ids.has(id),
      keys: () => ids.keys(),
      values: () => ids.values(),
      entries: () => ids.entries(),
      [Symbol.iterator]: () => ids.values(),
      forEach(callback, receiver) {
        for (const id of ids) callback.call(receiver, id, id, group);
      },
    };
    return Object.freeze(group);
  }
  /** Ask every retiring participant for consent. Return a synchronous eligibility
   * check for the commit boundary, or undefined after veto or change. The caller
   * rechecks after any Workspace publication. A provider whose discard risk can
   * change while dirty identifies that state in its group-aware closeRevision. */
  /* <site id="host.close-revision" contributes="assertion:DirtyLastOwnerClose"/> */
  async function prepareRetirementApproval(rows: Resident[], reason: Extract<EndReason, 'close' | 'shutdown' | 'withdraw'>) {
    const closingGroup = describeClosingApplications(rows);
    const decisions = rows.map((row) => ({
      row,
      instance: row.instance,
      dirty: row.instance?.dirty?.(),
      revision: row.instance?.closeRevision?.(closingGroup),
    }));
    const remainsCurrent = ({ row, instance, dirty, revision }: (typeof decisions)[number]) =>
      row.instance === instance &&
      instance?.dirty?.() === dirty &&
      instance?.closeRevision?.(closingGroup) === revision;
    for (const decision of decisions) {
      // A preceding guard may have yielded. Refuse a changed decision before this
      // provider could skip its prompt based on a temporary surviving writer.
      if (!remainsCurrent(decision)) return undefined;
      const participant = decision.instance;
      if (participant?.canClose ? !(await participant.canClose(closingGroup, reason)) : participant?.dirty?.())
        return undefined;
    }
    return () => decisions.every(remainsCurrent);
  }
  /** Serialize vetoable group changes. A late cleanup handle cannot participate in a
   * newer generation while a guard or persistence operation awaits external work. */
  async function close(id: string) {
    if (closing) throw Error('Host lifecycle operation in progress');
    const row = live.get(id);
    if (!row) {
      const record = arrangement.retained(id);
      if (record) {
        options.abandonRoutes?.({ id, definition: record.definition }, record.routes ?? []);
        arrangement.forget(id);
      }
      return true;
    }
    closing = true;
    try {
      const rows = dependentClosure([row]);
      const approved = await prepareRetirementApproval(rows, 'close');
      if (!approved?.()) return false;
      const lostInput = rows.some((peer) => peer === activation.focused);
      for (const peer of rows) {
        // A provider may have failed to open some restored files, or never tried.
        // Only host-admitted restoration data may identify an ownerless legacy route.
        options.abandonRoutes?.(
          { id: peer.id, definition: peer.definition.key, grant: peer.grant },
          [...peer.admittedRoutes],
        );
        retire(peer, 'close');
        arrangement.forget(peer.id);
      }
      if (lostInput && !activation.focused) {
        const fallback = [...live.values()].filter((r) => r.instance && r.definition.presentation !== 'headless').at(-1);
        if (fallback) focus(fallback.id);
      }
      return true;
    } finally {
      closing = false;
    }
  }
  /** Select dependants before providers. Workspace rotation excludes runtime
   * residents and does not replace their installed capabilities. */
  function shutdownTargets(includeServices: boolean) {
    const applications = dependentClosure([...live.values()].filter(row => !row.definition.resident));
    if (!includeServices) return applications;
    const residents = [...live.values()].filter(row => row.definition.resident);
    const seen = new Set<Resident>();
    function visit(provider: Resident) {
      if (seen.has(provider)) return;
      seen.add(provider);
      for (const user of residents)
        if ([...(user.service?.dependencies.values() ?? [])].includes(provider)) visit(user);
      applications.push(provider);
    }
    residents.forEach(visit);
    return applications;
  }
  async function shutdown(beforeRelease?: () => Promise<void>, includeServices = true) {
    if (closing) throw Error('Shutdown in progress');
    closing = true;
    try {
      const rows = shutdownTargets(includeServices);
      const approved = await prepareRetirementApproval(rows, 'shutdown');
      if (!approved?.()) return false;
      if (beforeRelease) {
        await beforeRelease();
        if (!approved()) return false;
      }
      if (includeServices) {
        serviceBoot?.controller.abort();
        serviceBoot = undefined;
      }
      for (const row of rows) retire(row, 'shutdown');
      arrangement.clear();
      return true;
    } finally {
      closing = false;
    }
  }
  /** Retry retained records after installation. Each failed or unsupported instance
   * remains recoverable. Presentation depth is restored without changing context. */
  async function retryUnavailable() {
    const ticket = activation.intent();
    const started = await startRetainedApplications();
    if (ticket === activation.intent() && !activation.focused && started.length)
      focus(started.at(-1)!);
  }
  async function startRetainedApplications() {
    return arrangement.retry(
      async (record) =>
        definitions.get(record.definition) && !definitions.get(record.definition)?.resident
          ? startApplication(record.definition, record, false)
          : undefined,
      report,
    );
  }
  /** Install state before restoring identity, context and depth independently. */
  async function restore(layout: Arrangement) {
    const ticket = activation.intent();
    const instances = layout.instances.filter(record => !definitions.get(record.definition)?.resident);
    const staged = arrangement.stage({ ...layout, instances }, (id) => live.has(id));
    await startRetainedApplications();
    if (ticket === activation.intent()) {
      const visible = (id?: string) => {
        const row = live.get(id ?? '');
        return row?.definition.resident || row?.definition.presentation === 'headless' ? undefined : row;
      };
      const input = visible(layout.focused);
      const active = visible(layout.active) ?? input;
      const context = live.get(layout.sourceId ?? '');
      publications.select(
        context && (context.definition.suppliesContext || publications.publishing(context))
          ? context
          : undefined,
      );
      activation.restore(active, input);
    }
    for (const r of staged) if (r.bounds) live.get(r.id)?.window?.surface.restoreDepth?.(r.bounds.z);
  }
  async function withdraw(key: string) {
    const def = definitions.get(key);
    if (!def) return true;
    if (closing) throw Error('Host lifecycle operation in progress');
    closing = true;
    try {
      const rows = dependentClosure([...live.values()].filter((r) => r.definition === def));
      const approved = await prepareRetirementApproval(rows, 'withdraw');
      if (!approved?.()) return false;
      const retained = rows
        .filter((r) => r.instance && r.definition.persistent !== false)
        .map(capture);
      for (const r of retained) arrangement.retain(r);
      definitions.remove(def);
      for (const row of rows) retire(row, 'withdraw');
      options.changed?.();
      return true;
    } finally {
      closing = false;
    }
  }
  return {
    register: definitions.register,
    startServices,
    serviceStatus,
    retireWorkspace: (beforeRelease?: () => Promise<void>) => shutdown(beforeRelease, false),
    authenticate,
    captureTarget: (id: string) => requireTarget(id).target,
    selectContext,
    activate,
    raise,
    executeFocused,
    executeContextual,
    launchBackground: (key: string, input: LaunchInput = {}) => startApplication(key, input, false),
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
