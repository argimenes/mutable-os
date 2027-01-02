# Desktop Background · two outstanding requirements

[Construction authority M3–M4](construction.smp#M3) · [Approved experience](README.md) · [Construction evidence](construction-review.md). These proposals request separate decisions. The constructed paths have no dependency on either proposal.

<a id="durable"></a>
## DW-081 · Durable access to a chosen local file

**AS-IS.** [Browser selection](https://github.com/argimenes/mutable-os/blob/a1b38b7f52f39723553eaa7c4eb556f3c028756a/metamorphosis/chrysalis-i/mutable/background-controls.mjs#L20-L64) uses an explicit picker and an object URL released with the handle. The [Profile writer](https://github.com/argimenes/mutable-os/blob/a1b38b7f52f39723553eaa7c4eb556f3c028756a/metamorphosis/chrysalis-i/host/local-identity.mjs#L120-L152) remembers a file hint, sizing and family. A same-named replacement is a distinct selection. The [Cabinet service](https://github.com/argimenes/mutable-os/blob/a1b38b7f52f39723553eaa7c4eb556f3c028756a/metamorphosis/chrysalis-i/mutable/cabinet-service.mjs#L142-L175) issues local grants, and [session release](https://github.com/argimenes/mutable-os/blob/a1b38b7f52f39723553eaa7c4eb556f3c028756a/metamorphosis/chrysalis-i/mutable/cabinet-service.mjs#L758-L775) clears source selections. No admitted durable Profile file reference was found. Reopening the Cabinet cannot confer one. A missing file leaves the theme, a reselection action and Remove.

**Platform investigation.** The [browser file picker](https://developer.mozilla.org/en-US/docs/Web/API/Window/showOpenFilePicker) needs user activation and is not universally available. [Chrome's persistent permission model](https://developer.chrome.com/blog/persistent-permissions-for-the-file-system-access-api) can serialise a selected handle through IndexedDB and later check permission. This requires an origin-bound store and may require another user gesture. The [loopback host](https://github.com/argimenes/mutable-os/blob/a1b38b7f52f39723553eaa7c4eb556f3c028756a/metamorphosis/chrysalis-i/mutable/server.mjs#L150-L159) supports different launch ports, so origin continuity cannot be assumed. A future sandboxed macOS host could resolve a security-scoped bookmark and [balance resource access](https://developer.apple.com/documentation/foundation/nsurl/stopaccessingsecurityscopedresource%28%29). No such native adapter is present in the inspected bundled path. Portability requires a capability decision independent of browser or native handle representation.

**TO-BE · request R3a.** Prefer an explicit “Keep a local copy for this Profile” action for reliable reopening across ports and restarts. This is a new private storage and delivery boundary. It requires approval before implementation.

~~~text
author selects one file → temporary presentation remains available
author chooses Keep → bind exact File, selected Profile, interval and request
  stage only those bytes under an opaque private media ID outside Cabinets
  verify media type, completion and available space without executing content
  conditional Profile acknowledgement references the completed media ID
  failure → discard staging, keep the previous live and durable choice
restore → authenticate current owner and open only its selected ID
  supply an expiring, scoped media read with range support for video
  missing, damaged or revoked → theme, explain, offer reselection and Remove
replace or Remove → acknowledge choice change before retiring prior reference
  revoke access, release outstanding readers and reclaim only unreferenced owned copies
interruption → reconcile incomplete staging and committed references before reclamation
~~~

One explicit copy costs the selected file's bytes and transient overlap with its predecessor. Use bounded transfers and local storage, no device path in the descriptor or generic file service. No implicit synchronisation or portability to a second machine. Editing, deleting or revoking access to the **original** does not update or remove an independently kept copy. Explain this at selection. Deleting the choice never deletes an original. Confirm the local copy, deletion behaviour, restricted read and recovery design before construction.

**Alternative R3b.** For a live reference that tracks changes to the original, approve a device-local handle store keyed by Profile and opaque grant ID. Restore only on current permission, renew only on a user gesture, and retire the grant on replacement or removal. On missing or stale access offer reselection. Handle persistence, origin stability and revocation differ across platforms. Neither proposal is implemented.

<a id="player"></a>
## DW-082 · Ambient YouTube and supplementary transport

**AS-IS.** [M4](construction.smp#M4) keeps this source in scope. The chooser explains unavailability, preserves the incumbent and issues no player request. No mock or direct video establishes YouTube qualification. Rechecked [player placement and automatic initiation](https://developers.google.com/youtube/terms/required-minimum-functionality), [undisplayed players, controls and ads](https://developers.google.com/youtube/terms/developer-policies) and the [documented controller](https://developers.google.com/youtube/iframe_api_reference) on 2 January 2027. The [earlier finding](boundaries.md#youtube) stands. A Window move is arrangement intent. Mutable still supplies the layer order. The threshold for initiating autoplay supplies no permission to overlap. No express virtual Window exception or confirmed overlapping configuration was found.

**R6 · clarification request, unsent.** May an uncropped interactive YouTube player remain an ambient Desktop layer during ordinary editing when launchers or independent user-positioned virtual Windows partially or fully overlap it? What must the client do on initial placement, later overlap, return to view and tab suspension? Which configurations permit supplementary external transport without interfering with player controls, branding or ads? No representation has been made on the author's behalf. No modal or disjoint layout is substituted.

**TO-BE · R7a, separate authority required.** If suitable geometry is confirmed, consider one distinct unprivileged HTTPS controller origin. It would run the documented IFrame API, never in the privileged Desktop origin. Review how that origin is provisioned, any hosting or client identity implications, its own script policy, referrer, sandbox and autoplay permissions and compatibility with provider rules on frame hierarchy before adoption. No privileged script change.

~~~text
admit only a confirmed layout, adequate size and visible player
  establish a fresh channel bound to exact peer Window, origin and generation
  pass validated video ID and supported commands only, no path, session or Profile
  observe readiness, state, mute, blocked playback and error independently
  keep toolbar outside player, preserve pointer input, identity, controls, ads and links
  unknown overlay permission or eligibility → no automatic start or unsafe configuration
  no safe visibility → suspend or withdraw player, never commandeer Window geometry
  new selection, owner loss or disposal → revoke channel and destroy player
~~~

Keep [E](recovery.alg.md) for exact commands and confirmation limits. No masking, client crop, audio separation, scraping, proxy, undocumented messaging to the player or invisible playback. A provider answer and independent isolation review are both outstanding. A future provider-specific checkpoint requires admission first.

## Glossary

- [Profile](../../ontology/glossary.md#concept-user-profile) is the local settings owner. A file hint is a human-readable label with no access authority.
- [Desktop](../../ontology/glossary.md#term-desktop) is the mounted presentation. A player origin identifies an isolated browser execution context.
