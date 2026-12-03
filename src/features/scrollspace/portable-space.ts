import { decodeSpace, type SpaceManifest } from './manifest';
import { hashBytes, filePickers, type Grant, remember } from './material-files';

export type PortableSpace = { handle?: Grant; name: string; hash: string; key: string };
export async function readPortable(file: File, handle?: Grant) {
  if (!/\.scroll$/i.test(file.name) || file.size > 4 * 1024 * 1024)
    throw Error('Choose a .scroll file under 4 MiB.');
  const bytes = await file.arrayBuffer(),
    manifest = decodeSpace(JSON.parse(new TextDecoder().decode(bytes)));
  const key = 'space:' + manifest.spaceId,
    hash = await hashBytes(bytes);
  return { manifest, binding: { handle, name: file.name, hash, key } as PortableSpace };
}
export async function writePortable(manifest: SpaceManifest, name: string, previous?: PortableSpace) {
  if (!/\.scroll$/i.test(name)) throw Error('Choose a .scroll filename.');
  const capture = JSON.stringify(decodeSpace(manifest)),
    blob = new Blob([capture], { type: 'application/json' });
  if (blob.size > 4 * 1024 * 1024) throw Error('Space exceeds 4 MiB.');
  const picker = filePickers().showSaveFilePicker;
  const h =
    previous?.handle ??
    (await picker?.({
      suggestedName: name,
      types: [{ description: 'Scroll Space', accept: { 'application/json': ['.scroll'] } }],
    }));
  if (!h) {
    const a = document.createElement('a');
    a.download = name;
    a.href = URL.createObjectURL(blob);
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 1500);
    return;
  }
  if (!/\.scroll$/i.test(h.name)) throw Error('Choose a .scroll filename.');
  const writer = await h.createWritable({ mode: 'exclusive' });
  try {
    const file = await h.getFile();
    const verifyExisting = !!previous?.handle || file.size > 0;
    if (verifyExisting && (!previous || (await hashBytes(await file.arrayBuffer())) !== previous.hash))
      throw Error('The destination contains another generation. Reopen it or choose a new filename.');
    await writer.write(blob);
    await writer.close();
  } catch (e) {
    await writer.abort().catch(() => {});
    throw e;
  }
  const key = 'space:' + manifest.spaceId;
  await remember(key, h);
  return { handle: h, key, name: h.name, hash: await hashBytes(await blob.arrayBuffer()) };
}
