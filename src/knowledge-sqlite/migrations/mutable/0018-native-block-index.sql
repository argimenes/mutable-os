-- Derived rows depend on the complete saved Document head in this Cabinet.
-- Glossary. Block: ../../../../metamorphosis/ontology/glossary.md#concept-block
-- Text gap: ../../../../metamorphosis/ontology/glossary.md#term-text-gap

ALTER TABLE NativeStandoffSource ADD COLUMN root TEXT;
ALTER TABLE NativeStandoffSource ADD COLUMN revision INTEGER;
ALTER TABLE NativeStandoffSource ADD COLUMN profile INTEGER;
ALTER TABLE NativeStandoffSource ADD COLUMN wireSchema INTEGER;
ALTER TABLE NativeStandoffProperty ADD COLUMN fingerprint TEXT;

CREATE TABLE NativeBlock (
  id INTEGER PRIMARY KEY,
  document TEXT NOT NULL REFERENCES NativeStandoffSource(document) ON DELETE CASCADE,
  block TEXT NOT NULL,
  type TEXT NOT NULL,
  descriptor TEXT NOT NULL,
  -- Inputs before registered property interpretation, independent of the file head.
  descriptorInput TEXT NOT NULL,
  contextInput TEXT NOT NULL,
  textHash TEXT,
  -- Length in Unicode scalars from this Block's start. NULL for structural Blocks.
  scalarLength INTEGER,
  postingHash TEXT,
  UNIQUE(document, block)
) STRICT;
CREATE INDEX IX_NativeBlock_Type ON NativeBlock(type, document, block);

CREATE TABLE NativeTextPage (
  document TEXT NOT NULL,
  block TEXT NOT NULL,
  -- Zero-based page number in units of 512 scalars.
  page INTEGER NOT NULL,
  text TEXT NOT NULL,
  PRIMARY KEY(document, block, page),
  FOREIGN KEY(document, block) REFERENCES NativeBlock(document, block) ON DELETE CASCADE
) STRICT, WITHOUT ROWID;

CREATE TABLE NativePagePosting (
  document TEXT NOT NULL,
  block TEXT NOT NULL,
  page INTEGER NOT NULL,
  -- Zero is the page directory/inline postings. Other keys address coverage buckets.
  bucket INTEGER NOT NULL,
  payload TEXT NOT NULL,
  PRIMARY KEY(document, block, page, bucket),
  FOREIGN KEY(document, block) REFERENCES NativeBlock(document, block) ON DELETE CASCADE
) STRICT, WITHOUT ROWID;

CREATE VIRTUAL TABLE NativeBlockSearch USING fts5(text, content='', contentless_delete=1, tokenize='unicode61');
CREATE TRIGGER NativeBlockSearch_delete AFTER DELETE ON NativeBlock WHEN old.textHash IS NOT NULL BEGIN
  DELETE FROM NativeBlockSearch WHERE rowid = old.id;
END;

CREATE TABLE NativeRelation (
  document TEXT NOT NULL REFERENCES NativeStandoffSource(document) ON DELETE CASCADE,
  relation TEXT NOT NULL,
  subject TEXT NOT NULL,
  role TEXT NOT NULL,
  rank INTEGER NOT NULL,
  payload TEXT NOT NULL,
  -- For a supported receiving placement, its separately qualified Originator.
  sourceScope TEXT,
  sourceOwner TEXT,
  sourceBlock TEXT,
  placement TEXT,
  PRIMARY KEY(document, relation)
) STRICT, WITHOUT ROWID;
CREATE INDEX IX_NativeRelation_Children ON NativeRelation(document, subject, role, rank);
CREATE INDEX IX_NativeRelation_Originator ON NativeRelation(sourceScope, sourceOwner, sourceBlock, document)
  WHERE sourceScope IS NOT NULL;
CREATE UNIQUE INDEX IX_NativeSource_Path ON NativeStandoffSource(path) WHERE profile IS NOT NULL;

-- Coverage is deliberately independent of whether a query returns any rows.
CREATE TABLE NativeCorpusCoverage (
  singleton INTEGER PRIMARY KEY CHECK(singleton = 1),
  established INTEGER NOT NULL CHECK(established IN (0,1)),
  -- Current native Document heads with complete Block projection, excluding legacy mark-only heads.
  nativeFiles INTEGER NOT NULL CHECK(nativeFiles >= 0)
) STRICT;
INSERT INTO NativeCorpusCoverage VALUES (1,0,0);

CREATE TRIGGER NativeCorpus_insert AFTER INSERT ON NativeStandoffSource WHEN new.profile IS NOT NULL BEGIN
  UPDATE NativeCorpusCoverage SET nativeFiles=nativeFiles+1 WHERE singleton=1;
END;
CREATE TRIGGER NativeCorpus_upgrade AFTER UPDATE OF profile ON NativeStandoffSource
  WHEN (old.profile IS NULL) <> (new.profile IS NULL) BEGIN
  UPDATE NativeCorpusCoverage SET nativeFiles=nativeFiles + CASE WHEN new.profile IS NULL THEN -1 ELSE 1 END WHERE singleton=1;
END;
CREATE TRIGGER NativeCorpus_delete AFTER DELETE ON NativeStandoffSource WHEN old.profile IS NOT NULL BEGIN
  UPDATE NativeCorpusCoverage SET nativeFiles=nativeFiles-1 WHERE singleton=1;
END;
