/** Own declared local identities and Profile preferences in a single conditional
 * settings file. A host connection borrows one serial selection authority.
 *
 * Glossary
 * [Local Actor](../../ontology/glossary.md#concept-local-actor) — enduring declared identity.
 * [User Profile](../../ontology/glossary.md#concept-user-profile) — named preference set associated with an Actor.
 * [Participation Session](../../ontology/glossary.md#concept-participation-session) — interval from acknowledged selection to withdrawal.
 */
import { randomUUID } from 'node:crypto';

import { checkedBackground } from '../mutable/background-sources.mjs';

/** Project only the selected preference. An unknown future record survives
 * other settings writes without becoming a playable source. */
function selectedBackground(image) {
  const stored = image.profiles.find(row => row.id === image.selected)?.background;
  if (stored === undefined) return null;
  try { return checkedBackground(stored); }
  catch { return {unsupported:true}; }
}

const settingsKey = 'profiles.json';
const types = ['interface', 'typography'];
const uuid = /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

function label(value) {
  if (typeof value !== 'string' || !value.trim() || value.length > 160) throw Error('Enter a name of up to 160 characters');
  return value.trim();
}

function preferenceImage(input) {
  if (!input || typeof input !== 'object' || Array.isArray(input) ||
      Object.keys(input).some(key => !types.includes(key))) throw Error('Unsupported Profile preferences');
  return Object.fromEntries(Object.entries(input).filter(([, value]) => value !== null).map(([key, value]) => {
    if (typeof value !== 'string' || value.length > 160 || !/^[\w./-]+@[1-9]\d*$/.test(value))
      throw Error('Expected a versioned theme identity');
    return [key, value];
  }));
}

/** Decode authored settings and retain their stable identity values. A malformed
 * file is refused before any state can select a new origin or replace it. */
function readSettingsImage(bytes) {
  if (bytes === undefined) return { version: 1, actors: [], profiles: [], selected: null };
  const image = JSON.parse(bytes);
  if (image?.version !== 1 || !Array.isArray(image.actors) || !Array.isArray(image.profiles) ||
      image.actors.length > 128 || image.profiles.length > 128) throw Error('Invalid local identity settings');
  const actors = new Set(), profiles = new Set();
  for (const actor of image.actors) {
    if (!uuid.test(actor?.id) || actors.has(actor.id) || !Number.isFinite(Date.parse(actor.createdUtc)))
      throw Error('Invalid declared Actor');
    label(actor.name);
    actors.add(actor.id);
  }
  for (const profile of image.profiles) {
    if (!uuid.test(profile?.id) || profiles.has(profile.id) || !actors.has(profile.actorId))
      throw Error('Invalid local Profile');
    label(profile.name);
    preferenceImage(profile.preferences);
    profiles.add(profile.id);
  }
  if (image.selected !== null && !profiles.has(image.selected)) throw Error('Selected Profile is unavailable');
  return image;
}

/** Read one settings image and issue the first interval for this host connection.
 * The returned object admits local preference operations and supplies attribution
 * context. It cannot issue operational grants. */
