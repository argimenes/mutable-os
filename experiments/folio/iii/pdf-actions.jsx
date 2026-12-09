/**
 * Local controls for importing a user-selected PDF or HTTPS URL.
 * The server produces a native publication candidate.
 * The reader’s open callback takes responsibility for admission and subsequent manual saving.
 *
 * Glossary
 * [Source PDF](../../../metamorphosis/ontology/glossary.md#term-source-pdf) — The exact publication bytes from which the reader’s original placement and pagination were derived.
 * [Native wire](../../../metamorphosis/ontology/glossary.md#term-native-wire) — The serialized document envelope loaded or saved by Mutable’s persistence codec.
 * [Vault](../../../metamorphosis/ontology/glossary.md#concept-vault) — The filesystem collection in which the native store opens and explicitly saves documents.
 */
import { createSignal, Show } from 'solid-js';
import { PDF_LIMITS } from '../../../src/pdf/model';
/**
 * Own the picker, URL dialog and busy/error presentation for this reader instance.
 */
export function PdfActions(props) {
  const [busy, setBusy] = createSignal(false);
  const [importMessage, setImportMessage] = createSignal('');
  let picker;
  let dialog;
  let input;
  /**
   * Submit either raw PDF bytes or a JSON URL.
   * Serialize requests per control and report server/admission failures through the status output.
   */
  async function submitPdfImport(selectedFile, sourceUrl) {
    if (busy() || (!selectedFile && !sourceUrl)) {
      return;
    }
    setImportMessage('');
    if (selectedFile?.size > PDF_LIMITS.bytes) {
      setImportMessage('Choose a PDF of 50 MiB or less.');
      return;
    }
    setBusy(true);
    try {
      const route =
        '/api/folio/import-pdf' +
        (selectedFile ? '?name=' + encodeURIComponent(selectedFile.name) : '');
      const response = await fetch(route, {
        method: 'POST',
        headers: {
          'Content-Type': selectedFile ? 'application/pdf' : 'application/json',
        },
        body:
          selectedFile ??
          JSON.stringify({
            url: sourceUrl,
          }),
      });
      const result = await response.json();
      if (!response.ok) {
        throw Error(result.error ?? 'PDF import failed.');
      }
      await props.open(result);
    } catch (error) {
      setImportMessage(error.message);
    } finally {
      setBusy(false);
    }
  }
  return (
    <div class="folio-pdf-actions">
      <button disabled={busy()} onClick={() => picker.click()}>
        Open PDF
      </button>
      <input
        ref={picker}
        hidden
        type="file"
        aria-label="Choose local PDF"
        accept=".pdf,application/pdf"
        onChange={(e) => {
          const file = e.currentTarget.files?.[0];
          e.currentTarget.value = '';
          void submitPdfImport(file);
        }}
      />
      <button
        disabled={busy()}
        onClick={() => {
          setImportMessage('');
          dialog.showModal();
          input.focus();
        }}
      >
        Import PDF from URL
      </button>
      <dialog ref={dialog} aria-label="Import PDF from URL">
        <form
          onSubmit={(e) => {
            e.preventDefault();
            dialog.close();
            void submitPdfImport(undefined, input.value.trim());
          }}
        >
          <label>
            PDF URL
            <input ref={input} type="url" required placeholder="https://…" />
          </label>
          <div>
            <button type="button" onClick={() => dialog.close()}>
              Cancel
            </button>
            <button type="submit">Import PDF</button>
          </div>
        </form>
      </dialog>
      <Show when={busy() || importMessage()}>
        <output role="status">{busy() ? 'Opening PDF…' : importMessage()}</output>
      </Show>
    </div>
  );
}
