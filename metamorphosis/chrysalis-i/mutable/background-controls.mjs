/** Bind the bundled Desktop to its private scene controller. Only a user
 * selection or acknowledged Profile switch prepares media. Native element
 * events and page visibility drive transport feedback without any frame loop.
 * Glossary. [Desktop](../../ontology/glossary.md#term-desktop) owns the desk.
 * [Profile](../../ontology/glossary.md#concept-user-profile) supplies a choice.
 * A draft is an uncommitted input, separate from the installed scene. */
import { el, action } from './ui.mjs';
import { presets, findPreset } from './background-sources.mjs';
import { createDesktopBackground } from './desktop-background.mjs';

function labelFor(choice) {
  if (!choice) return 'Theme';
  if (choice.source === 'web') return new URL(choice.value).host;
  return findPreset(choice)?.label ?? choice.value ?? 'Unavailable setting';
}

/** Prepare exactly one silent native decoder. Never attach until the owner
 * commits. Removing src before URL revocation also stops network buffering.
 * An unresolved preparation rejects on release so no pending task is retained. */
function prepareMedia(layer, choice, file, notify) {
  const video = choice.kind === 'video' ? el('video') : undefined;
  const node = video ?? el('img');
  node.setAttribute('aria-hidden', 'true');
  node.draggable = false;
  if (video) {
    video.playsInline = true;
    video.muted = true;
    video.preload = 'auto';
  } else node.alt = '';
  const url = choice.source === 'file' ? URL.createObjectURL(file) : undefined;
  const events = new AbortController();
  const options = { signal: events.signal };
  const load = Promise.withResolvers();
  node.addEventListener(video ? 'loadeddata' : 'load', () => load.resolve(), options);
  node.addEventListener(
    'error',
    () => {
      load.reject(Error('Cannot load this background. Check the source or choose another.'));
      notify(true);
    },
    options,
  );
  if (video)
    for (const event of ['playing', 'waiting', 'pause', 'ended', 'volumechange'])
      node.addEventListener(event, () => notify(false), options);
  node.src = url ?? findPreset(choice)?.path ?? choice.value;
  return {
    ready: load.promise,
    video,
    show(fit) {
      node.style.objectFit = fit;
      if (node.parentNode !== layer) layer.replaceChildren(node);
      layer.parentNode.dataset.scenery = 'true';
    },
    release() {
      if (events.signal.aborted) return;
      events.abort();
      load.reject(Error('Cancelled'));
      if (node.parentNode === layer) delete layer.parentNode.dataset.scenery;
      node.remove();
      video?.pause();
      node.removeAttribute('src');
      video?.load();
      if (url) URL.revokeObjectURL(url);
    },
  };
}

/** Build one non-modal form. Fixed markup contains no user or remote data.
 * HTMLElement references stay local to the owner and are retired on shutdown. */
function createBackgroundForm() {
  const panel = el('form', 'background-chooser');
  panel.id = 'background-chooser';
  panel.hidden = true;
  panel.setAttribute('aria-label', 'Desktop background');
  panel.innerHTML = `
    <strong>Desktop background</strong>
    <div class="scene-current"></div>
    <label>Source<select name="family"><option value="image">Image</option>
      <option value="video">Video</option><option value="youtube">YouTube</option></select></label>
    <label>Preset<select name="preset"></select></label>
    <label>Web address<input type="url" name="address" placeholder="https://…" autocomplete="off"></label>
    <label>Choose file…<input name="local" type="file"></label>
    <label>Sizing<select name="fit"><option value="cover">Cover</option>
      <option value="contain">Fit</option></select></label>
    <small class="scene-note"></small>
    <div role="status"></div>
    <div class="scene-actions"><button type="button" name="removeChoice">Remove</button>
      <button type="button" name="retry">Retry</button>
      <button type="button" name="cancelChoice">Cancel</button>
      <button type="submit" name="applyChoice">Apply</button></div>`;
  return panel;
}

/** Install only on the real bundled desk. Borrow no editor or Window owner.
 * The returned private port accepts an acknowledged Profile, never raw grants. */
