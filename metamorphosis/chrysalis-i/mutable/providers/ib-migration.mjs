/** Read the historical I-B bundled format only at migration. The current host accepts
 * generic instances. Unclaimed resource references are recovered separately from this
 * best-effort reconstruction of old pane grouping.
 *
 * Glossary
 * [Workspace](../../../ontology/glossary.md#term-workspace-layout) — canonical resource routes and hosting arrangement.
 */
export function migrateBundledArrangement(old) {
  if (
    !old ||
    typeof old !== 'object' ||
    'schema' in old ||
    !Array.isArray(old.windows) ||
    !Array.isArray(old.tools)
  )
    throw Error('Unknown saved Desktop format; original retained');
  const instances = old.windows.map((group, i) => ({
    id: 'ib/window/' + i,
    definition: 'mutable/flint@1',
    bounds: group.bounds,
    routes: group.tabs.map((t) => t.id),
    state: { version: 1, tabs: group.tabs, active: group.active },
  }));
  const sourceId = instances[old.active]?.id;
  for (const item of old.tools) {
    const key = 'mutable/' + item.name.toLowerCase() + '@1';
    instances.push({
      id: 'ib/instrument/' + instances.length,
      definition: key,
      bounds: item.bounds,
      sourceId: key === 'mutable/cardex@1' ? undefined : sourceId,
    });
  }
  return {
    schema: 2,
    instances,
    sourceId,
    focused: [...instances].sort((a, b) => b.bounds.z - a.bounds.z)[0]?.id,
  };
}
