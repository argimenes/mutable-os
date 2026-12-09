/**
 * Connect application definitions to resident Documents and presentation providers. A
 * definition may serve many session IDs. Each started session owns a lease, and each mount
 * belongs to that lease until explicitly unmounted or the resource closes.
 *
 * Glossary
 * [Definition](../../ontology/glossary.md#term-definition) — reusable application starter keyed by a versioned name.
 * [Session](../../ontology/glossary.md#term-session) — running application ID bound to one resource lease.
 * [Mount](../../ontology/glossary.md#term-mount) — one presentation attached to a host surface.
 */
import type {
  Applications,
  ApplicationSession,
  Resolver,
  Resource,
} from './resource-contracts.mts';
import type { Ref, BlockPresentationContext } from '../sdk.ts';
import { refusal } from './commands.mts';

/** Create a definition registry with independent per-start resource and mount lifetimes.
 */
export function applicationRegistry<H>(): Applications<H> {
  const startersByKey = new Map<string, Parameters<Applications<H>['register']>[1]>();
  const registry: Applications<H> = {
    /** Register the starter under a unique, nonempty application definition key. Multiple runtime
     * sessions may start from a single registration. */
    register(key, start) {
      if (
        typeof key !== 'string' ||
        !key.trim() ||
        startersByKey.has(key) ||
        typeof start !== 'function'
      ) {
        throw Error('Invalid application registration');
      }
      startersByKey.set(key, start);
    },
    /** Start the named application and return a session owning its resource lease. A rejected provider promise
     * propagates to the caller without publishing a session. */
    async start(key, config) {
      const startApplication = startersByKey.get(key);
      if (!startApplication) {
        throw refusal('unsupported', 'Unavailable Application: ' + key);
      }
      const { applicationId = crypto.randomUUID() } = config;
      if (typeof applicationId !== 'string' || !applicationId.trim()) {
        throw refusal('invalid', 'Application ID must be a nonempty string');
      }
      const { resource, present: presentResource } = await startApplication({
        ...config,
        applicationId,
      });
      const session: ApplicationSession<H> = {
        id: applicationId,
        definition: key,
        resource,
        get closed() {
          return resource.closed;
        },
        close(options) {
          resource.close(options);
        },
        /** Mount one presentation of the session’s target and return its idempotent release. Recheck liveness after the presenter returns because it can close the resource synchronously. */
        mount(surface, target = resource.target, context) {
          if (resource.closed) {
            throw refusal('disposed', 'Application is closed');
          }
          const disposeSurface = presentResource(resource, target, surface, context);
          // A provider can synchronously close the Application while creating its surface.
          if (resource.closed) {
            disposeSurface();
            throw refusal('disposed', 'Application closed during mount');
          }
          let mounted = true;
          const unregisterClose = resource.onClose(unmountPresentedResource);
          /** Detach the lease listener before running provider cleanup, which may itself close the
           * lease. */
          function unmountPresentedResource() {
            if (!mounted) {
              return;
            }
            mounted = false;
            unregisterClose();
            disposeSurface();
          }
          return unmountPresentedResource;
        },
      };
      return Object.freeze(session);
    },
  };
  return Object.freeze(registry);
}

/** Register the editor starter. Creation seeds a new Document; opening borrows an existing
 * resource, with both paths presenting the resolved target through the supplied host.
 */
export function installEditorApplication<H>(
  applications: Applications<H>,
  resolver: Resolver,
  views: {
    /** Attach this resource target to one host surface. The returned function releases that presentation. */
    mount(resource: Resource, ref: Ref, surface: H, context?: BlockPresentationContext): () => void;
  },
) {
  applications.register('core/editor@1', async ({ key, create, applicationId, ...options }) => ({
    resource: await (create ? resolver.create(key, options) : resolver.open(key, options)),
    present: (resource, target, surface, context) =>
      views.mount(resource, target, surface, context),
  }));
}
