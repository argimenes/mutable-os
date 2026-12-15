# Transclusion III · Mounted resident Text Echoes

Transclusion II was accepted on `main` at `70f269953febee4d641ad605d73b22dbe69afa99` with the annotated milestone `transclusion-ii`. Integration merge `164611cf29cde5a1f6d88ada61c5a1a98b0254d7` preserves reviewed executable `134727955cec5ab39d85c350852ca00c6b7fc4c3` and evidence `f3a319e129299a5777ec30402242d73482f00f6e`. Transclusion III's tested executable is `a61601c28d8b31745a72fa30901573c6b04b9295`, submitted for independent architectural review on `review/transclusion-iii-mounted-echo`. [Transclusion II acceptance](../transclusion-ii/acceptance.md) · [Authorised commission](commission.smp) · [Semanticate review](review.smp)

## What Flint now does

Use **Block binding → Select source Block** on an ordinary Text Block in Flint and **Insert live binding** in the receiving Document. The receiver can also be the same Document. Flint supplies the exact source and receiving clients already held by its Application. The Document Gateway checks both clients' negotiated access, while the native Workspace checks their exact routes and leases in the current Cabinet activation. Each mounted Text Echo uses a current source offer. A cold-restored route is attached to its new lease after the existing reservation and exact native Document checks. [Flint binding directory](../../chrysalis-i/mutable/providers/flint-block-bindings.mts) · [Document Gateway](../../chrysalis-i/mutable/document-gateway.mts) · [Workspace route restoration](../../chrysalis-i/mutable/route-ownership.mts)

The normal registered Text renderer mounts the source Text, Standoff and native input in the receiving occurrence. Its scoped Editor sends replacement and local mark creation through the Echo Gateway. Existing source indices supply coordinate and Standoff reads, and the native delta subscription supplies updates to Text runs and ranges. Native typing metadata stays with the source writer. Source Undo and Redo reach the Echo through the same delta stream. The Echo itself offers replacement and local marks, with broad history and removal unavailable from the scoped editor. The existing read-only source borrow and legacy composed binding modes remain available where eligible. [Scoped editor](../../chrysalis-i/extensions/edition-echo.mts) · [Renderer](../../chrysalis-i/html/text-view.ts) · [Resident Gateway](../../chrysalis-i/application/transclusion.mts)

Connection retirement releases only the dependent occurrence and its offer. The receiving binding, focus and geometry are separate from the source lease and authored content. A downgrade preserves eligible reading and causes the next editing attempt to refuse at native admission. Rehoisting acquires current authority. A withheld source retains its exact binding and is reported as unavailable. The native file still stores the receiving binding and placement by reference. [Native binding](../../chrysalis-i/extensions/block-binding.mts) · [Mounted release](../../chrysalis-i/mutable/providers/flint-block-bindings.mts)

## Three qualified witnesses

| Witness | Observed result |
| --- | --- |
| Bidirectional editing | Two mounted Flint Text Echoes of an unmounted Originator followed an actual native `beforeinput` replacement, a registered local mark action and a direct source edit. The occurrences had separate Text nodes, focus ownership and Standoff DOM Ranges anchored to their respective nodes. The source writer counters recorded no additional whole-text or mark-inventory reads during the native replacement. The fixture recorded zero resource storage calls for that input. |
| Authority and persistence | An eligible cross-Document edit advanced only the source revision and dirty state after the receiving binding was saved. Native source Undo and Redo propagated. Downgrading the actual offer refused the next mounted replacement and retained delivery of direct source changes. The receiver's saved bytes retained the precise reference. The Transclusion II save/reopen regression also exercised source-file absence and continuity. |
| Presentation lifetime | Same-Document Flint insertion mounted through the ordinary native binding command. Unhoisting one occurrence retired its Echo while a peer retained access. A fresh occurrence could edit. Reopening the saved route used a new lease epoch and preserved the binding. The old connection refused authoring, and withdrawing the current route removed live access while preserving the receiving relationship. |

