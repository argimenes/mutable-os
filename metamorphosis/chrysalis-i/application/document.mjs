import { createRuntime } from '../index.ts';
import { indexBy, requireValue, makeBlock, relation } from './profile.mjs';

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
const localRole = (wire) => wire.replace(/^core\/(.+)@1$/, '$1');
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
    const textBearing = type.capabilities.includes('standoff.text');
    const marks = byBlock.get(b.id);
    requireValue(!marks || textBearing, 'Annotation target lacks text');
    byBlock.delete(b.id);
    const { text: payload, ...settings } = b.data;
    return {
      owner,
      id: b.id,
      type: b.type,
      settings: textBearing ? settings : b.data,
      text: textBearing ? b.data.text : undefined,
      marks,
    };
  });
  requireValue(byBlock.size === 0, 'Unknown annotation target');
  const definitions = new Map(blocks.map((b) => [b.id, registry.block(b.type)]));
  const edges = [...file.relations]
    .sort((a, b) => a.order - b.order)
    .map((e) => {
      requireValue(e.object.owner === owner, 'External Document relation requires recovery');
      const role = localRole(e.role);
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
  const originalsById = new Map(file.blocks.map((b) => [b.id, b]));
  const memberships = new Map(
    file.relations.filter((r) => r.kind === 'owned').map((r) => [r.object.id, r]),
  );
  const prefixes = new Set(file.relations.map((edge) => edge.id.split('/', 1)[0]));
  let generation = 0,
    prefix = 'membership';
  while (prefixes.has(prefix)) prefix = 'membership' + ++generation;
  const wirePrefix = prefix + '/';
  function newMembership(ref) {
    const id = wirePrefix + ref.id;
    const pos = runtime.parent(ref);
    return relation(id, 'owned', pos.role, pos.parent.id, owner, ref.id);
  }
  // Manual save boundary. Merge current membership, text and ranges into the
  // admitted wire records so authored IDs and opaque payload fields survive.
  // Full traversal and serialisation belong here, outside writer notification.
  function capture() {
    const standoff = [];
    const groups = new Map();
    const members = new Map(runtime.members(owner).map((ref) => [ref.id, ref]));
    const relations = file.relations
      .filter((edge) => edge.kind !== 'owned' || members.has(edge.object.id))
      .map((edge) => currentRoute(edge, groups));
    const records = file.blocks.filter((b) => members.has(b.id));
    for (const ref of members.values()) {
      if (!originalsById.has(ref.id))
        records.push(makeBlock(ref.id, runtime.type(ref), runtime.settings(ref)));
      if (ref.id !== file.root && !memberships.has(ref.id))
        relations.push(currentRoute(newMembership(ref), groups));
    }
    const nextBlocks = records.map((b) => {
      const relationshipRevision = runtime.relationshipRevision({ owner, id: b.id });
      const rev = Math.max(
        b.rev,
        blockRevisions.get(b.id) ?? runtime.editorRevision({ owner, id: b.id }) ?? 0,
        relationshipRevision ?? 0,
      );
      if (!registry.block(b.type).capabilities.includes('standoff.text'))
        return rev === b.rev ? b : { ...b, rev };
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
        rev,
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
        JSON.stringify(
          { ...file, rev: head.revision, blocks: nextBlocks, relations, standoff },
          null,
          2,
        ) + '\n',
      acknowledge: history.checkpoint(),
    };
  }
  const routes = new Map(file.relations.map((e) => [e.id, e]));
  const originalGroups = new Map();
  for (const edge of file.relations
    .filter((e) => e.kind === 'owned')
    .sort((a, b) => a.order - b.order)) {
    const group = JSON.stringify([edge.subject, localRole(edge.role)]);
    const previous = originalGroups.get(group) ?? { ids: [], wireRole: edge.role };
    previous.ids.push(edge.object.id);
    originalGroups.set(group, previous);
  }
  function currentRoute(edge, groups) {
    if (!edge || edge.kind !== 'owned') return edge;
    let position;
    try {
      position = runtime.parent(edge.object);
    } catch {
      return undefined;
    }
    const subject = position.parent.id;
    const key = JSON.stringify([subject, position.role]);
    const group = originalGroups.get(key);
    let role = edge.role;
    if (position.role !== localRole(edge.role)) {
      role =
        group?.wireRole ??
        (position.role.includes('/') ? position.role : 'core/' + position.role + '@1');
    }
    if (!groups.has(key)) {
      const ids = runtime.targets(position.parent, position.role).map((r) => r.id);
      const previous = group?.ids;
      const identical = previous?.length === ids.length && previous.every((id, i) => id === ids[i]);
      groups.set(key, identical ? null : new Map(ids.map((id, i) => [id, i])));
    }
    const order = groups.get(key)?.get(edge.object.id) ?? edge.order;
    return { ...edge, subject, role, order };
  }
  return {
    route(id) {
      if (routes.has(id)) return currentRoute(routes.get(id), new Map());
      if (!id.startsWith(wirePrefix)) return;
      const child = id.slice(wirePrefix.length);
      if (originalsById.has(child)) return;
      try {
        return currentRoute(newMembership({ owner, id: child }), new Map());
      } catch {
        return undefined;
      }
    },
    runtime,
    admittedText: (id) => blockRevisions.has(id),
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
