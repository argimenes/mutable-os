/** Adapt the existing Document Gateway's one-directory read. The laboratory
 * composition pins the provider scope. The native authority validates paths.
 *
 * Glossary. [Cabinet](../../../ontology/glossary.md#concept-cabinet) is the
 * selected directory. An empty relative path names its root for this read.
 */
import type { Accessor } from 'solid-js';
import type { CabinetEntry, ParticipantResources } from '../../mutable/resource-contracts.mts';
import { bindScopedRead, type ReadState, type ScopedReader } from './scoped-primitives.ts';

export type DirectoryResultState = ReadState<readonly CabinetEntry[]>;

export interface CabinetDirectoryController {
  /** Status of the mounted instrument. */ panelStatus: Accessor<string>;
  /** Update the relative directory selected for reading. */ setPath(value: string): void;
  /** Relative path selected by the owner. */ directoryIntent: Accessor<string>;
}

export interface CabinetDirectoryDeclarations {
  /** Independent owner of the instrument. */ signal: AbortSignal;
  /** The only read granted to this composition. */
  ports: { documentDirectory?: ScopedReader<string, readonly CabinetEntry[]> };
  /** Explicit local source of intent. */ controller: Pick<CabinetDirectoryController, 'directoryIntent'>;
}

/** Restrict a live Document Gateway borrow to directory listing. */
export function cabinetDirectoryReader(
  documents: Pick<ParticipantResources, 'list'>, lifetime: AbortSignal,
): ScopedReader<string, readonly CabinetEntry[]> {
  return {
    lifetime,
    read(relativeDirectory, request) {
      lifetime.throwIfAborted();
      request.throwIfAborted();
      return documents.list(relativeDirectory);
    },
  };
}

/** Share typed, latest-eligible publication with Graph exact inspection. */
export function bindCabinetDirectory(
  reader: CabinetDirectoryDeclarations['ports']['documentDirectory'],
  selected: CabinetDirectoryController['directoryIntent'],
  signal: AbortSignal,
) {
  return bindScopedRead(selected, reader, signal);
}
