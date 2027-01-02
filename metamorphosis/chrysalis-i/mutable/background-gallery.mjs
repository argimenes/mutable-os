/** Edit a single unsent Background choice. This view knows neither the live
 * player nor the host transport. Its only image requests are catalogue JPEGs.
 * Glossary. [Desktop](../../ontology/glossary.md#term-desktop) supplies current
 * state. A [Profile](../../ontology/glossary.md#concept-user-profile) can keep
 * a copy. Draft means the choice about to be applied, never the incumbent. */
import { el } from './ui.mjs';
import { checkedBackground, presets } from './background-sources.mjs';

/** Create one reusable native form. Only literal markup enters innerHTML.
 * The owner supplies busy state and handles Cancel, Remove, Retry and Apply. */
export function createGallery() {
  const panel = el('form', 'background-chooser');
  panel.id = 'background-chooser';
  panel.hidden = true;
  panel.setAttribute('aria-label', 'Desktop background');
  panel.innerHTML = `
 <header><strong>Background</strong><span class="scene-owner"></span></header>
 <div class="scene-segments" role="group" aria-label="Family">
 <button type="button" data-kind="image">Images</button>
 <button type="button" data-kind="video">Videos</button>
 <button type="button" data-kind="youtube">YouTube</button>
 </div>
 <div class="scene-tiles" role="group" aria-label="Scenes"></div>
 <div class="scene-links">
 <button type="button" name="pick"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3 19V5h7l2 3h9v11z"/></svg>Choose file</button>
 <button type="button" name="web"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M10 14l4-4m-4-2 3-3a4.25 4.25 0 0 1 6 6l-3 3m-2 2-3 3a4.25 4.25 0 0 1-6-6l3-3"/></svg>Web address</button>
 </div>
 <input hidden type="file" name="local" aria-label="Local background">
 <div class="scene-file">
 <strong class="scene-name"></strong>
 <label><input type="checkbox" name="keep"> Keep a local copy for this Profile</label>
 <small></small>
 </div>
 <label class="scene-web">Web address<input type="url" name="address" placeholder="https://" autocomplete="off" spellcheck="false"><small></small></label>
 <button type="button" name="back">← Gallery</button>
 <p class="scene-provider">YouTube backgrounds by ID or link are unavailable pending player review.</p>
 <div class="scene-sizing">Sizing<div class="scene-segments" role="group" aria-label="Sizing">
 <button type="button" data-fit="cover">Cover</button><button type="button" data-fit="contain">Fit</button></div></div>
 <div class="scene-current"></div>
 <div role="status"></div>
 <div class="scene-actions">
 <button type="button" name="removeChoice">Remove</button>
 <button type="button" name="retry">Retry</button>
 <button type="button" name="cancelChoice">Cancel</button>
 <button type="submit" name="applyChoice">Apply</button>
 </div>`;
  const { local, pick, web, address, keep, back, applyChoice } = panel.elements;
  const find = (selector) => panel.querySelector(selector);
  const families = panel.querySelectorAll('[data-kind]');
  const sizes = panel.querySelectorAll('[data-fit]');
  let state; // Latest controller snapshot, never modified here.
  let draft; // Family, sizing and source fields including an existing managed id.
  let file; // Exact File from a successful picker gesture until reset or another source.
  const tiles = presets.map((item) => {
    const button = el('button', 'scene-tile');
    button.setAttribute('aria-label', item.label);
    button.type = 'button';
    const frame = el('span', 'scene-frame');
    const image = el('img');
    image.alt = '';
    image.onerror = () => image.replaceWith(el('span', '', 'Preview unavailable'));
    frame.append(image);
    if (item.kind === 'video') {
      const badge = el('span', 'scene-play', '▶');
      badge.setAttribute('aria-hidden', 'true');
      frame.append(badge);
    }
    button.append(frame, el('span', 'scene-caption', item.label));
    find('.scene-tiles').append(button);
    button.onclick = () => {
      changeSource('preset', item.key);
      sync(state);
    };
    return { item, button, image };
  });

  /** Forget any old File and consent together. The native picker can deliver
   * the same name again and a cancelled picker never enters this operation. */
  function changeSource(source, value = '') {
    draft = { version: 1, kind: draft.kind, fit: draft.fit, source, value };
    file = undefined;
    keep.checked = false;
    local.value = address.value = '';
  }
  function reset(choice) {
    draft = { version: 1, kind: 'image', fit: 'cover' };
    changeSource('preset');
    if (choice) draft = { ...choice };
    if (choice?.source === 'web') address.value = choice.value;
  }
  const focus = () => find('[data-kind][aria-pressed=true]').focus({ preventScroll: true });
  for (const button of families)
    button.onclick = () => {
      if (draft.kind === button.dataset.kind) return;
      draft.kind = button.dataset.kind;
      changeSource('preset');
      sync(state);
    };
  for (const button of sizes)
    button.onclick = () => {
      draft.fit = button.dataset.fit;
      sync(state);
    };
  back.onclick = () => {
    changeSource('preset');
    sync(state);
    focus();
  };
  pick.onclick = () => local.click();
  local.onchange = () => {
    const chosen = local.files[0];
    if (!chosen) return;
    changeSource('file', chosen.name);
    file = chosen;
    sync(state);
    if (!keep.disabled) keep.focus();
  };
  web.onclick = () => {
    if (draft.source !== 'web') changeSource('web');
    sync(state);
    address.focus();
  };
  address.oninput = () => {
    draft.value = address.value.trim();
    sync(state);
  };

  /** Project the draft in place, preserving keyboard focus and IME input.
   * Only the visible family acquires stills, once per mounted gallery. */
  function sync(next) {
    state = next;
    const busy = state.loading || state.committing;
    const youtube = draft.kind === 'youtube';
    const remote = draft.source === 'web';
    const kept = draft.source === 'managed';
    const picked = kept || draft.source === 'file';
    const gallery = draft.source === 'preset' && !youtube;
    find('.scene-owner').textContent = state.temporary ? 'Temporary' : 'Local Profile';
    for (const button of families) {
      button.disabled = busy;
      button.setAttribute('aria-pressed', String(button.dataset.kind === draft.kind));
    }
    for (const button of sizes) {
      button.disabled = busy;
      button.setAttribute('aria-pressed', String(button.dataset.fit === draft.fit));
    }
    for (const { item, button, image } of tiles) {
      button.hidden = item.kind !== draft.kind;
      button.disabled = busy;
      button.setAttribute('aria-pressed', String(gallery && !button.hidden && item.key === draft.value));
      if (gallery && !button.hidden && !image.hasAttribute('src')) image.src = item.thumbnail;
    }
    find('.scene-tiles').hidden = !gallery;
    find('.scene-links').hidden = find('.scene-sizing').hidden = youtube;
    find('.scene-provider').hidden = !youtube;
    find('.scene-file').hidden = !picked;
    find('.scene-web').hidden = !remote;
    back.hidden = youtube || gallery;
    pick.disabled = web.disabled = back.disabled = local.disabled = busy;
    local.accept = draft.kind + '/*';
    address.disabled = busy || !remote;
    find('.scene-name').textContent = picked ? draft.value : '';
    keep.parentElement.hidden = !file;
    keep.disabled = busy || state.temporary || !file;
    find('.scene-file small').textContent = kept
      ? 'Kept independently for this Profile. Remove leaves the original untouched.'
      : !file
        ? state.current?.source === 'file'
          ? 'Temporary access for this launch.'
          : 'Choose the file again to restore it.'
        : state.temporary
          ? 'Select a Profile to keep a copy. This file is temporary.'
          : 'A kept copy works across launches. Remove leaves the original untouched. Otherwise access is temporary.';
    let valid = true;
    try {
      checkedBackground(draft);
    } catch {
      valid = false;
    }
    find('.scene-web small').textContent =
      remote && draft.value && !valid
        ? 'Enter a valid HTTP or HTTPS address without credentials.'
        : state.temporary
          ? 'Loads on Apply.'
          : 'This Profile contacts the address again on restore.';
    applyChoice.disabled =
      busy || !valid || youtube || (picked && !file && state.current?.source !== draft.source);
  }
  return {
    panel,
    reset,
    sync,
    focus,
    selection: () => ({ choice: { ...draft }, file, keep: !!file && keep.checked && !keep.disabled }),
  };
}
