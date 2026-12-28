/**
 * Register the minimum Workspace → Window → Application → Document → Text vocabulary.
 * Ownership and reference roles are bilateral capability constraints. The small in-memory
 * graph uses separate Workspace and Document owners and exercises the same provider
 * registrations as the desktop host.
 *
 * Glossary
 * [Subject/object](../../ontology/glossary.md#term-subject-object) — declaring and receiving endpoints of a role.
 * [Peer capability](../../ontology/glossary.md#term-peer-capability) — requirement on the Block at the opposite endpoint.
 * [Cardinality](../../ontology/glossary.md#term-cardinality) — minimum and maximum relationship count.
 * [Content](../../ontology/glossary.md#term-content) — ordered Document membership.
 * [Standoff text](../../ontology/glossary.md#term-standoff) — ability to own text with separately anchored annotations.
 */
import {
  membership as createContentMembershipRoles,
  sequence as createSequenceNavigationPolicy,
} from './topology.ts';
import type {
  BlockAdmissionRecord,
  BlockType,
  GraphAdmissionRecord,
  BlockReference,
  Registry,
  Role,
} from '../sdk.ts';

import {
  foundationBlockProperties,
  foundationBlockPropertyKeys,
} from './foundation-block-properties.ts';
import { validateDocumentProvenance } from './document-origin.ts';

export const types = Object.freeze({
  ...foundationBlockPropertyKeys,
  workspace: 'core/workspace@1',
  window: 'core/window@1',
  application: 'core/application@1',
  document: 'core/document@1',
  text: 'core/text@1',
  bold: 'core/bold@1',
  italic: 'core/italic@1',
  underlineRed: 'core/underline-red@1',
  underlineBlue: 'core/underline-blue@1',
  red: 'trial/red@1',
  blue: 'trial/blue@1',
});
function createSubjectRole(
  name: string,
  kind: Role['kind'],
  requiredPeerCapability: string,
  min = 0,
  max = Infinity,
): Role {
  return { name, kind, peer: requiredPeerCapability, min, max, end: 'subject' };
}
function createObjectRole(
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
  registry.install(foundationBatch(authoring));
}
/** Supply a fresh uninstalled declaration set to a composing host. No
 * application dependency enters the standalone foundation installation. */
export function foundationBatch(authoring=true):Parameters<Registry['install']>[0] {
  const blocks: BlockType[] = [
    {
      key: types.workspace,
      capabilities: ['owner.root', 'workspace'],
      roles: [
        createSubjectRole('window', 'owned', 'window'),
        createSubjectRole('application', 'owned', 'application'),
      ],
    },
    {
      key: types.window,
      capabilities: ['window'],
      roles: [
        createObjectRole('window', 'owned', 'workspace', 1, 1),
        createSubjectRole('presents', 'reference', 'application', 1, 1),
      ],
    },
    {
      key: types.application,
      capabilities: ['application'],
      roles: [
        createObjectRole('application', 'owned', 'workspace', 1, 1),
        createObjectRole('presents', 'reference', 'window'),
        createSubjectRole('opens', 'reference', 'document', 1, 1),
      ],
    },
    {
      key: types.document,
      validateData: validateDocumentProvenance,
      capabilities: [
        'owner.root',
        'document',
        'composition.host',
        'visual.surface',
        'text.composite',
      ],
      navigation: { ...createSequenceNavigationPolicy('content'), verticalTraversal: 'sequential' },
      movableRoles: authoring ? ['content'] : [],
      roles: [
        createObjectRole('opens', 'reference', 'application'),
        createSubjectRole('content', 'owned', 'document.content', 1),
      ],
    },
    {
      key: types.text,
      capabilities: ['standoff.text', 'document.content', 'text.layout', 'visual.surface'],
      roles: createContentMembershipRoles(),
    },
  ];
  return {
    blocks,
    blockProperties: foundationBlockProperties(),
    annotations: [
      ...(
        [
          ['Bold', types.bold],
          ['Italic', types.italic],
          ['Red underline', types.underlineRed],
          ['Blue underline', types.underlineBlue],
        ] as const
      ).map(([label, key]) => ({
        key,
        label,
        includeStart: false,
        includeEnd: false,
        anchorKinds: ['range'] as const,
        validateValue: (value: unknown) => value === true,
      })),
      { key: types.red, label: 'Red', includeStart: false, includeEnd: false },
      { key: types.blue, label: 'Blue', includeStart: false, includeEnd: false },
    ],
  };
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
export function trialGraph(text: string): GraphAdmissionRecord {
  const trialRefs = refs;
  const createTrialBlock = (ref: BlockReference, type: string): BlockAdmissionRecord => ({
    ...ref,
    type,
  });
  return {
    blocks: [
      createTrialBlock(trialRefs.workspace, types.workspace),
      createTrialBlock(trialRefs.window, types.window),
      createTrialBlock(trialRefs.application, types.application),
      createTrialBlock(trialRefs.document, types.document),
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
