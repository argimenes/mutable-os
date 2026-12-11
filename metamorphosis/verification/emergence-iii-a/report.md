# Emergence III-A · Resident Service Foundation

The implementation starts from a9180a02 and adopts the six qualification scenarios in the architect’s supplement. The existing 14 assertions, 29 scenarios and earlier evidence remain in the adopted revision. III-A qualifies the generic Application SDK. Existing production Gateways and the local agent trial remain available as regression consumers. [Baseline assessment](reconnaissance.md) · [Adopted Semantica](../../semantica/revisions/resident-gateways-symbiosis-i.xml) · [Scenario traceability](coverage.md)

## SDK usage

```ts
import { createApplicationHost, defineServiceCapability } from '@metamorphosis/chrysalis-i1/desktop';

interface Counter {
  read(): number;
}

const counter = defineServiceCapability('example/counter@1', (value): value is Counter =>
  typeof value === 'object' && value !== null && 'read' in value && typeof value.read === 'function',
);
const host = createApplicationHost();

host.register({
  key: 'example/runtime-counter',
  title: 'Runtime counter',
  presentation: 'headless',
  singleton: true,
  resident: { activation: 'boot', provides: [counter.key] },
  start() {
    return { services: new Map([counter.provide(() => ({ read: () => 7 }))]) };
  },
});

host.register({
  key: 'example/reader',
  title: 'Reader',
  presentation: 'headless',
  start(context) {
    const acquisition = new AbortController();
    context.own(() => acquisition.abort());
    const reading = counter.read(context, acquisition.signal);
    if (!reading) throw Error('Counter unavailable');
    console.log(reading.read());
    return {};
  },
});

await host.startServices();
await host.launchBackground('example/reader');
await host.shutdown();
```

A consumer uses the capability key and type guard. Another definition can serve that contract after withdrawal of the first registration, with the same consumer code. A provider can pass an `authorize` callback to `provide` to resolve the original Application grant to a narrower, revocable authority. The executing authority still decides whether an operation is permitted and whether it commits. Startup can require listed service capabilities or declare optional keys whose absence appears as an undefined acquisition. [SDK contracts](../../chrysalis-i/desktop/contracts.mts) · [Scoped operations](../../chrysalis-i/desktop/capabilities.mts)

## Responsibility and lifecycle

```mermaid
flowchart LR
  Definition["Application definition"] --> Catalogue["Catalogue · immutable declaration"]
  Catalogue --> Host["Application Host · admission and readiness"]
  Boot["Boot pass · declared dependencies"] --> Host
  Host --> Provider["Provider generation"]
  Host --> Consumer["Consumer Application"]
  Provider --> Borrow["Acquired capability"]
  Consumer --> Borrow
  Authority["Issuing authority · revocable grant"] --> Borrow
  Borrow --> Operation["Operation and late delivery"]
  Workspace["Workspace retirement"] -->|Workspace participants| Consumer
  Shutdown["Runtime shutdown"] --> Consumer
  Shutdown --> Provider
```

Residence determines whether Workspace retirement includes the Application. Presentation, explicit or boot activation, and multiplicity are separate policies. Earlier resident registrations retain headless singleton boot defaults. A presented resident can own a Window outside the saved Workspace. A saved contextual borrower of a runtime publisher records the source as expired. Its saved state carries no live runtime identity into the next host.

The host distinguishes registered, starting, ready and blocked capabilities. The first eligible generation serves a new acquisition when one definition admits several instances. A required dependency pins the admitting provider generation. For a checked required capability with an authority grant, the dependant must acquire the port during startup. Each enrolled grant also bounds the dependant’s readiness. Loss blocks the dependent’s exports while its Application remains available for lifecycle decisions. An explicit close and launch can establish a new generation, subject to the existing close guard. Existing borrows preserve their original identities and remain expired.

A single scoped operation can cancel without ending its capability. An acquisition can expire without closing its Application or other borrows. Host shutdown preserves the existing guard and retirement order and cancels the boot pass. Providers still own cleanup for asynchronous work that has already entered. Guarded delivery prevents late results from reviving an expired acquisition. An established authoritative outcome remains installed. [Host lifecycle](../../chrysalis-i/desktop/host.mts) · [Boot coordination](../../chrysalis-i/desktop/service-boot.mts)

## Design passports

| Owner | State and mutation | Inspection breakpoint and work boundary |
|---|---|---|
| Catalogue | Clones declaration keys and policies. One definition claims each provided key. Installed metadata confers no grant. | Registration and withdrawal. Consumer discovery reads the frozen policy. |
| Application Host | Adds only resident generations to a per-definition index. The ordinary Application lifetime, contextual publication lifetime, required generation/grant scope and admitted factory snapshot remain distinct. | Pin dependencies before start. Publish factories after starter and presenter admission. The readiness check visits generations of the requested definition only. |
| Boot pass | Holds pending definitions and active starts for one pass. A settled prerequisite advances its own branch. Unrelated ready branches start independently. | Dependency scheduling and failed/cyclic remainder. The pass touches declarations on activation and shutdown, with no editor subscription. |
| Scoped capability | Reuses the contextual invocation boundary for typed Services. It keeps per-borrow port/callback identity and checks eligibility at entry and delivery. Resource-bound factory adapters retain established opaque lease identities. | Grant admission, invocation, commit and delivery. Each involves the acquired lifetime. Typing, rendering and pointer handling enter through existing paths. |

