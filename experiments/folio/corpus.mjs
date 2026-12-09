/**
 * Pinned edition I PDF inputs.
 * The digest identifies the exact byte stream against which page placements and source-item indices were recorded.
 * samplePage is one-based and selects only the visual comparison page.
 *
 * Glossary
 * [Source PDF](../../metamorphosis/ontology/glossary.md#term-source-pdf) — The exact publication bytes from which the reader’s original placement and pagination were derived.
 * [SHA-256 digest](../../metamorphosis/ontology/glossary.md#term-digest) — An identifier computed from exact bytes. A changed PDF or evidence file has a different identity.
 * [PDF point](../../metamorphosis/ontology/glossary.md#term-pdf-point) — A page geometry unit equal to one seventy-second of an inch.
 */
/**
 * @typedef {object} PinnedPaper
 * @property {string} id Stable study key used in fixture and evidence filenames.
 * @property {string} title Publication title recorded in the imported document.
 * @property {string} authors Display attribution for this version of the source.
 * @property {string} url Acquisition address for the exact PDF pinned by sha256.
 * @property {string} sha256 Lowercase hexadecimal SHA-256 of original PDF bytes, before extraction.
 * @property {number} samplePage One-based source page selected for the visual comparison.
 */
/** @type {PinnedPaper[]} */
export const corpus = [
  {
    id: 'corner',
    title: 'corner.py: Scatterplot matrices in Python',
    authors: 'Daniel Foreman-Mackey',
    url: 'https://www.theoj.org/joss-papers/joss.00024/10.21105.joss.00024.pdf',
    sha256: '0569cd3d34fd1dcab25b8e39a6c1052280dfc2e71c51b9ae9d80724426fbe5aa',
    samplePage: 2,
  },
  {
    id: 'style',
    title: 'What constitutes “style” in authorship attribution?',
    authors: 'Kalaivani Sundararajan and Damon L. Woodard',
    url: 'https://aclanthology.org/C18-1238.pdf',
    sha256: '56db47218ab57cdf1ca4378c364a1ae43800c20c73089b915fba0be798c2e8aa',
    samplePage: 3,
  },
  {
    id: 'bert',
    title: 'BERT: Pre-training of Deep Bidirectional Transformers for Language Understanding',
    authors: 'Jacob Devlin, Ming-Wei Chang, Kenton Lee and Kristina Toutanova',
    url: 'https://aclanthology.org/N19-1423.pdf',
    sha256: '987545ffb087f1ece898142c403a516baeabeb70ce19089397fac6f7db12c3d4',
    samplePage: 1,
  },
];
