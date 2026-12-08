import { refusal } from './commands.mjs';

// Each start grants the Application its own resource lifetime. A session may
// run headlessly, or attach one or more independently disposable presentations.
export function applicationRegistry() {
  const definitions = new Map();
  return Object.freeze({
    register(key, start) {
      if (!key || definitions.has(key) || typeof start !== 'function')
        throw Error('Invalid application registration');
      definitions.set(key, start);
    },
    async start(key, config) {
      const definition = definitions.get(key);
      if (!definition) throw refusal('unsupported', 'Unavailable Application: ' + key);
      const { resource, present } = await definition(config);
      const clients = new Set();
      let live = true;
      function close(options) {
        if (!live) return;
        if (resource.needsCloseDecision && !options?.discard)
          throw refusal('dirty', 'Save or discard before closing this Application');
        live = false;
        const errors = [];
        for (const client of clients) {
          try {
            client();
          } catch (e) {
            errors.push(e);
          }
        }
        resource.close(options);
        if (errors.length)
          throw new AggregateError(errors, 'Application presentation cleanup failed');
      }
      return Object.freeze({
        resource,
        close,
        mount(surface, target = resource.target) {
          if (!live) throw refusal('disposed', 'Application is closed');
          const dispose = present(resource, target, surface);
          function unmount() {
            if (clients.delete(unmount)) dispose();
          }
          clients.add(unmount);
          return unmount;
        },
      });
    },
  });
}
export function installEditorApplication(applications, resolver, views) {
  applications.register('core/editor@1', async ({ key, create, ...options }) => ({
    resource: await (create ? resolver.create(key, options) : resolver.open(key, options)),
    present: (resource, target, surface) => views.mount(resource, target, surface),
  }));
}
