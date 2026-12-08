export function installMockLookups(providers) {
  providers.register('Names', async (query) =>
    [
      { label: 'Lewis Carroll', type: 'trial/blue@1' },
      { label: 'Nora Carroll', type: 'trial/red@1' },
    ].filter((c) => c.label.toLowerCase().includes(query.toLowerCase()) || /dodgson/i.test(query)),
  );
  providers.register('Notebook', async (query, signal) => {
    await new Promise((resolve, reject) => {
      const timer = setTimeout(resolve, 250);
      signal.addEventListener(
        'abort',
        () => {
          clearTimeout(timer);
          reject(signal.reason);
        },
        { once: true },
      );
    });
    if (query === '!') throw Error('Notebook lookup failed');
    return /carroll|dodgson|^$/i.test(query)
      ? [{ label: 'Charles Dodgson', type: 'trial/blue@1' }]
      : [];
  });
}
