/**
 * Independent SDK exercise. The search provider supplies a revision-qualified hit with its
 * desired context in source scalar gaps. The host supplies its ordinary registered views and
 * an immutable index reader. The embedding list owns the returned occurrence disposer.
 *
 * Glossary
 * [Occurrence](../../../ontology/glossary.md#term-occurrence) — one result's mounted read-only presentation.
 * [Scalar gap](../../../ontology/glossary.md#term-text-gap) — boundary from the original Block's beginning.
 */
import { retrieveAnnotatedBlock } from '@metamorphosis/chrysalis-i1/application';

/** Present one rich result from an independently retrieved Block or context fragment. An
 * expired query aborts pending delivery, and abort after mount removes this occurrence.
 * Missing indexed content has no presentation. A stale revision is an explicit refusal. */
export async function presentSearchResult({ reader, views, hit, host, signal }) {
  signal.throwIfAborted();
  const snapshot = await retrieveAnnotatedBlock(reader, hit.ref, {
    interval: hit.interval,
    expectedRevision: hit.revision,
    signal,
  });
  signal.throwIfAborted();
  if (!snapshot) return;
  const release = views.mountRetrieved(snapshot, host);
  function closeResult() {
    signal.removeEventListener('abort', closeResult);
    release();
  }
  // A registered view can synchronously cancel the originating query during mount.
  if (signal.aborted) {
    closeResult();
    signal.throwIfAborted();
  }
  signal.addEventListener('abort', closeResult, { once: true });
  return closeResult;
}
