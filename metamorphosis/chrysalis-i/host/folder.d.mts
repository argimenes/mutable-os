import type { StorageProvider } from '../application/index.mjs';
export function localFolder(
  directory: string,
  atStage?: (stage: 'flush' | 'replace' | 'ack', key: string) => void | Promise<void>,
): Promise<StorageProvider>;
