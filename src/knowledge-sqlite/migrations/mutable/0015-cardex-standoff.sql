-- Explicitly enrolled marks and independent outgoing enrichments.
-- Glossary. Property: ../../../../metamorphosis/ontology/glossary.md#term-property.
-- A Document owner and persisted Property ID belong to the Cabinet database's scope.

CREATE TABLE CardexStandoffMark (
  guid TEXT PRIMARY KEY NOT NULL,
  documentGuid TEXT NOT NULL,
  propertyId TEXT NOT NULL,
  createdByActorGuid TEXT NOT NULL REFERENCES Actor(guid),
  createdUtc TEXT NOT NULL,
  UNIQUE(documentGuid, propertyId)
) STRICT;

-- A saved observation is reconstructable. The Entity value is authored in the
-- Document and can outlive its Graph target. File key and token are evidence.
CREATE TABLE CardexStandoffWitness (
  markGuid TEXT PRIMARY KEY NOT NULL REFERENCES CardexStandoffMark(guid),
  fileKey TEXT NOT NULL,
  sourceFingerprint TEXT NOT NULL CHECK(length(sourceFingerprint) = 64),
  observed TEXT NOT NULL CHECK(observed IN ('verified-saved', 'withdrawn')),
  authoredEntityGuid TEXT,
  CHECK((observed = 'verified-saved') = (authoredEntityGuid IS NOT NULL))
) STRICT;
CREATE INDEX IX_CardexStandoffWitness_Target ON CardexStandoffWitness(authoredEntityGuid, markGuid);

-- The relation is outbound from the mark. Each arm points through its own
-- canonical family contract and retains the relation's own attributed history.
CREATE TABLE CardexStandoffRelation (
  guid TEXT PRIMARY KEY NOT NULL,
  markGuid TEXT NOT NULL REFERENCES CardexStandoffMark(guid),
  role TEXT NOT NULL CHECK(length(role) BETWEEN 1 AND 80),
  targetEntityGuid TEXT REFERENCES Entity(guid),
  targetClaimGuid TEXT REFERENCES Claim(guid),
  revision INTEGER NOT NULL DEFAULT 0 CHECK(revision >= 0),
  createdByActorGuid TEXT NOT NULL REFERENCES Actor(guid),
  createdUtc TEXT NOT NULL,
  lastUpdatedByActorGuid TEXT NOT NULL REFERENCES Actor(guid),
  modifiedUtc TEXT NOT NULL,
  CHECK((targetEntityGuid IS NULL) <> (targetClaimGuid IS NULL))
) STRICT;
CREATE INDEX IX_CardexStandoffRelation_Mark ON CardexStandoffRelation(markGuid, guid);
CREATE INDEX IX_CardexStandoffRelation_Entity ON CardexStandoffRelation(targetEntityGuid, markGuid);
CREATE INDEX IX_CardexStandoffRelation_Claim ON CardexStandoffRelation(targetClaimGuid, markGuid);
