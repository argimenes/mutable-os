// @ts-check
/**
 * Connect application definitions to resident Documents and presentation providers. A
 * definition may serve many session IDs. Each started session owns a lease, and each mount
 * belongs to that lease until explicitly unmounted or the resource closes.
 *
 * Glossary
 * Definition — reusable application starter keyed by a versioned name.
 * Session — running application ID bound to one resource lease.
 * Mount — one presentation attached to a host surface.
 */
import { refusal } from './commands.mjs';

/** Create a definition registry with independent per-start resource and mount lifetimes.
 * @template H
 * @returns {import('./index.mjs').Applications<H>}
 */
export function applicationRegistry() {
  /** @type {Map<string, Parameters<import('./index.mjs').Applications<H>['register']>[1]>} */
  const startersByKey = new Map();
  /** @type {import('./index.mjs').Applications<H>} */
  const registry = {
    /** Require a unique nonempty definition key and a callable starter. Multiple runtime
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
    /** Resolve the definition before allocating a session. A rejected provider promise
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
      /** @type {import('./index.mjs').ApplicationSession<H>} */
      const session = {
        id: applicationId,
        definition: key,
        resource,
        get closed() {
          return resource.closed;
        },
        close(options) {
          resource.close(options);
        },
        /** Recheck liveness after calling the presenter because it may close the resource
         * synchronously. A successful mount returns an idempotent release. */
        mount(surface, target = resource.target) {
          if (resource.closed) {
            throw refusal('disposed', 'Application is closed');
          }
          const disposeSurface = presentResource(resource, target, surface);
          // A provider can synchronously close the Application while creating its surface.
          if (resource.closed) {
            disposeSurface();
            throw refusal('disposed', 'Application closed during mount');
          }
          let mounted = true;
          const unregisterClose = resource.onClose(unmount);
          /** Detach the lease listener before running provider cleanup, which may itself close the
           * lease. */
          function unmount() {
            if (!mounted) {
              return;
            }
            mounted = false;
            unregisterClose();
            disposeSurface();
          }
          return unmount;
        },
      };
      return Object.freeze(session);
    },
  };
  return Object.freeze(registry);
}

/** Register the editor starter. Creation seeds a new Document; opening borrows an existing
 * resource, with both paths presenting the resolved target through the supplied host.
 * @type {typeof import('./index.mjs').installEditorApplication} */
export function installEditorApplication(applications, resolver, views) {
  applications.register('core/editor@1', async ({ key, create, applicationId, ...options }) => ({
    resource: await (create ? resolver.create(key, options) : resolver.open(key, options)),
    present: (resource, target, surface) => views.mount(resource, target, surface),
  }));
}
