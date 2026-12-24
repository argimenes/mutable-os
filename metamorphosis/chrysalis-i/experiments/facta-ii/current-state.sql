-- Facta II format 5. One authoritative body and one shared address per
-- current subject. Unresolved target addresses have no subject body.
-- Glossary: ../../../ontology/glossary.md#concept-cabinet, #term-revision.
PRAGMA foreign_keys=ON;
BEGIN IMMEDIATE;
CREATE TABLE facta_meta(
 singleton INTEGER PRIMARY KEY CHECK(singleton=1),
 cabinet_id TEXT NOT NULL,
 format_version INTEGER NOT NULL CHECK(format_version=5),
 commit_revision INTEGER NOT NULL CHECK(commit_revision>=0)
) STRICT;
CREATE TABLE facta_address_token(
 id INTEGER PRIMARY KEY,
 token TEXT NOT NULL UNIQUE
) STRICT;

-- The envelope and its lookup columns share a row. Source values remain
-- in the encoded expression. Search fields cannot be independently authored.
CREATE TABLE facta_current(
 physical_id INTEGER PRIMARY KEY REFERENCES facta_address_token(id),
 revision INTEGER NOT NULL CHECK(revision>=0),
 sexp ANY NOT NULL CHECK(length(sexp)>0),
 commit_revision INTEGER NOT NULL,
 logical_owner_key TEXT,
 local_id TEXT NOT NULL,
 record_kind TEXT NOT NULL,
 statement_kind TEXT,
 type_kind TEXT,
 type_key TEXT,
 label TEXT,
 state TEXT NOT NULL CHECK(state IN ('active','retired')),
 CHECK((type_kind IS NULL)=(type_key IS NULL))
) STRICT;
CREATE VIEW facta_record AS
 SELECT t.token AS record_key,c.* FROM facta_current c
 JOIN facta_address_token t ON c.physical_id=t.id;
CREATE VIEW facta_node_index AS
 SELECT record_key,physical_id,logical_owner_key,local_id,record_kind,
 statement_kind,type_kind,type_key,label,state,revision AS source_revision FROM facta_record;
CREATE INDEX facta_owner ON facta_current(logical_owner_key,record_kind,state) WHERE logical_owner_key IS NOT NULL;
CREATE UNIQUE INDEX facta_native_binding ON facta_current(label) WHERE record_kind='document-binding';
CREATE INDEX facta_kind ON facta_current(record_kind,state);
CREATE INDEX facta_type ON facta_current(type_kind,type_key) WHERE type_kind IS NOT NULL;
CREATE INDEX facta_statement ON facta_current(statement_kind,state) WHERE statement_kind IS NOT NULL;
CREATE INDEX facta_registration ON facta_current(label) WHERE record_kind='registered-definition';
-- Name is the stock Entity list order. Only Entities and Times use this tree.
CREATE INDEX facta_entity_name ON facta_current(label COLLATE NOCASE,local_id)
 WHERE record_kind IN ('entity','time');

CREATE INDEX facta_entity_id ON facta_current(local_id) WHERE record_kind IN ('entity','time');
CREATE INDEX facta_entity_type ON facta_current(type_key,local_id) WHERE record_kind IN ('entity','time');

-- Integer joins are meaningful only in this database. A target can outlive
-- its subject. The reverse path also supports reclaiming unused addresses.
CREATE TABLE facta_incidence_compact(
 record_id INTEGER NOT NULL REFERENCES facta_current(physical_id) ON DELETE CASCADE,
 incidence_key TEXT NOT NULL,
 family TEXT NOT NULL,
 role_key TEXT NOT NULL,
 target_id INTEGER NOT NULL REFERENCES facta_address_token(id),
 authored_order INTEGER CHECK(authored_order IS NULL OR authored_order>=0),
 source_revision INTEGER NOT NULL,
 native_sort_key TEXT,
 PRIMARY KEY(record_id,incidence_key)
) STRICT, WITHOUT ROWID;
CREATE INDEX facta_inverse ON facta_incidence_compact(target_id,family,role_key);
CREATE INDEX facta_role ON facta_incidence_compact(family,role_key,target_id);
CREATE INDEX facta_saved ON facta_incidence_compact(target_id,native_sort_key)
 WHERE family='native-mark' AND role_key='referent';
