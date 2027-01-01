# Concertina · Document scope and independent navigation

[Human Approval I amendment](document-scope.smp#Behaviour) · [Authorial play](document-scope.smp#AuthorialPlay) · [Semantex change](document-scope.stx#ConcertinaDocumentScope) · [Prior evidence](evidence.md)

## Why did a click matter?

**No caret is required to read any part of a Document.** Construction I used the most recently focused editable Text to answer a narrower question, “Which Page should I compress?” That choice made prior focus a precondition for a reading operation. A click supplied the missing ancestor path. Even a remembered focus after blur could supply it. The operation never needed an insertion gap.

A caret answers “Where would typing go?” A selected Entity answers “Which references should I read?” The second question already gives Edition a route from each Segment to its Text and enclosing Page. Only input protection needs to consult the editor’s position during presentation.

| Step at [the tested revision](https://github.com/argimenes/mutable-os/blob/c75d54ce243fe42f66ef77c8dfd58378ac77ce22/metamorphosis/chrysalis-i/extensions/edition-concertina.mjs) | What happens |
| --- | --- |
| Open Entity List | [Edition walks logical owned Blocks](https://github.com/argimenes/mutable-os/blob/c75d54ce243fe42f66ef77c8dfd58378ac77ce22/metamorphosis/chrysalis-i/extensions/edition.mts#L208-L223) in authored order. [Shared membership](https://github.com/argimenes/mutable-os/blob/c75d54ce243fe42f66ef77c8dfd58378ac77ce22/metamorphosis/chrysalis-i/extensions/edition-mentions.mjs#L102-L144) observes logical Text when virtualised and reads native headers. Names enrich the rows. No selection test. |
| Decide which Page to show | [Design Revision I](design-revision-i.smp#M2) bounded compression to the invoking Page. [Algorithmica A–B](recovery.alg.md) chose focused Text as its locator. [Edition supplies the selected surface](https://github.com/argimenes/mutable-os/blob/c75d54ce243fe42f66ef77c8dfd58378ac77ce22/metamorphosis/chrysalis-i/extensions/edition.mts#L350-L354) from [Text focus](https://github.com/argimenes/mutable-os/blob/c75d54ce243fe42f66ef77c8dfd58378ac77ce22/metamorphosis/chrysalis-i/extensions/edition.mts#L463-L470). [invokingPage](https://github.com/argimenes/mutable-os/blob/c75d54ce243fe42f66ef77c8dfd58378ac77ce22/metamorphosis/chrysalis-i/extensions/edition-concertina.mjs#L37-L56) climbs principal content through simple Containers and requires a unique mounted Page. It never reads the caret offset. |
| Toggle with no such Page | [The key is checked](https://github.com/argimenes/mutable-os/blob/c75d54ce243fe42f66ef77c8dfd58378ac77ce22/metamorphosis/chrysalis-i/extensions/edition-concertina.mjs#L132-L161), but no Page presentation starts. [The absent presentation reports zero locations](https://github.com/argimenes/mutable-os/blob/c75d54ce243fe42f66ef77c8dfd58378ac77ce22/metamorphosis/chrysalis-i/extensions/edition-concertina.mjs#L81-L97). [Entity List hides both arrows](https://github.com/argimenes/mutable-os/blob/c75d54ce243fe42f66ef77c8dfd58378ac77ce22/metamorphosis/chrysalis-i/mutable/entity-list.mjs#L75-L96). That explains the reported message even with valid rows. |
| Why Q2 passed | [The driver split the view and clicked the first passage before launch](https://github.com/argimenes/mutable-os/blob/c75d54ce243fe42f66ef77c8dfd58378ac77ce22/metamorphosis/chrysalis-i/qualification/concertina/browser.mjs#L218-L252). In [Artists.ink](https://github.com/argimenes/mutable-os/blob/c75d54ce243fe42f66ef77c8dfd58378ac77ce22/metamorphosis/chrysalis-i/qualification/concertina/browser.mjs#L43-L61) “Workshop records” belongs directly to the Document. “Michelangelo at work.” belongs to Page A. Only the latter establishes that Page. The original focus target is unknown. The successful retry confirms the working path. |

[Document ownership](../../ontology/domain-foundations.md) supplies identity. A [native Segment](https://github.com/argimenes/mutable-os/blob/c75d54ce243fe42f66ef77c8dfd58378ac77ce22/metamorphosis/chrysalis-i/sdk/standoff.ts#L227-L232) gives the Text and current anchor. [Parent and targets](https://github.com/argimenes/mutable-os/blob/c75d54ce243fe42f66ef77c8dfd58378ac77ce22/metamorphosis/chrysalis-i/sdk/runtime.ts#L15-L22) give structural context. A virtualised Page may have no DOM until demanded. None of these facts entitles a reader to move an editing selection. [Existing mention navigation](https://github.com/argimenes/mutable-os/blob/c75d54ce243fe42f66ef77c8dfd58378ac77ce22/metamorphosis/chrysalis-i/extensions/edition-context.mts#L213-L225) calls `restore` and therefore cannot serve unchanged.

**Semantic delta.** Reference discovery already conforms. Page admission, ordinal, movement, departure and Q2 change. The counterexample is a fresh Open with no focused Text and a match on an unmounted second Page. Guessing the first visible Page also fails. [D5–D7](construction.smp#M1) retain Property counting, native input protection and one transient extent. Replace the Page denominator with Document locations. The prior evidence remains valid for its tested path only. Approval III stays open.

## Proposed Algorithmica amendment

Replace the focus and scope rules of [A–B, D–E](recovery.alg.md). Retain C, R1 and the existing editing rules. Edition owns all operations below. The Window keeps opaque handles and detached status. No new Core, SDK, HTML viewport, persisted state or writer capability.

~~~algorithmica
A · open(Window, publication)
  bind the invoking Edition occurrence, Document owner and epoch for the borrow
  observe current MentionSource groups as before, independent of Text focus
  open alone → no scroll, fold, selection or additional Document enumeration

B · toggle(live row)
  validate borrower and exact row identity, change only that key
  for each added native (Property, Segment) under this key
    verify nominated header, current key, owner and live Segment as in B
    trace Text → owned content ancestors → root child using lease.parent
    keep eligible placement by identity even without mounted host or box
    group supported paths by Page, retain the owning root child and Tab when present
    retain ordinary direct Text and simple Container paths for natural reveal
    report genuinely unsupported placements separately, never equate unmounted with unsupported
  remove only departed contributions, never coalesce equal gaps
  order = logical Text ordinal, scalar start, end, Property ID, Segment ID
  point → start = end = native gap
  no checked rows → Full view
  no eligible locations → restore ordinary flow, keep checks and explain
  keep surviving current identity, else successor at former position, else predecessor
  first activation → first Document location in authored order
  present current location immediately, refresh the union on its Page

D · Previous / Next
  move one identity in the selected Document sequence, stop at endpoints
  one target per action, including coincident hits and reverse Page transitions
  never call the editor's focus, restore, select, enter or keepReadingPosition

present(target)
  invalidate earlier pending movement, recheck borrower, identity and native placement
  leaving a Page → release its bands, folds and R1 before acquiring another
    preserve checks, reader identity and the original ordinary Workspace offset
    never restore invocation scroll during transfer
  demand target root child via existing viewport.reveal(ref) if virtualised
  require exact live wrapper in this occurrence, activate necessary Tab without focus
  establish coarse scroll in this pane while the requested row is mounted
  bind visible Page from target ancestry, apply B–C to that Page's selected subset
    start with target as representative even when entering backwards
    ordinary Text outside Pages → native preview and reveal in natural flow
  after layout → revalidate target, wrapper, transfer and actual scroll intent
    use shared native fragments for fine adjustment only within this pane
    no exact point box → whole Text and gap report
    refused or lost host → keep choices, show unavailable target and allow another step
    never steal input, loop on mount failure or silently redirect to another hit

E · installed changes and lifetime
  changed membership → reconcile affected keys, current identity and their paths
  moved Segment → update old and new buckets even if the header is unchanged
  anchor-only edit → refresh damaged Text's selected slice and representative
  installed structural order change → refresh selected paths even with unchanged keys
  author moves, scrolls away or starts input → cancel pending scroll and honour destination
    leaving projected Page releases local effects, keeps logical position and choices
    next explicit movement resumes from that position without a preparatory click
  legitimate edit → preserve first-click input, native selection, IME, history and dirty state
    never auto-scroll to another Page on an editing delta
  Full view → revoke movement, withdraw local effects, clear choices, preserve live input
  close, publication loss, epoch change → also discard the borrower and all retained state
~~~

### Implementation choices for review

- **One Page at a time.** The union and arrows cover the Document. Only the current Page compresses. This preserves the singular R1 claim. On Page change release the old claim even when both Pages share a Tab row. Keep independent peers ordinary. Direct Text outside Pages gets natural reveal. Folding runs of pageless root siblings and specialist role adapters remain separate work.
- **Offscreen transition.** [BlockViewport.reveal](https://github.com/argimenes/mutable-os/blob/c75d54ce243fe42f66ef77c8dfd58378ac77ce22/metamorphosis/chrysalis-i/html/block-viewport.ts#L528-L540) mounts synchronously and drops its request at Paint. It does not scroll. On an explicit jump, use one bounded read of the destination wrapper and scrollport and a pane-local write before that request expires. Avoid classification as Page departure during that handoff. Confirm actual intersection before accepting the new Page as settled. Reuse [band movement](https://github.com/argimenes/mutable-os/blob/c75d54ce243fe42f66ef77c8dfd58378ac77ce22/metamorphosis/chrysalis-i/extensions/concertina-bands.mjs) for fine alignment. No new pins or synthetic clicks. If reveal cannot cover the handoff, bring the failing case back for review before changing shared HTML.
- **Tabs and input.** A destination in another Tab needs the [existing local show(child, false) path](https://github.com/argimenes/mutable-os/blob/c75d54ce243fe42f66ef77c8dfd58378ac77ce22/metamorphosis/chrysalis-i/extensions/ink-repertoire-html.mts#L20-L75) exposed privately to Edition for that mount. Do not call the focus-taking user action. Refuse a switch that would dispose live protected input or its selection. Keep the current presentation, report the conflict and leave movement retryable. The reader never clears, fabricates or reinstates a selection.
- **Order and economy.** Propose attaching an ordinal to each existing [logical Text subscription](https://github.com/argimenes/mutable-os/blob/c75d54ce243fe42f66ef77c8dfd58378ac77ce22/metamorphosis/chrysalis-i/extensions/edition-mentions.mjs#L102-L144) during its initial and structural traversal, with an Edition-private lookup and structural notification after installation. One integer per subscribed Text during shared demand. Reuse this even if resonance opened first. Never depend on Map insertion or mount order. Nonvirtual Edition can derive ranks for selected Texts from ordered roles on demand. Do not call [rows](https://github.com/argimenes/mutable-os/blob/c75d54ce243fe42f66ef77c8dfd58378ac77ce22/metamorphosis/chrysalis-i/extensions/edition-context.mts#L154-L175) per step. That path walks all Text and reads excerpts.
- **Lifetime and cost.** Reuse the selected contributions in Edition and give the Page only its subset. Store identities, ordering keys and shared ancestry for selected placements only. Sort the initial selected set once, update affected slices thereafter. Inserting or dropping members can shift the ordered array. A topology change may rerank selected paths. Ordinary typing never rebuilds order for the Document. Movement touches the old and new Page, plus the target path and existing viewport demand. No new label calls, scans on typing, persistence or transferred Text. Keep the ordinary offset at borrow scope during transfers. A later producer could supply different identities without changing viewport ownership.

## Focused qualification proposal

**Pending explicit authorisation.** Amend the existing [native case and Chrome journey](qualification.md). Capture the failing pre-correction behaviour first. Keep previous editing, R1 and independent pane checks where applicable.

| Case | Discriminator and evidence |
| --- | --- |
| Q1 · Native | Without a selected surface, toggle an outside-only key and then A, B and their union. Check exact global order in both directions, discontinuous and coincident identities, points, removal, same-membership move, reordering, cancelled transfer and foreign handle refusal. Include a direct Text target and a Tab handoff with protected input. Count logical walks, label requests, row changes, target mounts, concurrent R1 claims and editor focus/restore calls. |
| Q2 · Flint | Start single-pane with no document click. Open Entity List from the toolbar. Michelangelo immediately gives **1 of 4**. Add Andrea for **1 of 5**. Confirm the last location is “Michelangelo in Rome.” on Page B and Previous returns to “he” on A. Start a transfer to Andrea with Page A actually retired while reading deep in B. Check the old wrapper disconnected and the new one is visible without an editor focus event. Repeat selection with a known caret in “Workshop records” and compare the native bookmark before and after. Check Full view, no delayed jump and the same edit, Undo and peer observations after splitting. |
| Q3 · Checks | Run the amended native test and Chrome journey once each, TypeScript, Mutable build and Semantica pilot. Retain failed observations, corrections, tested revision and exact limits. No general benchmark or extra browser matrix. |

No new Implementation Register disposition. [DW-054](../../semantica/deferred.md#dw-054-pivot-historical-authoring) remains separate. The review specimen and its evidence stay at Construction I.

## Glossary

A [Document](../../ontology/glossary.md#concept-document) owns the logical content. An [occurrence](../../ontology/glossary.md#term-occurrence) is one mounted presentation. A [Segment](../../ontology/glossary.md#term-segment) identifies an annotation extent. A [gap](../../ontology/glossary.md#term-text-gap) counts Unicode scalars from the start of the current Text. A [viewport](../../ontology/glossary.md#term-viewport) is the pane’s visible region.
