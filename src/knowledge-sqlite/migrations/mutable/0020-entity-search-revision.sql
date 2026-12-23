-- Entity search observation basis in the existing Cabinet metadata. One
-- increment per effective row change visible to canonicalEntityPage, including
-- its returned Entity revision. SQLite rollback also rolls back the increment.
-- Glossary: Revision ../../../../metamorphosis/ontology/glossary.md#term-revision.
INSERT INTO SchemaInfo VALUES ('entitySearchRevisionV1','0');

CREATE TRIGGER EntitySearchRevision_Entity_Insert AFTER INSERT ON Entity
BEGIN
  UPDATE SchemaInfo SET value=CAST(value AS INTEGER)+1 WHERE key='entitySearchRevisionV1';
END;
CREATE TRIGGER EntitySearchRevision_Entity_Delete AFTER DELETE ON Entity
BEGIN
  UPDATE SchemaInfo SET value=CAST(value AS INTEGER)+1 WHERE key='entitySearchRevisionV1';
END;
CREATE TRIGGER EntitySearchRevision_Entity_Update AFTER UPDATE ON Entity
WHEN old.guid IS NOT new.guid OR old.name IS NOT new.name OR
     old.nameKey IS NOT new.nameKey OR old.typename IS NOT new.typename OR
     substr(old.description,1,220) IS NOT substr(new.description,1,220) OR
     old.deletedUtc IS NOT new.deletedUtc OR old.createdUtc IS NOT new.createdUtc OR
     old.revision IS NOT new.revision
BEGIN
  UPDATE SchemaInfo SET value=CAST(value AS INTEGER)+1 WHERE key='entitySearchRevisionV1';
END;
-- Only authored/searchable aliases participate. Recovered and observed
-- Document aliases can be maintained freely by derived indexing.
CREATE TRIGGER EntitySearchRevision_Alias_Insert AFTER INSERT ON EntityAlias
WHEN new.origin IN ('curated','imported')
BEGIN
  UPDATE SchemaInfo SET value=CAST(value AS INTEGER)+1 WHERE key='entitySearchRevisionV1';
END;
CREATE TRIGGER EntitySearchRevision_Alias_Delete AFTER DELETE ON EntityAlias
WHEN old.origin IN ('curated','imported')
BEGIN
  UPDATE SchemaInfo SET value=CAST(value AS INTEGER)+1 WHERE key='entitySearchRevisionV1';
END;
CREATE TRIGGER EntitySearchRevision_Alias_Update AFTER UPDATE ON EntityAlias
WHEN (old.origin IN ('curated','imported') OR new.origin IN ('curated','imported')) AND
     (old.guid IS NOT new.guid OR old.entityGuid IS NOT new.entityGuid OR
      old.alias IS NOT new.alias OR old.aliasKey IS NOT new.aliasKey OR old.origin IS NOT new.origin)
BEGIN
  UPDATE SchemaInfo SET value=CAST(value AS INTEGER)+1 WHERE key='entitySearchRevisionV1';
END;
