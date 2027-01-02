/** Q1 drives the real serial identity owner and two independent Desktop lifetimes.
 * Glossary. [Profile](../../ontology/glossary.md#concept-user-profile) stores a choice.
 * [Desktop](../../ontology/glossary.md#term-desktop) owns only live playback. */
import test from 'node:test';
import assert from 'node:assert/strict';
import { createLocalIdentity } from '../host/local-identity.mjs';

test('Q1 · the Profile remembers scenery while the Desktop owns motion', async () => {
  let stored; // Last acknowledged settings bytes and conditional token.
  let writes = 0; // Successful settings replacements, including fixture setup.
  const storage = {
    read: async () => stored,
    async replace(key, token, bytes) {
      assert.equal(key, 'profiles.json');
      assert.equal(token, stored?.token ?? null);
      stored = { bytes, token: String(++writes) };
      return stored;
    },
  };
  const host = await createLocalIdentity(storage);
  assert.equal(typeof host.stageBackground, 'function', 'R3a requires an interval-bound staging operation');
  for (const name of ['A', 'B']) await host.request({ op: 'identity-create', name, actorName: name });
  const [a, b] = host.read().profiles;
  const select = (profile) => host.request({ op: 'identity-select', profileId: profile.id });
  await select(a);
  const preferences = { interface: 'classic/ui@1', typography: 'classic/text@1' };
  const initial = await host.request({ op: 'identity-update', profileId: a.id, preferences });
  const rain = { version: 1, kind: 'video', source: 'preset', value: 'rain', fit: 'cover' };
  const patch = (state, background) => ({
    op: 'identity-update',
    profileId: state.profileId,
    expectedParticipation: state.participation,
    background,
  });
  const receipt = await host.request(patch(initial, rain));
  assert.deepEqual(receipt.background, rain, 'identity-update must acknowledge the selected background');
  assert.deepEqual(receipt.profiles, initial.profiles);
  assert.equal(receipt.participation, initial.participation);
  assert.deepEqual((await createLocalIdentity(storage)).read().background, rain);
  await assert.rejects(host.request(patch(initial, { ...rain, playing: true })));
  await assert.rejects(host.request({ ...patch(initial, null), preferences: {} }));
  const { createDesktopBackground, submitBackground } = await import('../mutable/desktop-background.mjs');
  let reads = 0; // Only reconciliation reads after a deliberately lost reply.
  let lose = true;
  const next = { ...rain, source: 'web', value: 'https://example.org/river.mp4' };
  const transport = {
    async call(op, body) {
      if (op === 'identity-read') reads++;
      const answer = await host.request({ ...body, op });
      if (lose) {
        lose = false;
        throw Object.assign(Error('lost'), { code: 'uncertain' });
      }
      return answer;
    },
  };
  const before = writes;
  const confirmed = await submitBackground(transport, patch(initial, next));
  assert.deepEqual(confirmed.background, next);
  assert.equal(reads, 1);
  assert.equal(writes, before + 1);
  let opened = 0,
    released = 0,
    plays = 0; // Cumulative prepared handles, final releases and play requests.
  let playing = 0,
    preparing = 0,
    peak = 0; // Current decoders playing, unresolved loads and peak plays across both owners.
  let gate; // Optional single delayed load, deliberately completing after cancellation.
  let live; // Last installed test video, never a candidate.
  /** Count each silent preparation once, including rejection and cancellation.
   * A second release violates ownership even if the simulated decoder is idle. */
  function prepare() {
    opened++;
    preparing++;
    let pending = true;
    const finish = () => {
      if (pending) {
        pending = false;
        preparing--;
      }
    };
    const video = {
      paused: true,
      muted: true,
      loop: true,
      async play() {
        plays++;
        if (this.paused) playing++;
        this.paused = false;
        peak = Math.max(peak, playing);
      },
      pause() {
        if (!this.paused) playing--;
        this.paused = true;
      },
    };
    let disposed = false;
    return {
      video,
      ready: (gate?.promise ?? Promise.resolve()).finally(finish),
      show() {
        assert.ok(!disposed);
        live = video;
      },
      release() {
        assert.ok(!disposed);
        disposed = true;
        video.pause();
        released++;
        finish();
      },
    };
  }
  let view;
  const owner = () =>
    createDesktopBackground({
      prepare,
      render: (s) => {
        view = s;
      },
    });
  const bind = (state) => ({
    background: state.background,
    save: (value) => submitBackground(transport, patch(state, value)),
  });
  const first = owner();
  await first.selectProfile(bind(confirmed));
  assert.equal(playing, 1);
  const original = live;
  const unchanged = [writes, opened, plays];
  gate = Promise.withResolvers();
  const pending = first.apply(rain);
  assert.equal(preparing, 1);
  first.cancel();
  gate.resolve();
  await pending;
  assert.equal(live, original);
  // Opening a candidate charges one preparation. It cannot restart the
  // incumbent or write settings when explicitly cancelled.
  const [priorWrites, priorLoads, priorPlays] = unchanged;
  assert.deepEqual([writes, opened, plays], [priorWrites, priorLoads + 1, priorPlays]);
  assert.equal(released, 1);
  gate = Promise.withResolvers();
  const failure = first.apply(rain);
  first.pause();
  gate.reject(Error('decode'));
  await failure;
  assert.ok(live.paused);
  first.suspend(true);
  first.suspend(false);
  assert.equal(playing, 0);
  first.play();
  first.toggleMute();
  assert.equal(live.muted, false);
  first.suspend(true);
  first.suspend(false);
  assert.equal(playing, 1);
  assert.ok(live.muted);
  gate = Promise.withResolvers();
  const late = first.apply(rain);
  await first.selectProfile(bind(await select(b)));
  const again = await select(a);
  await assert.rejects(host.request(patch(initial, null)));
  gate.resolve();
  gate = undefined;
  await first.selectProfile(bind(again));
  await late;
  assert.equal(view.current.value, next.value);
  assert.equal(playing, 1);
  const refused = owner();
  await refused.selectProfile({
    save: async () => {
      throw Error('refused');
    },
  });
  const active = live;
  assert.equal(await refused.apply(rain), false);
  assert.equal(playing, 1);
  assert.equal(live, active);
  refused.dispose();
  // A settings refusal with an incumbent must release only the candidate.
  const originalCall = transport.call;
  transport.call = async () => {
    throw Error('conditional conflict');
  };
  assert.equal(await first.apply(rain), false);
  assert.equal(live, active);
  assert.equal(playing, 1);
  transport.call = originalCall;
  const file = { version: 1, kind: 'video', source: 'file', value: 'pond.mp4', fit: 'contain' };
  await first.apply(file, { name: 'pond.mp4' });
  assert.deepEqual(host.read().background, file);
  gate = Promise.withResolvers();
  const afterClose = first.apply(rain);
  first.dispose();
  gate.resolve();
  assert.equal(await afterClose, false);
  assert.deepEqual(host.read().background, file);
  gate = undefined;
  const reopened = owner();
  const last = await createLocalIdentity(storage);
  await reopened.selectProfile({
    background: last.read().background,
    save: (value) => last.request(patch(last.read(), value)),
  });
  assert.match(view.message, /reselect/i);
  assert.equal(playing, 0);
  await reopened.remove();
  assert.equal(last.read().background, null);
  assert.deepEqual(last.read().profiles, initial.profiles);
  reopened.dispose();
  assert.deepEqual([playing, preparing, peak, released], [0, 0, 1, opened]);
  console.log({ writes, reads, opened, released, plays, playing, preparing, peak });
});