export function installBackgroundControls(lifetime) {
  const desk = document.querySelector('#desk');
  const layer = el('div', 'desktop-scene');
  desk.prepend(layer);
  const group = el('div', 'background-toolbar');
  group.setAttribute('role', 'group');
  group.setAttribute('aria-label', 'Desktop background');
  document.querySelector('#cabinet-label').before(group);
  const panel = createBackgroundForm();
  document.body.append(panel);
  const { family, preset, address, local, fit, removeChoice, retry, cancelChoice, applyChoice } = panel.elements;
  const note = panel.querySelector('.scene-note');
  const result = panel.querySelector('[role=status]');
  const currentLabel = panel.querySelector('.scene-current');
  const status = el('span', 'scene-status');
  status.setAttribute('role', 'status');
  const motion = matchMedia('(prefers-reduced-motion: reduce)');
  const narrow = matchMedia('(max-width: 1250px)');
  const events = new AbortController();
  const options = { signal: events.signal };
  let state; // Last direct observation. Toolbar actions never address the draft.
  let composing = false; // Only the active native composition can defer focus transfer.
  let draftFile; // The explicitly picked File is never recovered from a label.
  let hiddenPage = false; // A suspended page can remain mounted until pageshow.
  const owner = createDesktopBackground({
    hidden: document.hidden || !desk.clientWidth || !desk.clientHeight,
    reduced: motion.matches,
    render,
    prepare: (choice, file, notify) => prepareMedia(layer, choice, file, notify),
  });
  const open = action('Background…', () => openChooser());
  open.setAttribute('aria-controls', panel.id);
  open.setAttribute('aria-expanded', 'false');
  const disclosure = action('Playback', () => setDisclosure(transport.hidden));
  const transport = el('div', 'scene-transport');
  transport.id = 'scene-transport';
  disclosure.setAttribute('aria-controls', transport.id);
  const play = action('Play', () => (state.wantsPlay ? owner.pause() : owner.play()));
  const sound = action('Enable sound', owner.toggleMute);
  const loop = action('Loop', owner.toggleLoop);
  const remove = action('Remove', () => void removeBackground());
  remove.setAttribute('aria-label', 'Remove background');
  transport.append(play, sound, loop, remove);
  group.append(open, disclosure, transport, status);

  function setDisclosure(expanded) {
    transport.hidden = !expanded;
    disclosure.setAttribute('aria-expanded', String(expanded));
  }
  function layoutToolbar() {
    disclosure.hidden = !narrow.matches || (!state.current && !state.remembered);
    setDisclosure(!narrow.matches);
  }

  /** Render observations in place. Never rebuild controls during play, an
   * important focus guarantee for both keyboard and pointer operation. */
  function render(next) {
    const changed = state?.current !== next.current || state?.remembered !== next.remembered;
    state = next;
    if (changed) layoutToolbar();
    const busy = next.committing;
    play.hidden = sound.hidden = loop.hidden = !next.motion;
    play.textContent = next.wantsPlay ? 'Pause' : 'Play';
    sound.textContent = next.muted ? 'Enable sound' : 'Mute';
    loop.setAttribute('aria-pressed', String(!!next.loop));
    remove.hidden = removeChoice.hidden = !next.current && !next.remembered;
    remove.disabled = removeChoice.disabled = cancelChoice.disabled = busy;
    retry.hidden =
      !next.remembered || !!next.current || next.remembered.source === 'file' || next.remembered.unsupported;
    retry.disabled = busy || next.loading;
    const pending = busy ? 'Updating…' : next.loading ? 'Loading…' : '';
    const feedback = pending || next.message;
    const text = [next.motion, feedback || (next.temporary && next.current ? 'Temporary' : '')]
      .filter(Boolean)
      .join(' · ');
    if (status.textContent !== text) status.textContent = text;
    status.title = text;
    result.textContent = feedback;
    const label =
      'Current · ' +
      labelFor(next.current) +
      (!next.current && next.remembered ? ' · Remembered ' + labelFor(next.remembered) : '');
    currentLabel.textContent = label + (next.temporary ? ' · Temporary, no Profile' : ' · Local Profile');
    open.title = currentLabel.textContent;
    if (!panel.hidden) syncInputs();
  }

  /** Offer web and picker routes alongside named choices. Editing fields
   * never acquires a source, and YouTube has no implicit substitute. */
  function syncInputs() {
    const youtube = family.value === 'youtube';
    const web = preset.value === 'web';
    const picked = preset.value === 'file';
    for (const field of [family, preset, address, local, fit]) field.disabled = state.committing || state.loading;
    address.parentElement.hidden = !web;
    address.disabled ||= !web;
    local.parentElement.hidden = !picked;
    local.parentElement.firstChild.textContent =
      state.remembered?.source === 'file' && !state.current ? 'Reselect file…' : 'Choose file…';
    fit.parentElement.hidden = youtube;
    note.textContent = youtube
      ? 'YouTube backgrounds unavailable pending player and placement review.'
      : picked
        ? 'Temporary access. Reselect this file after reopening.'
        : web
          ? state.temporary
            ? 'Loads the selected address.'
            : 'The address is stored locally and contacted again on restore.'
          : 'Cover fills the Desktop. Fit keeps the entire scene visible.';
    applyChoice.disabled =
      youtube ||
      state.committing ||
      state.loading ||
      (picked && !draftFile && !(state.current?.source === 'file' && state.current.kind === family.value));
  }

  /** Select only a source family and labels. A prior filename is never
   * copied into the platform picker or interpreted as a path. */
  function populateSources(choice) {
    const kind = family.value;
    draftFile = undefined;
    local.value = '';
    local.accept = kind + '/*';
    address.value = choice?.source === 'web' ? choice.value : '';
    const choices = presets.filter((item) => item.kind === kind).map((item) => new Option(item.label, item.key));
    if (kind === 'youtube') choices.push(new Option('YouTube · unavailable', 'unavailable'));
    else choices.push(new Option('Web address', 'web'), new Option('Local file', 'file'));
    preset.replaceChildren(...choices);
    if (choice) preset.value = choice.source === 'preset' ? choice.value : choice.source;
    if (!choice && kind === 'youtube') preset.value = 'unavailable';
    syncInputs();
  }

  /** Either entry edits the same unsent draft. Opening a second time may
   * reposition the panel but cannot discard input or cancel an active load. */
  function openChooser(point) {
    if (composing || events.signal.aborted) return;
    const choice = state.current ?? state.remembered;
    if (panel.hidden && !state.loading && !state.committing) {
      family.value = choice?.kind ?? 'image';
      populateSources(choice?.unsupported ? null : choice);
    }
    panel.style.maxHeight = '';
    panel.hidden = false;
    open.setAttribute('aria-expanded', 'true');
    syncInputs();
    // Position just once per invocation in viewport CSS pixels. CSS bounds
    // the form even when its choice rows grow or the viewport shrinks.
    const origin = point ? null : open.getBoundingClientRect();
    const left = point?.clientX ?? origin.left;
    const top = point?.clientY ?? origin.bottom;
    const width = panel.offsetWidth;
    const height = panel.offsetHeight;
    const inset = 8; // Match the chooser CSS edge allowance.
    panel.style.left = Math.max(inset, Math.min(left, innerWidth - width - inset)) + 'px';
    panel.style.top = Math.max(inset, Math.min(top, innerHeight - height - inset)) + 'px';
    panel.style.maxHeight = 'calc(100dvh - ' + (parseFloat(panel.style.top) + inset) + 'px)';
    family.focus({ preventScroll: true });
  }
  function closeChooser() {
    const returnFocus =
      panel.contains(document.activeElement) || (!panel.hidden && document.activeElement === document.body);
    panel.hidden = true;
    open.setAttribute('aria-expanded', 'false');
    draftFile = undefined;
    local.value = address.value = '';
    if (returnFocus) open.focus({ preventScroll: true });
  }
  function cancelDraft() {
    if (state.committing) return;
    owner.cancel();
    closeChooser();
  }
  async function removeBackground() {
    if (await owner.remove()) closeChooser();
  }

  family.onchange = () => populateSources();
  preset.onchange = syncInputs;
  local.onchange = () => {
    draftFile = local.files[0] ?? draftFile;
    syncInputs();
  };
  cancelChoice.onclick = cancelDraft;
  removeChoice.onclick = removeBackground;
  retry.onclick = () => owner.retry();
  panel.onkeydown = (event) => {
    if (event.key === 'Escape' && !event.isComposing) {
      event.preventDefault();
      cancelDraft();
    }
  };
  panel.onsubmit = async (event) => {
    event.preventDefault();
    if (composing || applyChoice.disabled) return;
    const source = ['web', 'file'].includes(preset.value) ? preset.value : 'preset';
    const value =
      source === 'web'
        ? address.value.trim()
        : source === 'file'
          ? (draftFile?.name ?? state.current?.value)
          : preset.value;
    if (
      await owner.apply(
        { version: 1, kind: family.value, source, value, fit: fit.value },
        source === 'file' ? draftFile : undefined,
      )
    )
      closeChooser();
  };
  desk.addEventListener(
    'contextmenu',
    (event) => {
      if (
        event.defaultPrevented ||
        composing ||
        ![desk, document.querySelector('#windows'), layer].includes(event.target)
      )
        return;
      event.preventDefault();
      openChooser(event);
    },
    options,
  );
  // Pointer transport actions should not blur an active native Text. Keyboard
  // users still focus and activate the ordinary buttons in their natural order.
  group.addEventListener('mousedown', (event) => event.preventDefault(), options);
  group.addEventListener(
    'click',
    (event) => {
      if (composing) {
        event.preventDefault();
        event.stopPropagation();
      }
    },
    { ...options, capture: true },
  );
  document.addEventListener(
    'compositionstart',
    () => {
      composing = true;
    },
    options,
  );
  document.addEventListener(
    'compositionend',
    () => {
      composing = false;
    },
    options,
  );
  narrow.addEventListener('change', layoutToolbar, options);
  motion.addEventListener('change', () => owner.reduceMotion(motion.matches), options);
  // One pane-local size read on visibility change, never on a Window drag.
  const visibility = () => owner.suspend(hiddenPage || document.hidden || !desk.clientWidth || !desk.clientHeight);
  document.addEventListener('visibilitychange', visibility, options);
  const resize = new ResizeObserver(visibility);
  resize.observe(desk);
  window.addEventListener(
    'pageshow',
    () => {
      hiddenPage = false;
      visibility();
    },
    options,
  );
  window.addEventListener(
    'pagehide',
    (event) => {
      if (!event.persisted) dispose();
      else {
        hiddenPage = true;
        visibility();
      }
    },
    options,
  );

  /** Release both the media owner and all mounted controls on final exit. */
  function dispose() {
    if (events.signal.aborted) return;
    events.abort();
    resize.disconnect();
    owner.dispose();
    layer.remove();
    panel.remove();
    group.remove();
  }
  lifetime.addEventListener('abort', dispose, { once: true });
  return {
    selectProfile(profile) {
      closeChooser();
      return owner.selectProfile(profile);
    },
  };
}
