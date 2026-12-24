-- Facta II SQLite physical substrate · candidate 0.1
-- Only for a fresh disposable Cabinet database. No migration from the current
-- product store is included or authorised. SQLite is the physical engine,
-- not the semantic model. Execute once for a new facta.db.
-- Inert canonical S-expressions are parsed, validated, and projected by a
-- trusted deterministic engine, NOT by SQL triggers or arbitrary Lisp eval.
-- All graph records have one canonical representation in facta_record.
-- Derived tables may be dropped/rebuilt; blobs and receipts are not derived.
-- This DDL is a starting skeleton, not a complete semantic writer.
PRAGMA foreign_keys = ON;
BEGIN IMMEDIATE;

CREATE TABLE facta_meta (
  singleton INTEGER PRIMARY KEY CHECK(singleton = 1),
  cabinet_id TEXT NOT NULL UNIQUE,
  format_version INTEGER NOT NULL CHECK(format_version = 3),
  commit_revision INTEGER NOT NULL CHECK(commit_revision >= 0)
) STRICT;

-- record_key encodes the exact qualified address (Cabinet, namespace, owning
-- scope, local ID). It is immutable. The parsed canonical envelope must agree
-- with this key and revision. The engine verifies digest and canonical syntax.
CREATE TABLE facta_record (
  record_key TEXT PRIMARY KEY NOT NULL,
  revision INTEGER NOT NULL CHECK(revision >= 0),
  sexp ANY NOT NULL CHECK(length(sexp) > 0),
  digest TEXT NOT NULL CHECK(length(digest) = 64),
  commit_revision INTEGER NOT NULL CHECK(commit_revision >= 0)
) STRICT;

-- Authoritative immutable imported binary bytes. An Asset record in
-- facta_record supplies the canonical semantic identity and metadata.
-- Content digest is verified by the engine, not merely by the CHECK.
CREATE TABLE facta_blob (
  digest TEXT PRIMARY KEY NOT NULL CHECK(length(digest) = 64),
  bytes BLOB NOT NULL,
  byte_count INTEGER NOT NULL CHECK(byte_count >= 0 AND length(bytes) = byte_count)
) STRICT;

-- Authoritative effect/receipt data, not an independently writable
-- semantic record. Match the canonical original immutable request and Actor
-- before replaying a committed result. Live admission/grants are NOT persisted.
CREATE TABLE facta_receipt (
  operation_id TEXT PRIMARY KEY NOT NULL,
  authority_key TEXT NOT NULL,
  origin_key TEXT NOT NULL,
  actor_key TEXT,
  request_sexp ANY NOT NULL,
  request_digest TEXT NOT NULL CHECK(length(request_digest) = 64),
  result_sexp ANY NOT NULL,
  result_digest TEXT NOT NULL CHECK(length(result_digest)=64),
  commit_revision INTEGER NOT NULL CHECK(commit_revision >= 0)
) STRICT;

-- Rebuildable node classification. Local IDs can repeat across different
-- owners/namespaces. "type_key" can hold a qualified Entity address or a
-- registered type token, distinguished by type_kind.
CREATE TABLE facta_node_index (
  record_key TEXT PRIMARY KEY NOT NULL REFERENCES facta_record(record_key) ON DELETE CASCADE,
  namespace TEXT NOT NULL,
  logical_owner_key TEXT,
  local_id TEXT NOT NULL,
  record_kind TEXT NOT NULL,
  statement_kind TEXT,
  type_kind TEXT CHECK(type_kind IS NULL OR type_kind IN ('reference','symbol','legacy-string')),
  type_key TEXT,
  label TEXT,
  state TEXT NOT NULL CHECK(state IN ('active','retired')),
  source_revision INTEGER NOT NULL CHECK(source_revision >= 0),
  CHECK((type_kind IS NULL) = (type_key IS NULL))
) STRICT;
CREATE INDEX facta_node_by_kind ON facta_node_index(record_kind, statement_kind, state, record_key);
CREATE INDEX facta_node_by_type ON facta_node_index(type_kind, type_key, record_key);
CREATE INDEX facta_node_by_owner ON facta_node_index(namespace, logical_owner_key, local_id);
CREATE INDEX facta_node_by_owner_scope ON facta_node_index(logical_owner_key, record_kind, state, record_key);
CREATE INDEX facta_node_by_label ON facta_node_index(record_kind, label COLLATE NOCASE, record_key);

