# Desktop Background · Design Revision I · Algorithmica

[Human Approval II](construction.smp#M1) · A–F approved for image and direct-video construction. E remains investigation only. R3 reselection is an interim fallback. R4 uses the named existing assets for private play. · [D1–D7 and R1–R7](README.md) · [Authorities](design-revision-i.smp) · [Presentation](presentation.stx#DesktopBackgroundI) · [Actual callers and provider boundaries](boundaries.md). Pseudocode specifies proposed operations, without implying existing SDK contracts.

## A · Bind the presentation to its Desktop

~~~text
startBundledDesktop → install one local provider for this surface and toolbar
  borrow shell lifetime, approved source adapters and a private Profile binding
  mount only after controls exist, keep the ordinary theme as the underlying surface
  receive acknowledged selected Profile and its interval → B.restore
  context action on empty desk or menubar Background → open the same draft
  current Window, Cabinet switch, Window move, resize, depth, typing → no source mutation
  palette change → repaint fallback only, retain current handle and draft
  refused shutdown → preserve owner
  successful shutdown or terminal page exit → F.dispose
~~~

| Owner and lifetime | Resident data and exclusions |
|---|---|
| Local Profile, across launches | Optional `background` = version 1, family, source and permitted sizing. Source is exactly one packaged key, complete direct HTTP(S) locator, validated YouTube ID, or local reselection hint containing only kind and display name. YouTube uses provider geometry. No file bytes, absolute path, raw handle, blob URL, player, current time, play state, loop state, mute state or audible resume instruction. |
| One mounted Desktop | Current Profile ID and participation interval, mount lifetime, monotonic choice epoch, last acknowledged descriptor, one incumbent and at most one non-playing preparation. Draft text is unsent. A current File and its owned URL are released on replacement, removal or owner loss. |
| One incumbent handle | Unique identity, desired motion, actual transport state, actual sound observation, loop intent, suspension reasons, attempt count and release operations. Attempt advances per command or invalidation. Capture no Window or Document identity. |
| One candidate | Owner, interval, epoch, validated descriptor, cancellation and preparation resources. Keep candidate identity distinct from the incumbent. A new draft cannot invalidate incumbent controls. |

<a id="profile"></a>
## B · Restore and publish one Profile field

[Profile evidence and minimum shared change](boundaries.md). The local identity owner remains the only settings writer.

~~~text
restore(acknowledged selection)
  if selection or interval changed → retire previous presentation and pending work
  if no Profile → use a fresh temporary Desktop choice, label its lifetime
  if descriptor absent → current theme
  if malformed, unknown version or missing package → theme with reason, preserve record
  if local hint → theme and Reselect with suggested name, no path lookup
  if remote → disclose host and deferred or loading status, respect E before contact
  when visible → prepare once for this mount and selection via C without writing
  skip if user has already requested a later choice
  on offline, revoked or unsupported source → retain descriptor, theme and Retry or Remove
  unrelated Profile change with identical interval and descriptor → no reload

publish(change, captured owner, selected ID, interval, epoch)
  reject stale before dispatch, require exact current candidate for Apply
  No Profile → commit in memory only
  settings busy → retain incumbent, report busy, never treat skipped update as success
  enter Applying or Removing, disable conflicting submission through receipt
  use updateSettings and the existing identity-update route
    require current expected selected ID and participation in the host queue
    validate field version, source variant and permitted fit independently
    clone current image, patch background only, null deletes the field
    unchanged descriptor → reuse acknowledgement without a write
    otherwise → commitProfileSettings via existing conditional token and receipt
  acknowledged → update Profile projection, notify only affected Desktop
    if owner, interval and epoch still live → C.commit or F.remove
    otherwise → release candidate, never mount a stale result
  definite refusal → C.fail, preserve incumbent and explain write failure
  lost receipt → report unconfirmed, reconcile once as below
~~~

**R1 field contract.** Propose `identity-update {profileId, expectedParticipation, background}` exclusively for this patch, with no simultaneous name or theme update. Reject mixed or stale requests. Return the normal acknowledged identity projection plus the selected Background value and supported status. The controller privately shares only the current selection, change notification and bounded operations with the Desktop. No settings token or participation authority reaches a media element or provider. On selection uncertainty, stop dispatching Profile writes until authoritative selection is known. A fresh mount reads once through the existing controls, without starting a second identity session.

**R1 receipt boundary.** Propose extending [transport uncertainty reporting](https://github.com/argimenes/mutable-os/blob/29005f5f725b9739d296420da0553e84db36c738/metamorphosis/chrysalis-i/mutable/transport.mjs#L65-L95) to this field-specific operation. The [host](https://github.com/argimenes/mutable-os/blob/29005f5f725b9739d296420da0553e84db36c738/metamorphosis/chrysalis-i/host/local-identity.mjs#L85-L104) already handles an uncertain conditional replace by comparing the attempted bytes with the stored image and obtaining a durable acknowledgement again. For a response lost after that operation, one queued `identity-read` may establish the matching acknowledged field and interval. A mismatch, unresolved storage error or lost session cannot confirm it. Keep the incumbent, disclose uncertainty and reconcile on a fresh authoritative read before retry. Do not replay blindly, rotate participation or overwrite an intervening Profile. A settings request already admitted may complete after disposal. No callback may remount that owner.

**R2–R3.** Applying a remembered web source stores its locator including any necessary query in local settings. Show this before Apply, avoid copying sensitive details to notices or traces. Automatic restore contacts that origin on the next visible mount or acknowledged Profile switch. No additional access prompt. For a local item the hint only prepopulates a reselection request. Let the author select a different file even with the same name. Validate it afresh. A replacement File may differ despite an unchanged descriptor. Reuse the receipt in that case, never the old File. No migration from historical Dock or Workspace settings.

## C · Prepare one replacement while preserving the incumbent

~~~text
open or edit → draft only, no fetch, pause, sound change or write
picker cancelled → return to prior draft
Apply → advance candidate epoch, release any older pending preparation
  preset → resolve installed key and existing local asset or historical provider ID
  web → validate absolute HTTP(S) using established web forms, no source domain list
  picked image or video → take exact selected File, create one owned blob URL
  YouTube → accept an eleven-character video ID or parse a recognised link to that ID
    use the established watch, youtu.be, embed and Shorts forms, no raw markup
    check E before any provider request
  invalid, unavailable or unadmitted → fail with reason, leave incumbent untouched
  image → wait for decode
  direct video → inline, muted, no autoplay during preparation, wait for usable frame
  YouTube → require admitted visible nonplaying preparation and readiness under E
  no safe staging possible → refuse transition before disturbing incumbent
  stale completion → release its own resources only
  ready and current → restore uses commit directly, explicit Apply calls B.publish
Cancel before dispatch → advance epoch, release draft and candidate, retain incumbent
commit → install prepared handle, stop and release previous handle in the same handoff
  never play both, clear pending, announce selection and run D
  fit-only change on same live source → publish sizing and update CSS in place
fail → release candidate only, retain current effective intent and controls
  if incumbent was interrupted by platform during preparation → D.reconcile
  preserve editable failed choice and offer Retry, Choose or Cancel
~~~

The commitment boundary starts with settings dispatch. After dispatch show progress instead of offering a false Cancel. A confirmed Remove is a separate action. Ordinary playback controls continue to address the incumbent while a draft loads. If preparation fails while that video is playing, issue no pause or play command. A later explicit Pause overrides any earlier resume intent. If a new presentation itself fails **after** commitment, F handles current loss. A settings receipt cannot prove a future decoder or provider result.

## D · Control the current source from the system toolbar

~~~text
on moving source commit
  desired = play unless reduced motion, loop = on where supported
  require muted startup, observe actual state, reconcile
on toolbar command
  capture incumbent identity and increment attempt
  Play → desired = play, explicit user action can override reduced motion for this source
  Pause → desired = pause, cancel pending resume, request pause
  Enable sound → explicit gesture for this handle only, no deferred unmute
  Mute → request silence immediately
  Loop → change current loop request only where supported
  dispatch to native element or E, label pending until observed
on callback
  require current owner and same handle, match attempt for command results
  sample current state for unsolicited transport events, ignore retired events
  never let late success override Pause, suspension, replacement or disposal
reconcile
  already playing and eligible → leave intact, including explicitly enabled sound
  paused by user, failed, blocked or suspended → no automatic start
  desired play and eligible after interruption → confirm mute before play
  muted play refused → retain paused state, offer explicit Play, no retry loop
  reduced motion becomes active → pause, require explicit Play
  loop off and end reached → stopped, offer Play
~~~

**Native adapter.** Use element play/pause, muted and loop properties and media events. Retain position on safe suspension while the same element survives. Reflect pending start, waiting, playing, paused, ended, refused or failed. A mute flag cannot prove audible audio. A change of focus, overlap or selection of another Window supplies no suspension reason. Explicit direct-video playback is independent of YouTube eligibility.

## E · Keep arrangement, visibility and provider admission distinct

[Official clauses and unresolved R6–R7](boundaries.md#youtube). Both candidate geometries are unadmitted. Preserve a YouTube draft or stored preference with a precise reason. Opening a viewing dialog or substituting direct media would not satisfy D5.

~~~text
Window operation → existing Window manager owns position, bounds, order and focus
  never reinterpret it as a player command, never veto or undo it for playback
presentation proposal → assess provider configuration independently
  overlapping Desktop → unresolved even when user initiates a later overlap
  disjoint region → separate review of fit, unobstructed interaction and authorship
  either → require approved controller isolation, client identity and safe staging
  unknown or refused → no player mount or preference replacement
for a future admitted configuration only
  require intact provider frame, branding, links, controls, ads and input
  require permitted placement, sufficient dimensions and actual visible page
  use layout guarantees separately from viewport intersection
  loss of safe placement → relinquish provider presentation, preserve selection
  hidden page → stop playback, release frame if silence cannot be confirmed
  automatic start → require visible fraction > 1/2 and provider start timing
    require no other simultaneous YouTube autoplay on page or screen
    if timing, exclusivity or visibility unknown → no autoplay, show reason
    if eligible and motion allowed → confirm mute first, then request play
  never hide a preloading player, crop, mask, extract or proxy media
~~~

The autoplay fraction is visible player area divided by its full area at initiation. It does not determine overlay permission. Intersection alone cannot certify absence of covering surfaces. Full coverage, insufficient space or uncertainty must not produce hidden playback. The provider must yield the surface without reflowing a Document or rewriting bounds. If a safe transition cannot be guaranteed in advance the configuration cannot be admitted. No cross-Application autoplay coordinator is assumed.

| Toolbar intent | Documented interface if admitted | Truthful state |
|---|---|---|
| Play or Pause | `playVideo()` or `pauseVideo()`. Use `onStateChange` and `getPlayerState()`. | Buffering and ready are distinct from playing. `onAutoplayBlocked` offers explicit Play. `onError` reports failure. |
| Mute or Enable sound | `mute()` or explicit `unMute()` and `isMuted()`. | Show the last confirmed result or unconfirmed. Refresh on relevant events and control interaction. |
| Loop | Single-video setup requires the same video in `playlist` with `loop=1`. `setLoop` applies to playlists. | Enable switching only for a supported configuration. No inferred acknowledgement from a void command. Label requested or unconfirmed where no readback exists. |
| Remove | Retire callbacks and call `destroy()`. | Release the player. Preserve native input. |

[Documented API](https://developers.google.com/youtube/iframe_api_reference) · [Player parameters](https://developers.google.com/youtube/player_parameters). Toolbar controls supplement the provider controls and never suppress ads or manufacture repeated playback.

## F · Suspend, remove and release

~~~text
hidden page, suspended page or known Desktop concealment
  add suspension reason, invalidate play attempt, silence and pause moving media
  retain eligible intention separately from the actual pause, apply E for YouTube
visible → remove corresponding reason, reconcile once if all reasons cleared
same live page returns → reuse owner, never double-install
new mount → fresh owner and B.restore, no audible resume
current access lost → invalidate attempt, stop, release unusable handle
  theme plus reason, Retry or Reselect and Remove, no silent write
Remove → invalidate pending preparation and submit field deletion via B
  on success → stop and release current, clear draft, show current theme
  on refusal → preserve incumbent, expose failed removal and immediate Pause
dispose → invalidate owner and generations first, unsubscribe and cancel preparation
  pause and detach media, revoke owned URLs, destroy player, drop File and controls
  dispose never clears the saved preference
~~~

## Construction I · correspondence

[Witness and limits](construction-review.md) · [Remaining boundaries](open-boundaries.md). The installed descriptor uses `version`, `kind`, `source`, `value` and `fit`. Fit maps to CSS contain. The source variant selects a preset key, HTTP(S) locator or temporary file hint. The current executable offers YouTube as unavailable and admits no YouTube descriptor, player or request. The proposed ID branch and provider operations above remain conditional. Durable local references or copies require separate approval. The private Profile binding captures the selected ID and interval. The browser receives the projection from the same acknowledged settings call. No other runtime consumer receives the patch closure.

## Cost and balance review

The affected unit is one selected source on one Desktop. A transition holds at most one active scene and one non-playing preparation. Fetch and decode follow that source. No hover fetch, polling, frame copies, Window sweeps, directory scans, Document snapshots, editing subscriptions, indexing or automatic Document Save. Ordinary arrangement does not trigger a settings write. One explicit preference change reuses the existing serialisation of the small settings catalogue and one conditional replacement in the normal path. Receipt recovery is exceptional. No per-frame or transport-state persistence.

A–F specify state transitions, order, owner, units, refusal and recovery. [Semantex](presentation.stx#DesktopBackgroundI) locates the controls and independent surfaces. Prose records evidence, trade-offs and the unsettled provider interpretation. D7's “where safe” becomes C and D's distinction between uninterrupted motion, explicit Pause and muted recovery. Replacing overlapping scenery with a side region would change meaning. Separate durable access and provider guarantees remain open. Request independent review of these boundaries and the balance of Algorithmica and prose.

## Presentation Refinement I · amendment to A, B, C and F

[Authority](presentation-refinement-i.smp#M3) supersedes the dropdown and temporary-only limits above.
D and E, the toolbar, motion, automatic remote restore and provider boundary stand.

```text
A.open(point | button) → snapshot incumbent or remembered choice, family, sizing
  gallery(kind) → fixed /background-thumbnails/{kind}-{key}.jpg per catalogue pair
  tile → draft preset key             web(text) → validate locally
  picker(cancel) → retain draft       picker(File) → draft File, Keep off
  size → draft fit                    YouTube → unavailable, no contact
C.Apply(temporary | preset | web) → original C, filename is only a reselection hint
C.Apply(File, Keep) → require selected interval, capture File + epoch + request UUID
  native load silent → stream exact File to session → validate size and passive type
  host allocates UUID, exclusive create, flush bytes and directory before receipt
  if stale or cancelled → discard this request only
  B.patch(profile, participation, descriptor) → conditional settings replacement
    uncertain → read actual image, re-ack identical bytes under observed token
    inconclusive → retain possible references, report unconfirmed, reopen to reconcile
  acknowledged → issue selected read, install owned source muted, release predecessor
B.restore → exact selected id, scoped read, ordinary C without settings write
  missing or damaged → theme, retain label, Retry / Choose file / Remove
F.replace or Remove → acknowledge before revoking prior grant and retiring unused bytes
```

**Residency and interruption.** The local settings owner alone admits `source=managed` with
version, kind, fit, display value, opaque id, byte size and passive MIME. The id must
match this interval's completed stage or unchanged current payload. No path is accepted.
One exclusive `profile-backgrounds-v1/<uuid>.media` under MUTABLE_SETTINGS_DIR
(default ~/.config/mutable), outside Cabinets, serves first as staging and then in place.
Reserve that directory through the transition using the existing process reservation.
An interrupted stage leaves an unreferenced object. At opening, under that reservation,
read profiles.json afresh and spare every referenced id. Skip uncertain cleanup. Ordinary
replacement examines only the predecessor. Open readers pin the inode until released.
Revoke admission on selection change or close. Only same-origin image/video GET at the
current random session route can read full bytes or one inclusive byte range from zero.
Neither that route nor the request id is durable. No original path, sync or linkage.

**Actual correspondence.** [Gallery](../../chrysalis-i/mutable/background-gallery.mjs)
→ [A and C](../../chrysalis-i/mutable/background-controls.mjs)
→ [epoch and incumbent](../../chrysalis-i/mutable/desktop-background.mjs)
→ [B binding](../../chrysalis-i/mutable/profile-controls.mjs)
→ [raw File transport](../../chrysalis-i/mutable/transport.mjs)
→ [session](../../chrysalis-i/mutable/server.mjs)
→ [serial settings](../../chrysalis-i/host/local-identity.mjs)
→ [stage, claim, select, deliver, reconcile](../../chrysalis-i/host/profile-media.mjs).

```text
stage       authenticated POST /profile-background, Content-Length + one File body
            admit exact interval, stream sequentially, inspect first 32 bytes
            require matching kind, written count and stat, fsync file and directory
held        complete and undispatched → discard on explicit withdrawal or session loss
            after 60 idle seconds → unclaimed request expires, late claim refused
claim       exact host choice → cancel expiry before conditional installation
receipt     uncertain transport → identity-read, compare interval and entire choice
            storage uncertainty → installed bytes check before identical re-ack
selected    retire picker decoder → prepare issued /profile-background/<grant> muted
            if unavailable → preserve descriptor, reveal theme and recovery actions
read        no-store GET, selected route + same origin and destination
            full 200 | one bounded, open or suffix 206 | unsatisfiable 416
            at most 64 KiB per output chunk, backpressure, pin until last reader
retire      displaced id only after confirmed replacement and fresh reference check
restart     read durable references under reservation before deleting owned orphans
```

**Work.** Six static JPEGs prepared once locally. Draft events touch at most six
tiles. One Keep streams O(selected bytes) in bounded chunks with space checks and
one settings patch. Temporary overlap is incumbent plus candidate. Restart checks
only private entries and the existing bounded Profile catalogue. No Window or editor
subscriptions, frame sampling, Cabinet scan or remote preview.

## Glossary

- [Profile](../../ontology/glossary.md#concept-user-profile) is the enduring settings owner. [Desktop](../../ontology/glossary.md#term-desktop) owns a mounted presentation.
- [Window](../../ontology/glossary.md#term-window-view) is an independent pane. Epoch identifies a source request. Attempt identifies a command on a specific live handle.
