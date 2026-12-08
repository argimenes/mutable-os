import { parseFile, makeBlock, relation, indexBy, requireValue } from './profile.mjs';
import { fileKey, boundFile } from './storage.mjs';

function empty() {
  return {
    format: 'mutable.chrysalis',
    schema: 1,
    kind: 'workspace',
    owner: crypto.randomUUID(),
    root: 'ws',
    rev: 0,
    blocks: [makeBlock('ws', 'core/workspace@1')],
    relations: [],
    locations: [],
    placements: [],
  };
}
function inspect(file) {
  const { owner, root } = file;
  const blocks = indexBy(file.blocks, (b) => b.id);
  const edges = indexBy(file.relations, (e) => e.id);
  const placements = indexBy(file.placements, (p) => p.client);
  const locations = indexBy(file.locations, (l) => l.owner);
  indexBy(file.locations, (l) => fileKey(l.path));
  const owned = indexBy(
    file.relations.filter((e) => e.kind === 'owned'),
    (e) => e.object.id,
  );
  const opens = new Map(),
    presents = new Map();
  for (const edge of edges.values()) {
    const type = blocks.get(edge.subject).type;
    if (edge.kind === 'owned') {
      const child = blocks.get(edge.object.id).type;
      requireValue(
        edge.subject === root &&
          ['core/window@1', 'core/application@1'].includes(child) &&
          child === edge.role,
        'Invalid shell containment',
      );
    } else if (edge.role === 'core/opens@1' && type === 'core/application@1') {
      requireValue(
        edge.object.owner !== owner && !opens.has(edge.subject),
        'Invalid application target',
      );
      opens.set(edge.subject, edge);
    } else {
      requireValue(
        type === 'core/window@1' &&
          edge.role === 'core/presents@1' &&
          edge.object.owner === owner &&
          blocks.get(edge.object.id)?.type === 'core/application@1' &&
          !presents.has(edge.subject),
        'Invalid Window presentation',
      );
      presents.set(edge.subject, edge);
    }
  }
  for (const b of blocks.values()) {
    if (b.type === 'core/window@1') requireValue(presents.has(b.id), 'Window lacks application');
    if (b.type === 'core/application@1') {
      requireValue(
        typeof b.data.definition === 'string' && b.data.definition.trim(),
        'Missing Application definition',
      );
      requireValue(opens.has(b.id), 'Application lacks Document');
    }
  }
  const windows = [],
    byParent = new Map();
  for (const p of file.placements) {
    const children = byParent.get(p.parent) ?? [];
    children.push(p);
    byParent.set(p.parent, children);
  }
  const visited = new Set();
  for (const p of file.placements.filter((p) => p.parent === null)) {
    const win = p.target.id,
      show = presents.get(win),
      app = show?.object.id,
      open = opens.get(app);
    requireValue(
      p.target.owner === owner && owned.get(win)?.id === p.via && show && open && p.bounds,
      'Invalid Window route',
    );
    const [appPlace] = byParent.get(p.client) ?? [],
      [docPlace] = byParent.get(appPlace?.client) ?? [];
    requireValue(
      appPlace?.via === show.id &&
        appPlace.target.owner === owner &&
        appPlace.target.id === app &&
        docPlace?.via === open.id &&
        docPlace.target.owner === open.object.owner &&
        docPlace.target.id === open.object.id,
      'Invalid Document route',
    );
    for (const item of [p, appPlace, docPlace]) visited.add(item.client);
    const surfaces = byParent.get(docPlace.client) ?? [];
    for (const surface of surfaces) {
      requireValue(surface.target.owner === open.object.owner, 'Invalid source placement');
      visited.add(surface.client);
    }
    windows.push({
      surfaces,
      id: win,
      client: p.client,
      application: app,
      definition: blocks.get(app).data.definition,
      document: open.object,
      key: locations.get(open.object.owner)?.path,
      bounds: { ...p.bounds },
    });
  }
  requireValue(visited.size === placements.size, 'Additional placement route requires recovery');
  requireValue(windows.length === presents.size, 'Unplaced Window');
  indexBy(windows, (w) => w.id);
  indexBy(windows, (w) => w.bounds.z);
  return windows;
}
export async function openWorkspace(storage, key) {
  fileKey(key);
  const record = await storage.read(key);
  let file = record ? parseFile(record.bytes, 'workspace') : empty();
  let windows = inspect(file),
    saved = file.rev;
  const binding = boundFile(storage, key, record?.token ?? null);
  function install(next) {
    const checked = inspect(next);
    file = { ...next, rev: file.rev + 1 };
    windows = checked;
  }
  function changeBounds(id, bounds) {
    const w = windows.find((w) => w.id === id);
    requireValue(
      w &&
        ['x', 'y', 'width', 'height', 'z'].every((k) => Number.isFinite(bounds[k])) &&
        bounds.width > 0 &&
        bounds.height > 0 &&
        Number.isSafeInteger(bounds.z) &&
        bounds.z >= 0,
      'Invalid Window bounds',
    );
    if (Object.keys(w.bounds).every((k) => w.bounds[k] === bounds[k])) return;
    install({
      ...file,
      placements: file.placements.map((p) =>
        p.client === w.client ? { ...p, bounds: { ...bounds } } : p,
      ),
    });
  }
  return {
    get dirty() {
      return saved !== file.rev;
    },
    get windows() {
      return structuredClone(windows);
    },
    add(session) {
      const { id: app, definition, resource: lease } = session;
      requireValue(
        typeof app === 'string' &&
          app.trim() &&
          typeof definition === 'string' &&
          definition.trim() &&
          lease &&
          session.closed === false,
        'Workspace requires a live Application session',
      );
      const { owner, root } = file;
      requireValue(lease.key !== key, 'Workspace and Document need distinct bindings');
      const target = lease.root,
        id = crypto.randomUUID(),
        client = crypto.randomUUID();
      const existing = file.blocks.find((b) => b.id === app);
      let open;
      if (existing) {
        requireValue(
          existing.type === 'core/application@1' && existing.data.definition === definition,
          'Application identity conflicts with its stored definition',
        );
        open = file.relations.find((e) => e.subject === app && e.role === 'core/opens@1');
        requireValue(
          open?.object.owner === target.owner && open.object.id === target.id,
          'Application identity conflicts with its stored Document',
        );
      }
      const next = {
        ...file,
        blocks: [...file.blocks],
        relations: [...file.relations],
        locations: [...file.locations],
        placements: [...file.placements],
      };
      function contain(child, type, data) {
        next.blocks.push(makeBlock(child, 'core/' + type + '@1', data));
        const orders = next.relations
          .filter((e) => e.subject === root && e.role === 'core/' + type + '@1')
          .map((e) => e.order);
        const edge = relation(
          crypto.randomUUID(),
          'owned',
          type,
          root,
          owner,
          child,
          Math.max(-1, ...orders) + 1,
        );
        next.relations.push(edge);
        return edge;
      }
      if (!open) {
        contain(app, 'application', { definition });
        open = relation(crypto.randomUUID(), 'reference', 'opens', app, target.owner, target.id);
        next.relations.push(open);
      }
      const edge = contain(id, 'window', {});
      const show = relation(crypto.randomUUID(), 'reference', 'presents', id, owner, app);
      next.relations.push(show);
      const top = windows.reduce((z, w) => Math.max(z, w.bounds.z), -1);
      const offset = (windows.length % 8) * 28;
      const appClient = crypto.randomUUID();
      next.placements.push(
        {
          client,
          parent: null,
          via: edge.id,
          target: edge.object,
          overrides: [],
          bounds: { x: 16 + offset, y: 16 + offset, width: 600, height: 430, z: top + 1 },
        },
        { client: appClient, parent: client, via: show.id, target: show.object, overrides: [] },
        {
          client: crypto.randomUUID(),
          parent: appClient,
          via: open.id,
          target: open.object,
          overrides: [],
        },
      );
      const location = next.locations.find((l) => l.owner === target.owner);
      if (!location) next.locations.push({ owner: target.owner, path: lease.key });
      else if (location.path !== lease.key)
        next.locations = next.locations.map((l) =>
          l === location ? { ...l, path: lease.key } : l,
        );
      install(next);
      return id;
    },
    close(id, { discardUnstored = false } = {}) {
      const w = windows.find((w) => w.id === id);
      if (!w) return;
      const removed = new Set([w.client]);
      for (let i = 0; i < 3; i++)
        for (const p of file.placements) if (removed.has(p.parent)) removed.add(p.client);
      const discarded = new Set([id]);
      if (
        discardUnstored &&
        !windows.some((other) => other.id !== id && other.application === w.application)
      )
        discarded.add(w.application);
      install({
        ...file,
        blocks: file.blocks.filter((b) => !discarded.has(b.id)),
        locations:
          discarded.has(w.application) &&
          !file.relations.some(
            (e) =>
              e.role === 'core/opens@1' &&
              !discarded.has(e.subject) &&
              e.object.owner === w.document.owner,
          )
            ? file.locations.filter((l) => l.owner !== w.document.owner)
            : file.locations,
        relations: file.relations.filter(
          (e) =>
            !discarded.has(e.subject) &&
            !(e.object.owner === file.owner && discarded.has(e.object.id)),
        ),
        placements: file.placements.filter((p) => !removed.has(p.client)),
      });
    },
    place: changeBounds,
    raise(id) {
      const w = windows.find((w) => w.id === id);
      const top = Math.max(...windows.map((w) => w.bounds.z));
      if (w && w.bounds.z < top) changeBounds(id, { ...w.bounds, z: top + 1 });
    },
    locate(lease) {
      requireValue(lease.key !== key, 'Workspace and Document need distinct bindings');
      requireValue(
        windows.some((w) => w.document.owner === lease.owner && w.document.id === lease.root.id),
        'Document identity mismatch',
      );
      install({
        ...file,
        locations: [
          ...file.locations.filter((l) => l.owner !== lease.owner),
          { owner: lease.owner, path: lease.key },
        ],
      });
    },
    save() {
      const bytes = JSON.stringify(file, null, 2) + '\n',
        revision = file.rev;
      return binding.write(bytes, () => {
        saved = revision;
      });
    },
  };
}
