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
function subject(name: string, kind: Role['kind'], peer: string, min = 0, max = Infinity): Role {
  return { name, kind, peer, min, max, end: 'subject' };
}
function object(name: string, kind: Role['kind'], peer: string, min = 0, max = Infinity): Role {
  return { name, kind, peer, min, max, end: 'object' };
}
export function installFoundation(registry: Registry, authoring = true) {
  const blocks: BlockType[] = [
    {
      key: types.workspace,
      capabilities: ['owner.root', 'workspace'],
      roles: [subject('window', 'owned', 'window'), subject('application', 'owned', 'application')],
    },
    {
      key: types.window,
      capabilities: ['window'],
      roles: [
        object('window', 'owned', 'workspace', 1, 1),
        subject('presents', 'reference', 'application', 1, 1),
      ],
    },
    {
      key: types.application,
      capabilities: ['application'],
      roles: [
        object('application', 'owned', 'workspace', 1, 1),
        object('presents', 'reference', 'window'),
        subject('opens', 'reference', 'document', 1, 1),
      ],
    },
    {
      key: types.document,
      capabilities: ['owner.root', 'document', 'composition.host'],
      navigation: { ...sequence('content'), verticalTraversal: 'sequential' },
      movableRoles: authoring ? ['content'] : [],
      roles: [
        object('opens', 'reference', 'application'),
        subject('content', 'owned', 'document.content', 1),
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
export function trialGraph(text: string): Graph {
  const r = refs;
  const block = (ref: Ref, type: string): Block => ({ ...ref, type });
  return {
    blocks: [
      block(r.workspace, types.workspace),
      block(r.window, types.window),
      block(r.application, types.application),
      block(r.document, types.document),
      { ...r.text, type: types.text, text },
    ],
    edges: [
      { from: r.workspace, role: 'window', to: r.window },
      { from: r.workspace, role: 'application', to: r.application },
      { from: r.window, role: 'presents', to: r.application },
      { from: r.application, role: 'opens', to: r.document },
      { from: r.document, role: 'content', to: r.text },
    ],
  };
}
