-- Persist Cabinet-local Entity questions and exact immutable observations.
-- Glossary. Cabinet: ../../../../metamorphosis/ontology/glossary.md#concept-cabinet.
-- Revision: ../../../../metamorphosis/ontology/glossary.md#term-revision.

CREATE TABLE Query (
  guid TEXT PRIMARY KEY NOT NULL,
  name TEXT NOT NULL CHECK(length(trim(name)) BETWEEN 1 AND 160),
  definition TEXT NOT NULL CHECK(json_valid(definition)),
  definitionRevision INTEGER NOT NULL DEFAULT 0 CHECK(definitionRevision >= 0),
  definitionKey TEXT NOT NULL,
  firstIssuedAt TEXT NOT NULL,
  lastIssuedAt TEXT NOT NULL,
  actorGuid TEXT REFERENCES Actor(guid)
) STRICT;
-- Anonymous questions have one scope. Equality includes canonical bytes in
-- addition to the indexed SHA-256 so a collision cannot merge two questions.
CREATE UNIQUE INDEX IX_Query_Definition ON Query(coalesce(actorGuid,''),definitionKey,definition);
CREATE INDEX IX_Query_Actor ON Query(coalesce(actorGuid,''),guid);

CREATE TABLE QueryExecution (
  sequence INTEGER PRIMARY KEY,
  guid TEXT NOT NULL UNIQUE,
  queryGuid TEXT NOT NULL REFERENCES Query(guid),
  definition TEXT NOT NULL CHECK(json_valid(definition)),
  definitionRevision INTEGER NOT NULL CHECK(definitionRevision >= 0),
  evaluatedAt TEXT NOT NULL,
  knowledgeBasis TEXT,
  actorGuid TEXT REFERENCES Actor(guid),
  memberCount INTEGER NOT NULL CHECK(memberCount >= 0)
) STRICT;
CREATE INDEX IX_QueryExecution_History ON QueryExecution(queryGuid,sequence DESC);

-- Historical Entity addresses survive removal and never acquire label-based
-- identity. sequence records append order within this Cabinet.
CREATE TABLE QueryResultMember (
  executionGuid TEXT NOT NULL REFERENCES QueryExecution(guid),
  entityGuid TEXT NOT NULL,
  PRIMARY KEY(executionGuid,entityGuid)
) WITHOUT ROWID, STRICT;
CREATE INDEX IX_QueryResultMember_Entity ON QueryResultMember(entityGuid,executionGuid);

-- One durable counter in existing schema metadata. Triggers cover all native
-- paths editing these tables, including programmatic writers outside CARDex.
-- The unit is an effective canonical row change, not a transaction count.
-- Rollback rewinds the counter. Query writes, actor bookkeeping and derived
-- alias maintenance have no trigger.
INSERT INTO SchemaInfo VALUES ('persistentInquiryKnowledgeRevisionV1','0');

CREATE TRIGGER InquiryRevision_Entity_Insert AFTER INSERT ON Entity
BEGIN
  UPDATE SchemaInfo SET value=CAST(value AS INTEGER)+1 WHERE key='persistentInquiryKnowledgeRevisionV1';
END;

CREATE TRIGGER InquiryRevision_Entity_Delete AFTER DELETE ON Entity
BEGIN
  UPDATE SchemaInfo SET value=CAST(value AS INTEGER)+1 WHERE key='persistentInquiryKnowledgeRevisionV1';
END;

CREATE TRIGGER InquiryRevision_Entity_Update AFTER UPDATE ON Entity
WHEN (old.guid IS NOT new.guid OR
    old.typename IS NOT new.typename OR
    old.name IS NOT new.name OR
    old.nameKey IS NOT new.nameKey OR
    old.description IS NOT new.description OR
    old.attributes IS NOT new.attributes OR
    old.recoveryState IS NOT new.recoveryState OR
    old.nameStrata IS NOT new.nameStrata OR
    old.descriptionDocument IS NOT new.descriptionDocument OR
    old.imageRef IS NOT new.imageRef OR
    old.deletedUtc IS NOT new.deletedUtc)
