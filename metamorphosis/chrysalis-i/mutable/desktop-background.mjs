/** One mounted Desktop owns playback. A private Profile binding writes the
 * enduring choice. Media preparation and rendering are supplied by the browser
 * or Q1. No Window, graph, Workspace or editor observation is needed.
 * Glossary. [Desktop](../../ontology/glossary.md#term-desktop) owns the scene.
 * [Profile](../../ontology/glossary.md#concept-user-profile) owns its choice.
 * An incumbent is the last committed handle, independent of a pending load. */
import { checkedBackground } from './background-sources.mjs';

/** Reconcile at most one lost field receipt through the same serial owner.
 * A different interval, even with identical settings, cannot attest this write. */
export async function submitBackground(transport, patch) {
  let receipt;
  try {
    receipt = await transport.call('identity-update', patch);
  } catch (error) {
    if (error.code !== 'uncertain') throw error;
    try {
      receipt = await transport.call('identity-read');
    } catch {
      throw Error('Background save unconfirmed. Reopen the Profile before retrying.');
    }
  }
  if (
    receipt.profileId !== patch.profileId ||
    receipt.participation !== patch.expectedParticipation ||
    JSON.stringify(receipt.background) !== JSON.stringify(patch.background)
  )
    throw Error('Background save unconfirmed. Check the selected Profile.');
  return receipt;
}

/** Create an occurrence-local controller. prepare returns one silent, releasable
 * handle with a readiness promise. Only show installs it. Render receives a
 * snapshot without a File, settings authority or transport token. */
