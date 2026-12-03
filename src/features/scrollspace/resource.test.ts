import { afterEach, expect, it, vi } from 'vitest';
import { decodeSpace, newSpace } from './manifest';
import { spaceSession } from './resource';
afterEach(() => vi.unstubAllGlobals());
it('accepts an empty Space and refuses dangling identities, nonfinite coordinates and unsupported features', () => {
  expect(decodeSpace(newSpace('Empty')).principalOccurrenceId).toBeUndefined();
  const m = newSpace('Letters', 'id', 'letters/document.ink');
  for (const value of [
    { ...m, principalOccurrenceId: 'missing' },
    { ...m, resources: [] },
    { ...m, schemaVersion: 5 },
    { ...m, document: {} },
    { ...m, surfaces: [{ ...m.surfaces[0], x: Infinity }] },
    { ...m, resources: [{ ...m.resources[0], locationHint: '../lost.ink' }] },
  ])
    expect(() => decodeSpace(value)).toThrow();
});
it('captures the saved state during I/O, rejects overlapping writes and preserves history when a save conflicts', async () => {
  let respond!: (value: Response) => void;
  vi.stubGlobal(
    'fetch',
    vi.fn(
      () =>
        new Promise<Response>((resolve) => {
          respond = resolve;
        }),
    ),
  );
  const s = spaceSession(newSpace('Letters', 'id')),
    loc = { folder: '.', filename: 'Letters.scroll' };
  s.move(-16, -24);
  s.move(-16, -24);
  const first = s.save(loc);
  await expect(s.save(loc)).rejects.toThrow('progress');
  s.move(-40, 10);
  respond(Response.json({ Success: true, Data: { hash: 'saved-generation' } }));
  await first;
  expect(s.dirty()).toBe(true);
  s.undo();
  expect(s.dirty()).toBe(false);
  s.redo();
  expect(s.dirty()).toBe(true);
  const conflict = s.save(loc);
  respond(Response.json({ Success: false, Error: 'Conflict' }, { status: 409 }));
  await expect(conflict).rejects.toThrow('Conflict');
  expect(s.binding()?.hash).toBe('saved-generation');
  s.undo();
  s.undo();
  expect(s.state().surfaces[0].x).toBe(0);
});

it('reconciles a published capture after a lost reply before saving intervening edits', async () => {
  const m = newSpace('Letters', 'id'),
    s = spaceSession(m),
    location = { folder: '.', filename: 'Letters.scroll' };
  const fetch = vi
    .fn()
    .mockRejectedValueOnce(new TypeError('Connection closed'))
    .mockResolvedValueOnce(Response.json({ Success: true, Data: { manifest: m, hash: 'first' } }))
    .mockResolvedValueOnce(Response.json({ Success: true, Data: { hash: 'second' } }));
  vi.stubGlobal('fetch', fetch);
  await expect(s.save(location)).rejects.toThrow('Connection closed');
  s.move(64, -32);
  await s.save(location);
  expect(JSON.parse(fetch.mock.calls[2][1].body).expectedHash).toBe('first');
  expect(s.dirty()).toBe(false);
  expect(s.binding()?.hash).toBe('second');
});

it('migrates a single authored paper without publishing and independently histories repeated occurrences', () => {
  const current = newSpace('Archive', 'a'),
    seed = current.surfaces[0];
  const { presentation, ...oldPaper } = seed;
  const legacy = { ...current, schemaVersion: 1, surfaces: [{ ...oldPaper, x: -420, y: 35, z: 7 }] };
  const m = decodeSpace(legacy),
    s = spaceSession(m, { location: { folder: '.', filename: 'Archive.scroll' }, hash: 'old' });
  expect(s.dirty()).toBe(false);
  expect(legacy.surfaces[0]).not.toHaveProperty('presentation');
  expect(m.surfaces[0]).toMatchObject({ id: seed.id, x: -420, z: 7, presentation: { mode: 'unfurled' } });
  const id = s.addOccurrence('a', 'a.ink', -1, -2, 'resource-card');
  s.update(id, 'Unfurl', { type: 'document-scroll', presentation: { mode: 'unfurled' } });
  s.update(id, 'Constrain', { presentation: { mode: 'constrained', height: 350 } });
  s.move(35, 50, id);
  expect(s.state().surfaces[0]).toEqual(m.surfaces[0]);
  expect(s.state().resources).toHaveLength(1);
  s.remove(seed.id);
  expect(s.state().principalOccurrenceId).toBeUndefined();
  expect(s.state().surfaces[0]).toMatchObject({
    id,
    x: 35,
    y: 50,
    presentation: { mode: 'constrained', height: 350 },
  });
  s.undo();
  s.undo();
  s.undo();
  s.undo();
  s.undo();
  expect(s.dirty()).toBe(false);
  s.redo();
  expect(s.state().surfaces[1]).toMatchObject({ id, type: 'resource-card' });
  for (const invalid of [
    { ...m, surfaces: [seed, seed] },
    { ...m, resources: [...m.resources, ...m.resources] },
    { ...m, surfaces: [{ ...seed, presentation: { mode: 'constrained', height: -1 } }] },
  ])
    expect(() => decodeSpace(invalid)).toThrow();
});

