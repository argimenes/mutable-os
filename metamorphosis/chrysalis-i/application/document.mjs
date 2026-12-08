import { createRuntime } from '../index.ts';
import { indexBy, requireValue } from './profile.mjs';

// Wire identifiers are arbitrary strings. Session handles are positive integers.
// Preserve the original strings and payload when the corresponding mark survives.
function handles(keys, prefix) {
  const ids = new Map(),
    used = new Set();
  for (const key of keys) {
    const number = Number(key.slice(1));
    if (Number.isSafeInteger(number) && number > 0 && key === prefix + number) {
      ids.set(key, number);
      used.add(number);
    }
  }
  let next = 1;
  for (const key of keys)
    if (!ids.has(key)) {
      while (used.has(next)) next++;
      ids.set(key, next++);
    }
  return ids;
}
export function reconstruct(registry, file, unsaved) {
  const { owner } = file;
  const byBlock = new Map();
  const originals = new Map();
  const blockRevisions = new Map();
  indexBy(file.standoff, (p) => p.id);
  indexBy(
    file.standoff.flatMap((p) => p.segments),
    (s) => s.id,
  );
  const propertyHandles = handles(
    file.standoff.map((p) => p.id),
    'p',
  );
  const segmentHandles = handles(
    file.standoff.flatMap((p) => p.segments.map((s) => s.id)),
    's',
  );
  for (const property of file.standoff) {
    requireValue(property.segments.length === 1, 'Multi-segment property requires recovery');
    registry.annotation(property.type);
    const [segment] = property.segments;
    requireValue(segment.anchor.kind === 'range', 'Point property requires recovery');
    const id = propertyHandles.get(property.id);
    originals.set(id, property);
    const marks = byBlock.get(segment.block) ?? [];
    marks.push({
      id,
      segment: segmentHandles.get(segment.id),
      type: property.type,
      start: segment.anchor.start,
      end: segment.anchor.end,
    });
    byBlock.set(segment.block, marks);
  }
  const blocks = file.blocks.map((b) => {
    const type = registry.block(b.type);
    if (type.validateData)
      requireValue(type.validateData(structuredClone(b.data)), 'Block data rejected by ' + b.type);
    const textBearing = type.capabilities.includes('standoff.text');
    const marks = byBlock.get(b.id);
    requireValue(!marks || textBearing, 'Annotation target lacks text');
    byBlock.delete(b.id);
    return { owner, id: b.id, type: b.type, text: textBearing ? b.data.text : undefined, marks };
  });
  requireValue(byBlock.size === 0, 'Unknown annotation target');
  const definitions = new Map(blocks.map((b) => [b.id, registry.block(b.type)]));
  const edges = [...file.relations]
    .sort((a, b) => a.order - b.order)
    .map((e) => {
      requireValue(e.object.owner === owner, 'External Document relation requires recovery');
      const role = e.role.replace(/^core\/(.+)@1$/, '$1');
      requireValue(
        definitions
          .get(e.subject)
          .roles.some((r) => r.end === 'subject' && r.name === role && r.kind === e.kind),
        'Invalid relation kind',
      );
      return { from: { owner, id: e.subject }, to: e.object, role };
    });
  const runtime = createRuntime(
    registry,
    { blocks, edges },
    { revision: file.rev, unsaved, historyLimit: 512 },
  );
  const texts = blocks.filter((b) => typeof b.text === 'string');
  if (!texts.length) {
    runtime.dispose();
    throw Error('Document has no editable Text Block');
  }
  const head = runtime.editor(texts[0]);
  const history = runtime.history(head.target);
  for (const b of texts) {
    blockRevisions.set(b.id, undefined);
    runtime.editor(b).subscribe((d) => blockRevisions.set(b.id, d.revision));
  }
  const order = new Map(file.standoff.map((p, i) => [p.id, i]));
  function capture() {
    const standoff = [];
    const nextBlocks = file.blocks.map((b) => {
      if (!blockRevisions.has(b.id)) return b;
      const editor = runtime.editor({ owner, id: b.id });
      for (const m of editor.marks()) {
        let record = originals.get(m.id);
        if (!record) {
          record = {
            id: 'p' + m.id,
            type: m.type,
            value: true,
            meta: {},
            segments: [{ id: 's' + m.segment, block: b.id }],
          };
        }
        standoff.push({
          ...record,
          segments: [
            { ...record.segments[0], anchor: { kind: 'range', start: m.start, end: m.end } },
          ],
        });
      }
      return {
        ...b,
        rev: blockRevisions.get(b.id) ?? b.rev,
        data: { ...b.data, text: editor.read() },
      };
    });
    // Grouping by Block must never change authored appearance order on restart.
    standoff.sort((a, b) => {
      const left = order.get(a.id),
        right = order.get(b.id);
      if (left !== undefined && right !== undefined) return left - right;
      if (left !== undefined) return -1;
      if (right !== undefined) return 1;
      return Number(a.id.slice(1)) - Number(b.id.slice(1));
    });
    return {
      bytes:
        JSON.stringify({ ...file, rev: head.revision, blocks: nextBlocks, standoff }, null, 2) +
        '\n',
      acknowledge: history.checkpoint(),
    };
  }
  const routes = new Map(file.relations.map((e) => [e.id, e]));
  return {
    runtime,
    head,
    history,
    capture,
    routes,
    root: file.root,
    owner,
    first: head.target,
    epoch: crypto.randomUUID(),
  };
}
