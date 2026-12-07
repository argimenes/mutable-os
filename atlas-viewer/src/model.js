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
  atlas: [
    'Architecture Atlas',
    Compass,
    '#387968',
    'Maps, models and interaction workflows.',
  ],
  specifications: [
    'Specifications',
    ScrollText,
    '#8071a0',
    'Contracts and proposed system behaviour.',
  ],
  ontology: [
    'Ontology',
    Boxes,
    '#52799e',
    'Entities, relationships and lifecycles.',
  ],
  archaeology: [
    'Archaeology',
    Fingerprint,
    '#aa7644',
    'Source evidence and historical witnesses.',
  ],
  constitution: [
    'Constitution',
    Landmark,
    '#987e47',
    'Principles, mandates and phase directives.',
  ],
  decisions: [
    'Decisions',
    GitPullRequest,
    '#9b655e',
    'Decisions and their approval status.',
  ],
  progress: [
    'Progress',
    SlidersHorizontal,
    '#547f93',
    'Phase reports, coverage and open questions.',
  ],
  verification: [
    'Verification',
    ScanLine,
    '#648553',
    'Workloads, traces and verification plans.',
  ],
  workspace: [
    'Workspace',
    Layers3,
    '#6d7973',
    'Project entry points and working conventions.',
  ],
};
export const groupFor = (key) =>
  groups[key] || [key, BookMarked, '#667670', ''];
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
export function titleOf(id, byId) {
  return (
    views[id] ||
    (id?.startsWith('group:')
      ? groupFor(id.slice(6))[0]
      : byId.get(id)?.title || basename(id))
  );
}
export function deepLink(target) {
  const params = new URLSearchParams({ file: target.id });
  if (target.anchor) params.set('anchor', target.anchor);
  if (target.line) params.set('line', target.line);
  if (target.end) params.set('end', target.end);
  return '#' + params;
}
export function targetOf(link) {
  return {
    id: link.dataset.file,
    anchor: link.dataset.fragment || '',
    line: Number(link.dataset.line) || 0,
    end: Number(link.dataset.end) || 0,
  };
}
export function loadSaved(key, fallback) {
  try {
    return JSON.parse(localStorage.getItem('atlas-v1:' + key)) ?? fallback;
  } catch {
    return fallback;
  }
}
export function save(key, value) {
  try {
    localStorage.setItem('atlas-v1:' + key, JSON.stringify(value));
  } catch {}
}
export function searchIndex(docs) {
  const index = new MiniSearch({
    fields: ['title', 'path', 'text'],
    idField: 'id',
    searchOptions: {
      boost: { title: 5, path: 2 },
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
    }))
  );
  return index;
}
export function sourceLabel(id) {
  return id.startsWith('codex.netcore-master/') ? 'Academic Codex' : 'Mutable';
}
