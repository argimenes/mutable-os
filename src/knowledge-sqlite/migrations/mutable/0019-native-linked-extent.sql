-- Derived exact linked wording inherits the current NativeStandoffSource generation.
-- Glossary: ../../../../metamorphosis/ontology/glossary.md#term-text-gap
ALTER TABLE NativeStandoffSource ADD COLUMN linkedTextProfile INTEGER;
ALTER TABLE NativeStandoffSource ADD COLUMN linkedTextOmissions INTEGER
  CHECK(linkedTextOmissions IS NULL OR linkedTextOmissions >= 0);
CREATE TABLE NativeLinkedExtent (
  document TEXT NOT NULL,
  property TEXT NOT NULL,
  -- Complete actual extent normalized with NFKC followed by lowercase, profile 1.
  wordingKey TEXT NOT NULL COLLATE BINARY,
  PRIMARY KEY(document, property),
  FOREIGN KEY(document, property) REFERENCES NativeStandoffProperty(document, property) ON DELETE CASCADE
) STRICT, WITHOUT ROWID;
CREATE INDEX IX_NativeLinkedExtent_Exact ON NativeLinkedExtent(wordingKey, document, property);
