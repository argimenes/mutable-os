/** Compare the ink diagnostic stress case against the existing route dispatcher.
 * Hold its one real microtask at the entry boundary so an escaped exception becomes
 * an observable result. The installed service normally uses the platform console.
 * Glossary
 * [Registration](../../../ontology/glossary.md#term-registration) — independent route callback.
 * [Witness](../../../ontology/glossary.md#term-witness) — result for this diagnostic fixture only.
 */
import { createAdmissionObservations } from '../../../chrysalis-i/mutable/admission-observation.mts';

const client = createAdmissionObservations().createClientObservation(() => true);
let nextTurn, escaped;
let healthyEntries = 0;
client.subscribe(() => {
  throw Error('observer failed');
}, true);
client.subscribe(() => {
  healthyEntries++;
}, true);
const enqueue = globalThis.queueMicrotask,
  report = console.error;
try {
  globalThis.queueMicrotask = (run) => {
    nextTurn = run;
  };
  client.scheduleAdmission('route');
  console.error = () => {
    throw Error('diagnostic failed');
  };
  try {
    nextTurn();
  } catch (error) {
    escaped = error.message;
  }
} finally {
  globalThis.queueMicrotask = enqueue;
  console.error = report;
}
console.log(JSON.stringify({ healthyEntries, escaped }));
