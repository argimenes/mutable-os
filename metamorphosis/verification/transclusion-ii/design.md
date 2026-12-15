# Transclusion II · Saved discovery design

| Approved concern | Assessment at `79f61a4b` |
| --- | --- |
| Reference-only reconstitution | Already implemented by the native Document profile, decoder and installed Block binding. Add a stock Save and reopen witness that checks the authored identity and placement with an unavailable source. |
| Cabinet discovery | Change needed. The saved-edition locator only knows filenames observed during this activation. It has no projection of intentional source addresses or receiving placements. |
| Unloaded saved reading | The detached saved Block reader and edition verification already work for a published owner-qualified file. Change needed to locate a previously unseen saved source in its Cabinet and prepare its rows without a writer. |
| Reuse and lifecycle | Choose explicit reconstruction of an activation-local relationship projection and lazy reuse of saved Block editions. Investigate verification cost within the approved witnesses. Storage across closed activations and automatic external change detection are deferred. |

## Semantic delta

The existing binding's settings give the source Cabinet, owner and Block. The native wire owns that binding and its root `content` edge in the receiver. The Gateway independently requires the exact issuing live Workspace leases, offer and native writer admission. These are separate premises for preserving the binding through source absence and for treating a saved result as data. A receiver saved against owner A can reference a local ID also found under owner B. Discovery follows A even when B is resident and A is absent. If A becomes available again the binding remains identical, and a caller still needs a newly eligible offer to edit. This qualifies the existing persistence meaning and adds a saved discovery obligation. It does not revise the binding or connection concepts. [Native binding](../../chrysalis-i/extensions/block-binding.mts) · [Native decoder](../../chrysalis-i/application/document.mts) · [Resident Gateway](../../chrysalis-i/application/transclusion.mts) · [Saved editions](../../chrysalis-i/host/saved-editions.mts)

## Storage and coverage decision

A Cabinet activation starts without discovery coverage. An explicit bounded traversal of direct native media files yields a derived inventory of owner identities, saved tokens, Block types and typed root-level binding placements. Rebuild does not prepare every Text edition. A known source is reverified and only that file can enter the existing edition builder on demand. A verified native installation updates the one affected file's contributions. A concurrent installation invalidates an in-progress rebuild. Releasing the activation drops the inventory. This leaves the file format, reference and lease lifecycle intact.

A durable index would save some rediscovery after launch. It would also need versioned storage, safe recovery and file freshness checks for externally changed files. The approved use permits an explicit rebuild, and no representative Cabinet has established a need for retained storage. Full scans and indexing stay off startup, typing and ordinary lookup. Each rebuild is a sequence of observations, since the host has no Cabinet-wide atomic filesystem read. Coverage describes that scope and observation history. An unexamined Cabinet area or a changed known file is reported separately from an empty observed result. An externally added or modified file that the query cannot know about requires an explicit rebuild.

Risks to measure in the bounded qualification are whole-file read and hash cost, incomplete native-file admission, repeated IDs across owners and results prepared during a newer save. Verify stock saved generation checks and qualify a discriminating example. Defer a persistent derivative or a broader qualification campaign until a real workload justifies one.

## Glossary

- [Cabinet](../../ontology/glossary.md#concept-cabinet) — The verified directory and marker defining local source scope.
- [Echo](../../ontology/glossary.md#term-echo) — The live dependent connection. Its durable receiving binding has a separate lifetime.
- [Originator](../../ontology/glossary.md#term-originator) — The authored source Block.
- [Source revision](../../ontology/glossary.md#term-source-revision) — The authored checkpoint. The saved file token also identifies exact bytes.
