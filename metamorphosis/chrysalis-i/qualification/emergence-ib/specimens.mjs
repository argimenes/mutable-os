/** Recover small, newly admitted witnesses and the primary historical sources.
 * Keep original bytes beside portable native images and first-refusal transitions.
 *
 * Glossary
 * [Document](../../../ontology/glossary.md#concept-document) — independently identified authored file.
 */
import * as fs from 'node:fs/promises';
import { gunzipSync } from 'node:zlib';
import { interpretDocument, mediaServices } from '../../media/convert.mjs';
const root = new URL('../../../../', import.meta.url),
  review = new URL('metamorphosis/verification/', root);
const read = async (p) =>
  gunzipSync(await fs.readFile(new URL(p, review)))
    .toString()
    .trim()
    .split('\n')
    .map((l) => JSON.parse(l));
const before = await read('emergence-ia/census/admission.jsonl.gz'),
  after = await read('emergence-ib/evidence/admission.jsonl.gz'),
  registry = mediaServices();
const prior = new Map(before.map((r) => [r.path, r])),
  changes = {},
  transitions = {};
for (const group of ['michelangelo', 'landucci']) {
  const selected = after.filter((r) =>
    r.path.startsWith(
      'vaults/imported/documents/' +
        (group === 'landucci' ? 'luca-landucci_diary/' : 'michelangelo-letters/'),
    ),
  );
  const newly = selected.filter(
    (r) => prior.get(r.path).status === 'protected' && r.status === 'editable',
  );
  changes[group] = {
    newlyAdmitted: newly.length,
    lost: selected.filter(
      (r) => r.status === 'protected' && prior.get(r.path).status === 'editable',
    ).length,
  };
  for (const r of selected) {
    const key = (prior.get(r.path).reason ?? 'editable') + ' → ' + (r.reason ?? 'editable');
    transitions[key] = (transitions[key] ?? 0) + 1;
  }
  for (const [label, path] of [
    [
      'primary',
      JSON.parse(
        await fs.readFile(new URL('emergence-ia/specimens/' + group + '/report.json', review)),
      ).source,
    ],
    ['expanded', newly[0].path],
  ]) {
    const bytes = await fs.readFile(new URL(path, root)),
      { file, report } = await interpretDocument(bytes, registry);
    if (!file) throw Error(path);
    const dir = new URL('emergence-ib/specimens/' + group + '-' + label + '/', review);
    await fs.mkdir(dir, { recursive: true });
    await fs.writeFile(new URL('source.ink', dir), bytes);
    await fs.writeFile(new URL('native.ink', dir), JSON.stringify(file));
    await fs.writeFile(new URL('conversion.json', dir), JSON.stringify({ path, report }, null, 2));
  }
}
await fs.writeFile(
  new URL('emergence-ib/evidence/transitions.json', review),
  JSON.stringify({ changes, transitions }, null, 2),
);