BEGIN
  UPDATE SchemaInfo SET value=CAST(value AS INTEGER)+1 WHERE key='persistentInquiryKnowledgeRevisionV1';
END;

CREATE TRIGGER InquiryRevision_EntityAlias_Insert AFTER INSERT ON EntityAlias
WHEN new.origin IN ('curated','imported')
BEGIN
  UPDATE SchemaInfo SET value=CAST(value AS INTEGER)+1 WHERE key='persistentInquiryKnowledgeRevisionV1';
END;

CREATE TRIGGER InquiryRevision_EntityAlias_Delete AFTER DELETE ON EntityAlias
WHEN old.origin IN ('curated','imported')
BEGIN
  UPDATE SchemaInfo SET value=CAST(value AS INTEGER)+1 WHERE key='persistentInquiryKnowledgeRevisionV1';
END;

CREATE TRIGGER InquiryRevision_EntityAlias_Update AFTER UPDATE ON EntityAlias
WHEN (old.origin IN ('curated','imported') OR new.origin IN ('curated','imported')) AND (old.guid IS NOT new.guid OR
    old.entityGuid IS NOT new.entityGuid OR
    old.alias IS NOT new.alias OR
    old.aliasKey IS NOT new.aliasKey OR
    old.origin IS NOT new.origin)
BEGIN
  UPDATE SchemaInfo SET value=CAST(value AS INTEGER)+1 WHERE key='persistentInquiryKnowledgeRevisionV1';
END;

CREATE TRIGGER InquiryRevision_Claim_Insert AFTER INSERT ON Claim
BEGIN
  UPDATE SchemaInfo SET value=CAST(value AS INTEGER)+1 WHERE key='persistentInquiryKnowledgeRevisionV1';
END;

CREATE TRIGGER InquiryRevision_Claim_Delete AFTER DELETE ON Claim
BEGIN
  UPDATE SchemaInfo SET value=CAST(value AS INTEGER)+1 WHERE key='persistentInquiryKnowledgeRevisionV1';
END;

CREATE TRIGGER InquiryRevision_Claim_Update AFTER UPDATE ON Claim
WHEN (old.guid IS NOT new.guid OR
    old.expression IS NOT new.expression OR
    old.typename IS NOT new.typename OR
    old.attributes IS NOT new.attributes)
BEGIN
  UPDATE SchemaInfo SET value=CAST(value AS INTEGER)+1 WHERE key='persistentInquiryKnowledgeRevisionV1';
END;

CREATE TRIGGER InquiryRevision_ClaimParticipant_Insert AFTER INSERT ON ClaimParticipant
BEGIN
  UPDATE SchemaInfo SET value=CAST(value AS INTEGER)+1 WHERE key='persistentInquiryKnowledgeRevisionV1';
END;

CREATE TRIGGER InquiryRevision_ClaimParticipant_Delete AFTER DELETE ON ClaimParticipant
BEGIN
  UPDATE SchemaInfo SET value=CAST(value AS INTEGER)+1 WHERE key='persistentInquiryKnowledgeRevisionV1';
END;

CREATE TRIGGER InquiryRevision_ClaimParticipant_Update AFTER UPDATE ON ClaimParticipant
WHEN (old.guid IS NOT new.guid OR
    old.claimGuid IS NOT new.claimGuid OR
    old.entityGuid IS NOT new.entityGuid OR
    old.role IS NOT new.role OR
    old.ordinal IS NOT new.ordinal OR
    old.attributes IS NOT new.attributes)
BEGIN
  UPDATE SchemaInfo SET value=CAST(value AS INTEGER)+1 WHERE key='persistentInquiryKnowledgeRevisionV1';
END;

