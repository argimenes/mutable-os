import { createSignal } from 'solid-js';
import type { ReactiveEditor } from '../../reactive-editor/editor';
import type { JsonObject } from '../../block-tree/types';
import type { AnnotationCapabilities } from '../../feature-api';
import { contentLength } from '../../block-tree/inline-sequence';

export type Edge = 'north' | 'east' | 'south' | 'west';
export interface PivotAnchor {
  nodeKey: string;
  contentKey: string;
  viewId: string;
  entityId: string;
  propertyId: string;
  fragment: number;
  name: string;
  runtimeId?: string;
}
export interface Point {
  x: number;
  y: number;
}
export function localProperties(host: ReactiveEditor, key: string): readonly JsonObject[] {
  const node = host.node(key);
  return node
    ? ((host.repository.residentAnnotations(node.contentKey) ??
        node.payload.standoffProperties ??
        []) as JsonObject[])
    : [];
}
// Retain an identity, never an editable array index or a DOM node.
export function resolveAnchor(host: ReactiveEditor, anchor: PivotAnchor) {
  if (host.node(anchor.nodeKey)?.contentKey !== anchor.contentKey) return;
  const rows = localProperties(host, anchor.nodeKey);
  const index = anchor.runtimeId
    ? (host.annotationIdentities.mountedKeys(anchor.contentKey)?.indexOf(anchor.runtimeId) ?? -1)
    : rows.findIndex((p) => p.id === anchor.propertyId);
  if (
    index < 0 ||
    !rows[index] ||
    (!anchor.runtimeId && rows.some((p, i) => i !== index && p.id === anchor.propertyId))
  )
    return;
  const raw = rows[index],
    p = host.linkedAnnotations.resolve(raw, anchor.contentKey);
  if (
    p.isDeleted ||
    p.clientOnly ||
    p.type !== 'codex/entity-reference' ||
    p.value !== anchor.entityId ||
    typeof p.start !== 'number' ||
    typeof p.end !== 'number'
  )
    return;
  if (
    !Number.isSafeInteger(p.start) ||
    !Number.isSafeInteger(p.end) ||
    p.start < 0 ||
    p.end < p.start ||
    p.end >= contentLength(host.repository.readState().contents[anchor.contentKey])
  )
    return;
  return { raw, index, start: p.start, end: p.end + 1 };
}
export function anchorAt(
  host: ReactiveEditor,
  key: string,
  index: number,
  point?: Point,
  entityId?: string,
): PivotAnchor | undefined {
  const node = host.node(key);
  if (!node || !Number.isInteger(index)) return;
  for (const [indexInBlock, raw] of localProperties(host, key).entries()) {
    const p = host.linkedAnnotations.resolve(raw, node.contentKey);
    if (
      p.type !== 'codex/entity-reference' ||
      p.isDeleted ||
      p.clientOnly ||
      typeof p.value !== 'string' ||
      !p.value.trim() ||
      (entityId !== undefined && p.value !== entityId) ||
      typeof p.start !== 'number' ||
      typeof p.end !== 'number' ||
      index < p.start ||
      index > p.end
    )
      continue;
    const runtimeId =
      typeof raw.id === 'string'
        ? undefined
        : host.annotationIdentities.mountedKeys(node.contentKey)?.[indexInBlock];
    const propertyId = typeof raw.id === 'string' ? raw.id : runtimeId;
    if (!propertyId) continue;
    let fragment = 0;
    if (point) {
      const rects = host.measurements.rangeRects(key, p.start, p.end + 1, performance.now());
      fragment = Math.max(
        0,
        rects.findIndex(
          (r) => point.y >= r.top && point.y <= r.bottom && point.x >= r.left && point.x <= r.right,
        ),
      );
    }
    return {
      nodeKey: key,
      contentKey: node.contentKey,
      viewId: node.viewId,
      entityId: p.value,
      propertyId,
      runtimeId,
      fragment,
      name: String((p.metadata as JsonObject | undefined)?.entityName ?? p.value),
    };
  }
}
export function pivotSession(api: AnnotationCapabilities) {
  const [anchor, setAnchor] = createSignal<PivotAnchor>();
  const [visible, setVisible] = createSignal(false);
  const drafts = new Set<string>(),
    writes = new Set<string>();
  const [hasWork, setHasWork] = createSignal(false);
  const work = (kind: 'draft' | 'write', key: string, enabled: boolean) => {
    const set = kind === 'draft' ? drafts : writes;
    if (enabled) set.add(key);
    else set.delete(key);
    setHasWork(!!(drafts.size || writes.size));
  };
  const diagnostics = new Map<string, { calls: number; lastMs: number; maxMs: number }>();
  const record = (stage: string, start: number) => {
    const elapsed = performance.now() - start,
      previous = diagnostics.get(stage);
    diagnostics.set(stage, {
      calls: (previous?.calls ?? 0) + 1,
      lastMs: elapsed,
      maxMs: Math.max(previous?.maxMs ?? 0, elapsed),
    });
  };
  const [picking, setPicking] = createSignal<(anchor: PivotAnchor) => void>();
  return {
    api,
    anchor,
    visible,
    setVisible,
    drafts,
    writes,
    picking,
    setPicking,
    diagnostics,
    record,
    hasWork,
    work,
    open(next: PivotAnchor) {
      const current = anchor();
      if (picking()) {
        picking()!(next);
        setPicking(undefined);
        return;
      }
      if (
        current?.nodeKey === next.nodeKey &&
        current.propertyId === next.propertyId &&
        current.entityId === next.entityId
      ) {
        setVisible(true);
        return;
      }
      if (
        writes.size ||
        (drafts.size && !window.confirm('Discard unfinished Pivot edits and switch to another mention?'))
      )
        return;
      drafts.clear();
      setHasWork(false);
      setAnchor(next);
      setVisible(true);
    },
    fold() {
      setPicking(undefined);
      setVisible(false);
    },
  };
}
export type PivotSession = ReturnType<typeof pivotSession>;
export const pivotSessions = new WeakMap<ReactiveEditor, PivotSession>();
export const sessionFor = (host: ReactiveEditor) => pivotSessions.get(host);
