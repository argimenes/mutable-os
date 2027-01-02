# Desktop Background · candidate Algorithmica

[Decisions D1–D7](README.md) · [Evidence and boundaries](investigation.md) · [Interaction](presentation.stx#DesktopBackgroundI). TO-BE · Pseudocode. All paths are proposals for requirements review. No proposed operation below is an existing SDK promise.

## A · Give the mounted Desktop a private presentation owner

The bundled composition can install a small provider alongside [existing installations](https://github.com/argimenes/mutable-os/blob/29005f5f725b9739d296420da0553e84db36c738/metamorphosis/chrysalis-i/mutable/app.mjs#L67-L81). Pass only its Desktop surface, control slot, status output, approved source adapters and [lifetime](https://github.com/argimenes/mutable-os/blob/29005f5f725b9739d296420da0553e84db36c738/metamorphosis/chrysalis-i/mutable/shell.mts#L14-L27). Keep source decisions independent of DOM, transport and native picker details. No autonomous Application instance, new registry, Document Block, Workspace route or cross-Application service. A visible control conveys intent within this owner.

~~~text
mount(surface, lifetime, available adapters)
  on absent optional provider → retain ordinary theme and all launchers
  on success → one owner per mounted Desktop, epoch 0, no chosen source
  paint order in desk-local coordinates → current palette, decoration, launcher, Windows
  attach one control model to menubar and empty-desk context
  bind genuine disposal to lifetime and terminal page exit
  Cabinet, Profile or Window changes → keep owner and selection
  theme changes → update underlying fallback without restarting media
  refused shutdown → preserve owner
~~~

| Resident item | Origin, units and release |
|---|---|
| Owner, epoch and attempt | Mounted identity plus monotonically increasing source generation. Attempt identifies one play request within that generation. Invalidate before replacement effects, concealment of playback, Remove or disposal as applicable. |
| Current and draft | One committed descriptor and one editable choice. Descriptor = source family, origin kind, validated locator or picked File, fit and loop intent. Drop draft on cancel. Never put an object URL, local path, file bytes or player handle into settings. |
| Presentation | One current visual and at most one preparing candidate. Only one playing decoder or player. Actual state, mute, user intent and suspension are distinct. A temporary error identifies a failed request without renaming the visible choice. |
| Provider resources | Element, owned object URL if needed, observer or event releases and cancellable pending preparation. Retire on failed preparation, replacement, explicit removal or disposal. File lifetime ends with the final owning choice. |

## B · Resolve one deliberate selection

~~~text
open → copy current labels and options into an unsent draft
edit → classify locally, never fetch on typing, hover or list opening
cancel or picker dismissal → discard change, leave current intact
apply(draft, owner)
  require current owner and offered source kind
  preset → resolve stable catalogue key to packaged asset or reviewed YouTube ID
  web → parse absolute HTTP(S) address, reject credentials and control characters
        keep query required by source, redact sensitive details in notices
  picked → require exact user-selected File, no path re-open or directory enumeration
  YouTube → accept an eleven-character ID from letters, digits, "_" and "-"
            or parse supported watch, short, embed and Shorts links to that ID
            build provider address from the ID alone
  invalid, wrong kind or missing authority → explain in draft, do not contact source
  accepted → C with a fresh generation
~~~

Use the [established web and link forms](https://github.com/argimenes/mutable-os/blob/29005f5f725b9739d296420da0553e84db36c738/metamorphosis/chrysalis-i/extensions/ink-repertoire.mts#L82-L110) where compatible, plus [historical bare IDs](https://github.com/argimenes/mutable-os/blob/29005f5f725b9739d296420da0553e84db36c738/src/interchange/youtube-reference.ts). Do not require Ink installation. Confirm the smallest available reusable parser at design approval. No arbitrary embed markup, path-to-URL conversion, script execution, network preflight or new host allowlist. The exact player origin protects the provider protocol. Unsupported codecs, mixed content or embedding restrictions can still fail after valid syntax.

**D3 host review required.** Proposed named JPEG/MP4 assets need explicit [build and serving](https://github.com/argimenes/mutable-os/blob/29005f5f725b9739d296420da0553e84db36c738/metamorphosis/chrysalis-i/mutable/server.mjs#L58-L87) mappings and correct types. Prefer bounded file delivery supporting range requests for seekable video over repeatedly buffering complete clips. Review only the needed policy destinations, adding blob to image sources and explicit same-origin, blob, HTTP and HTTPS media sources for selected files and ordinary web video. Preserve current script, connection, frame, credential and local service isolation. No host fetch on a user's behalf. A Cabinet-aware adapter would separately need an exact, revocable grant with owner and generation. Do not pass Explorer authority into this provider. Escalate those paths before construction.

## C · Replace the scene without replacing the desk

~~~text
begin(valid choice)
  advance epoch, cancel old candidate and retire its resources
  keep incumbent callbacks tied to the incumbent handle, invalidate old play attempts
  keep previous descriptor and visual, pause any moving incumbent
  image → prepare one decorative image, wait for successful decode
  video → prepare inline muted element without playback, request first usable frame
  YouTube → commit validated selection as Ready to open, no frame or claimed playback
  while waiting → show Loading with Cancel, keep controls operable
settle(owner, epoch, candidate, outcome)
  stale or closed → release only that candidate, never touch current
  cancelled or failed → release candidate, keep prior scene or theme
                         report failure only on failure, leave prior motion paused
  ready → swap just the decoration and chosen descriptor, release prior resources
          for direct video evaluate D, for YouTube show theme and Open player
late current error → stop and release broken presentation, keep descriptor for Retry
                     show theme, explicit reason or unconfirmed status
retry → revalidate the failed choice with a new epoch, re-pick if access expired
remove → advance epoch, cancel pending and draft, release current, clear status
         reveal current theme without changing launcher, bounds or focus policy
~~~

For a fit-only change on the same source, update sizing in place. If an older selection is still loading, cancel it first. Leaving loop off and reaching the end yields Stopped with Play available. Leaving a video paused must never restart it on a layout change.

A pending Cancel invalidates its epoch even if decoding cannot be interrupted. Failure during preparation leaves the submitted draft editable until dismissed. A committed YouTube choice proves syntax only. A later remote refusal cannot roll back to an already released source. Slow or unconfirmed work always permits cancellation or removal. No retry loop.

## D · Control motion and silence

~~~text
direct video ready → loop on unless changed, muted, desired = play unless reduced motion
Play → record explicit intent, issue play if visible, label Starting until confirmed
Pause → cancel attempt, desired = pause, pause locally
Enable sound → only on explicit action for the current video, observe actual result
Mute or loop change → update element in place, report actual supported state
play refusal → show Paused with reason and Play, never repeatedly auto-retry
stale play callback → ignore, ensure retired element remains stopped
reduced motion becomes active → pause, require Play
page hidden, suspended or known surface concealed → cancel attempt, mute and pause
  remember whether direct playback was actively requested and eligible to resume
visible again → only resume eligible direct motion muted, respect Pause and reduced motion
ordinary overlap, typing, focus or Window movement → no polling or occlusion scan
~~~

Handle suspension independently from user pause. A new user pause cancels resume. A platform without reliable audio information offers mute state without promising audible content. Preserve play position while the same element survives. A decoder loss may require Retry from the beginning.

## E · YouTube decision branch

~~~text
D5 visible viewing mode and explicit Open player
  require visible owner, sufficient space and unobstructed placement
  open dedicated Desktop dialog with Return and status outside the player rectangle
  leave underlying Windows mounted and inert, never rewrite placement or active route
  mount one isolated HTTPS player with provider controls, no autoplay or cover crop
  bind messages to this frame, expected origin, current owner and generation
  load alone → unconfirmed, readiness → player available, error → explain and offer link
  Play, Pause, volume and any supported repeat → provider controls only
  on concealment, loss of space, competing overlay, Return or removal
    destroy frame before exposing other content, retain choice unless removed
    require a fresh explicit Open, never resume hidden audio
otherwise → show Open at YouTube if authorised, or explain unavailable
~~~

Use [existing isolation precedent](https://github.com/argimenes/mutable-os/blob/29005f5f725b9739d296420da0553e84db36c738/metamorphosis/chrysalis-i/extensions/ink-rich-views.mts#L57-L96) without forwarding any launch fragment, grant, local path or host script privilege. All controls and branding must fit within the [provider limits](https://developers.google.com/youtube/terms/required-minimum-functionality). If unobstructed presentation or input protection cannot be guaranteed, decline the embed and expose the fallback. No overlay, external script injection, audio extraction, hidden play or simulated confirmation. This is a proposed replacement experience for human disposition.

## F · Restore and release

~~~text
fresh launch or absent provider → theme, no read of historical desktop/settings
load old Workspace or Profile → leave data and unknown fields under existing owners
suspended page returns with same owner → re-evaluate D, no duplicate installation
successful close or terminal page exit → revoke generation first
  abort listeners and outstanding loads, stop media, detach sources, blank/remove frame
  revoke each owned object URL after detachment, drop references and controls
  subsequent completion → release only its own stale resources
~~~

If durable D1 is requested, return for design of a versioned owner-specific record. Preserve stable preset identity, selected source kind, fit and loop separately from runtime state. Resolve under fresh authority. Missing, unsupported or newer records would leave the theme and an explanation without destructive rewrite. Picked files require reselection absent new durable authority. Never restore audible playback implicitly. No old Workspace traversal or automatic migration is proposed.

## Work and design review

One explicit change loads one selected source. Network and decoding follow its bytes, dimensions and duration. Native streaming buffers are platform-dependent. Release superseded candidates before starting another. No parallel posters, corpus indexing, frame copies, timer-driven rendering, per-Window scan, editing subscriptions, Document snapshots, graph mutation, Undo, automatic Save or settings writes. CSS consumes the existing desk rectangle. A visible player alone needs a size guard. Future native clients can substitute selection, presentation and playback adapters while preserving source identity.

**Algorithmica balance.** A–F express sequencing, authority, work, invalidation and refusal. [Semantex](presentation.stx#DesktopBackgroundI) makes control placement and keyboard paths inspectable. History and counterexamples explain ownership choices. The prior operational phrase “play in the background” conceals two different behaviours. D expresses ordinary video. E requires a changed authorial decision. The host mappings, visibility guarantee and portable persistence remain unresolved. Recommend requirements review, with separate design evidence for these boundaries before construction.

## Glossary

- [Desktop](../../ontology/glossary.md#term-desktop) owns this proposed installation. [Window](../../ontology/glossary.md#term-window-view) is an independently mounted pane.
- [Viewport](../../ontology/glossary.md#term-viewport) here means visible Desktop area in local CSS pixels. Epoch means one generation of a source request.
