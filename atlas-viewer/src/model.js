/**
 * Shared catalogue presentation vocabulary and routing for the Atlas shell.
 * Targets carry a repository-relative file ID and optional anchor or one-based source lines.
 * Browser-local settings use a versioned key prefix.
 *
 * Glossary
 * [Route](../../metamorphosis/ontology/glossary.md#term-route) — The file, optional anchor and optional one-based line interval encoded in the browser hash.
 * [Collection](../../metamorphosis/ontology/glossary.md#term-collection) — A group of documents derived from their directory under metamorphosis.
 * [Catalogue](../../metamorphosis/ontology/glossary.md#term-catalogue) — A read-only projection of the Markdown documents in the selected checkout, including their headings, links and collections.
 */
import {
  BookMarked,
  Boxes,
  Compass,
  Fingerprint,
  GitPullRequest,
  Landmark,
  Layers3,
  ScanLine,
  ScrollText,
  SlidersHorizontal,
} from 'lucide-react';
import MiniSearch from 'minisearch';
export const groups = {
  atlas: ['Architecture Atlas', Compass, '#387968', 'Maps, models and interaction workflows.'],
  specifications: [
    'Specifications',
    ScrollText,
    '#8071a0',
    'Contracts and proposed system behaviour.',
  ],
  ontology: ['Ontology', Boxes, '#52799e', 'Entities, relationships and lifecycles.'],
  archaeology: ['Archaeology', Fingerprint, '#aa7644', 'Source evidence and historical witnesses.'],
  constitution: ['Constitution', Landmark, '#987e47', 'Principles, mandates and phase directives.'],
  decisions: ['Decisions', GitPullRequest, '#9b655e', 'Decisions and their approval status.'],
  progress: [
    'Progress',
    SlidersHorizontal,
    '#547f93',
    'Phase reports, coverage and open questions.',
  ],
  verification: ['Verification', ScanLine, '#648553', 'Workloads, traces and verification plans.'],
  workspace: ['Workspace', Layers3, '#6d7973', 'Project entry points and working conventions.'],
};
const getCollectionPresentation = (key) => groups[key] || [key, BookMarked, '#667670', ''];
export const views = {
  overview: 'Overview',
  board: 'Reading board',
  entities: 'Entity hierarchy',
  library: 'Document library',
  graph: 'Relationship graph',
  maturity: 'Specification maturity',
};
export const matrixId = 'metamorphosis/progress/specification-matrix.md';
export const statuses = {
  U: 'Uninvestigated',
  I: 'Investigated',
  D: 'Drafted',
  R: 'Under review',
  A: 'Approved',
  F: 'Deferred',
  X: 'Experimental validation',
  'N/A': 'Not applicable',
};
export const basename = (id) => id?.split('/').pop() || '';
/**
 * Resolve a built-in view, collection or document target to its display name, falling back to the filename for linked sources.
 */
function resolveTargetTitle(id, byId) {
  return (
    views[id] ||
    (id?.startsWith('group:')
      ? getCollectionPresentation(id.slice(6))[0]
      : byId.get(id)?.title || basename(id))
  );
}
/**
 * Encode a target in the location hash, omitting absent anchors and line bounds.
 */
function encodeTargetHash(target) {
  const routeParameters = new URLSearchParams({
    file: target.id,
  });
  if (target.anchor) {
    routeParameters.set('anchor', target.anchor);
  }
  if (target.line) {
    routeParameters.set('line', target.line);
  }
  if (target.end) {
    routeParameters.set('end', target.end);
  }
  return '#' + routeParameters;
}
/**
 * Reconstruct a navigation target from attributes written by the catalogue link renderer.
 * Zero denotes an unspecified source line.
 */
function readCitationTarget(link) {
  return {
    /** Repository-relative file identity written by the catalogue renderer. */
    id: link.dataset.file,
    /** HTML fragment id; empty string when the citation has no anchor. */
    anchor: link.dataset.fragment || '',
    /** One-based first cited source line; zero means unspecified. */
    line: Number(link.dataset.line) || 0,
    /** One-based inclusive last cited source line; zero means unspecified. */
    end: Number(link.dataset.end) || 0,
  };
}
/**
 * Decode a browser-local preference.
 * Unavailable storage, invalid JSON and null all return the caller’s fallback.
 */
function readBrowserPreference(key, fallback) {
  try {
    return JSON.parse(localStorage.getItem('atlas-v1:' + key)) ?? fallback;
  } catch {
    return fallback;
  }
}
/**
 * Persist disposable view state.
 * Browsing continues when storage is disabled or full.
 */
function persistBrowserPreference(key, value) {
  try {
    localStorage.setItem('atlas-v1:' + key, JSON.stringify(value));
  } catch {}
}
/**
 * Build an in-memory full-text index for one catalogue.
 * Prefix matches must include all query terms; title and path boosts favor navigational searches.
 */
function createCatalogueSearchIndex(docs) {
  const index = new MiniSearch({
    fields: ['title', 'path', 'text'],
    idField: 'id',
    searchOptions: {
      // Weight navigational names above prose. These relative weights express a
      // ranking preference; there is no recorded relevance calibration for 5 and 2.
      boost: {
        title: 5,
        path: 2,
      },
      prefix: true,
      combineWith: 'AND',
    },
  });
  index.addAll(
    docs.map((d) => ({
      id: d.id,
      title: d.title,
      path: d.id.replace(/[/_-]/g, ' '),
      text: d.text,
    })),
  );
  return index;
}
function getSourceRepositoryLabel(id) {
  return id.startsWith('codex.netcore-master/') ? 'Academic Codex' : 'Mutable';
}

// Retain the established module names used by external consumers.
export {
  getCollectionPresentation as groupFor,
  resolveTargetTitle as titleOf,
  encodeTargetHash as deepLink,
  readCitationTarget as targetOf,
  readBrowserPreference as loadSaved,
  persistBrowserPreference as save,
  createCatalogueSearchIndex as searchIndex,
  getSourceRepositoryLabel as sourceLabel,
};
