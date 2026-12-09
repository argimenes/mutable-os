/**
 * Synchronous delivery for the writer and graph. Each channel owns one set
 * of registrations. Listeners may withdraw themselves or other listeners
 * during publication. A listener failure is reported without aborting delivery.
 *
 * Glossary
 * [Publication](../../ontology/glossary.md#term-publication) — The point at which consumers can observe an installed change.
 * [Registration](../../ontology/glossary.md#term-registration) — A particular listener or extension entry installed with an owner.
 * [Committed delta](../../ontology/glossary.md#term-delta) — The change published for one accepted revision.
 */
// Retain the established writer import while sharing registration and failure semantics with occurrences.
export { Channel } from '../shared/publication.ts';
