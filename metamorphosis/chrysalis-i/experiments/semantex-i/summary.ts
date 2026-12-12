/** Provide a read-only second Semantex instrument from an actual edition borrow.
 * Glossary. [Capability](../../../ontology/glossary.md#term-capability) — the
 * registered SDK port providing Document summary on demand.
 */
import type { DocumentSummarySource } from '@metamorphosis/chrysalis-i1/edition';
import type { Accessor } from 'solid-js';

export interface MentionSummaryController {
  /** Document name returned by the admitted edition source. */ status: Accessor<string>;
  /** Count observed at explicit instrument opening. */ totals: Accessor<string>;
}

/** Report the admitted source's current snapshot once per explicit mount. */
export function readMentionSummary(source: DocumentSummarySource): MentionSummaryController {
  const snapshot = source.inspect();
  const mentions = snapshot.rows.reduce((total, row) => total + row.count, 0);
  return {
    status: () => snapshot.title,
    totals: () => snapshot.rows.length + ' reference groups · ' + mentions + ' mentions',
  };
}
