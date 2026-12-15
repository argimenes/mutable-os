# Loom I · Candidate for independent architectural review

Ontogenesis II is accepted on `main`. The annotated `ontogenesis-ii` tag points to `64fab992361d21e4b925a1a9e6e9edab51004a68`, the Loom construction baseline. Merge `fab832f58b33a0e3a3b4e35409f2d8e3d0e14327` preserves the reviewed evidence tree at `1e7f09f5a2700c171ab23f6cb2c5e622b4adf334` and the executable and tests at `a7bfcff5d44147b4b98af0955b00cc30ad753f71`. The Human Architect's “Approved. Let's go.” is recorded in LOOM-I-001. [Ontogenesis II acceptance](../ontogenesis-ii/acceptance.md) · [Loom I commission](commission.smp)

Loom I is submitted on `review/loom-i-ontogenic-gateway`. Its executable and fixtures were tested at `9396d83eeafc90791bdcc8f0405a5aff06fd37a6`. The branch tip adds the qualification record, TAP and reciprocal review. [Semanticate response](review.smp) · [Semantic Delta Review](design.md#semantic-delta-review)

## Call the local SDK

A trusted local composition with access to the installed Registry builds and lends the callable port. The type description snapshot remains detached metadata. The following registration uses the same provider pattern as the public SDK fixture. [Registration contract](../../chrysalis-i/sdk/registration.ts) · [Public fixture](../../chrysalis-i/test/loom.test.mjs)

```ts
import { createRegistry } from '@metamorphosis/chrysalis-i1';
import { createLoom, type Loom } from '@metamorphosis/chrysalis-i1/application';
import { installFoundation, types } from '@metamorphosis/chrysalis-i1/foundation';

const registry = createRegistry();
installFoundation(registry);
const text = registry.block(types.text);
registry.install({ blocks: [{
  key: 'sample/quotation@1',
  capabilities: text.capabilities,
  roles: text.roles,
  prepareIndependentCreation(seed) {
    return { ...seed, text: seed.text ?? 'Draft' };
  },
}] });
const loom: Loom = createLoom(registry);
```

### Fresh creation

```ts
const block = loom.createIndependentBlock('{"type":"sample/quotation@1"}');
const fresh = loom.createDocument('{"text":"Opening paragraph"}');
// Use the native ports while this caller holds them.
block.dispose();
fresh.runtime.dispose();
```

The optional provider callback runs only on fresh singleton creation for its exact installed typology. It takes deeply frozen text and settings and returns the complete seed for that type. Loom allocates a new Block GUID and uses null ownership. Native admission checks text, settings and role constraints before returning the independent writer. The same JSON produces distinct GUIDs. The fresh Document call uses the existing `newDocument` profile for its generated owner, root, Text and owning relationship. The fresh Document starts unsaved. [Gateway](../../chrysalis-i/application/loom.mts) · [Native independent admission](../../chrysalis-i/core/graph.ts#L260) · [Document profile](../../chrysalis-i/application/profile.mts)

The fixture also uses `fresh.runtime.adoptIndependentBlock(fresh.root, block, placement, versions)` with the same Registry. The receiving writer adopts the same individual and GUID, preserves its Standoff through the native correspondence and retires the independent editor at transfer. After transfer the receiving Runtime owns that Block's lifetime. [Native adoption contract](../../chrysalis-i/sdk/runtime.ts) · [Adoption fixture](../../chrysalis-i/test/loom.test.mjs)

### Reconstitution

Pass the following native Document JSON as a string.

```json
{
  "format": "mutable.chrysalis",
  "schema": 2,
  "kind": "document",
  "owner": "authored-owner",
  "root": "authored-root",
  "rev": 7,
  "blocks": [
    {"id":"authored-root","type":"core/document@1","rev":0,"data":{},"properties":[]},
    {"id":"first","type":"sample/quotation@1","rev":0,"data":{"text":"Saved"},"properties":[]}
  ],
  "relations": [
    {"id":"written-first","kind":"owned","role":"core/content@1","subject":"authored-root",
     "object":{"owner":"authored-owner","id":"first"},"order":3}
  ],
  "standoff": [
    {"id":"written-mark","type":"core/bold@1","owner":{"kind":"block","block":"first"},
     "value":true,"meta":{},"order":2,"segments":[
       {"id":"written-segment","block":"first","order":6,"anchor":{"kind":"range","start":1,"end":3}}
     ]}
  ]
}
```

```ts
const restored = loom.restoreDocument(savedJson);
const [first] = restored.runtime.targets(restored.root, 'content');
const authoredText = restored.runtime.editor(first).read();
const markHandle = restored.standoffHandle('written-mark');
restored.runtime.dispose();
```

The native profile validates the image and the existing decoder installs the stored qualified Blocks, text, authored relationship IDs and order, Standoff and saved revision. Standoff uses native writer-local handles linked to the wire identities. Restoration leaves fresh creators uncalled and allocates no authored GUIDs. The result owns an isolated runtime with no file claim. The resolver still performs binding checks, issues a separate load epoch and controls leases, residency and eviction. [Native decoder](../../chrysalis-i/application/document.mts#L134) · [Resolver boundary](../../chrysalis-i/application/resolver.mts#L150)

## Qualification

| Witness | Observed |
|---|---|
| Baseline `64fab992` with the new public fixtures | Both failed at the missing `createLoom` export. |
| Candidate `9396d83e` on Node 22.12.0 | Two new public fixtures and eight selected existing checks passed. The existing checks cover atomic registration, detached typology discovery, independent editing and adoption, native owned admission, mixed semantic replay and Standoff wire recovery. |
| Ordinary validation | TypeScript, generated-register agreement and Semantica structural validation passed. The report’s JSON examples also admitted through the public SDK. |

The implementation introduces one application module and one optional callback in the installed Block declaration. Native admission and the existing receiving writer keep responsibility for graph state, adoption and editor transactions. Human legibility review traced the requested seed, authored identity, returned authority and disposal through the owning code. The Gateway runs on explicit invocation. It adds no scan, snapshot, subscription or work to native edits. This source check supports bounded scope. No timing or new work-counter qualification was commissioned. [Baseline TAP](baseline.tap) · [Candidate TAP](candidate.tap) · [Semantic assertions and scenarios](../../semantica/revisions/loom-i.xml)

Reproduce the selected run from the repository root.

```sh
node --experimental-strip-types --disable-warning=ExperimentalWarning --test \
  --test-name-pattern='^(Loom |ordinary independent Text|adoption admits|atomic registration|independent extension typologies|admission rejects ill-formed|cold admission checks restored|both ownership scopes|save records the current target)' \
  metamorphosis/chrysalis-i/test/{loom,independent-block,external,document-graph,semantic-authority,standoff-persistence}.test.mjs
npm --prefix metamorphosis/chrysalis-i run check
PYTHONDONTWRITEBYTECODE=1 python3 metamorphosis/semantica/generate_pilot.py --check
PYTHONDONTWRITEBYTECODE=1 python3 metamorphosis/semantica/validate_pilot.py
```

## Scope

Independent input is a seed. A realised standalone Block image, supplied Block GUID or pre-authored Standoff on that route is refused. Full standalone reconstitution is recorded as DW-022. Presenting a still-unowned Block remains DW-021. The native Document profile and its existing refusal rules bound supported graphs. The commissioned witness is headless and local. Product routing, persistence through the Loom, arbitrary graph recipes, the Octogenic Template language, Save As and external actor access remain reserved. No constitutional conflict surfaced within this slice. [Deferred Work Register](../../semantica/deferred.md) · [Commission reservations](commission.smp#ScopeAndFutureWork)

## Glossary

- [Loom](../../ontology/glossary.md#term-loom) — The local callable Gateway for explicit creation and reconstitution.
- [Typology](../../ontology/glossary.md#term-typology) — Exact installed versioned Block type and its declared capabilities and roles.
- [Standoff](../../ontology/glossary.md#term-standoff) — Authored properties whose extents are anchored in target text.
- [Scalar gap](../../ontology/glossary.md#term-text-gap) — A boundary counted in Unicode scalars from the start of one Text Block.
- [Epoch](../../ontology/glossary.md#term-epoch) — Identity of one resolver load.
