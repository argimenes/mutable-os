/** Mount the same Flint Palette in a plain inline qualification panel.
 * The browser fixture supplies a copy of the stock witness's native Document.
 * The regular lease and two live Text occurrences remain the only writers.
 *
 * Glossary
 * [Occurrence](../../../ontology/glossary.md#term-occurrence) — independently mounted Text or Palette surface.
 * [Captured invocation](../../../ontology/glossary.md#term-captured-invocation) — the exact Text and scalar selection bound to the Palette.
 */
import { createResolver, memoryStorage } from '@metamorphosis/chrysalis-i1/application';
import { mountEditionOccurrence } from '@metamorphosis/chrysalis-i1/edition';
import { createRenderingEnvironments } from '@metamorphosis/chrysalis-i1/html';
import { mediaServices } from '@metamorphosis/chrysalis-i1/media';
import { createThemeCatalogue, mountInterfaceTheme } from '@metamorphosis/chrysalis-i1/themes';
import { classicInterface, classicReading } from '../../extensions/typography/classic.mts';
import { createContextControlGroup, mountContextAction } from '../../mutable/providers/context-menu.mts';
import { bindFlintTextPalette } from '../../mutable/providers/flint-context-menu.mts';

const layout = document.querySelector('#source-layout');
const reading = document.querySelector('#reading');
const destination = document.querySelector('#inline-witness');
const observation = document.querySelector('#observation');
const present = document.querySelector('#present');
const environment = createRenderingEnvironments();
const themes = createThemeCatalogue();
themes.registerPackage(classicInterface);
themes.registerPackage(classicReading);
const appearance = mountInterfaceTheme(document.documentElement, environment, themes);
appearance.select(classicInterface.id);
const response = await fetch('/native-fixture.json');
const { bytes, sourceRef, peerRef, filename } = await response.json();
const storage = memoryStorage();
await storage.replace(filename, null, bytes);
const media = mediaServices();
const lease = await createResolver({ ...media, storage }).open(filename);
/** Actual Flint-compatible Text mount admitted by the edition for the source Block. */
let sourceSurface;
const edition = mountEditionOccurrence(lease, reading, {
  environment, themes, registry: media.registry,
  typography: { readPreferences: () => ({ theme: classicReading.id }) },
  bindTextSurface(surface) {
    const target = surface.editor.target;
    if (target.owner === sourceRef.owner && target.id === sourceRef.id) sourceSurface = surface;
  },
});

/** Read only the two fixture Blocks and existing owner history at explicit test
 * boundaries. Equality across an attempted action rules out a hidden write. */
function observeDocument() {
  const alignment = ref => lease.blockProperties(ref)
    .find(property => property.type === 'mutable/block-alignment@1')?.value ?? 'left';
  observation.textContent = JSON.stringify({
    revision: lease.revision,
    oldestUndoableRevision: lease.oldestUndoableRevision ?? null,
    dirty: lease.dirty,
    owner: lease.owner,
    sourceBlock: sourceRef.id,
    peerBlock: peerRef.id,
    sourceAlignment: alignment(sourceRef),
    peerAlignment: alignment(peerRef),
  });
}

/** Mount the prepared groups without a Context Menu. Close retires only this
 * mount's listeners. Restore the source selection only while it is still current
 * and this panel held focus, otherwise leave outside focus alone. */
function presentIndependentPalette() {
  const source = sourceSurface;
  const selection = source?.selection();
  if (!selection || selection.anchor === selection.head) throw Error('Select the original witness Text first');
  const rows = bindFlintTextPalette(lease, source, selection)();
  const revision = lease.revision;
  const lifetime = new AbortController();
  const panel = document.createElement('section');
  panel.setAttribute('aria-label', 'Palette witness');
  const title = document.createElement('h2');
  title.textContent = 'Palette';
  const dismiss = document.createElement('button');
  dismiss.type = 'button';
  dismiss.textContent = 'Close Palette witness';
  const status = document.createElement('p');
  status.setAttribute('role', 'status');

  function closePalette() {
    const heldFocus = panel.contains(document.activeElement);
    lifetime.abort();
    panel.remove();
    present.disabled = false;
    if (heldFocus && !source.signal.aborted && !layout.hidden && source.element.isConnected) {
      if (lease.revision === revision) source.restore(selection.anchor, selection.head, true);
      else source.element.focus({ preventScroll: true });
    }
  }

  present.disabled = true;
  panel.append(title, dismiss);
  dismiss.addEventListener('click', closePalette, { signal: lifetime.signal });
  for (const row of rows) {
    const group = createContextControlGroup(document, row);
    group.classList.add('embedded-formatting');
    for (const item of row.items) mountContextAction(group, item, {
      signal: lifetime.signal,
      complete() { observeDocument(); closePalette(); },
      refuse(reason) { status.textContent = reason.message; observeDocument(); },
    });
    panel.append(group);
  }
  panel.append(status);
  destination.append(panel);
  dismiss.focus();
}

present.addEventListener('pointerdown', event => event.preventDefault());
present.addEventListener('click', presentIndependentPalette);
document.querySelector('#undo').addEventListener('click', () => {
  lease.dispatch(lease.root, 'core/undo@1', {}, { epoch: lease.epoch, revision: lease.revision });
  observeDocument();
});
document.querySelector('#edit-peer').addEventListener('click', () => {
  const peer = lease.editor(peerRef);
  peer.dispatch({ kind: 'replace', start: peer.length, end: peer.length, text: '!' }, lease.revision);
  observeDocument();
});
document.querySelector('#hide').addEventListener('click', () => { layout.hidden = !layout.hidden; });
document.querySelector('#retire').addEventListener('click', () => edition.close());
window.addEventListener('pagehide', () => {
  edition.close();
  lease.close({ discard: true });
  appearance.close();
}, { once: true });
observeDocument();