The significant entry points use one declared options object or direct arguments bounded by a lifecycle decision. The host’s service capture holds the selected definition, generation and authority scope. The boot planner receives only candidate definitions, provider lookup, start, report and cancellation. Neither owns resource state. Legacy provider adapters remain responsible for following their supplied signal where their opaque resource identity precludes the typed guard.

## Qualification and design review

The six baseline cases failed at their expected decision sites. Thirteen targeted Service tests now cover those cases plus composed grant withdrawal, loss while a starter awaits completion, a Workspace round trip, two live consumers and distinct operation/acquisition cancellation. All nine mutation probes failed their named test after its clean control passed. Each probe used a separate disposable source archive. [Baseline](evidence/baseline.tap) · [Service witnesses](evidence/service-scenarios.tap) · [Mutation outcomes](evidence/mutation-probes.json)

The independent reader sampled host.mts from the five changed SDK files and traced readiness, eligibility and Workspace capture through real callers. That reviewer reproduced the un-restorable runtime source ID and identified two additional gaps. Reopening a blocked singleton could report success, and the readiness of a dependent could survive withdrawal of a required domain grant. A follow-up check found that deferring the first required grant acquisition could advertise an unusable export. The final implementation and tests preserve an expired Workspace source, require explicit close and fresh launch, and verify successful port admission and grant enrollment before publishing readiness. [Independent findings](evidence/independent-review.md)

A positive architectural result is reuse of the same guard for contextual and typed resident ports. It covers callback entry and late delivery without moving authority out of resource writers. Another is keeping service readiness revocable independently of the Application’s dirty-state and presentation decisions.

## Regression and performance

TypeScript, 50 focused cases, 404 Chrysalis cases and 147 SQLite cases passed. The suites exercised the independent SDK consumer, windowed and headless lifecycles, route ownership, conditional Save, dirty retirement, Knowledge eligibility and attribution. Chrome exercises the existing Gateway and agent paths as preservation checks. The original Research Cabinet serves only as a cloning source, and the sampled fingerprints are checked before and after. [Regression summary](evidence/regressions.txt) · [Production witness](evidence/research.json) · [Independent installations](evidence/independent.json) · [Route retirement](evidence/routes.json) · [Profile recovery](evidence/profiles.json) · [Explicit interpretation](evidence/explicit.json)

The 64- and 512-group real Flint workloads keep twelve ordinary edits and one authoring target constant while growing unrelated LER membership. The candidate matched the earlier work counts at both sizes. Twelve ordinary edits incurred zero file requests and zero LER row changes. Four authoring lookups requested one Entity each, with zero unrelated rows recreated. It measures work in Chrome rather than perceived time to paint. [64 groups](evidence/ler-64.json) · [512 groups](evidence/ler-512.json) · [Baseline counters](../resident-services/evidence/ler-512.json)

The startup and mutation witnesses are repeatable from the repository root. Use the exact candidate recorded in regressions.txt for the argument to the mutation probe.

```sh
node --experimental-strip-types --test metamorphosis/chrysalis-i/qualification/emergence-iii-a/residency.test.mjs
python3 metamorphosis/chrysalis-i/qualification/emergence-iii-a/mutation-probes.py d0518eea
python3 metamorphosis/semantica/generate_pilot.py --check
python3 metamorphosis/semantica/validate_pilot.py
```

## Remaining scope and III-B path

ApplicationHost provides process-local readiness. The SDK leaves forced recovery, continuous health monitoring and distributed failover outside this lifecycle. Acquisitions can outlive a participating operation, while provider code decides how to interrupt its own work. A declared capability describes availability to seek admission. An executing domain authority decides access for an individual consumer.

For III-B, use the retained Graph and Document implementations to qualify the existing Gateway and storage scenarios through the strengthened SDK. Exercise Graph coalescence, acknowledged outcomes and replacement on the read boundary. Preserve the Document resource-client identity and demonstrate shared acquisition, manual conditional Save and dirty guards with Graph retired. Identification owns its local attribution and approval qualification in III-C. III-D retains agent schema extensibility, authority confinement and durable contribution provenance. [Scenario dispositions](coverage.md)

## Glossary

- [Resident Service](../../ontology/glossary.md#concept-resident-service) — an App with a runtime residence independent of Workspace retirement.
- [Capability](../../ontology/glossary.md#term-capability) — an explicitly acquired operation contract.
- [Lifetime-scoped observation](../../ontology/glossary.md#concept-lifetime-scoped-observation) — a registration whose eligibility is rechecked at delivery.
- [Workspace](../../ontology/glossary.md#term-workspace-layout) — the active arrangement distinct from runtime residence.
