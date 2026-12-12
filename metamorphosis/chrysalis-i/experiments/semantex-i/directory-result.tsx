/** Render detached directory results as text under ordinary Solid ownership.
 * Glossary. [Cabinet](../../../ontology/glossary.md#concept-cabinet) is the
 * independently admitted directory whose result can retire while mounted.
 */
import { createEffect, getOwner, onCleanup, onMount, type Accessor } from 'solid-js';
import type { CabinetEntry } from '../../mutable/resource-contracts.mts';
import { createOrderedPlacement } from './ordered-placement';
import { mountSolidPlacementRow } from './solid-placement';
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
    case 'resolved': return result.value.length ? '' : 'Directory is empty';
  }
}

/** Present the selected admitted listing or its typed failure. */
export function DirectoryResult(props: { result: Accessor<DirectoryResultState> }) {
  let list!: HTMLUListElement;
  const owner = getOwner();
  onMount(() => {
    const scope = new AbortController();
    onCleanup(() => scope.abort());
    const children = createOrderedPlacement<CabinetEntry, number>({
      container: list, lifetime: scope.signal, compareRank: (a, b) => a - b,
      mount: initial => mountSolidPlacementRow(list.ownerDocument, owner, initial, value => <li>{value().name}</li>),
    });
    let sequence = 0;
    // The existing Document Gateway lists one directory as a snapshot. Use
    // its supplied order explicitly and clear the projection on invalidation.
    createEffect(() => {
      const result = props.result();
      const rows = result.kind === 'resolved' ? result.value : [];
      children.replace(++sequence, rows.map((entry, rank) => ({ key: entry.name, value: entry, rank, shown: true })));
    });
  });
  return <><p role="status">{describeDirectoryResult(props.result())}</p><ul ref={list} aria-label="Directory contents" /></>;
}
