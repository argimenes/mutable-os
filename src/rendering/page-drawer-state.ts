import { createSignal, type Signal } from 'solid-js';
import type { BlockNode } from '../block-tree/types';
import type { LiminalEdge } from '../features/liminal/model';

export type DrawerKind = 'ghosts' | LiminalEdge;
export interface PageDrawer {
  page: BlockNode;
  kind: DrawerKind;
  layer: HTMLElement;
  close: () => void;
  select: (kind: DrawerKind) => void;
}
const drawers = new WeakMap<BlockNode, Signal<PageDrawer | undefined>>();
export function pageDrawer(doc: BlockNode) {
  let value = drawers.get(doc);
  if (!value) drawers.set(doc, value = createSignal<PageDrawer>());
  return value;
}
