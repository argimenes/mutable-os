/** The bundled Desktop, build and local settings owner share these six fixed
 * routes and the durable vocabulary. No file lookup or URL request occurs here.
 * Glossary. [Profile](../../ontology/glossary.md#concept-user-profile) stores
 * one descriptor. A preset key survives relocation of its installed asset. */
export const presets = [
  ['image', 'green-aurora', 'Green aurora'],
  ['image', 'wood', 'Desktop'],
  ['image', 'clouds', 'High'],
  ['image', 'snow-aurora', 'Aurora over snow'],
  ['video', 'rain', 'Rain'],
  ['video', 'green-aurora', 'Green aurora'],
].map(([kind, key, label]) => ({
  kind,
  key,
  label,
  // Only catalogue constants enter a GET path, never input or a stored locator.
  path: kind === 'image' ? '/backgrounds/images/' + key + '.jpg' : '/backgrounds/video/' + key + '.mp4',
}));

export function findPreset({ kind, value }) {
  return presets.find((item) => item.kind === kind && item.key === value);
}

/** Return exactly the five persisted fields or refuse the choice. A file value
 * is a label for reselection. Only a fresh File authorises local decoding. */
export function checkedBackground(input) {
  const { version, kind, source, value, fit } = input ?? {};
  if (
    version !== 1 ||
    !['image', 'video'].includes(kind) ||
    !['cover', 'contain'].includes(fit) ||
    typeof value !== 'string' ||
    !value ||
    Object.keys(input).length !== 5
  )
    throw Error('Unsupported background setting');
  if (source === 'preset') {
    if (!findPreset(input)) throw Error('Background preset unavailable');
  } else if (source === 'web') {
    if (!/^https?:\/\//i.test(value) || /[\p{Cc}]/u.test(value) || !URL.canParse(value))
      throw Error('Enter an HTTP or HTTPS address');
    const address = new URL(value);
    if (address.username || address.password) throw Error('Use an address without embedded credentials');
  } else if (source !== 'file' || /[/\\]/.test(value)) {
    throw Error('Choose a local file');
  }
  return { version, kind, source, value, fit };
}
