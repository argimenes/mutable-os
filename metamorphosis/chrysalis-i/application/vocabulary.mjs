// Descriptive contributions are separate from executable definitions. Removing a
// definition also invalidates every contribution to that registration.
export function vocabulary(definitions) {
  const byCommand = new Map(),
    byModality = new Map();
  function contribute(owner, key, fields) {
    if (!owner || !definitions.has(key)) throw Error('Unknown command or contributor');
    for (const field of Object.keys(fields))
      if (!['tags', 'aliases', 'categories', 'relations', 'modalities'].includes(field))
        throw Error('Unsupported descriptive metadata');
    const record = structuredClone(fields);
    for (const [field, values] of Object.entries(record)) {
      if (
        !Array.isArray(values) ||
        !values.every((v) =>
          field === 'relations'
            ? v &&
              ['antonym', 'alternative', 'prerequisite'].includes(v.kind) &&
              typeof v.key === 'string'
            : typeof v === 'string' && v.length,
        )
      )
        throw Error('Invalid vocabulary contribution');
    }
    record.owner = owner;
    const records = byCommand.get(key) ?? new Set();
    byCommand.set(key, records);
    records.add(record);
    for (const mode of record.modalities ?? []) {
      const keys = byModality.get(mode) ?? new Set();
      byModality.set(mode, keys.add(key));
    }
    return () => {
      if (byCommand.get(key) !== records || !records.delete(record)) return;
      for (const mode of record.modalities ?? [])
        if (![...records].some((r) => r.modalities?.includes(mode)))
          byModality.get(mode)?.delete(key);
    };
  }
  function remove(key) {
    byCommand.delete(key);
    for (const keys of byModality.values()) keys.delete(key);
  }
  function metadata(key) {
    const records = [...(byCommand.get(key) ?? [])];
    const values = (field) => [...new Set(records.flatMap((r) => r[field] ?? []))];
    return {
      contributors: [...new Set(records.map((r) => r.owner))],
      aliases: values('aliases'),
      categories: values('categories'),
      tags: values('tags'),
      relations: structuredClone(values('relations').filter((r) => definitions.has(r.key))),
    };
  }
  function entries({ modality, query = '', tag, category, related, sharesTags } = {}) {
    const keys = modality ? (byModality.get(modality) ?? []) : definitions.keys();
    const term = query.trim().toLowerCase();
    const tags = sharesTags && metadata(sharesTags).tags;
    const links = related && metadata(related.key).relations.filter((r) => r.kind === related.kind);
    const result = [];
    for (const key of keys) {
      const cmd = definitions.get(key),
        meta = metadata(key);
      if ((tag && !meta.tags.includes(tag)) || (category && !meta.categories.includes(category)))
        continue;
      if (tags && !tags.some((t) => meta.tags.includes(t))) continue;
      if (links && !links.some((r) => r.key === key)) continue;
      if (![key, cmd.descriptor.title, ...meta.aliases].some((t) => t.toLowerCase().includes(term)))
        continue;
      result.push({ cmd, meta });
    }
    return result;
  }
  return { entries, contribute, remove };
}