CREATE VIEW facta_incidence_index AS
 SELECT r.token AS record_key,i.incidence_key,i.family,i.role_key,t.token AS target_key,
 i.authored_order,i.source_revision
 FROM facta_incidence_compact i JOIN facta_address_token r ON r.id=i.record_id
 JOIN facta_address_token t ON t.id=i.target_id;
CREATE TABLE facta_extent(
 segment_id INTEGER PRIMARY KEY REFERENCES facta_current(physical_id) ON DELETE CASCADE,
 header_id INTEGER NOT NULL REFERENCES facta_address_token(id),
 target_id INTEGER NOT NULL REFERENCES facta_address_token(id),
 source_generation TEXT NOT NULL,
  anchor_kind TEXT NOT NULL CHECK(anchor_kind IN ('range','point')),
  start_gap INTEGER NOT NULL CHECK(start_gap >= 0),
  end_gap INTEGER NOT NULL CHECK(end_gap >= 0),
  affinity TEXT CHECK(affinity IS NULL OR affinity IN ('before','after')),
  source_revision INTEGER NOT NULL CHECK(source_revision >= 0),
  CHECK((anchor_kind='range' AND start_gap < end_gap AND affinity IS NULL)
     OR (anchor_kind='point' AND start_gap = end_gap AND affinity IS NOT NULL))
) STRICT;
CREATE INDEX facta_header ON facta_extent(header_id);
CREATE INDEX facta_target ON facta_extent(target_id,source_generation,start_gap,end_gap);
CREATE VIEW facta_standoff_index AS
 SELECT r.token AS segment_key,h.token AS header_key,t.token AS target_key,
 e.source_generation,e.anchor_kind,e.start_gap,e.end_gap,e.affinity,e.source_revision
 FROM facta_extent e JOIN facta_address_token r ON r.id=e.segment_id
 JOIN facta_address_token h ON h.id=e.header_id JOIN facta_address_token t ON t.id=e.target_id;

CREATE TABLE facta_value_index (
  record_key TEXT NOT NULL REFERENCES facta_address_token(token) ON DELETE CASCADE,
  value_key TEXT NOT NULL,
  value_kind TEXT NOT NULL,
  exact_token TEXT NOT NULL,
  comparison_profile TEXT,
  integer_key INTEGER,
  binary64_key REAL,
  order_key BLOB,
  unit_key TEXT,
  source_revision INTEGER NOT NULL CHECK(source_revision >= 0),
  PRIMARY KEY(record_key, value_key),
  CHECK(comparison_profile IS NOT NULL OR
    (integer_key IS NULL AND binary64_key IS NULL AND order_key IS NULL))
) STRICT;
CREATE INDEX facta_value_exact ON facta_value_index(value_key, value_kind, exact_token, record_key);
CREATE INDEX facta_value_integer ON facta_value_index(value_key,comparison_profile,integer_key,record_key)
 WHERE integer_key IS NOT NULL;
CREATE INDEX facta_value_float ON facta_value_index(value_key,comparison_profile,binary64_key,record_key)
 WHERE binary64_key IS NOT NULL;
CREATE VIRTUAL TABLE facta_text_index USING fts5(
  record_key UNINDEXED,
  source_revision UNINDEXED,
  acknowledged_generation UNINDEXED,
  text,
  tokenize = 'unicode61'
);
CREATE TABLE facta_coverage_index (
  projection_key TEXT NOT NULL,
  scope_key TEXT NOT NULL,
  generation TEXT NOT NULL,
  state TEXT NOT NULL CHECK(state IN ('current','partial','stale','unavailable')),
  diagnostic TEXT,
  PRIMARY KEY(projection_key, scope_key)
) STRICT;
CREATE INDEX facta_coverage_by_state ON facta_coverage_index(projection_key,state) WHERE state<>'current';
COMMIT;
