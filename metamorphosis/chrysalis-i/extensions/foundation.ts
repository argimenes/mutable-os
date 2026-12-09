/**
 * Register the minimum Workspace → Window → Application → Document → Text vocabulary.
 * Ownership and reference roles are bilateral capability constraints. The small in-memory
 * graph uses separate Workspace and Document owners and exercises the same provider
 * registrations as the desktop host.
 *
 * Glossary
 * Subject/object — declaring and receiving endpoints of a role.
 * Peer capability — requirement on the Block at the opposite endpoint.
 * Cardinality — minimum and maximum relationship count.
 * Content — ordered Document membership.
 * Standoff text — ability to own text with separately anchored annotations.
 */
import { membership, sequence } from './topology.ts';
import type { Block, BlockType, Graph, Ref, Registry, Role } from '../sdk.ts';

export const types = Object.freeze({
  workspace: 'core/workspace@1',
  window: 'core/window@1',
  application: 'core/application@1',
  document: 'core/document@1',
  text: 'core/text@1',
  red: 'trial/red@1',
  blue: 'trial/blue@1',
});
function subjectRole(
  name: string,
  kind: Role['kind'],
  requiredPeerCapability: string,
  min = 0,
  max = Infinity,
): Role {
  return { name, kind, peer: requiredPeerCapability, min, max, end: 'subject' };
}
function objectRole(
  name: string,
  kind: Role['kind'],
  requiredPeerCapability: string,
  min = 0,
  max = Infinity,
): Role {
  return { name, kind, peer: requiredPeerCapability, min, max, end: 'object' };
}
/** Install the built-in types in one batch. The authoring switch controls movement within
 * Document content; the two range styles exclude text inserted at either boundary. */
export function installFoundation(registry: Registry, authoring = true) {
  const blocks: BlockType[] = [
    {
      key: types.workspace,
      capabilities: ['owner.root', 'workspace'],
      roles: [
        subjectRole('window', 'owned', 'window'),
        subjectRole('application', 'owned', 'application'),
      ],
    },
    {
      key: types.window,
      capabilities: ['window'],
      roles: [
        objectRole('window', 'owned', 'workspace', 1, 1),
        subjectRole('presents', 'reference', 'application', 1, 1),
      ],
    },
    {
      key: types.application,
      capabilities: ['application'],
      roles: [
        objectRole('application', 'owned', 'workspace', 1, 1),
        objectRole('presents', 'reference', 'window'),
        subjectRole('opens', 'reference', 'document', 1, 1),
      ],
    },
    {
      key: types.document,
      capabilities: ['owner.root', 'document', 'composition.host'],
      navigation: { ...sequence('content'), verticalTraversal: 'sequential' },
      movableRoles: authoring ? ['content'] : [],
      roles: [
        objectRole('opens', 'reference', 'application'),
        subjectRole('content', 'owned', 'document.content', 1),
      ],
    },
    {
      key: types.text,
      capabilities: ['standoff.text', 'document.content'],
      roles: membership(),
    },
  ];
  registry.install({
    blocks,
    annotations: [
      { key: types.red, label: 'Red', includeStart: false, includeEnd: false },
      { key: types.blue, label: 'Blue', includeStart: false, includeEnd: false },
    ],
  });
}
export const refs = Object.freeze({
  workspace: Object.freeze({ owner: 'workspace', id: 'root' }),
  window: Object.freeze({ owner: 'workspace', id: 'window' }),
  application: Object.freeze({ owner: 'workspace', id: 'application' }),
  document: Object.freeze({ owner: 'document', id: 'root' }),
  text: Object.freeze({ owner: 'document', id: 'text' }),
});
/** Build fresh initial graph records around stable trial references. Only the text Block
 * carries the caller’s source string. */
export function trialGraph(text: string): Graph {
  const trialRefs = refs;
  const block = (ref: Ref, type: string): Block => ({ ...ref, type });
  return {
    blocks: [
      block(trialRefs.workspace, types.workspace),
      block(trialRefs.window, types.window),
      block(trialRefs.application, types.application),
      block(trialRefs.document, types.document),
      { ...trialRefs.text, type: types.text, text },
    ],
    edges: [
      { from: trialRefs.workspace, role: 'window', to: trialRefs.window },
      { from: trialRefs.workspace, role: 'application', to: trialRefs.application },
      { from: trialRefs.window, role: 'presents', to: trialRefs.application },
      { from: trialRefs.application, role: 'opens', to: trialRefs.document },
      { from: trialRefs.document, role: 'content', to: trialRefs.text },
    ],
  };
}
