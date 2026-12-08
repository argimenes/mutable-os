// @ts-check
import { refusal } from './commands.mjs';

/** @template H
 * @returns {import('./index.mjs').Applications<H>}
 */
export function applicationRegistry() {
  /** @type {Map<string, Parameters<import('./index.mjs').Applications<H>['register']>[1]>} */
  const definitions = new Map();
  /** @type {import('./index.mjs').Applications<H>} */
  const registry = {
    register(key, start) {
      if (
        typeof key !== 'string' ||
        !key.trim() ||
        definitions.has(key) ||
        typeof start !== 'function'
      )
        throw Error('Invalid application registration');
      definitions.set(key, start);
    },
    async start(key, config) {
      const definition = definitions.get(key);
      if (!definition) throw refusal('unsupported', 'Unavailable Application: ' + key);
      const { applicationId = crypto.randomUUID() } = config;
      if (typeof applicationId !== 'string' || !applicationId.trim())
        throw refusal('invalid', 'Application ID must be a nonempty string');
      const { resource, present } = await definition({ ...config, applicationId });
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
        mount(surface, target = resource.target) {
          if (resource.closed) throw refusal('disposed', 'Application is closed');
          const dispose = present(resource, target, surface);
          // A provider can synchronously close the Application while creating its surface.
          if (resource.closed) {
            dispose();
            throw refusal('disposed', 'Application closed during mount');
          }
          let mounted = true;
          const forget = resource.onClose(unmount);
          function unmount() {
            if (!mounted) return;
            mounted = false;
            forget();
            dispose();
          }
          return unmount;
        },
      };
      return Object.freeze(session);
    },
  };
  return Object.freeze(registry);
}

/** @type {typeof import('./index.mjs').installEditorApplication} */
export function installEditorApplication(applications, resolver, views) {
  applications.register('core/editor@1', async ({ key, create, applicationId, ...options }) => ({
    resource: await (create ? resolver.create(key, options) : resolver.open(key, options)),
    present: (resource, target, surface) => views.mount(resource, target, surface),
  }));
}
