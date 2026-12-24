/** Explicit persisted inquiry, distinct from ordinary evaluation. Definitions,
 * executions and exact membership have independent identities and share
 * one admitted Inquiry transaction. Glossary: ../../../ontology/glossary.md#term-revision.
 */
import { randomUUID } from 'node:crypto';
import { factaAddress } from './store.mjs';
import {
  makeRecord,
  string,
  integer,
  incidence,
  parseAddressKey,
  parse,
  print,
  field,
} from './codec.mjs';
import { executeQuery, compileQuery } from './query.mjs';

/** Record one bounded actual answer and its definition. A capped answer is
 * explicitly marked incomplete. Inspection/run of a DataSet is never implicit. */
export function recordInquiry(
  store,
  grant,
  reader,
  { definition, queryId = randomUUID(), name = 'Recorded Facta inquiry', executionId = randomUUID() },
) {
  store.admit(grant, 'inquiry');
  const canonical = print(parse(definition));
  compileQuery(canonical, store.activation);
  const query = factaAddress(store.cabinetId, 'query', queryId);
  // An explicit execution is authored Knowledge. A supplied stable
  // execution identity can be inspected after uncertainty, never replayed.
  return store.db
    .transaction(() => {
      const old = store.get(query);
      if (old && field(old, 'definition') !== canonical)
        throw Error('Explicit definition revision required');
      const page = executeQuery(store, reader, canonical);
      const execution = factaAddress(store.cabinetId, 'query-execution', executionId);
      if (store.get(execution)) throw Error('Execution already exists. Inspect the recorded Query.');
      const records = [
        ...(!old
          ? [
              makeRecord(query, 'query', {
                name: string(name),
                definition: string(canonical),
                language: string('facta-query@1'),
              }),
            ]
          : []),
        makeRecord(
          execution,
          'query-execution',
          {
            definition: string(canonical),
            coverage: string(page.coverage),
            outcome: string(page.complete ? 'complete' : 'bounded-partial'),
            memberCount: integer(page.rows.length),
            basis: integer(store.revision()),
          },
          [incidence('query', 'execution', 'query', query)],
        ),
        ...page.rows.map((row) =>
          makeRecord(
            factaAddress(store.cabinetId, 'query-result-membership', randomUUID()),
            'query-result-membership',
            {},
            [
              incidence('execution', 'membership', 'execution', execution),
              incidence('result', 'membership', 'result', parseAddressKey(row.record_key)),
            ],
          ),
        ),
      ];
      const inquiryResult = {
        query,
        execution,
        coverage: page.coverage,
        complete: page.complete,
        count: page.rows.length,
      };
      store.commit(grant, {
        operationId: randomUUID(),
        origin: grant.origin,
        changes: store.changesFor(records),
      });
      return inquiryResult;
    })
    .immediate();
}
