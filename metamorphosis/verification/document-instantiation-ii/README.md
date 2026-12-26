# Document Instantiation II · IMP-I-027

[Human Approval II as amended](commission.smp#Approved-Disposition) · [Folio C handback](folio.md) · [Flint observations](evidence/flint.json) · [14 focused checks](evidence/focused.txt)

| Pin | Revision |
| --- | --- |
| Accepted integration | `7fb3a735e26c987ca3e74fd6414778ca98600229` |
| [Original design](https://github.com/argimenes/mutable-os/tree/34420308a1b513623f8d29d25b6a7829ccc0bace/metamorphosis/verification/document-instantiation-and-authorial-authority-i) | `34420308a1b513623f8d29d25b6a7829ccc0bace` |
| Governing amendment | `6fa780cf326c8198b8b8b353987aaf7ccf9b4e7a` |
| Preconstruction alignment | `9f552bfbb28606328d5e6e55942585b61871c73e` |
| Failing checks on unchanged runtime | `042d522d02973ffd1d04c19bc6e05c8e246cadbf` |
| Tested executable and witnesses | `667be9011317f2e5b6419acb5a7596809132a377` |

The accepted tip and the three separate review refs matched the [commission](commission.smp) before construction and again at review. The design remains a documentary sibling. II takes its direction through the human amendment. No pending branch was merged.

## Historical submission

This is the original II report. [Acceptance and Flint correction](acceptance.md) supersede its pending dispositions and New Window instructions. Use Split view for another pane on the current product.

## Try the reviewed editor

From the reviewed checkout with existing dependencies and built Desktop, run the following. On a clean installation first run `npm run build:mutable` in the package.

```sh
cd metamorphosis/chrysalis-i
node --experimental-strip-types qualification/document-instantiation-ii/browser.mjs --play
```

Open the printed loopback URL. Click Seed.ink in Explorer twice. Type a different suffix in each tab. Try Undo, Redo and Keep editing. Save A, then B. Click Seed.ink again. A keeps its text and C shows B. New Window from A deliberately shares A. Control-C ends the disposable session and removes its Cabinet. Use test data only.

## Caller timeline and ownership

~~~algorithmica
Flint Explorer or cold named route → reserve under current grant before I/O
  checked file → read admitted saved bytes, reject unexplained head or identity replacement
  same owner at another filename → refuse
  same binding, same owner and root → fresh slot, editor, history and checkpoint
New Window(A) → require live issued editing client at acquisition and delivery
  acquire another lease at A, retain independent presentation
Select tab → keep delivered client
Edit or replay → dispatch against that client's epoch and revision
Close → count editing clients of this instance, preserve admitted Save pin
  final dirty client → cancel keeps it, confirmed discard retires dependent reads
  last pin → dispose editor, release binding after last slot

Save(A1) → capture A's bytes and checkpoint, retain A
  enter existing binding queue, recover unresolved predecessor first
  host reserves target and compares actual predecessor T0
  future precedence and publication permission decision belongs here
  current admission → conditional installation → file T1
  host offers generation-fenced derived work independently of browser completion
  receipt or verified read-back → binding head T1, acknowledge A1 alone
  later local edit A2 stays dirty
Save(B1) → compare against T1 even if B opened T0
  installed → T2 wins irrespective of B's lower revision
  unexplained predecessor → refuse, preserve checkpoint and local work
  uncertain → verify exact bytes before another replacement, never retry blindly
~~~

| Owner and breakpoint | Correspondence at the tested revision |
| --- | --- |
| [Desktop](../../chrysalis-i/mutable/resources.mts#L164-L277) and [Node Cabinet](../../chrysalis-i/host/cabinet.mjs#L126-L141) | Native file requests and cold restoration choose independent loads. Draft conversion retains its own resolver. Existing low-level shared lease requests keep their contract only where unambiguous. |
| [Resolver admission](../../chrysalis-i/application/resolver.mts#L306-L370), [delivery](../../chrysalis-i/application/resolver.mts#L475-L625) | A file group owns the conditional writer. Its slots own runtimes and pins. Actual issued lease identity selects an additional view. Owner and root remain separately checked, including transitional data. |
| [Editor history](../../chrysalis-i/mutable/providers/flint.mts#L107-L118), [close](../../chrysalis-i/mutable/providers/flint-tabs.mts#L346-L368), [group close](../../chrysalis-i/mutable/resources.mts#L371-L384) | Existing editor dispatch and final-client prompt now address one instance. Workspace history has no Document replay role. |
| [Capture](../../chrysalis-i/application/document.mts#L239-L264), [pin and checkpoint](../../chrysalis-i/application/resolver.mts#L375-L438), [conditional writer](../../chrysalis-i/application/storage.mjs#L53-L143) | One queue serialises through acknowledgement or uncertainty. A subsequent managed installation cannot overtake an outstanding receipt. An uncertain retired editor releases its callback while surviving siblings retain verification bytes. |
| [Host](../../chrysalis-i/mutable/cabinet-service.mjs#L708-L730), [folder](../../chrysalis-i/host/folder.mjs#L67-L124), [index](../../chrysalis-i/host/native-corpus.mjs#L176-L299) | Existing predecessor comparison, file admission, link or rename, sync and generation checks remain in force. SQLite coverage establishes discovery only. |
| [Route membership](../../chrysalis-i/mutable/resources.mts#L486-L550), [navigation](../../chrysalis-i/mutable/providers/flint-tabs.mts#L397-L437), [Echo](../../chrysalis-i/mutable/providers/flint-block-bindings.mts#L170-L284), [Edition](../../chrysalis-i/extensions/edition.mts#L267-L304) | Read the exact delivered route synchronously. Keep the editor's own acknowledged token. Withhold ambiguous Locate, borrowed marks and unqualified source reads. Explicit placements follow the selected source. Saved Open can acquire a fresh editor. |

## Reconciliation and limits

Read-only comparison from accepted integration to the tested pin covered the seven product files above, their callers and the four affected semantic responsibilities. [ADR-002](../../decisions/register.md#adr-002), [identity](../../ontology/identity-lifecycle.md), [Policy Before Constraint](../../constitution/principles.md#policy-before-constraint) and the approved amendment govern the delta.

- **Realised refinement.** One filename previously implied one editor. A and B can now disagree while A and its extra view agree. A sibling's managed installation advances the file predecessor alone. An outside replacement still refuses.
- **Preserved.** Existing command authority, manual Save eligibility, owner collisions, native IDs, exact conditional replacement and derived publication. Clean divergence creates no extra grant. No Core, persisted grouping, author service, new controls or file format change.
- **Materialisation.** One managed scope means one prepared Cabinet resolver at its existing storage key. A racing read that cannot prove the acknowledged head may refuse for retry. No cross-process coordination or stronger external-change detection is claimed. Temporary placement choices remember epoch or ambiguity per receiver, including across remount, without persisting the choice. Existing eligibility and issued leases govern access. A retired or ambiguous placement stays unavailable in that receiver. No general reacquisition policy.
- **Work and legibility.** One admitted image and reconstruction per independent Open. Explicit views reuse the editor. Exact generation lookup considers only slots of that file. Route membership scans live clients on demand. Placement choices use one small entry per encountered binding for the receiver lifetime. Save retains one capture per request and the existing uncertain image if needed. The mounted input checks observed zero extra storage calls and unchanged full text and mark read counts for Echo typing. No new typing, geometry, scan or snapshot path. Reviewed signatures, ownership comments, glossary links and cleanup through the last pin. No new signature exceeds six parameters.
- **Future only.** [DW-071](../../semantica/deferred.md#dw-071-authorial-permission) keeps authoring and publication independently decidable at effect admission. Exact predecessor and invoking editor remain available without recording authors. Q01 remains pending and P01 held. DW-050, DW-065 and MI-007 retain their previous scopes. The Folio and Scry proposals remain documentary. No blocking architectural contradiction identified within this comparison. Independent review and Human Approval III remain open.

## Reproduction and evidence boundary

Node 22.12.0 on macOS arm64. Run inside `metamorphosis/chrysalis-i`. At the failing pin the first command found equal epochs and `XSource text` in the untouched sibling. With the tested tree all checks below passed. The Desktop was built once from the same product files before pinning, SHA-256 of `dist/mutable/app.js` was `46969c3cc789e269857b5d5a4a248da9388ee6616fc3271e4df15979461c4543`. The pinned Chrome run used that bundle.

```sh
node --experimental-transform-types --test --test-name-pattern='independent Flint Opens|selected Flint Echo' test/mounted-transclusion.test.mjs
npm run check
npm run build:mutable
node --experimental-transform-types --test --test-name-pattern='independent Flint Opens|selected Flint Echo|explicit sibling|service Save finalises|independent native Opens|sibling Save|a later explicit Save|exact offer conflicts|acknowledged capture becomes|joining an Explorer acquisition|a binding reader retires|Flint Echo input|same-Document Flint binding' test/{i2,emergence-media,mounted-transclusion,route-admission-observation,caching-construction}.test.mjs qualification/native-document-loading-i/residency.test.mjs
node --experimental-strip-types qualification/document-instantiation-ii/browser.mjs
```

Chrome 159.0.8154.113 verified the initial and final SQLite heads, both successive replacement predecessors and receipts, exact owner and Block IDs on disk, local replay, dirty indicators, cancelled close and three tab images. The additional view used the mounted stock tab acquisition with the New Window request in jsdom. Delayed acknowledgement, lower-revision last installation, lost receipt, retry and outside replacement used controlled memory storage. The Node Cabinet check used real files including Adoption and owner collision. No separate OS-window, crash, Save As, cross-authority, full history, scale, browser matrix or PDF qualification. Historical residency measurements for shared Opens stay at their original revisions. Newer evidence covers independent intent only within these discriminators.

## Glossary

A [slot](../../ontology/glossary.md#term-slot) holds one editor. Its [epoch](../../ontology/glossary.md#term-epoch) identifies this lifetime. A [checkpoint](../../ontology/glossary.md#term-checkpoint) identifies confirmed local content. A [token](../../ontology/glossary.md#term-token) describes a storage generation.