export function createDesktopBackground({ prepare, render, hidden = false, reduced = false }) {
  let binding; // Selected interval's private save closure, absent for a guest.
  let remembered = null; // Last acknowledged choice, including an unavailable hint.
  let current; // Committed descriptor that actually has a mounted handle.
  let handle; // Owns media listeners and any temporary object URL until release.
  let candidate; // At most one silent preparation, never a toolbar target.
  let transfer; // Withdraw only this epoch's uncommitted raw File request.
  let epoch = 0; // Choice generation, invalidated before cancellation or owner loss.
  let committing = false; // Only the receipt interval prevents cancellation.
  let closed = false;
  let restorePending = false; // Delay network contact while initially concealed.
  let message = ''; // Choice or recovery feedback, independent of playback.
  let wantsPlay = false; // User intent survives automatic suspension only.
  let attempt = 0; // Invalidates earlier Play promises without retiring the source.
  let starting = false;
  let blocked = false;

  function publishState() {
    if (closed) return;
    const video = handle?.video;
    const motion = !video
      ? ''
      : hidden
        ? 'Suspended'
        : blocked
          ? 'Playback blocked'
          : starting
            ? 'Starting…'
            : video.ended
              ? 'Ended'
              : video.paused
                ? 'Paused'
                : video.readyState < 3
                  ? 'Waiting…'
                  : 'Playing';
    render({
      current,
      remembered,
      temporary: !binding?.save,
      canReadCopy: !!binding?.mediaRoute?.(),
      loading: !!candidate,
      committing,
      message,
      motion,
      muted: video?.muted,
      loop: video?.loop,
      wantsPlay,
    });
  }

  /** Only explicit activation can enable sound. A stale result can neither
   * restart a retired video nor pause a newer attempt on the same handle. */
  async function play() {
    const video = handle?.video;
    if (!video || hidden || closed) return;
    const request = ++attempt;
    wantsPlay = true;
    blocked = false;
    starting = true;
    publishState();
    try {
      await video.play();
    } catch {
      if (request !== attempt) return;
      wantsPlay = false;
      blocked = true;
    }
    if (request === attempt) {
      starting = false;
      publishState();
    }
  }

  function pause() {
    ++attempt;
    wantsPlay = starting = blocked = false;
    handle?.video?.pause();
    publishState();
  }

  /** Suspension has no settings effect. Preserve an explicit Pause across
   * every hide/show pair and never restore an audible request implicitly. */
  function suspend(value) {
    if (closed || hidden === value) return;
    hidden = value;
    const video = handle?.video;
    if (hidden && video) {
      ++attempt;
      starting = false;
      video.muted = true;
      video.pause();
    }
    if (!hidden && restorePending) return restore();
    if (!hidden && wantsPlay && video) return play();
    publishState();
  }

  /** Detach ownership before releasing a handle. Native pause or error can
   * otherwise re-enter the controller during element cleanup. */
  function releaseCurrent() {
    ++attempt;
    const old = handle;
    handle = current = undefined;
    wantsPlay = starting = blocked = false;
    old?.release();
  }

  function discardPreparation() {
    ++epoch;
    restorePending = false;
    transfer?.abort();
    transfer = undefined;
    const old = candidate;
    candidate = undefined;
    old?.release();
  }

  /** Abandon a draft without touching the incumbent. A late decoder callback
   * observes its expired epoch even if native decoding could not be cancelled. */
  function cancel() {
    if (closed || committing) return;
    if (!candidate) return;
    discardPreparation();
    message = '';
    publishState();
  }

  /** Handle current-source loss separately from failed replacement. Keep
   * the descriptor so removal or a fresh explicit retry remains possible. */
  function mediaChanged(source, failed) {
    if (closed || source !== handle) return;
    if (failed) {
      releaseCurrent();
      message = 'Background unavailable. Retry or choose another source.';
    } else if (source.video) {
      const video = source.video;
      if (video.ended && !video.loop) wantsPlay = false;
      if ((hidden || !wantsPlay) && !video.paused) video.pause();
    }
    publishState();
  }

  /** Stage one silent candidate, await its receipt and then hand off the
   * presentation. Null removes it. Automatic restoration never writes back.
   * Only an explicit File can satisfy a local hint, even for the same name. */
  async function replace(choice, file, restoring = false, keep = false) {
    if (closed || committing) return false;
    discardPreparation();
    const request = epoch;
    const previous = handle;
    const previousAttempt = attempt;
    message = '';
    try {
      let descriptor = choice === null ? null : checkedBackground(choice);
      if (keep && (!binding?.stage || !file || descriptor?.source !== 'file'))
        throw Error('Choose a file and select a Profile to keep a copy.');
      const reuse =
        descriptor &&
        current &&
        !file &&
        current.id === descriptor.id &&
        current.kind === descriptor.kind &&
        current.source === descriptor.source &&
        current.value === descriptor.value;
      if (descriptor && !reuse) {
        if (descriptor.source === 'file' && !file)
          throw Error('Reselect ' + descriptor.value + ' to restore this background.');
        const prepared = prepare(
          descriptor,
          file,
          (failed) => mediaChanged(prepared, failed),
          binding?.mediaRoute?.(),
        );
        candidate = prepared;
        publishState();
        await prepared.ready;
        if (request !== epoch) return false;
      }
      if (keep) {
        transfer = new AbortController();
        descriptor = checkedBackground(await binding.stage(file, descriptor, transfer.signal));
        if (request !== epoch) return false;
      }
      if (!restoring && binding?.save) {
        committing = true;
        publishState();
        await binding.save(descriptor);
        if (request !== epoch) return false;
        transfer = undefined;
      }
      remembered = descriptor;
      if (keep) {
        // Only after acknowledgement can the selected read be granted.
        // Relinquish the picker even for this launch. A missing owned file
        // now means recovery of the new remembered choice, never a path lookup.
        candidate.release();
        candidate = undefined;
        releaseCurrent();
        const owned = prepare(
          descriptor,
          undefined,
          (failed) => mediaChanged(owned, failed),
          binding.mediaRoute(),
        );
        candidate = owned;
        committing = false;
        publishState();
        await owned.ready;
        if (request !== epoch) return false;
      }
      committing = false;
      if (!reuse) {
        releaseCurrent();
        handle = candidate;
        candidate = undefined;
      }
      current = descriptor ?? undefined;
      handle?.show(descriptor.fit);
      message = '';
      if (!reuse && handle?.video) {
        handle.video.muted = true;
        handle.video.loop = true;
        wantsPlay = !reduced;
        if (!hidden && wantsPlay) void play();
      }
      publishState();
      return true;
    } catch (error) {
      if (request !== epoch) return false;
      committing = false;
      discardPreparation();
      message = error.message;
      // Most failures leave uninterrupted playback alone. If the platform
      // interrupted this exact play, resume muted unless the user intervened.
      if (
        previous &&
        handle === previous &&
        previousAttempt === attempt &&
        handle.video?.paused &&
        wantsPlay &&
        !hidden &&
        !starting &&
        !blocked
      ) {
        handle.video.muted = true;
        void play();
      }
      publishState();
      return false;
    }
  }

  /** Reapply a settings choice only to an empty surface. A pending user
   * replacement supersedes any restore that was waiting for visibility. */
  function restore() {
    if (closed || handle || candidate || committing) return;
    restorePending = !!remembered && hidden;
    if (remembered && !hidden) return replace(remembered, undefined, true);
    publishState();
  }

  return {
    /** A confirmed switch revokes every operation under the former interval. */
    selectProfile(profile) {
      if (closed) return;
      discardPreparation();
      releaseCurrent();
      committing = false;
      binding = profile;
      remembered = profile.background ?? null;
      message = '';
      return restore();
    },
    apply: (choice, file, keep) => replace(choice, file, false, keep),
    remove: () => replace(null),
    retry: restore,
    play,
    pause,
    cancel,
    suspend,
    reduceMotion(value) {
      reduced = value;
      if (value && handle?.video) pause();
    },
    toggleMute() {
      if (handle?.video && !hidden) handle.video.muted = !handle.video.muted;
      publishState();
    },
    toggleLoop() {
      if (handle?.video) handle.video.loop = !handle.video.loop;
      publishState();
    },
    dispose() {
      closed = true;
      discardPreparation();
      releaseCurrent();
      binding = remembered = undefined;
    },
  };
}
