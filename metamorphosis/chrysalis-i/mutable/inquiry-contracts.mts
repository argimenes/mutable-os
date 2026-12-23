/** Detached native Inquiry ports. The Cabinet qualifies the Actor and owns
 * durable rows. A consumer can observe or submit commands through distinct grants.
 *
 * Glossary
 * [Cabinet](../../ontology/glossary.md#concept-cabinet) — owner of the Query and its exact Knowledge addresses.
 * [Revision](../../ontology/glossary.md#term-revision) — meaning version for a Query definition.
 */
import type { KnowledgeTarget } from './knowledge-contracts.mts';

/** Versioned stock Entity predicate, with tri-state status in v2. */
export type InquiryDefinition = { readonly term: string } & (
  | { readonly profile: 'native-entity-search@1'; readonly deleted: boolean }
  | { readonly profile: 'native-entity-search@2'; readonly status: 'active' | 'deleted' | 'all' }
);

export type InquiryRead =
  | { readonly kind: 'list'; readonly after?: string }
  | { readonly kind: 'inspect'; readonly id: string; readonly executionId?: string }
  | { readonly kind: 'history'; readonly id: string; readonly before?: number }
  | { readonly kind: 'members'; readonly executionId: string; readonly after?: string }
  | { readonly kind: 'inverse'; readonly target: KnowledgeTarget; readonly mode: 'latest' | 'historical'; readonly after?: string };

export type InquiryChange = { readonly operationId: string } & (
  | { readonly kind: 'issue'; readonly definition: InquiryDefinition }
  | { readonly kind: 'run'; readonly id: string; readonly revision: number }
  | { readonly kind: 'revise'; readonly id: string; readonly revision: number; readonly definition: InquiryDefinition }
  | { readonly kind: 'rename'; readonly id: string; readonly expectedName: string; readonly name: string }
);

export interface InquiryQuery {
  /** Cabinet-local Query UUID. */ readonly id: string;
  /** Editable display title, independent of definition identity. */ readonly name: string;
  /** Present typed filter and revision. */ readonly definition: InquiryDefinition;
  /** Advances on effective definition edits only. */ readonly definitionRevision: number;
  /** UTC persisted issuance timestamps, including unsuccessful evaluations. */ readonly firstIssuedAt: string;
  readonly lastIssuedAt: string;
  /** Existing declared Actor UUID or anonymous scope. */ readonly actorGuid: string | null;
}

export interface InquiryExecution {
  /** Immutable execution UUID. */ readonly id: string;
  /** UTC evaluation completion time. */ readonly evaluatedAt: string;
  /** Durable same-lineage Knowledge counter or unknown basis. */ readonly knowledgeBasis: string | null;
  /** Exact historical filter and its revision. */ readonly definition: InquiryDefinition;
  readonly definitionRevision: number;
  /** Exact cardinality at evaluation. */ readonly memberCount: number;
  /** True for non-latest or superseded definition. */ readonly historical: boolean;
  /** Comparison at the read's admitted snapshot. */ readonly freshness: 'current' | 'possibly stale' | 'unknown';
}

type InquiryPage<Row, Cursor> = {
  /** Page of detached row projections. */ readonly rows: readonly Row[];
  /** Next keyset boundary, omitted at the end. */ readonly next?: Cursor;
};
type InquiryPackage = { readonly cabinet: string };
type InquiryReadResult = InquiryPackage & (
  | InquiryPage<InquiryQuery, string>
  | InquiryPage<InquiryExecution, number>
  | (InquiryPage<{
      readonly id: string; readonly name: string | null; readonly status: 'missing' | 'retired' | 'resolved';
    }, string> & { readonly total: number })
  | InquiryPage<InquiryExecution & { readonly queryId: string; readonly name: string; readonly executionId: string }, string>
  | { readonly query: InquiryQuery; readonly execution: InquiryExecution | null; readonly currentKnowledgeBasis: string | null }
);

export interface InquiryReader {
  /** Independent grant and Cabinet interval. */ readonly lifetime: AbortSignal;
  /** Cancel observation without affecting a peer. Null represents a missing or out-of-scope address. */
  read(query: InquiryRead, signal?: AbortSignal): Promise<InquiryReadResult | null>;
}

export interface InquiryWriter {
  /** Checked writer grant, tied to one Cabinet interval. */ readonly lifetime: AbortSignal;
  /** Capture participation at the initial gesture. */ captureOrigin(): string | undefined;
  /** Submit an immutable logical command or replay its matching canonical receipt. */
  write(change: InquiryChange, origin?: string): Promise<
    | { readonly status: 'recorded'; readonly queryId: string; readonly executionId: string; readonly memberCount: number }
    | { readonly status: 'unrecorded'; readonly queryId: string; readonly message: string }
    | { readonly status: 'edited'; readonly queryId: string }
  >;
}
