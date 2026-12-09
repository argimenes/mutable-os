/**
 * Desktop iframe entry for Folio.
 * CavernStartup establishes the active vault before mounting the shared edition III reader.
 * This adapter supplies the native folder and managed asset context expected by that reader.
 *
 * Glossary
 * Cavern identity — The identifier that scopes managed asset references and the active vault session.
 * Vault — The filesystem collection in which the native store opens and explicitly saves documents.
 * Native .ink file — A serialized Mutable document containing canonical blocks and their placements.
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
    let folder = 'documents';
    let response = await fetch('/api/native/list?folder=documents');
    if (response.status === 404) {
      folder = '.';
      response = await fetch('/api/native/list?folder=.');
    }
    const listing = await response.json();
    if (!response.ok || !listing.Success) {
      throw Error(listing.Error ?? 'Could not list vault documents.');
    }
    return {
      folder,
      files: listing.Data.files.filter((f) => f.toLowerCase().endsWith('.ink')),
      cavernId: activeCavern.cavernGuid,
      session: activeCavern.session,
      vaultName: folder === '.' ? activeCavern.name : activeCavern.name + '/' + folder,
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
