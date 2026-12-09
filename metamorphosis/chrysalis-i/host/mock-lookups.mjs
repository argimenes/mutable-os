/**
 * Install two local lookup fixtures for the interaction lab. Names resolves immediately.
 * Notebook delays and can fail, allowing the same panel to exercise cancellation, provider
 * supersession and failure reporting without external services.
 *
 * Glossary
 * Candidate — display label and annotation type returned for a query.
 * Provider — named asynchronous source of candidates.
 * Abort signal — request lifetime checked by the lookup registry.
 * Notebook — deliberately delayed fixture provider.
 */
/** Register both providers in the supplied registry. Notebook simulates 250 ms latency and
 * the query ! triggers a deterministic failure for the browser journey. */
export function installMockLookups(providers) {
  providers.register('Names', async (query) =>
    [
      { label: 'Lewis Carroll', type: 'trial/blue@1' },
      { label: 'Nora Carroll', type: 'trial/red@1' },
    ].filter(
      (candidate) =>
        candidate.label.toLowerCase().includes(query.toLowerCase()) || /dodgson/i.test(query),
    ),
  );
  providers.register('Notebook', async (query, signal) => {
    await new Promise((resolve, reject) => {
      const latencyTimer = setTimeout(resolve, 250);
      signal.addEventListener(
        'abort',
        () => {
          clearTimeout(latencyTimer);
          reject(signal.reason);
        },
        { once: true },
      );
    });
    if (query === '!') {
      throw Error('Notebook lookup failed');
    }
    return /carroll|dodgson|^$/i.test(query)
      ? [{ label: 'Charles Dodgson', type: 'trial/blue@1' }]
      : [];
  });
}
