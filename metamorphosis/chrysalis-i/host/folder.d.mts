/**
 * Node filesystem implementation of the application StorageProvider. A stage hook receives
 * the relative filename before file sync, immediately before installation and after
 * installation before durability acknowledgement. It may throw or reject to exercise these
 * boundaries.
 *
 * Glossary
 * [Directory](../../ontology/glossary.md#term-folder) — root folder for direct file bindings.
 * [Stage hook](../../ontology/glossary.md#term-stage-hook) — optional observer used for controlled failure injection.
 * [Flush](../../ontology/glossary.md#term-flush) — sync temporary bytes.
 * [Replace](../../ontology/glossary.md#term-replace) — install at the bound filename.
 * [Ack](../../ontology/glossary.md#term-acknowledgement) — complete the durability acknowledgement.
 */
import type { StorageProvider } from '@metamorphosis/chrysalis-i1/application';
/** Resolve a filesystem root and return a provider for direct relative filenames. Optional
 * stage hooks run before the indicated operation; failures after installation are reported as
 * uncertain.
 * @param directory Root filesystem path that the provider creates and canonicalises before admitting bindings.
 * @param atStage Optional failure-injection callback. The key is relative to the provider root. Flush precedes the temporary-file sync, replace precedes installation, and ack runs after installation before the directory sync.
 * @returns A provider whose successful replacement reports a content hash and file-and-directory durability. */
export function localFolder(
  directory: string,
  atStage?: (stage: 'flush' | 'replace' | 'ack', key: string) => void | Promise<void>,
): Promise<StorageProvider>;
