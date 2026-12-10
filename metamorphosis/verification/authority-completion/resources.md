# Independent qualification of resource retirement and vocabulary access

On the December 10 baseline, closing a Flint Window and saving the Workspace left two inaccessible routes behind. When the files returned, a fresh Desktop recreated the closed Flint and a second instance for its ownerless historical route. The corrected Desktop restored only the neighbouring Flint. All four authored files were byte-identical across both runs. I authored the independent consumers, storage oracles and adverse tests, and ran them against the pinned baseline and corrected checkout. [Baseline browser result](evidence/resources-browser-before.json) · [Corrected browser result](evidence/resources-browser-after.json)

## Membership across absence and retirement

The bundled browser witness used an ordinary Cabinet, its real file server, the production Flint factory and the visible Window Close and Save Workspace controls. The target started with one available file, one missing file with canonical ownership, and one missing historical file whose unmounted route had never acquired an explicit instance owner. A second Flint of the same definition retained a fourth file. Each test run launched three new server processes and three fresh browser contexts. Returning the missing files before the final cold start made unintended resurrection observable. Chrome 158.0.8127.108 reported zero page exceptions. [Executable browser journey](../../chrysalis-i/qualification/authority-completion/retire-flint.mjs)

| Operation | Independent observation |
| --- | --- |
| Failed startup, shutdown, absent provider, withdrawal | Recovery preserved the original memberships. After reinstallation, the original instance reacquired both of its resources. |
| Presentation retirement | Closing a participant’s presentation left its grant, live resource membership and unresolved membership intact. |
| Refused Application close | Its guard vetoed retirement. Reopening the Cabinet retained the missing reference. |
| Approved Application close | Both live and unresolved memberships were removed. The same-definition sibling and all authored bytes survived. |
| Explicit resource abandonment | A live grant could abandon its own unoccupied missing membership. A foreign grant, expired grant, in-flight opening and occupied live route were refused. |
| Deliberate closure of a dormant instance | The retained host record authorised retiring its memberships while its provider was absent. Reinstallation recovered the sibling alone. |
| Replaying a stable instance ID | A new launch using an old ID and copied route list acquired no membership. Neither singular abandonment nor closing the new instance removed the genuine saved routes. |
| A new route retained within a generation | Bulk close found a route created and retained after startup even though the provider never reported it to the host. |

The seven permanent tests exercise public grant admission, the actual resource resolver, acknowledged conditional storage and fresh recovery. The baseline passed two and failed five. One baseline pass checks refusal under a replayed ID, when the singular abandonment API was absent. A separate first-candidate control then exposed a real regression: singular abandonment refused the replay but bulk close removed both of the old instance’s memberships. Supplying the live grant and combining host-admitted restoration with the resource authority’s own generation membership corrected that path. All seven candidate tests passed. The three relevant resource suites passed 18/18. [Independent tests](../../chrysalis-i/test/authority-completion-resources.test.mjs) · [Baseline](evidence/resources-before.tap) · [First-candidate control](evidence/resource-retirement-first-candidate.tap) · [Corrected results](evidence/resources-after.tap) · [Combined regressions](evidence/resources-regression.tap)

**Policy.** The bundled title-bar Close requests explicit Application retirement and follows the instance’s close guard. Retiring only a presentation, provider withdrawal, startup failure and Cabinet suspension preserve recoverability. Intentional resource abandonment removes only Workspace membership. Explicit Save Workspace publishes the new membership to disk. An operator who wants to resume later can suspend the Cabinet. An Application that wants to remain active without a Window can retire its presentation. [Close admission](../../chrysalis-i/desktop/host.mts) · [Resource ownership](../../chrysalis-i/mutable/route-ownership.mts)

## Vocabulary consumers and installers

| Consumer | Authority traced |
| --- | --- |
| Trusted composition | Media services construct the shared registry and install vocabulary and command providers. The command registry supports explicit contribution and withdrawal by the installer. [Media composition](../../chrysalis-i/media/convert.mjs) · [Command contracts](../../chrysalis-i/application/command-contracts.mts) |
| Flint tab and edition presenter | Flint supplies the installed vocabulary to its edition mount. The presenter resolves registered semantics for navigation and presentation effects. It instantiates its own views and applies those effects. [Flint tabs](../../chrysalis-i/mutable/providers/flint-tabs.mts) · [Edition](../../chrysalis-i/extensions/edition.mts) · [Views](../../chrysalis-i/html/views.ts) |
| Independent Application | A previously obtained vocabulary port immediately resolved a newly installed independent Block type. Unknown types still raised an error. The participant exposed no shared type installation, command registration or catalogue contribution operations. Application-local bindings and resource-authorised command dispatch remain available through their existing scopes. [Participant facade](../../chrysalis-i/mutable/resources.mts) · [Vocabulary contract](../../chrysalis-i/sdk/registration.ts) |

The baseline participant held the real shared registry and command catalogue. The corrected facade delegates four lookups to the composition-owned registry. It has no copied catalogue to invalidate and requires no per-edit reconciliation. Type installation remains available to trusted composition. Installed semantics may still contain callbacks supplied by the installer for validation and navigation. These tests examine installation and membership authority across the supported SDK, rather than executing untrusted extension code in isolation. [Consumer evidence](evidence/resources-after.tap)

## Human legibility and constitutional review

On the successful close path, the host owns confirmation and the set of admitted peers. The Cabinet adapter delegates the membership decision to the route authority. That authority compares enduring identity and the live grant or retained restoration record before removing membership. The same-generation check at singular abandonment and the reservation check before removal provide distinct breakpoints for an authority refusal and a busy reference. Provider-private tab state supplied none of these decisions. A close of one Application need only visit its admitted route IDs. The resource regression observed zero Workspace captures and inventory reads during a real Document edit. [Host](../../chrysalis-i/desktop/host.mts) · [Route authority](../../chrysalis-i/mutable/route-ownership.mts) · [Bounded-work evidence](evidence/resources-regression.tap)

I found no remaining blocking architectural defect in these two reviewed boundaries. The existing separation between the canonical route and its lease explains how a resource can be unavailable yet still be deliberately abandoned. The most consequential failure was the first candidate’s reliance on a reusable ID at bulk retirement. The new adverse test keeps the ownership guarantee independently checkable. Approval of the milestone remains the architect’s decision.

## Glossary

- [Application](../../ontology/glossary.md#concept-application) — an independently hosted participant with an enduring identity and generation-specific authority.
- [Lease](../../ontology/glossary.md#term-lease) — revocable live access to one shared resource writer.
- [Registry](../../ontology/glossary.md#term-registry) — installed semantic vocabulary and its lookup authority.
- [Workspace](../../ontology/glossary.md#term-workspace-layout) — canonical resource membership persisted in the chosen Cabinet.
