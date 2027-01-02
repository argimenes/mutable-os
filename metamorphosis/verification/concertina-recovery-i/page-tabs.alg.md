# Default Page Tabs · Design I

[Human Approval I](page-tabs-default.smp#Confirmed) · [Semantex](page-tabs.stx#PageTabsDefault) · [Document scope](document-scope.alg.md) · [Prior evidence](document-review.md)

**[Human Approval II and C1](page-tabs-construction.smp)** authorise T1a–T1b, T2–T5, H1 and focused Q1–Q3. [Human Approval III](acceptance.md#accepted-scope) includes the [final scroll correction](document-scope.alg.md#scroll-correction). This revision changes ordinary Edition presentation as well as Concertina. Eligible runs of existing and newly inserted Pages get tabs without converting the authored structure. The [implementation review](page-tabs-review.md) distinguishes the stacked baseline `a63be6b85a61f6d671dfb467beab01dfbe5c5e07` from the initial Page Tabs executable `6eeeb756eb37fabdb4326a5b217f1b9d81260ddd`.

## Decision and evidence

| Confirmed | Consequence |
| --- | --- |
| Group consecutive standalone Pages. Keep existing authored Tab Rows. | One selected Page per group. An intervening Text, Container or authored Tab Row ends that group. A Document with no Pages gets no Page controls. |
| Retain tabs during Concertina. | A manual tab choice transfers compression to a matching Page. It leaves the selected Entities and reading cursor alone. Previous and Next select the destination Page automatically. |
| Preserve the Document-wide reader. | [N5 and N6](document-scope-revision-i.smp#M2) and [P3](document-scope.alg.md) apply to displayed Pages. Wheel movement never selects a hidden sibling. Only one displayed matching Page is internally compressed across the entire occurrence. |

[Current Edition](https://github.com/argimenes/mutable-os/blob/a63be6b85a61f6d671dfb467beab01dfbe5c5e07/metamorphosis/chrysalis-i/extensions/edition.mts#L243-L269) reveals the root child by identity. [Ink](https://github.com/argimenes/mutable-os/blob/a63be6b85a61f6d671dfb467beab01dfbe5c5e07/metamorphosis/chrysalis-i/extensions/ink-repertoire-html.mts#L20-L106) creates a strip for an authored Tab Row and a section for a Page. The [insert command](https://github.com/argimenes/mutable-os/blob/a63be6b85a61f6d671dfb467beab01dfbe5c5e07/metamorphosis/chrysalis-i/extensions/ink-repertoire-commands.mts#L38-L56) admits Pages in several parents. [Earlier Add page](https://github.com/argimenes/mutable-os/blob/842e69a0336e371a95e02b67ced0df6b494ee11d/src/rendering/page-creation.test.tsx#L26-L50) demonstrates named tabs. [Historical Keats](../../verification/semantic-excavation-i/repertoire.xml#SEI.InlineTabsAndPages) has inline tabs inside a Page. Flattening those into a single Document strip would change the author's grouping.

In [Artists.ink](https://github.com/argimenes/mutable-os/blob/a63be6b85a61f6d671dfb467beab01dfbe5c5e07/metamorphosis/chrysalis-i/qualification/concertina/browser.mjs#L67-L117) the four direct Pages form one strip. The separate authored row still has two Tabs containing a Page each. Text before and after these groups stays in place. The [prior wheel result](document-evidence/chrome-11.log) covers stacked Pages only. The new discriminator is manual Rome selection at 1 of 4, followed by Next returning to the second hit on the first Page.

## A · Present native siblings

**T1a and T1b** supersede the visible singleton and local numbering proposal. Only two or more adjacent standalone Pages generate a strip. A singleton uses its native Page and ordinary Concertina controls. Count all owned Pages in the logical Document walk, including nested Pages, singletons, authored Tabs and nonresident Pages. Only generated controls display `Page n`. Thus two pairs separated by Text give 1, 2 and 3, 4. After the named Tabs in Artists another pair begins at 7. T2 retains the initial first Page and independent choices through remount. Existing authored tab labels and initial choices keep their own rules. A lone Page directly presented by an explicit Tab uses that Tab as its selector. Several Pages inside the same Tab still need a local group.

~~~algorithmica
on binding or structural publication of an owned content role
  read the complete ordered children through the existing parent subscription
  publish the complete order to logical navigation before projecting any subset
  partition consecutive Page siblings, never across owner, parent or role
  one Page → direct native child, no generated selector
  order by the existing native walk, including owned Note and Gloss paths
  cache owned child dependencies, re-read only affected topology
  assign one-based Page ordinals, update changed labels on structural publication only
  for each run with two or more Pages
    use exact lease epoch, occurrence, parent, role and member IDs
    prefer the surviving protected input Page
    else retain a surviving selection, first in new order if two runs merged
    on removal choose successor at prior position, else final predecessor
    otherwise choose first, including a split fragment without the old choice
    emit one presented position for the selected native Page
  emit every other child in its own position
  release departed mounts before authorising replacement at another parent
  update labels in place, retain unchanged active native wrappers
  expire absent memberships, choices and stale routes on removal or lease loss
~~~

A newly inserted Page follows its existing authoring command's explicit entry request. Otherwise preserve the surviving selection. Reordering changes the fallback number, never the Page identity. Undo and Redo use the same structural publication. Keep a user's current Page after Full view. Reopening starts with the ordinary initial choice unless an existing explicit restoration target selects another Page. No authored Tab, selection field, auto-save, migration or feature flag.

## B · Route one Page choice

~~~algorithmica
select(target Page, cause, invoking occurrence, request generation)
  resolve the current owner and path, reject an expired or foreign request
  preflight all switches against composition, drag and protected native input
  if disruption cannot be avoided
    retain current panels and reader, expose Retry for the requested destination
    cancel superseded intent on new choice, relevant edit, loss or close
  else follow the path outermost first
    reveal the owning presented root, then open each required Tab or Page
    at each boundary verify live child membership and generation
    release only the former panel, mount the exact native provider when demanded
    preserve dormant editing state through existing logical selection ownership
  manual → focus the selected tab, never enter Text, leave reader identity intact
  ordinary authoring entry → resume the existing permitted native focus route
  reader → expose the representative via the existing fragment demand
    commit only a verified live destination, report pending or unavailable otherwise
  if a mount fails, restore the surviving previous panel where possible
    report failure, leave the previous committed reader intact, never replay input
~~~

[Navigation](https://github.com/argimenes/mutable-os/blob/a63be6b85a61f6d671dfb467beab01dfbe5c5e07/metamorphosis/chrysalis-i/navigation.ts#L156-L188) must still validate the full native path, including unmounted destinations. [Edition reveal](https://github.com/argimenes/mutable-os/blob/a63be6b85a61f6d671dfb467beab01dfbe5c5e07/metamorphosis/chrysalis-i/extensions/edition.mts#L252-L260), [native navigation gates](https://github.com/argimenes/mutable-os/blob/a63be6b85a61f6d671dfb467beab01dfbe5c5e07/metamorphosis/chrysalis-i/html/views.ts#L893-L938) and [Concertina navigation](https://github.com/argimenes/mutable-os/blob/a63be6b85a61f6d671dfb467beab01dfbe5c5e07/metamorphosis/chrysalis-i/extensions/edition-concertina.mjs#L149-L205) must all pass through the same Page choice. Existing authored switches retain their own provider. A manual tab gesture in an authored row also informs Concertina which Page is displayed. No new global focus owner.

## C · Transfer one reduction

~~~algorithmica
on activation or Previous or Next
  use all eligible live placements in Document order, including hidden Pages
  choose first or wrapped destination from committed or in-flight identity
  select the exact destination path under B, without synthetic editing focus
on manual choice
  cancel stale directed motion
  matching Page → transfer reduction, use existing representative rule
  unmatched Page with Hide checked → treat explicit choice as individual reveal
    show the native Page naturally and offer Collapse Page
  unmatched Page with Hide unchecked → show naturally
  release an outgoing reduction when its panel disappears
  never advance or reconstruct the reading cursor from the visible tab
on actual scroll
  elect among displayed matching Pages only using the existing leading edge
  keep the same winner through reflow, ignore own clamped correction
on membership change
  update affected indicators and eligibility even for an unmounted Page
  preserve protected input, consume obsolete reveals, never auto-switch on an edit
on Full view or Window close
  clear reduction, cues and temporary choices, retain displayed Page and editing state
  close additionally drops the preference, ordinary Page Tabs remain available
~~~

**T4 omission.** Keep tab labels reachable when “Hide unmatched Pages” is checked. Mark unmatched tabs as omitted. Collapse of the selected unmatched Page leaves its tab selected with an Expand Page control in the panel. Never remove the only route to an omitted Page. A choice in another group can take compression without resetting this group's selected Page. For nested Pages count a hit at its nearest Page, keep containing panels exposed and avoid compressing both levels. Preserve existing [input and reveal rules](document-scope.stx#ConcertinaDocumentScope), independent edge intentions, native Note edges, Gloss borrowing and pageless reduction.

## D · Shared HTML boundary requested

The registered provider can mount one exact child. [Role reconciliation](https://github.com/argimenes/mutable-os/blob/a63be6b85a61f6d671dfb467beab01dfbe5c5e07/metamorphosis/chrysalis-i/html/views.ts#L893-L938) currently gives the same sequence to navigation and layout. [Viewport setChildren](https://github.com/argimenes/mutable-os/blob/a63be6b85a61f6d671dfb467beab01dfbe5c5e07/metamorphosis/chrysalis-i/html/block-viewport.ts#L624-L659) rebuilds all ordinal and extent entries and reveal requires a current row. CSS hiding would retain fictitious scroll extents. Rebuilding every root on each selection would charge unrelated content.

**H1 · Approved private HTML boundary.** Supply one optional Edition policy to the live owned-content path in `createViews`. Edition owns partitioning, tab controls and selection. HTML supplies the actual child mount and disposal boundary. Preserve the full ordered role for navigation. Use the displayed sequence for ordered wrappers and virtual root rows. Keep existing static and nonparticipating providers unchanged. No general filtering API, SDK, Core, writer or persisted state change.

~~~algorithmica
role sync → establish full order, displayed refs and member → displayed slot map
switch at unchanged topology → validate slot, old ref, target membership and authority
  nonvirtual → replace only that panel at its current boundary
  virtual → replacePresentedChild(oldRef, newRef) in the existing BlockViewport
    reject obsolete old slot, duplicate destination or protected interaction
    invalidate previous measurement stream, pending reveal and edge correction
    retire only the old panel, change one ordinal entry and one presented array cell
    read the existing transient owner's mode for the new ref, else ordinary
    discard old footprint, use viewport provisional estimate until fresh measurement
    reconcile current window and input demand, reveal explicitly for directed entry
  on topology mismatch → discard the switch and re-resolve from the live publication
~~~

Approved call contract for the same live role owner as `setChildren`, outside the public SDK.

~~~algorithmica
replacePresentedChild(oldRef, newRef) → applied | stale | busy
  require same live owner and occurrence, old ordinal still maps to oldRef
  role owner verifies newRef is the authorised alternate for this slot at this topology
  viewport verifies newRef belongs to the same owner and is absent from displayed slots
  stale → no mutation, refresh membership before any new request
  busy → no mutation, keep existing protected input and expose explicit retry
  applied → changed slot and new demand installed, exact native reveal still checked by B
~~~

The viewport owns a mutable copy of its displayed order. Keep the full native order separate and unchanged during a switch. Revoke old pending measures, observed prefixes and target-specific input pins before the outgoing identity can return. Require fresh wrapper and registration checks even for A → B → A. A retained native bookmark stays logical. Never transfer it to B. For root changes, align the surviving strip edge once using the viewport's measured correction with input and movement precedence. When focus was outside the strip, keep it there. For nested changes, invalidate only the affected root's natural estimate and reuse its normal reflow observation. Do not issue two corrections. Only the role owner can request replacement. A tab strip belongs to its parent occurrence and remains operable in both native and cue mounts. Keep it outside the foldable body, inside the measured row. Rebind focus to the equivalent control if a wrapper is replaced. For an omitted root, the existing cue route must include the strip. Inactive siblings contribute no spacer, pin or stale height. Map a dormant bookmark to its actual target on explicit entry only. Reuse V1's single claim and observation generations. Refuse conflicting singular demand until its normal release. Preserve [viewport ownership](../../semanticon/presentation/viewport-and-demand/contract.xml#ViewportWholeBlockPresentation) and [independent Split View](https://github.com/argimenes/mutable-os/blob/842e69a0336e371a95e02b67ced0df6b494ee11d/metamorphosis/semantica/assertions.xml#SplitViewSharedAuthorship).

## E · Timelines, work and lifetime

| Caller | Coherence point | Work and resident state |
| --- | --- | --- |
| Open or affected role change | Full order published, current panel reconciled | Linear in that role's children. Reuse existing order and lifetime. Retain member IDs and local choices for live groups, including through virtual eviction. Prune on membership loss. |
| Manual switch | Guard → replace → Measure → Layout → Paint | One old/new panel plus affected controls, changed paths and existing demanded window. One logarithmic [prefix update](https://github.com/argimenes/mutable-os/blob/a63be6b85a61f6d671dfb467beab01dfbe5c5e07/metamorphosis/chrysalis-i/html/block-viewport.ts#L118-L149) in the viewport directory. No walk of unrelated root children or measurement of hidden bodies. |
| Directed occurrence | Live identity → ancestor gates → selected provider → native fragments | Cost follows path, mounted subtree and existing reader work. A newer request wins. Failure leaves an honest status. |
| Typing or edit | Existing local writer → affected placements → geometry | No regrouping on text revision, anchor rebase or scrolling. Structural changes alone repartition roles. No extra name requests, snapshots, transport, history or persistence. |
| Close or retirement | Revoke callbacks → release mounted controls and observers | Release only local presentation. Pane closure drops choices. No persistent cache. A future authored conversion remains lossless because this operation never changes the graph. |

## Approved focused qualification

**Q1** · Amend the native Concertina case. Preserve earlier evidence. Before construction on the tested baseline, show absent standalone tabs and record the failing discriminator. Cover singleton → group → singleton, numbering across groups including named and singleton gaps, stale A → B → A deliveries, four siblings, split and merge around intervening Text, authored Tabs, nested content, pageless, deletion, reordering, Undo, peer independence and conflicting input. Check one active wrapper, full logical order, stale sample rejection, inverse lookup, remount and no hidden height. Compare root reads, unrelated mounts and writes with additional unrelated siblings. Verify no reclassification on typing.

**Q2** · Amend the same Flint Chrome journey. Open Artists without Text focus. Verify generated Page 1–4, a later singleton with no strip, its conversion to Page 7–8, existing two authored Tabs and no duplicate strip. Use keyboard and pointer. Select Michelangelo, switch manually to Rome at 1 of 4, then Next to 2 of 4 back on the first Page. Check both wraps, omitted Page reveal, preference, compression, independent edges, input, peer, remount, authored Tab, Gloss, Full view and Sketches. With Leonardo selected and the second authored Tab displayed, scroll between the first Page and that Tab’s Page. Check the real leading edge, unchanged cursor and absence of unintended tab switches. Compare graph, dirty state, transactions and actual file transport before and after presentation. In the same ephemeral fixture create, edit, remove and Undo a Page, manually save and reopen. Verify exact native ownership and absence of synthetic authored tabs.

**Q3** · Run the amended native case, the [existing navigation work case](https://github.com/argimenes/mutable-os/blob/a63be6b85a61f6d671dfb467beab01dfbe5c5e07/metamorphosis/chrysalis-i/test/flint-navigation-work.test.mjs#L14-L40), TypeScript check, Mutable build, one amended Chrome journey and pilot validation. Retain failed observations and rerun affected checks only. Authority covers these checks only.

## Algorithmica balance

A–D specify partition, switch, transfer and refusal decisions. E states lifetime and work. Prose explains the historical counterexample and why the shared boundary is needed. Semantex carries the control states, focus and keyboard interactions. T1a and T1b amend A. T2–T5 and H1 govern B–E. Human Approval II covers these decisions. The remaining implementation risk is preservation of protected input and geometry during replacement. Q1 and Q2 target that risk.

## Glossary

- [Occurrence](../../ontology/glossary.md#term-occurrence) · one mounted Edition with its own selection.
- [Role](../../ontology/glossary.md#term-role) · an ordered native relationship under one parent.
- [Viewport](../../ontology/glossary.md#term-viewport) · the visible region measured in pane-local CSS pixels.
- [Segment](../../ontology/glossary.md#term-segment) · one exact native reference placement.
