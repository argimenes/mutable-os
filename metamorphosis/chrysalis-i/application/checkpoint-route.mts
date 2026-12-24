/** Private experiment opt-in by exact provider object. No SDK endpoint,
 * ambient default or substitute for the checked-file route.
 * Glossary: ../../ontology/glossary.md#term-checkpoint, #term-epoch.
 */
import type { DocumentFile } from './wire.mts';
import type { ResidentDocument } from './document.mts';
/** Resolver borrows this private snapshot until binding, never as a file
 * observation. Provider-owned proof material remains opaque to the resolver. */
export interface CheckpointSource {
  /** Untrusted joined native fields, pending profile and runtime checks. */
  readonly descriptor: unknown;
  /** Provider phase counters for this cold acquisition only. */
  readonly trace: Record<string, number>;
}
import type { SavedReceipt } from './command-contracts.mts';

export const checkpointProviders = new WeakMap<
  object,
  ((
    resident: ResidentDocument,
    key: string,
    source?: CheckpointSource,
  ) => {
    /** Current independently acknowledged graph generation. */
    readonly acknowledgedToken: string | null;
    /** Check the live acknowledged head before publication and each lease. */
    requireCurrent(): void;
    /** Synchronously freeze this invocation, then queue durable installation. */
    save(): Promise<SavedReceipt>;
    /** Release private admission metadata after final pin. */
    retire(): void;
  }) & {
    /** Refuse new acquisitions even when a retired Cabinet still has a resident. */
    requireLive(): void;
    /** Canonical graph enumeration, never applied to an external file. */
    enumerate(file: DocumentFile): DocumentFile;
    /** Resolve a single binding inside a coherent SQLite read snapshot. */
    load(key: string): Promise<CheckpointSource | undefined>;
  }
>();