CREATE TRIGGER InquiryRevision_ClaimQualifier_Insert AFTER INSERT ON ClaimQualifier
BEGIN
  UPDATE SchemaInfo SET value=CAST(value AS INTEGER)+1 WHERE key='persistentInquiryKnowledgeRevisionV1';
END;

CREATE TRIGGER InquiryRevision_ClaimQualifier_Delete AFTER DELETE ON ClaimQualifier
BEGIN
  UPDATE SchemaInfo SET value=CAST(value AS INTEGER)+1 WHERE key='persistentInquiryKnowledgeRevisionV1';
END;

CREATE TRIGGER InquiryRevision_ClaimQualifier_Update AFTER UPDATE ON ClaimQualifier
WHEN (old.guid IS NOT new.guid OR
    old.claimGuid IS NOT new.claimGuid OR
    old.entityGuid IS NOT new.entityGuid OR
    old.role IS NOT new.role OR
    old.ordinal IS NOT new.ordinal OR
    old.attributes IS NOT new.attributes)
BEGIN
  UPDATE SchemaInfo SET value=CAST(value AS INTEGER)+1 WHERE key='persistentInquiryKnowledgeRevisionV1';
END;

CREATE TRIGGER InquiryRevision_ClaimEvidence_Insert AFTER INSERT ON ClaimEvidence
BEGIN
  UPDATE SchemaInfo SET value=CAST(value AS INTEGER)+1 WHERE key='persistentInquiryKnowledgeRevisionV1';
END;

CREATE TRIGGER InquiryRevision_ClaimEvidence_Delete AFTER DELETE ON ClaimEvidence
BEGIN
  UPDATE SchemaInfo SET value=CAST(value AS INTEGER)+1 WHERE key='persistentInquiryKnowledgeRevisionV1';
END;

CREATE TRIGGER InquiryRevision_ClaimEvidence_Update AFTER UPDATE ON ClaimEvidence
WHEN (old.guid IS NOT new.guid OR
    old.claimGuid IS NOT new.claimGuid OR
    old.resourceGuid IS NOT new.resourceGuid OR
    old.blockGuid IS NOT new.blockGuid OR
    old.authoredPropertyId IS NOT new.authoredPropertyId OR
    old.sourceContentHash IS NOT new.sourceContentHash OR
    old.startIndex IS NOT new.startIndex OR
    old.endIndex IS NOT new.endIndex OR
    old.coordinate IS NOT new.coordinate OR
    old.evidenceKind IS NOT new.evidenceKind OR
    old.excerpt IS NOT new.excerpt OR
    old.attributes IS NOT new.attributes)
BEGIN
  UPDATE SchemaInfo SET value=CAST(value AS INTEGER)+1 WHERE key='persistentInquiryKnowledgeRevisionV1';
END;

CREATE TRIGGER InquiryRevision_Relationship_Insert AFTER INSERT ON Relationship
BEGIN
  UPDATE SchemaInfo SET value=CAST(value AS INTEGER)+1 WHERE key='persistentInquiryKnowledgeRevisionV1';
END;

CREATE TRIGGER InquiryRevision_Relationship_Delete AFTER DELETE ON Relationship
BEGIN
  UPDATE SchemaInfo SET value=CAST(value AS INTEGER)+1 WHERE key='persistentInquiryKnowledgeRevisionV1';
END;

CREATE TRIGGER InquiryRevision_Relationship_Update AFTER UPDATE ON Relationship
WHEN (old.guid IS NOT new.guid OR
    old.sourceEntityGuid IS NOT new.sourceEntityGuid OR
    old.targetEntityGuid IS NOT new.targetEntityGuid OR
    old.typename IS NOT new.typename OR
    old.attributes IS NOT new.attributes)
BEGIN
  UPDATE SchemaInfo SET value=CAST(value AS INTEGER)+1 WHERE key='persistentInquiryKnowledgeRevisionV1';
END;
