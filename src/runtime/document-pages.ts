import { prepareTabs } from '../block-tree/compound-authoring';
import type { BlockNode } from '../block-tree/types';
import type { ReactiveEditor } from '../reactive-editor/editor';

export function canCreateFirstPage(editor: ReactiveEditor, document: BlockNode) {
  const isPage = (node: BlockNode) => node.viewType === 'page-block' || node.viewType === 'fixed-size-page-block';
  const containsPage = (key: string): boolean => {
    const node = editor.node(key);
    return !!node && (isPage(node) || node.viewType === 'document-tab-row-block' || node.children.some(containsPage));
  };
  if (document.viewType !== 'document-block' || !editor.node(document.key)) return false;
  const projection = editor.projections.get(document.viewId);
  for (let parent = projection?.parentOf(document.key); parent; parent = projection?.parentOf(parent.key)) {
    if (isPage(parent)) return false;
  }
  return !containsPage(document.key);
}

/** Called inside the edit which requested the first Page, after checking eligibility. */
export function createFirstPage(editor: ReactiveEditor, document: BlockNode) {
  const children = editor.commands.childrenOf(document.key);
  const tabs = prepareTabs([{label: 'Page 1', content: []}], undefined, true);
  const row = editor.commands.insert(tabs, {kind: 'at', parentKey: document.key, index: 0});
  const [tab] = editor.commands.childrenOf(row);
  const [page] = editor.commands.childrenOf(tab);
  children.forEach((child, index) => editor.commands.move(child, {kind: 'at', parentKey: page, index}));
  return page;
}