-- Repeated same-role/target incidences are deliberately not deduplicated.
-- Target addresses do not have a foreign key: cross-Cabinet, unavailable and
-- retired authored references survive. Applicable owner validates new effects.
-- composition/order semantics come from the canonical relation declaration.

-- Exact tokens are indexed once, including missing/foreign targets and typed
-- literal representations. Allocation history has no semantic significance.
CREATE TABLE facta_address_token (
  id INTEGER PRIMARY KEY,
  token TEXT NOT NULL UNIQUE
) STRICT;
CREATE TABLE facta_incidence_compact (
  record_id INTEGER NOT NULL REFERENCES facta_address_token(id),
  incidence_key TEXT NOT NULL,
  family TEXT NOT NULL,
  role_key TEXT NOT NULL,
  target_id INTEGER NOT NULL REFERENCES facta_address_token(id),
  authored_order INTEGER CHECK(authored_order IS NULL OR authored_order >= 0),
  source_revision INTEGER NOT NULL,
  native_sort_key TEXT,
  PRIMARY KEY(record_id,incidence_key)
) STRICT, WITHOUT ROWID;
CREATE INDEX facta_compact_inverse ON facta_incidence_compact(target_id,family,role_key,record_id);
CREATE INDEX facta_compact_role ON facta_incidence_compact(family,role_key,target_id,record_id);
CREATE INDEX facta_compact_forward ON facta_incidence_compact(record_id,family,role_key,authored_order,incidence_key);
-- Only native referents need exact canonical ordering before the small page.
-- Avoid sorting all matching marks or exposing arbitrary dictionary order.
CREATE INDEX facta_compact_source_order ON facta_incidence_compact(target_id,native_sort_key)
  WHERE family='native-mark' AND role_key='referent';
CREATE VIEW facta_incidence_index AS
  SELECT r.token AS record_key,i.incidence_key,i.family,i.role_key,t.token AS target_key,
         i.authored_order,i.source_revision
  FROM facta_incidence_compact i JOIN facta_address_token r ON r.id=i.record_id
  JOIN facta_address_token t ON t.id=i.target_id;


