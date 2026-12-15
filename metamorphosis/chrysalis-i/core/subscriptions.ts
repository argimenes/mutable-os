/**
 * Synchronous delivery for the writer and graph. Each channel owns one set
 * of registrations. Listeners may withdraw themselves or other listeners
 * during publication. A listener failure is reported without aborting delivery.
 *
 * Pseudocode
 * Register a listener for future changes and give its caller a way to withdraw.
 * When publishing, deliver to listeners that are still registered.
 * Example: if one listener closes a panel during delivery, skip the panel's
 * withdrawn registration when its turn arrives. If a listener throws, report
 * that failure and let the remaining listeners receive the change.
 *
 * Glossary
 * [Publication](../../ontology/glossary.md#term-publication) — The point at which consumers can observe an installed change.
 * [Registration](../../ontology/glossary.md#term-registration) — A particular listener or extension entry installed with an owner.
 * [Committed delta](../../ontology/glossary.md#term-delta) — The change published for one accepted revision.
 */
// Retain the established writer import while sharing registration and failure semantics with occurrences.
export { Channel } from '../shared/publication.ts';