it('keeps independent Portal placements and their occurrence identities through relink, removal and Undo', () => {
  const space = spaceSession(newSpace('Study', 'owner', 'owner.ink'));
  const first = space.placePortal('source', 'definition', 75, 120);
  const second = space.placePortal('source', 'definition', 25, 310);
  expect(first).not.toBe(second);
  const m = space.state();
  expect(decodeSpace(JSON.parse(JSON.stringify(m)))).toEqual(m);
  const portal = m.surfaces[1];
  for (const patch of [
    { portalId: '' },
    { ref: 'missing' },
    { presentation: { mode: 'unfurled' } },
    { section: 'paper-section' },
  ])
    expect(() => decodeSpace({ ...m, surfaces: [{ ...portal, ...patch }] })).toThrow();
  expect(() => decodeSpace({ ...m, schemaVersion: 6 })).toThrow();
  space.relinkPortal(first, 'source', 'replacement');
  expect(space.state().surfaces.find((s) => s.id === second)?.portalId).toBe('definition');
  space.remove(first);
  space.undo();
  expect(space.state().surfaces.find((s) => s.id === first)).toMatchObject({
    portalId: 'replacement',
    x: 75,
    y: 120,
  });
  space.undo();
  expect(space.state()).toEqual(m);
});

it('persists continuous exposure per occurrence, keeps its open reading through furl and rejects collective translation of a weighted paper', () => {
  const legacy = newSpace('Reading', 'same-letter');
  const s = spaceSession(legacy, undefined, true);
  const first = legacy.surfaces[0], second = s.addOccurrence('same-letter', 'letter.ink', 800, 0, 'document-scroll');
  const open = {extent: 213.75, offset: 860, waypointId: 'passage-reading'};
  s.update(first.id, 'Exposure', {exposure:{furled:false,open}});
  const partial = s.state();
  expect(partial.schemaVersion).toBe(9);
  expect(partial.surfaces[1].exposure).toBeUndefined();
  s.update(first.id, 'Furl', {exposure:{furled:true,open}});
  s.undo(); expect(s.state()).toBe(partial);
  s.redo(); expect(s.state().surfaces[0].exposure).toEqual({furled:true,open});
  s.update(first.id, 'Apply paperweight', {weighted:true});
  const fixed = s.state();
  s.move(20, 10, first.id); expect(s.state()).toBe(fixed);
  expect(() => s.change('Move both', {...fixed, surfaces:fixed.surfaces.map(v=>({...v,x:v.x+25}))})).toThrow(/paperweight/);
  expect(s.state()).toBe(fixed);
  s.update(first.id,'Resize',{width:536}); expect(s.state().surfaces[0].x).toBe(first.x);
  s.placePortal('source','portal-def',890,40);
  expect(decodeSpace(JSON.parse(JSON.stringify(s.state()))).schemaVersion).toBe(9);
  s.update(first.id,'Convert',{type:'resource-card',presentation:undefined});
  expect(s.state().surfaces[0]).not.toHaveProperty('exposure');
  expect(s.state().surfaces[1].id).toBe(second);
  expect(legacy.schemaVersion).toBe(2);
  for (const invalid of [{furled:true}, {furled:false,open:{extent:Infinity,offset:0}},
    {furled:false,open:{offset:-1}}, {furled:0,open:{offset:0}}])
    expect(()=>decodeSpace({...partial,surfaces:[{...partial.surfaces[0],exposure:invalid}]})).toThrow();
});

it('captures a session offset on explicit save without adding an arrangement step', () => {
  const legacy = newSpace('Study','letter');
  const space = spaceSession(legacy,undefined,true);
  const offsets = new WeakMap<object,number>();
  space.captureReadingOffsets(offsets);
  expect(space.state()).toBe(legacy);
  const exposure = {furled:false, open:{extent:290,offset:0}};
  space.update(legacy.surfaces[0].id,'Read',{exposure});
  offsets.set(exposure,208);
  space.captureReadingOffsets(offsets);
  expect(space.state().surfaces[0].exposure?.open.offset).toBe(208);
  space.undo();
  expect(space.state()).toBe(legacy);
  space.redo();
  expect(space.state().surfaces[0].exposure?.open.offset).toBe(208);
});
