/** Bind local settings to the production interface and edition preference inputs.
 * Glossary
 * [User Profile](../../ontology/glossary.md#concept-user-profile) — durable personal defaults.
 * [Participation Session](../../ontology/glossary.md#concept-participation-session) — selection interval sent only to the host writer bridge.
 */
import { action, el, input, report } from './ui.mjs';

/** Read the host settings once for this Desktop. The returned composition port
 * supplies current defaults to mounted editions and an opaque interval to the
 * Knowledge bridge. Local state advances only after a settings acknowledgement. */
export async function connectProfileControls(transport, themes, palette, lifetime = transport.signal) {
  const owner = AbortSignal.any([lifetime, transport.signal]);
  let state = await transport.call('identity-read', {}, owner);
  owner.throwIfAborted();
  // The elected Profile's interaction lifetime ends when acknowledgement or
  // reconciliation identifies a successor. It is separate from the connection.
  let participation = new AbortController();
  let pending = false;
  let guestPalette;
  // Interested edition roots own their withdrawal. The source publishes only
  // when the effective personal typography value changes.
  const readers = new Set();
  const panel = document.querySelector('#local-profile');
  const appearance = document.querySelector('#interface-theme');
  const choices = el('select');
  choices.setAttribute('aria-label', 'Active Profile');
  const title = input('Profile name');
  const actorName = input('Declared Actor name');
  const existingActor = el('select');
  existingActor.setAttribute('aria-label', 'Actor for new Profile');
  const newName = input('New Profile name');
  const typography = el('select');
  typography.setAttribute('aria-label', 'Profile typography');
  typography.add(new Option('Context default', ''));
  for (const theme of themes.discover('typography')) typography.add(new Option(theme.title, theme.id));
  const paletteOptions = themes.discover('interface').map(theme => new Option(theme.title, theme.id));
  for (const option of paletteOptions) appearance.add(option);
  const declaration = el('small');
  const profile = () => state.profiles.find(row => row.id === state.profileId);
  const theme = () => profile()?.preferences.typography;
  const profileLabel = row => row.name + ' · ' + row.actor.name;
  function renderProfileControls() {
    const current = profile();
    choices.replaceChildren(new Option('No Profile', ''), ...state.profiles.map(row => new Option(profileLabel(row), row.id)));
    choices.value = current?.id ?? '';
    title.value = current?.name ?? '';
    newName.disabled = pending;
    title.disabled = !current || pending;
    rename.disabled = !current || pending;
    typography.disabled = !current || pending;
    typography.value = [...typography.options].some(option => option.value === theme()) ? theme() : '';
    declaration.textContent = current ? 'Locally declared Actor · ' + current.actor.name + ' · ' + current.actor.id
      : 'Profile selection supplies personal defaults and declared attribution.';
    const selectedActor = existingActor.value;
    const actors = new Map(state.profiles.map(row => [row.actor.id, row.actor]));
    existingActor.replaceChildren(new Option('Declare a new Actor', ''),
      ...[...actors.values()].map(actor => new Option(actor.name + ' · ' + actor.id.slice(0, 8), actor.id)));
    if (actors.has(selectedActor)) existingActor.value = selectedActor;
    actorName.disabled = !!existingActor.value || pending;
    choices.disabled = existingActor.disabled = create.disabled = appearance.disabled = pending;
    const proposed = current ? current.preferences.interface : guestPalette;
    const offered = proposed && themes.resolve(proposed, 'interface') ? proposed : undefined;
    palette.select(offered);
    appearance.value = offered ?? '';
  }

  /** Serialize explicit preference gestures. A failed setting leaves every
   * mounted consumer on the last acknowledged Profile and palette. */
  async function updateSettings(op, body) {
    if (pending || owner.aborted) return;
    const previousTheme = theme();
    pending = true;
    for (const control of panel.querySelectorAll('button,input,select')) control.disabled = true;
    appearance.disabled = true;
    try {
      let acknowledged;
      try {
        acknowledged = await transport.call(op, body);
      } catch (error) {
        if (op !== 'identity-select' || error.code !== 'uncertain') throw error;
        /* <site id="identity.reconcile-selection-acknowledgement" contributes="assertion:ParticipationLifetimeContinuity"/> */
        // A lost acknowledgement can already have retired the old interval.
        // Reconcile once against authoritative state before publishing defaults.
        participation.abort();
        acknowledged = await transport.call('identity-read');
      }
      if (owner.aborted) return;
      const retired = participation.signal.aborted || state.participation !== acknowledged.participation;
      const prior = participation;
      state = acknowledged;
      if (retired) {
        participation = new AbortController();
        prior.abort();
      }
      if (previousTheme !== theme())
        for (const reader of [...readers]) {
          if (!readers.has(reader)) continue;
          try { reader.refresh(); }
          catch (error) { readers.delete(reader); report(error); }
        }
    } finally {
      pending = false;
      if (!owner.aborted) renderProfileControls();
    }
  }

  choices.onchange = () => updateSettings('identity-select', { profileId: choices.value || null }).catch(report);
  existingActor.onchange = () => { actorName.disabled = !!existingActor.value; };
  const rename = action('Rename Profile', () => updateSettings('identity-update', { profileId: state.profileId, name: title.value }));
  const create = action('Create Profile', async () => {
    await updateSettings('identity-create', {
      name: newName.value,
      ...(existingActor.value ? { actorId: existingActor.value } : { actorName: actorName.value }),
    });
    newName.value = '';
    actorName.value = '';
  });
  typography.onchange = () => updateSettings('identity-update', {
    profileId: state.profileId, preferences: { ...profile().preferences, typography: typography.value || null },
  }).catch(report);
  appearance.onchange = () => {
    if (profile()) {
      void updateSettings('identity-update', {
        profileId: state.profileId, preferences: { ...profile().preferences, interface: appearance.value || null },
      }).catch(report);
    } else {
      try {
        palette.select(appearance.value || undefined);
        guestPalette = appearance.value || undefined;
      } catch (error) { appearance.value = guestPalette ?? ''; report(error); }
    }
  };
  function labelled(text, control) {
    const wrapper = el('label', '', text);
    wrapper.append(control);
    return wrapper;
  }
  const controls = [labelled('Active Profile', choices), declaration, title, rename,
    labelled('Profile typography', typography), el('hr'), newName,
    labelled('Actor for new Profile', existingActor), actorName, create];
  panel.append(...controls);
  renderProfileControls();
  owner.addEventListener('abort', () => {
    readers.clear();
    participation.abort();
    for (const control of controls) control.remove();
    for (const option of paletteOptions) option.remove();
    appearance.onchange = null;
    appearance.disabled = true;
  }, { once: true });

  return {
    declaredActor: () => state.profiles.find(profile => profile.id === state.profileId)?.actor,
    participation: () => {
      if (participation.signal.aborted) throw Error('Profile selection is unconfirmed. Select a Profile to continue.');
      return state.participation;
    },
    participationSignal: () => participation.signal,
    typography: {
      readPreferences: () => ({ theme: theme() }),
      observePreferences(refresh) {
        if (owner.aborted) return () => {};
        const reader = { refresh };
        readers.add(reader);
        return () => readers.delete(reader);
      },
    },
  };
}