-- Rebuildable typed-value projection. Value keys name a declared stable field
-- or incidence path; exact representation lives in the canonical record.
-- Integer values outside signed 64-bit remain exact lexical tokens; only
-- an admitted comparison profile may expose indexed numeric order. Decimal
-- magnitude must not silently become IEEE-754 binary64. Ordered ranges use
-- dedicated lower/upper fields with explicit brackets in projected paths.
CREATE TABLE facta_value_index (
  record_key TEXT NOT NULL REFERENCES facta_record(record_key) ON DELETE CASCADE,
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
CREATE INDEX facta_value_integer ON facta_value_index(value_key, comparison_profile, unit_key, integer_key, record_key);
CREATE INDEX facta_value_float ON facta_value_index(value_key, comparison_profile, unit_key, binary64_key, record_key);
CREATE INDEX facta_value_order ON facta_value_index(value_key, comparison_profile, unit_key, order_key, record_key);

-- Source-scoped derived text projection. This may duplicate text for search
-- but is not a second authoritative copy. FTS tokenizer profile is explicit
-- at engine level. Build may omit FTS when unavailable and disclose scope.
CREATE VIRTUAL TABLE facta_text_index USING fts5(
  record_key UNINDEXED,
  source_revision UNINDEXED,
  acknowledged_generation UNINDEXED,
  text,
  tokenize = 'unicode61'
);
-- The engine explicitly removes/replaces FTS rows in the same write unit
-- or publishes only eligible saved generations as secondary derived work.
-- FTS5 cannot declare a foreign key; rebuild/cleanup is engine responsibility.

-- Only precise native scalar anchors are projected here. Historical or
-- extension coordinates must be preserved in canonical segments; they receive
-- a compatible projection only after an explicit registered policy.
CREATE TABLE facta_standoff_index (
  segment_key TEXT PRIMARY KEY NOT NULL REFERENCES facta_record(record_key) ON DELETE CASCADE,
  header_key TEXT NOT NULL,
  target_key TEXT NOT NULL,
  source_generation TEXT NOT NULL,
  anchor_kind TEXT NOT NULL CHECK(anchor_kind IN ('range','point')),
  start_gap INTEGER NOT NULL CHECK(start_gap >= 0),
  end_gap INTEGER NOT NULL CHECK(end_gap >= 0),
  affinity TEXT CHECK(affinity IS NULL OR affinity IN ('before','after')),
  source_revision INTEGER NOT NULL CHECK(source_revision >= 0),
  CHECK((anchor_kind='range' AND start_gap < end_gap AND affinity IS NULL)
     OR (anchor_kind='point' AND start_gap = end_gap AND affinity IS NOT NULL))
) STRICT;
CREATE INDEX facta_standoff_start ON facta_standoff_index(target_key, source_generation, start_gap, end_gap);
CREATE INDEX facta_standoff_end ON facta_standoff_index(target_key, source_generation, end_gap, start_gap);
CREATE INDEX facta_standoff_header ON facta_standoff_index(header_key, segment_key);

-- Independent rebuildable coverage bookkeeping; do not misrepresent
-- optional secondary projection failures as loss of acknowledged authored data.
CREATE TABLE facta_coverage_index (
  projection_key TEXT NOT NULL,
  scope_key TEXT NOT NULL,
  generation TEXT NOT NULL,
  state TEXT NOT NULL CHECK(state IN ('current','partial','stale','unavailable')),
  diagnostic TEXT,
  PRIMARY KEY(projection_key, scope_key)
) STRICT;

CREATE INDEX facta_coverage_by_state ON facta_coverage_index(projection_key, state, scope_key);

-- Derived asset-reference index enables GC analysis. Do not garbage-collect
-- an asset just because one current occurrence was closed. Removal is explicit
-- and must respect independently retained records/checkpoints.
CREATE TABLE facta_blob_ref_index (
  record_key TEXT NOT NULL REFERENCES facta_record(record_key) ON DELETE CASCADE,
  value_key TEXT NOT NULL,
  digest TEXT NOT NULL,
  PRIMARY KEY(record_key, value_key)
) STRICT;
CREATE INDEX facta_blob_ref_inverse ON facta_blob_ref_index(digest, record_key);

CREATE UNIQUE INDEX facta_native_binding ON facta_node_index(label) WHERE record_kind='document-binding';
  CREATE TABLE facta_format (
    singleton INTEGER PRIMARY KEY CHECK(singleton=1),
    profile TEXT NOT NULL CHECK(profile IN ('trace','addresses','receipts','records','combined')),
    codec TEXT NOT NULL CHECK(codec='utf8-deflate-raw-sha256@1')
  ) STRICT;
  INSERT INTO facta_format VALUES (1,'combined','utf8-deflate-raw-sha256@1');
  COMMIT;

-- Required transaction discipline for later engine (not supplied by DDL):
-- 1. Admit a current scoped immutable operation; recognise an equivalent
--    durable receipt before attempting a fresh effect.
-- 2. Begin immediate, compare expected record or owning-native revision(s),
--    validate exact targets/roles/anchor policies and complete affected graph.
-- 3. Persist affected canonical records and required projections atomically.
--    Native Save captures the exact authored checkpoint in this database;
--    dirty newer in-memory edits retain their independent state.
-- 4. Store receipt and advance actual commit revision in same transaction.
-- 5. Acknowledge reliable committed outcome. Publish eligible optional derived
--    work without altering the canonical result. No query or read writes.
--
-- A single storage engine does not imply one universal mutation authority.
-- Existing production native-file Save remains unchanged outside the spike.
