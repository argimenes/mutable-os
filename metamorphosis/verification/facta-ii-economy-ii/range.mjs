/** Compare typed predicates to independent integer arithmetic at the two
 * Claim cardinalities. Five roles per Claim. The same corpus grows in
 * place, so this is a query control, separate from the allocation trials.
 * Glossary: ../../ontology/glossary.md#concept-claim, #concept-cabinet. */
import { mkdtempSync, rmSync } from 'node:fs';
import { join } from 'node:path';
import { tmpdir } from 'node:os';
import assert from 'node:assert/strict';
import { openFactaCabinet, factaAddress } from '../../chrysalis-i/experiments/facta-ii/store.mjs';
import {
  makeRecord,
  incidence,
  string,
  integer,
  list,
  valueAst,
} from '../../chrysalis-i/experiments/facta-ii/codec.mjs';
import { executeQuery, queryText } from '../../chrysalis-i/experiments/facta-ii/query.mjs';
const directory = mkdtempSync(join(tmpdir(), 'fe2-range-'));
const id = (prefix, n) => prefix + '000000-0000-4000-8000-' + String(n).padStart(12, '0');
const s = openFactaCabinet(directory, { create: true, profile: 'combined', cabinetId: id('11', 1) });
try {
  const address = (kind, key) => factaAddress(s.cabinetId, kind, key);
  const actor = address('actor', id('09', 1));
  s.write(s.roleGrant('identification', null), [makeRecord(actor, 'actor', { name: string('Probe') })]);
  const g = s.roleGrant('knowledge', actor),
    reader = s.roleGrant('reader', actor);
  const roles = ['Subject', 'AccordingTo', 'Object', 'Witness', 'Context'];
  const entity = (i) => address('entity', id('10', i));
  s.write(
    g,
    Array.from({ length: 256 }, (_, i) =>
      makeRecord(entity(i), 'entity', { name: string('Entity ' + i), typename: string('Person') }),
    ),
  );
  let start = 0;
  const output = [];
  for (const size of [5000, 20000]) {
    const then = performance.now();
    for (; start < size; start += 200) {
      const rows = Array.from({ length: 200 }, (_, j) => {
        const n = start + j;
        return makeRecord(
          address('statement', id('20', n)),
          'statement',
          { statementKind: string('claim'), expression: string('Claim ' + n), value: integer(n) },
          roles.map((role, k) =>
            incidence(id('30', 5 * n + k), 'participant', role, entity((n + 17 * k) % 256), k),
          ),
        );
      });
      s.write(g, rows);
    }
    const fixtureMs = performance.now() - then;
    const revision = s.revision();
    for (const op of ['eq', 'ge']) {
      const predicate = queryText(
        [list('value', 'value', { symbol: op }, valueAst(integer(size - 20)))],
        12,
      );
      const diagnostic = executeQuery(s, reader, predicate, { explain: true });
      const expected = Array.from({ length: op === 'eq' ? 1 : 12 }, (_, i) => id('20', size - 20 + i));
      const samples = [];
      for (let i = 0; i < 25; i++) {
        const before = performance.now();
        const result = executeQuery(s, reader, predicate);
        samples.push(performance.now() - before);
        assert.deepEqual(
          result.rows.map((r) => r.local_id),
          expected,
        );
        assert.equal(Boolean(result.next), op === 'ge');
      }
      const sorted = [...samples].sort((a, b) => a - b);
      output.push({
        size,
        incidences: size * 5,
        fixtureMs,
        op,
        expected,
        samples,
        median: sorted[12],
        p95: sorted[23],
        plan: diagnostic.plan,
      });
    }
    assert.equal(s.revision(), revision);
  }
  console.log(JSON.stringify(output));
} finally {
  s.close();
  rmSync(directory, { recursive: true, force: true });
}
