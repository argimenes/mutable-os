# Independent Application qualification

The collation tally counts physical sheets. A Windowed instance displays its own count and accepts a registered keyboard command. Its headless configuration uses the same command and saved state. The provider imports one public type and declares its own identity, gesture and state version. Its author supplied no changes to the Desktop or editor core. [Provider](collation-tally.mts)

| Question | Executable observation |
| --- | --- |
| Can an unknown Application receive physical input? | Chrome launches two tallies from the Desktop catalogue. Dragging the second Window exposes the first. After clicking each surface and entering the registered shortcut, the visible counts are 2 and 2. Closing the first allows the survivor to reach 3. The composition made zero filesystem/session requests. [Browser driver](independent-browser.mjs) |
| Can it run without a Cabinet, Document, Window or presentation adapter? | The host starts empty, registers the headless tally, discovers it, runs two instances, changes focus and serialises their different counts. A new host reopens them by stable ID and preserves the remaining scope after one closes. [SDK witnesses](../../test/sovereignty-host.test.mjs) |
| How does input work grow with other Applications? | In populations of 1 and 128 unrelated participants with the same command and gesture, one directed input entered its recipient once and queried unrelated providers for state and command availability zero times. These counts concern provider work. [SDK witnesses](../../test/sovereignty-host.test.mjs) |
| Can a missing Application survive another Cabinet save? | Saving its Workspace before first Document Save produces neither a file nor a canonical route. After explicit Document Save, reselecting Cabinet A preserves the live proofreader. The proofreader saves an authored file in Cabinet A, then the test switches to B, uninstalls the provider and reopens A. Both its parked instance and its canonical Workspace route survive republication. After reinstallation, its original instance ID opens the same text. Cabinet B contains no copied Document. [Cabinet switch driver](cabinet-switch-browser.mjs) |
| Who decides when work can be discarded? | The proofreader vetoes a Cabinet switch while its Document is dirty. Its old editor remains usable until explicit Save and successful departure. Both the editor and its lease expire on departure. A retained editor rejects reads after the switch. Two lease-close notifications correspond to the two acquired lifetimes across return and shutdown. [Proofreader](cabinet-switch-composition.mjs) |

The SDK controls also exercise failed initialisation, unsupported provider state, interrupted asynchronous startup, group veto and source replacement during pending work. They exposed a retired context that could close a later instance reusing its ID and a fresh launch that could overwrite another provider's dormant record. Both cases have permanent regression assertions. All fourteen independent host checks passed after correction. [SDK results](../../../verification/application-sovereignty/evidence/independent-sdk.tap) The independent browser evidence comes from Chrome running against test-created local Cabinets. [Raw browser observations](../../../verification/application-sovereignty/evidence/independent-browser.json)

## Reproduction

Run from the repository root with the package dependencies installed and Chrome available.

```sh
node --experimental-strip-types --test metamorphosis/chrysalis-i/test/sovereignty-host.test.mjs
node --experimental-strip-types metamorphosis/chrysalis-i/qualification/sovereignty/independent-browser.mjs
```

## Glossary

- [Definition](../../../ontology/glossary.md#term-definition) — the installed starter for participants with independent state and a host-managed execution lifetime.
- [Lease](../../../ontology/glossary.md#term-lease) — the proofreader's authority to read and change one resident Document until release.
- [Window](../../../ontology/glossary.md#term-window-pane) — the optional Desktop-owned frame used by the tally's visible configuration.
