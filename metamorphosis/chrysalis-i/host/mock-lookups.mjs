/**
 * Install two local lookup fixtures for the interaction lab. Names resolves immediately.
 * Notebook delays and can fail, allowing the same panel to exercise cancellation, provider
 * supersession and failure reporting without external services.
 *
 * Glossary
 * [Candidate](../../ontology/glossary.md#term-candidate) — display label and annotation type returned for a query.
 * [Provider](../../ontology/glossary.md#term-provider) — named asynchronous source of candidates.
 * [Abort signal](../../ontology/glossary.md#term-abort-signal) — request lifetime checked by the lookup registry.
 * [Notebook](../../ontology/glossary.md#term-notebook) — deliberately delayed fixture provider.
 */
/** Register both providers in the supplied registry. Notebook simulates 250 ms latency and
 * the query ! triggers a deterministic failure for the browser journey. */
export function installMockLookups(providers) {
  /**
   * A lookup returns candidate rows for the host’s semantic tool.
   * @typedef {object} LookupChoice
   * @property {string} label Name displayed when choosing a match.
   * @property {string} type Registered annotation key to apply to the captured scalar intervals.
   */
  providers.register('Names', async function findMatchingNames(query) {
    /** @type {LookupChoice[]} */
    const candidates = [
      { label: 'Lewis Carroll', type: 'trial/blue@1' },
      { label: 'Nora Carroll', type: 'trial/red@1' },
    ];
    return candidates.filter(
      (candidate) =>
        candidate.label.toLowerCase().includes(query.toLowerCase()) || /dodgson/i.test(query),
    );
  });
  providers.register('Notebook', async function findNotebookCandidates(query, signal) {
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
