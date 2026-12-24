/** Private experiment opt-in by exact provider object. No SDK endpoint,
 * ambient default or substitute for the checked-file route.
 * Glossary: ../../ontology/glossary.md#term-checkpoint, #term-epoch.
 */
import type { ResidentDocument } from './document.mts';
import type { StoredFile } from './resource-contracts.mts';
import type { SavedReceipt } from './command-contracts.mts';

export const checkpointProviders = new WeakMap<
  object,
  ((
    resident: ResidentDocument,
    key: string,
    record?: StoredFile | null,
  ) => {
    /** Current independently acknowledged graph generation. */
    readonly acknowledgedToken: string | null;
    /** Synchronously freeze this invocation, then queue durable installation. */
    save(): Promise<SavedReceipt>;
    /** Release private admission metadata after final pin. */
    retire(): void;
  }) & {
    /** Refuse new acquisitions even when a retired Cabinet still has a resident. */
    requireLive(): void;
  }
>();
