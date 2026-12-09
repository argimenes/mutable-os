/**
 * Desktop iframe entry for Folio.
 * CavernStartup establishes the active vault before mounting the shared edition III reader.
 * This adapter supplies the native folder and managed asset context expected by that reader.
 *
 * Glossary
 * [Cavern identity](../metamorphosis/ontology/glossary.md#term-cavern-identity) — The identifier that scopes managed asset references and the active vault session.
 * [Vault](../metamorphosis/ontology/glossary.md#concept-vault) — The filesystem collection in which the native store opens and explicitly saves documents.
 * [Native .ink file](../metamorphosis/ontology/glossary.md#term-native-ink-file) — A serialized Mutable document containing canonical blocks and their placements.
 */
import { onMount, onCleanup } from 'solid-js';
import { render } from 'solid-js/web';
import { CavernStartup, useCurrentCavern } from '../src/application/cavern-startup';
import { mountFolio } from '../experiments/folio/iii/viewer';
/**
 * Mount the reader into the active Cavern provider and dispose it when the Solid owner unmounts.
 */
function Reader() {
  const cavern = useCurrentCavern();
  let host;
  /**
   * Read native filenames in documents, falling back to the vault root only when that folder is missing.
   * Combine the result with the active Cavern and session identity.
   */
  async function loadReaderSettings() {
    const activeCavern = cavern.current();
    let documentFolder = 'documents';
    let response = await fetch('/api/native/list?folder=documents');
    if (response.status === 404) {
      documentFolder = '.';
      response = await fetch('/api/native/list?folder=.');
    }
    const listing = await response.json();
    if (!response.ok || !listing.Success) {
      throw Error(listing.Error ?? 'Could not list vault documents.');
    }
    return {
      /** Folder relative to the vault root; a dot denotes the root itself. */
      folder: documentFolder,
      /** Native document filenames directly under this folder, filtered to .ink. */
      files: listing.Data.files.filter((f) => f.toLowerCase().endsWith('.ink')),
      /** Active Cavern identity used to scope assets and knowledge requests. */
      cavernId: activeCavern.cavernGuid,
      /** Active Cavern session bound to this reader. */
      session: activeCavern.session,
      /** Human-readable folder name shown by the publication chooser. */
      vaultName:
        documentFolder === '.' ? activeCavern.name : activeCavern.name + '/' + documentFolder,
    };
  }
  onMount(() => onCleanup(mountFolio(host, loadReaderSettings)));
  return (
    <main
      id="folio"
      style={{
        height: '100dvh',
      }}
      ref={host}
    />
  );
}
render(() => <CavernStartup>{() => <Reader />}</CavernStartup>, document.getElementById('root'));
