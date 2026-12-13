/** Glossary. [Capability](../../../ontology/glossary.md#term-capability) — a scoped native role borrowed by an occurrence. */
/** Bind reads to the existing scoped primitive and translate the laboratory
 * presentation contracts to already admitted Graph readers. The application
 * that mounts an instrument remains responsible for supplying its borrowed port. */
import type { Accessor } from 'solid-js';
import type { PassageSource } from '@metamorphosis/chrysalis-i1/edition';
import { historicalRelationshipSource, isCabinetKnowledgeTarget, matchesRelationshipInspection, relationshipInspection } from '@metamorphosis/chrysalis-i1/knowledge/identity';
import { bindScopedRead } from './scoped-primitives.ts';
import type { ClaimInquiryReader, ClaimQueryIntent, ClaimInspectionIntent,
  AssociationReader, AssociationQueryIntent, AssociationInspectionIntent, KnowledgeReader,
  BlockBindingReader, BindingInspectionIntent } from './realignment-contracts';

/* <site id="realignment.claim-inquiry-read" contributes="assertion:RealignmentRoleAwareInquiry assertion:RealignmentInstrumentScopedDelivery"/> */
export function readClaimPage(reader: ClaimInquiryReader, intent: Accessor<ClaimQueryIntent | undefined>, owner: AbortSignal) {
  return bindScopedRead(intent, { lifetime: reader.lifetime, read: (i, s) => reader.query(i, s) }, owner);
}
/* <site id="realignment.claim-inspection-read" contributes="assertion:RealignmentInquiryInstrumentAccess assertion:RealignmentInstrumentScopedDelivery"/> */
export function readClaimInspection(reader: ClaimInquiryReader, intent: Accessor<ClaimInspectionIntent | undefined>, owner: AbortSignal) {
  return bindScopedRead(intent, { lifetime: reader.lifetime, read: (i, s) => reader.inspect(i, s) }, owner);
}
/* <site id="realignment.association-discovery-read" contributes="assertion:RealignmentAssociationCitationIdentity assertion:RealignmentInstrumentScopedDelivery"/> */
export function readAssociationPage(reader: AssociationReader, intent: Accessor<AssociationQueryIntent | undefined>, owner: AbortSignal) {
  return bindScopedRead(intent, { lifetime: reader.lifetime, read: (i, s) => reader.query(i, s) }, owner);
}
/* <site id="realignment.association-inspection-read" contributes="assertion:RealignmentAssociationCitationIdentity assertion:RealignmentInstrumentScopedDelivery"/> */
export function readAssociationInspection(reader: AssociationReader, intent: Accessor<AssociationInspectionIntent | undefined>, owner: AbortSignal) {
  return bindScopedRead(intent, { lifetime: reader.lifetime, read: (i, s) => reader.inspect(i, s) }, owner);
}
/* <site id="realignment.binding-inspection-read" contributes="assertion:RealignmentBindingPersistenceContinuity assertion:RealignmentInstrumentScopedDelivery"/> */
export function readBindingInspection(reader: BlockBindingReader, intent: Accessor<BindingInspectionIntent | undefined>, owner: AbortSignal) {
  return bindScopedRead(intent, reader, owner);
}

/** Adapt the acquired Graph reader to Claim inquiry. The graph owns both
 * pagination and exact role filtering. The instrument retains the keyset cursor. */
export function claimInquiryPort(reader: KnowledgeReader, owner: AbortSignal): ClaimInquiryReader {
  const lifetime = reader.lifetime ? AbortSignal.any([owner, reader.lifetime]) : owner;
  return {
    lifetime,
    async query(intent, request) {
      const signal = AbortSignal.any([lifetime, request]);
      if (await reader.referenceCabinet?.(signal) !== intent.cabinet) throw Error('Cabinet scope changed.');
      const common = { scopeLabel: intent.cabinet, limit: intent.limit, offset: intent.offset,
        hasPrevious: intent.offset > 0 };
      if (intent.mode === 'lexical') {
        const page = await reader.search('claims', { term: intent.term, offset: intent.offset, limit: intent.limit }, signal);
        return { ...common, rows: page.rows, hasMore: !!page.hasMore, complete: !page.hasMore };
      }
      if (!reader.inquireClaims) throw Error('Qualified Claim inquiry unavailable.');
      const page = await reader.inquireClaims({
        cabinet: intent.cabinet, participants: intent.participants, qualifiers: intent.qualifiers,
        typename: intent.kind, limit: intent.limit, after: intent.after, revision: intent.consistency,
      }, signal);
      return { ...common, rows: page.rows, hasMore: page.hasMore, complete: page.complete,
        consistency: page.revision, nextAfter: page.nextAfter };
    },
    async inspect({ target }, request) {
      return await reader.inspect?.('claims', target, AbortSignal.any([lifetime, request])) ??
        { status: 'unavailable' };
    },
  };
}

/** Adapt Relationship discovery and inspection without adding a second
 * resolver or witness index. Both shapes remain qualified by the borrowed graph. */
export function associationCitationPort(reader: KnowledgeReader, owner: AbortSignal, source?: PassageSource): AssociationReader {
  const lifetime = reader.lifetime ? AbortSignal.any([owner, reader.lifetime]) : owner;
  return {
    lifetime,
    async query(intent, request) {
      const signal = AbortSignal.any([lifetime, request]);
      if (await reader.referenceCabinet?.(signal) !== intent.cabinet) throw Error('Cabinet scope changed.');
      const page = await reader.search('relationships', {
        term: intent.term, offset: intent.offset, limit: intent.limit,
      }, signal);
      const rows = page.rows.map(record => {
        if (!record.target || !isCabinetKnowledgeTarget(record.target, 'relationships') ||
          record.target.cabinet !== intent.cabinet) throw Error('Relationship page could not verify a target.');
        return { identity: record.id, label: record.name, roleSummary: '',
          association: { representation: 'canonical-relationship' as const, target: record.target } };
      });
      return { scopeLabel: intent.cabinet, rows, hasMore: !!page.hasMore,
        hasPrevious: intent.offset > 0, complete: !page.hasMore };
    },
    async inspect({ association }, request) {
      const signal = AbortSignal.any([lifetime, request]);
      const key = relationshipInspection(association.target);
      const convention = association.representation === 'legacy-relation-assertion' ? historicalRelationshipSource : undefined;
      const base = { association, witnesses: [], witnessAvailability: 'not-admitted' as const };
      if (!key || key.source !== convention) return { ...base, status: 'unqualified', endpoints: [], complete: false };
      const result = await reader.inspect?.('relationships', key.target, signal, convention);
      if (result?.status === 'resolved' && matchesRelationshipInspection(key, result.record?.target)) {
        const witnesses = source?.relationshipWitnesses?.(association.target);
        return { ...base, status: 'resolved', label: result.record?.name,
          endpoints: result.record?.endpoints ?? [], complete: result.complete !== false && !witnesses?.more,
          witnessAvailability: witnesses ? 'available' : 'not-admitted',
          witnesses: witnesses?.rows.map(row => ({
            target: { document: { owner: row.document, id: row.block }, propertyId: String(row.property), segmentId: String(row.segment) },
            label: 'Open citation ' + row.property,
          })) ?? [] };
      }
      return { ...base, status: result?.status === 'resolved' ? 'unqualified' : result?.status ?? 'unavailable',
        endpoints: [], complete: false };
    },
  };
}
