/** The exact-record instrument supplies a validated local Entity selection.
 * The generated read declaration borrows the separately admitted Graph port.
 *
 * Glossary. [Entity](../../../ontology/glossary.md#concept-entity) — a Knowledge
 * record whose UUID is qualified by its selected Cabinet.
 */
import type { Accessor } from 'solid-js';
import type { DeclarationContext } from './primitive-adapters';

type ExactInspectionBindings = DeclarationContext['controller'];

export interface ExactRecordController extends ExactInspectionBindings {
  /** The reader's local availability message. */ panelStatus: Accessor<string>;
  /** The explicit text entered into this instance's exact address field. */ setRecordId(value: string): void;
}