The three baseline controls exposed a mounted native history bypass, absence of a native source offer and Flint's same-Document insertion refusal. At the tested executable, all three witnesses and fourteen selected regressions passed, including headless Echo authority, saved reference restoration, route and reader lifetime, restricted native selection and ordinary input work bounds. TypeScript, the stock Mutable build and Semantica validation passed on Node 22.12.0. [Baseline TAP](baseline.tap) · [Candidate TAP](candidate.tap)

The mounted qualification used actual stock Flint tabs, Document Gateway, native input and renderer in jsdom with disposable storage. The fixture supplied a native Range registry for CSS Highlights and checked mapped endpoints and focus, without measuring browser pixels or user-visible latency. The legibility review traced authoring from the browser event into the scoped Editor and the source writer's final admission. It separately traced expiry from route or occurrence retirement to subscription and view release. Work follows the native delta and affected occurrences. No new document scan, file read, saved preview or frame scheduler runs from an ordinary Echo edit. [Fixture](../../chrysalis-i/test/mounted-transclusion.test.mjs) · [Design](design.md)

The accepted Transclusion II evidence records a separate CARDex late-Claim failure. An additional full run of the route-admission observation file passed its 20 assertions and reported a post-test asynchronous exception from the existing 32-client fixture. The exact accepted baseline and the candidate reproduced that diagnostic. The focused route restoration and dependent reader regressions in the table passed. [CARDex evidence](../transclusion-ii/README.md#qualification-and-cost) · [Route fixture](../../chrysalis-i/test/route-admission-observation.test.mjs#L235)

## Roadmap and deferred work

DW-027 is proposed for closure within the commissioned mounted ordinary Text scope after independent acceptance. DW-028 retains wider resident authoring. DW-023 retains durable index retention and DW-024 retains representative freshness measurement. DW-025 and DW-026 retain their previous dispositions. Viewport I is the next planned presentation waypoint for whole-Block hoisting. Split View I follows it with independent panes over one writer, graph and history. DW-029 records the intra-Block virtualisation deferral and reconsideration trigger. Agent Access I read-side discovery remains independent of these presentation waypoints. [Deferred Work Register](../../semantica/deferred.md) · [Loom roadmap](../../specifications/chrysalis-i/roadmap.md#loom-presentation-waypoints)

## Reproduction

```sh
node --experimental-strip-types --disable-warning=ExperimentalWarning --test \
  --test-name-pattern='^(Flint Echo|same-Document Flint binding|headless same-Document Echoes|resident cross-Document Echo edits|source policy can refuse|stock native reconstitution|service Save finalises|a binding reader retires|a native Block binding persists|non-presented read lease|a final writer discard|ordinary input visits|typing and header publication|a provisional descendant|moving between adjacent mounted paragraphs|lease closure ends)' \
  metamorphosis/chrysalis-i/test/{mounted-transclusion,transclusion,saved-transclusion,route-admission-observation,semantic-realignment,semantic-realignment-completion,i4,semantic-authority,native-selection-contract,flint-navigation-work,application-authority}.test.mjs
npm --prefix metamorphosis/chrysalis-i run check
npm --prefix metamorphosis/chrysalis-i run build:mutable
PYTHONDONTWRITEBYTECODE=1 python3 metamorphosis/semantica/generate_pilot.py --check
PYTHONDONTWRITEBYTECODE=1 python3 metamorphosis/semantica/validate_pilot.py
```

## Glossary

- [Echo](../../ontology/glossary.md#term-echo) — Live dependent access under a current source offer.
- [Originator](../../ontology/glossary.md#term-originator) — The existing authored Text supplying an Echo.
- [Occurrence](../../ontology/glossary.md#term-occurrence) — One mounted presentation with its own DOM, focus and selection.
- [Lease](../../ontology/glossary.md#term-lease) — A revocable client of the current native resident.
