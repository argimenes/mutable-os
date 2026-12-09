/** Recheck every inventoried Document against the executable converter. Store the first
 * admission refusal and an example by reason. A protected result leaves the source intact.
 *
 * Glossary
 * [Document](../../../ontology/glossary.md#concept-document) — one identified source at a census path.
 * [Cabinet](../../../ontology/glossary.md#concept-cabinet) — destination required only for Adoption.
 */
import * as fs from 'node:fs/promises';
import { gunzipSync, gzipSync } from 'node:zlib';
import path from 'node:path';
import { createHash } from 'node:crypto';
import { fileURLToPath } from 'node:url';
import { interpretDocument, mediaServices } from '@metamorphosis/chrysalis-i1/media';
const repo = fileURLToPath(new URL('../../../../', import.meta.url));
const baseline=path.join(repo,'metamorphosis/verification/emergence-ia/census');
const output=process.argv[2]??baseline;
const inventory = gunzipSync(await fs.readFile(path.join(baseline, 'files.jsonl.gz')))
  .toString()
  .trimEnd()
  .split('\n');
const services = mediaServices(),
  seen = new Map(),
  rows = [],
  byCollection = {},
  reasons = {};
for (const line of inventory) {
  const entry = JSON.parse(line);
  if (!entry.sha256) continue;
  const bytes = await fs.readFile(path.resolve(repo, entry.path));
  if (createHash('sha256').update(bytes).digest('hex') !== entry.sha256)
    throw Error('Census source changed: ' + entry.path);
  let verdict = seen.get(entry.sha256);
  if (!verdict) {
    const { report } = await interpretDocument(bytes, services);
    verdict = { status: report.status, reason: report.uncertainties[0] };
    seen.set(entry.sha256, verdict);
  }
  const group = entry.path.startsWith('vaults/imported/documents/michelangelo-letters/')
    ? 'Michelangelo'
    : entry.path.startsWith('vaults/imported/documents/luca-landucci_diary/')
      ? 'Landucci'
      : 'Other paths';
  const counts = (byCollection[group] ??= { editable: 0, protected: 0 });
  counts[verdict.status]++;
  if (verdict.reason) {
    const r = (reasons[verdict.reason] ??= { paths: 0, example: entry.path });
    r.paths++;
  }
  rows.push(JSON.stringify({ path: entry.path, ...verdict }));
}
await fs.writeFile(path.join(output, 'admission.jsonl.gz'), gzipSync(rows.join('\n') + '\n'));
await fs.writeFile(
  path.join(output, 'admission-summary.json'),
  JSON.stringify({ byCollection, reasons }, null, 2) + '\n',
);
console.log(byCollection);
