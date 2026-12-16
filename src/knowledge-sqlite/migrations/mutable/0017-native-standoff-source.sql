-- Store derived native marks beside the retained Codex index. One SQLite
-- store belongs to one Cabinet. Document and property together name a mark.
-- Glossary. Standoff Property: ../../../../metamorphosis/ontology/glossary.md#concept-standoff-property
-- Text gap: ../../../../metamorphosis/ontology/glossary.md#term-text-gap

CREATE TABLE NativeStandoffSource (
  document TEXT PRIMARY KEY NOT NULL,
  path TEXT NOT NULL,
  generation TEXT NOT NULL,
  title TEXT,
  -- Count of Entity marks withheld from exact range lookup, regardless of target resolution.
  rangeOmissions INTEGER NOT NULL CHECK(rangeOmissions >= 0)
) STRICT;

CREATE TABLE NativeStandoffProperty (
  document TEXT NOT NULL REFERENCES NativeStandoffSource(document) ON DELETE CASCADE,
  property TEXT NOT NULL,
  typename TEXT NOT NULL,
  -- Zero-based position in the saved array. The original retains any authored rank.
  sourceOrder INTEGER NOT NULL,
  isEntityReference INTEGER NOT NULL CHECK(isEntityReference IN (0,1)),
  -- Local target hint. Foreign or unqualified values remain in original.
  targetEntityGuid TEXT,
  -- Explicit authored attribution only. This is deliberately independent of the Actor table.
  actorGuid TEXT,
  block TEXT,
  startGap INTEGER,
  endGap INTEGER,
  original TEXT NOT NULL CHECK(json_valid(original)),
  PRIMARY KEY(document, property),
  CHECK((block IS NULL AND startGap IS NULL AND endGap IS NULL) OR
    (block IS NOT NULL AND startGap IS NOT NULL AND endGap IS NOT NULL AND startGap >= 0 AND endGap >= startGap))
) STRICT, WITHOUT ROWID;

CREATE INDEX IX_NativeStandoff_Entity ON NativeStandoffProperty(targetEntityGuid, document, property);
CREATE INDEX IX_NativeStandoff_Block_Range ON NativeStandoffProperty(document, block, startGap, endGap)
  WHERE isEntityReference = 1;
