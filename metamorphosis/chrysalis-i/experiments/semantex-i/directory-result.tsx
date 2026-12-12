/** Render detached directory results as text under ordinary Solid ownership.
 * Glossary. [Cabinet](../../../ontology/glossary.md#concept-cabinet) is the
 * independently admitted directory whose result can retire while mounted.
 */
import type { Accessor } from 'solid-js';
import type { DirectoryResultState } from './cabinet-directory';

function describeDirectoryResult(result: DirectoryResultState): string {
  switch (result.kind) {
    case 'idle': return '';
    case 'pending': return 'Reading directory…';
    case 'retired': return 'Directory reader retired';
    case 'unavailable': return 'Cabinet directory unavailable';
    case 'changed':
    case 'refused':
    case 'failed': return result.diagnostic;
    case 'resolved': return result.value.length ? result.value.map(entry => entry.name).join(' · ') : 'Directory is empty';
  }
}

/** Present the selected admitted listing or its typed failure. */
export function DirectoryResult(props: { result: Accessor<DirectoryResultState> }) {
  return <p role="status">{describeDirectoryResult(props.result())}</p>;
}
