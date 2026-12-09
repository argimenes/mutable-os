/**
 * Node filesystem implementation of the application StorageProvider. A stage hook receives
 * the relative filename before file sync, immediately before installation and after
 * installation before durability acknowledgement. It may throw or reject to exercise these
 * boundaries.
 *
 * Glossary
 * Directory — root folder for direct file bindings.
 * Stage hook — optional observer used for controlled failure injection.
 * Flush — sync temporary bytes.
 * Replace — install at the bound filename.
 * Ack — complete the durability acknowledgement.
 */
import type { StorageProvider } from '../application/index.mjs';
/** Resolve a filesystem root and return a provider for direct relative filenames. Optional
 * stage hooks run before the indicated operation; failures after installation are reported as
 * uncertain. */
export function localFolder(
  directory: string,
  atStage?: (stage: 'flush' | 'replace' | 'ack', key: string) => void | Promise<void>,
): Promise<StorageProvider>;
