-- One confirmed interpretation of an exact historical Property version.
-- Glossary. Property: ../../../../metamorphosis/ontology/glossary.md#term-property.

-- <site id="reconciliation.association-integrity" contributes="assertion:AttributedReferenceReconciliation"/>
CREATE TABLE ReferenceReconciliation (
  guid TEXT PRIMARY KEY NOT NULL,
  documentGuid TEXT NOT NULL,
  propertyId TEXT NOT NULL CHECK(length(propertyId) BETWEEN 1 AND 1024),
  lexical TEXT NOT NULL CHECK(length(lexical) BETWEEN 1 AND 4096),
  sourceFingerprint TEXT NOT NULL CHECK(length(sourceFingerprint) = 64),
  targetGuid TEXT NOT NULL REFERENCES Entity(guid),
  actorGuid TEXT NOT NULL REFERENCES Actor(guid),
  confirmedUtc TEXT NOT NULL,
  revision INTEGER NOT NULL DEFAULT 0 CHECK(revision >= 0),
  operationGuid TEXT NOT NULL UNIQUE
) STRICT;

-- The Document identity, Property and source generation qualify this lookup.
-- Multiple interpretations can coexist in a later workflow.
-- <site id="reconciliation.association-scope-index" contributes="assertion:HistoricalReferenceContinuity assertion:CrossLanguageArchitecturalTraceability"/>
CREATE INDEX IX_ReferenceReconciliation_Source
  ON ReferenceReconciliation(documentGuid, propertyId, sourceFingerprint);
