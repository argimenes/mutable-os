/** Fixed format-4 schema transformations. No user or provider input is SQL.
 * The store establishes a single profile in a fresh directory. All integer
 * joins are local to that database. Only qualified keys cross its boundary.
 * Glossary: ../../../ontology/glossary.md#concept-projection, #term-revision.
 */
const valuePolicy = `
DROP INDEX facta_value_order;
DROP INDEX facta_value_integer;
DROP INDEX facta_value_float;
CREATE INDEX facta_value_integer ON facta_value_index(value_key,comparison_profile,integer_key,record_key)
 WHERE integer_key IS NOT NULL;
CREATE INDEX facta_value_float ON facta_value_index(value_key,comparison_profile,binary64_key,record_key)
 WHERE binary64_key IS NOT NULL;
`;
const nodePolicy = `
DROP INDEX facta_node_by_owner;
DROP INDEX facta_node_by_owner_scope;
DROP INDEX facta_node_by_type;
DROP INDEX facta_node_by_label;
DROP INDEX facta_node_by_kind;
DROP INDEX facta_compact_forward;
DROP INDEX facta_coverage_by_state;
CREATE INDEX facta_node_by_owner_scope ON facta_node_index(logical_owner_key,record_kind,state);
CREATE INDEX facta_node_by_type ON facta_node_index(type_kind,type_key,record_key) WHERE type_kind IS NOT NULL;
CREATE INDEX facta_node_by_label ON facta_node_index(label) WHERE record_kind='registered-definition';
CREATE INDEX facta_node_by_kind ON facta_node_index(record_kind,state,record_key);
CREATE INDEX facta_statement_kind ON facta_node_index(statement_kind,state,record_key) WHERE statement_kind IS NOT NULL;
CREATE INDEX facta_coverage_by_state ON facta_coverage_index(projection_key,state) WHERE state<>'current';
`;
// Anchor coordinates retain the original CHECK constraints. Only the three
// join columns change. Tokens for targets never attest to live membership.
const compactWindows = `
CREATE INDEX facta_standoff_start ON facta_extent(target_id,source_generation,start_gap,end_gap);
CREATE INDEX facta_standoff_end ON facta_extent(target_id,source_generation,end_gap,start_gap);
CREATE INDEX facta_standoff_header ON facta_extent(header_id);
CREATE VIEW facta_standoff_index AS
 SELECT r.record_key AS segment_key,h.token AS header_key,t.token AS target_key,
 e.source_generation,e.anchor_kind,e.start_gap,e.end_gap,e.affinity,e.source_revision
 FROM facta_extent e JOIN facta_record r ON r.physical_id=e.segment_id
 JOIN facta_address_token h ON h.id=e.header_id JOIN facta_address_token t ON t.id=e.target_id;
`;
/** Specialise the known base schema before its single creation transaction.
 * New stores give the implicit record rowid an explicit immutable name. A
 * foreign key protects the subject and a distinct unique key protects its
 * address. Deleting one record must never scan unrelated references. */
export function applyPhysicalPolicy(sql, flags) {
  let extra = '';
  if (flags.values) extra += valuePolicy;
  if (flags.policy) extra += nodePolicy;
  if (flags.compact) {
    sql = sql
      .replace(
        'CREATE TABLE facta_record (\n  record_key TEXT PRIMARY KEY NOT NULL,',
        'CREATE TABLE facta_record (\n  physical_id INTEGER PRIMARY KEY,\n  record_key TEXT UNIQUE NOT NULL,',
      )
      .replace(
        'record_id INTEGER NOT NULL REFERENCES facta_address_token(id)',
        'record_id INTEGER NOT NULL REFERENCES facta_record(physical_id) ON DELETE CASCADE',
      )
      .replace('r.token AS record_key', 'r.record_key AS record_key')
      .replace(
        'JOIN facta_address_token r ON r.id=i.record_id',
        'JOIN facta_record r ON r.physical_id=i.record_id',
      )
      .replace(
        /CREATE TABLE facta_standoff_index \([\s\S]*?source_generation TEXT NOT NULL,/,
        `CREATE TABLE facta_extent (
 segment_id INTEGER PRIMARY KEY REFERENCES facta_record(physical_id) ON DELETE CASCADE,
 header_id INTEGER NOT NULL REFERENCES facta_address_token(id),
 target_id INTEGER NOT NULL REFERENCES facta_address_token(id),
 source_generation TEXT NOT NULL,`,
      )
      .replace(
        /CREATE INDEX facta_standoff_start[\s\S]*?CREATE INDEX facta_standoff_header[^;]*;/,
        compactWindows,
      );
  }
  if (flags.commitKey)
    extra += 'CREATE UNIQUE INDEX facta_receipt_commit ON facta_receipt(commit_revision);\n';
  return sql.replace('COMMIT;', extra + 'COMMIT;');
}