export async function createLocalIdentity(storage, media) {
  const durableProfiles = async () => readSettingsImage((await storage.read(settingsKey))?.bytes).profiles;
  await media?.reconcile(durableProfiles);
  const initial = await storage.read(settingsKey);
  let image = readSettingsImage(initial?.bytes);
  // Conditional replacement token of the last acknowledged settings file.
  let token = initial?.token ?? null;
  // Opaque ephemeral ID. Profile changes rotate it even when their Actor matches.
  let participation = randomUUID();
  let live = true;
  await media?.select(selectedBackground(image));
  // All updates from this host connection enter the same acknowledgement order.
  let queue = Promise.resolve();

  function requireLive() {
    if (!live) throw Object.assign(Error('Participation retired'), { code: 'unavailable' });
  }

  function read() {
    requireLive();
    return structuredClone({
      profileId: image.selected,
      background: selectedBackground(image),
      ...(media?.route() ? {mediaRoute:media.route()} : {}),
      participation,
      profiles: image.profiles.map(profile => ({
        id: profile.id, name: profile.name, preferences: profile.preferences,
        actor: image.actors.find(actor => actor.id === profile.actorId),
      })),
    });
  }

  /** Publish a new local interval only after storage acknowledges the selected
   * Profile. Other changes keep the old interval and its captured Actor live. */
  /* <site id="identity.select-participation" represents="concept:ParticipationSession" contributes="assertion:ParticipantIdentityIndependence assertion:IdentificationIsNotAuthorisation assertion:ParticipationLifetimeContinuity"/> */
  async function commitProfileSettings(next) {
    const bytes = JSON.stringify(next) + '\n';
    let receipt;
    try {
      receipt = await storage.replace(settingsKey, token, bytes, requireLive);
    } catch (error) {
      if (error.code !== 'uncertain') throw error;
      const installed = await storage.read(settingsKey);
      if (installed?.bytes !== bytes) throw error;
      // Repeat the identical image under its observed token to obtain durable acknowledgement.
      receipt = await storage.replace(settingsKey, installed.token, bytes, requireLive);
    }
    requireLive();
    token = receipt.token;
    if (image.selected !== next.selected) participation = randomUUID();
    image = next;
  }

  /** Capture a single interval before accepting raw bytes. Queue ownership
   * prevents selection changing between the first and last chunk. A closed
   * session fails the check even while this operation awaits filesystem I/O. */
  function stageBackground(input, stream) {
    const check = () => {
      requireLive();
      if (!media || !image.selected || input.profileId !== image.selected ||
          input.expectedParticipation !== participation)
        throw Error('Select a Profile before keeping a copy.');
    };
    const work = queue.then(() => {
      check();
      return media.stage(input,stream,check);
    });
    queue = work.catch(() => {});
    return work;
  }

  /** Serialize the modest settings catalogue. Only the guarded Background
   * branch may patch that field independently. Creation declares a new Actor
   * unless the caller explicitly selects an existing one by durable ID. */
  function request(input) {
    const {op, name, actorName, actorId, profileId, preferences} = input;
    if (op === 'identity-read') return queue.then(read);
    const update = queue.then(async () => {
      requireLive();
      if (op === 'identity-discard-background') {
        if (typeof input.requestId === 'string') await media?.finish(input.requestId);
        return null;
      }
      const previous = selectedBackground(image);
      const switching = op === 'identity-select';
      const patch = Object.hasOwn(input,'background');
      const next = structuredClone(image);
      const profile = next.profiles.find(row => row.id === profileId);
      if (Object.hasOwn(input, 'background')) {
        // Only the current interval can commit. The same Profile selected
        // again after an intervening switch has a different participation.
        if (op !== 'identity-update' || !profile || profile.id !== image.selected ||
            input.expectedParticipation !== participation ||
            Object.keys(input).some(key => !['op','profileId','expectedParticipation','background'].includes(key)))
          throw Error('Select the current Profile before changing its background');
        const choice = input.background === null ? null : checkedBackground(input.background);
        if (JSON.stringify(selectedBackground(image)) === JSON.stringify(choice)) return read();
        // The client can resize its own incumbent or claim its exact stage.
        // No other settings operation can introduce or resurrect an id.
        if (choice?.source === 'managed' &&
            JSON.stringify({...previous,fit:choice.fit}) !== JSON.stringify(choice) &&
            !media?.claim(choice)) throw Error('Choose this file again.');
        if (choice) profile.background = choice;
        else delete profile.background;
      } else if (op === 'identity-create') {
        if (next.profiles.length >= 128) throw Error('Local Profile limit reached');
        const profileName = label(name);
        const actor = actorId === undefined
          ? { id: randomUUID(), name: label(actorName), createdUtc: new Date().toISOString() }
          : next.actors.find(row => row.id === actorId);
        if (!actor) throw Error('Declared Actor unavailable');
        if (actorId === undefined) next.actors.push(actor);
        next.profiles.push({ id: randomUUID(), actorId: actor.id, name: profileName, preferences: {} });
      } else if (op === 'identity-select') {
        if (profileId !== null && !profile) throw Error('Profile unavailable');
        if (next.selected === profileId) return read();
        next.selected = profileId;
      } else if (op === 'identity-update') {
        if (!profile) throw Error('Profile unavailable');
        if (name !== undefined) profile.name = label(name);
        if (preferences !== undefined) profile.preferences = preferenceImage(preferences);
      } else throw Error('Unsupported identity operation');
      const choice = selectedBackground(next);
      const installing = patch && choice?.source === 'managed' && choice.id !== previous?.id;
      try {
        await commitProfileSettings(next);
      } finally {
        // Even an error may follow installation. Drop the reservation first,
        // then consult actual durable settings before reclaiming a failed copy.
        if (installing) {
          await media.finish(undefined,true);
          if (image !== next) await media.reconcile(durableProfiles,choice.id);
        }
      }
      if (switching || patch) {
        if (!installing) await media?.finish();
        await media?.select(choice);
        if (patch && previous?.id && previous.id !== choice?.id)
          await media?.reconcile(durableProfiles, previous.id);
      }
      return read();
    });
    queue = update.catch(() => {});
    return update;
  }

  /** Borrow the active origin for an independently authorised writer. The
   * opaque original interval can recover its committed receipt after retirement.
   * A fresh commit always requires that its original interval still be selected. */
  /* <site id="identity.capture-origin" checks="assertion:AttributedKnowledgeCommit assertion:ParticipationLifetimeContinuity"/> */
  function captureWrite(requested, origin = requested) {
    const captured = participation;
    const profile = image.profiles.find(row => row.id === image.selected);
    const actor = image.actors.find(row => row.id === profile?.actorId);
    // Retain the earlier unaffiliated client protocol when no Actor is selected.
    const implicitGuest = requested === undefined && origin === undefined && actor === undefined;
    const check = () => {
      requireLive();
      if ((!implicitGuest && requested !== captured) || participation !== captured)
        throw Object.assign(Error('Participation retired. Submit under the current Profile.'), { code: 'unavailable' });
    };
    check();
    return {
      actor, check,
      checkOrigin() {
        check();
        if (!implicitGuest && origin !== captured)
          throw Object.assign(Error('Original participation retired before commitment'), { code: 'unavailable' });
      },
    };
  }

  return {
    read, request, captureWrite, stageBackground,
    deliverBackground: (req,res) => media?.deliver(req,res),
    close() {
      live = false;
      media?.close();
      return queue.then(() => media?.finish());
    },
  };
}
