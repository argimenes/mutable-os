# Native Document Loading I · Baseline evidence

**Observed executable** `2f1a458cdfa19d577324365b9f96beb16e81399d`. The existing cache assessment pinned to this same source measured stock Flint, then timed storage/admission/reconstruction in a separate Node process. Reused figures below describe that prior evidence. [Pinned cache assessment baseline and method](https://github.com/argimenes/mutable-os/blob/a3a2f6c935e5a162b9c242d6070523d6b12a5a8c/metamorphosis/verification/document-caching-semantic-prefetch-i/baseline.md)

| Fixture | Native bytes, Blocks | Cold / final-close reopen first visible DOM proxy | Full browser responses on each Explorer open | Later median admission / reconstruction in Node |
| --- | ---: | ---: | ---: | ---: |
| [Landucci expanded](../emergence-ib/specimens/landucci-expanded/native.ink) | 7,223, 2 | 49 / 32 ms | 8,224 + 8,158 bytes | 1.26 / 0.91 ms |
| [Landucci primary](../emergence-ib/specimens/landucci-primary/native.ink) | 167,472, 200 | 64 / 55 ms | 186,012 + 185,945 bytes | 6.31 / 6.18 ms |

The earlier baseline also observed one provider read and one epoch across two concurrent Resolver acquisitions, then a fresh read and epoch after both closed. Its browser Workspace restore acquired the restored route with one native read and no Explorer inspection. Its stock Save witnessed the edited bytes, one native replacement, then two independent shell file writes. Read calls and transferred body lengths measure software work. Physical disk I/O, heap behavior and human-perceived latency remain unmeasured.

## New discriminating resident-open observation

A disposable stock browser witness compared first open, a second Explorer click while the first tab still held its lease, and reopen after both tabs closed. The temporary diagnostic copied the same Landucci expanded native source into an empty Cabinet, used an isolated settings directory, built against the previously checked stock bundle, and observed loopback HTTP responses in headless Chrome 159.0.8154.59 (Apple M1, macOS 27.2.1, Node 22.12.0). It counted Document-producing browser `JSON.parse` results after each click and waited for the expected tab count and visible Text flow. It measured no application timing. [Raw response counts and lengths](resident-open.json)

| Selection | Mounted tab count | Full file replies | Document-producing browser parses |
| --- | ---: | --- | ---: |
| Initial | 1 | `inspect` and `read`, 16,382 decoded response bytes total | 5 |
| Existing writer still resident | 2 | `inspect`, 8,224 decoded response bytes | 3 |
| After both tabs closed | 1 | `inspect` and `read`, 16,382 decoded response bytes total | 5 |

Each `inspect` was followed by one four-byte `release-source` reply. A resident second tab skipped the final Resolver read and reconstruction. Source tracing identifies the three remaining parses and one temporary runtime in the prior media-verification path. Runtime counts here are source-derived. The HTTP sample is evidence for one existing native binding. It does not characterize arbitrary portable content or concurrent browser clicks. [AS-IS caller timeline](as-is.md#explorer-cold-open-and-route-restoration)

## Existing qualified controls exercised at the accepted baseline

Four existing controls passed on the unchanged executable. Their original acceptance and measured scope remain distinct from the proposed repair.

- Different Document Gateway borrowers acquired one live writer, separate leases and an independent working copy. An unavailable Graph service did not prevent editing or Save. This is a headless control. [Native Document lease witness](../../chrysalis-i/qualification/resident-services/gateways.test.mjs#L250)
- Exact `saved-block` returned the two qualified owners' distinct local `text` Blocks and tokens. Failed native index publication withheld the old value for the updated Document. A later targeted retry and a newer Save restored current coverage. The host's ordinary direct read uses its saved index, and the test required no browser or live lease for either Block. [Stock saved Block witness](../../chrysalis-i/test/identity-realignment.test.mjs#L176)
- One cold detached Text fragment used a descriptor, two pages and three distinct headers with both zero and 128 unrelated Blocks. It preserved text, authored order and anchor ownership. This counts the fixture row-store's operations. It gives no production SQL duration. [Keyed fragment witness](../../chrysalis-i/test/independent-block-retrieval.test.mjs#L136)
- Loom restored supplied native content without invoking fresh provider creation. This exercises explicit isolated reconstitution. [Loom witness](../../chrysalis-i/test/loom.test.mjs#L85)

```sh
node --experimental-strip-types --test --test-concurrency=1 \
  --test-name-pattern='native Document leases share|cold fragment reads scale|verified stock saves isolate|Loom restores the authored' \
  metamorphosis/chrysalis-i/qualification/resident-services/gateways.test.mjs \
  metamorphosis/chrysalis-i/test/independent-block-retrieval.test.mjs \
  metamorphosis/chrysalis-i/test/identity-realignment.test.mjs \
  metamorphosis/chrysalis-i/test/loom.test.mjs
```

## Glossary

- [Witness](../../ontology/glossary.md#term-witness) — A scoped observation tied to its fixture and exact executable.
- [Lease](../../ontology/glossary.md#term-lease) — Revocable access to the resident writer.
- [Content token](../../ontology/glossary.md#term-content-token) — Opaque identity for exact acknowledged content.
