# Concept 017 · What if code could remember why?

**Semantica** gives a project a way to name a responsibility or guarantee and keep track of where it lives as the code changes. This film follows a failed acquisition that must leave a route available for its successor. The two layers meet at one private call, one test and one later change of ownership. [Film](../../renders/017-semantica.mp4) · [Title card](../../renders/017-title.png) · [Timed subtitles](../../renders/017-semantica.srt) · [PCM narration](../../renders/017-narration.wav)

## Timed storyboard

| Film time | What to follow |
| --- | --- |
| 0:00–0:08 | The series folios dissolve to the catch block. The amber question sits beside the old private argument. |
| 0:08–0:21 | The upper sheet lifts. Four entries connect to the operation, generation guard and exceptional cleanup. The two-line guard and cleanup sketch condenses the tagged source. |
| 0:21–0:34 | The proposed value and its two alternatives enter the upper sheet. The lower sheet carries an abridged XML extract. Both preservation references brighten with the spoken instruction. |
| 0:34–0:48 | The private argument expands into the retention choice. A separate public adapter shows both polarities. A retires, B reserves the route and A's later request stops at the guard. The folded test record arrives after the observed result. |
| 0:48–1:01 | The group that registers, cancels and delivers moves with its shared registrations. The admission point stays still. Only eligibility and the route identifier cross the boundary. |
| 1:01–1:14 | Three pulses replay the translation history. The earlier test keeps its revision. The registration anchor follows its implementation into the private component. A cursor illustrates how a future reader could follow that link. |
| 1:14–1:24 | The value and alternatives stay fixed above the TypeScript pilot and two hypothetical language representations. Each alternative port carries a visible illustration label. |
| 1:24–1:30 | The two sheets settle into the series folios. The caption band leaves the title and imprint clear. |

The latest historical entry was 016, in Volume IV. This episode continues that volume and uses its British-English review narrator, Kokoro `bf_emma`, at speed 1.0. All eight spoken passages follow the supplied wording. Measured phrase durations fit the editorial windows, including the silent holds for reading the XML and the scoped witness. The mix contains speech alone. [Script](script.md) · [Measured cue and frame timeline](timeline.json)

## Sources and scope

The local Git tag `semantica-v0.2` resolves to `c7b4f0770692786f8909784b4f58038faf00cb4b`. The Boolean in the opening was verified in the catch block in the pilot parent. Translation I changes that private call to retention. At the public boundary, true retains membership and false or omission requests removal. [Original failed-acquisition call](https://github.com/argimenes/mutable-os/blob/0f8ada6dd051573835dd6ebf2d500669acddab04/metamorphosis/chrysalis-i/mutable/resources.mts#L159-L162) · [Tagged public adapter and private caller](https://github.com/argimenes/mutable-os/blob/semantica-v0.2/metamorphosis/chrysalis-i/mutable/resources.mts#L158-L192) · [Translation I report](https://github.com/argimenes/mutable-os/blob/semantica-v0.2/metamorphosis/semantica/EXPLICIT_RETIREMENT_TRANSLATION.md)

The tag's stale-release test checks zero writer calls, continued route membership, refusal of a third reservation and a single later removal by B. The film stops with B in possession. Its evidence card names the implementation revision on which the test ran. [Stale-release test](https://github.com/argimenes/mutable-os/blob/semantica-v0.2/metamorphosis/chrysalis-i/test/resource-route-authority.test.mjs#L349-L370) · [Revision extract in context](https://github.com/argimenes/mutable-os/blob/semantica-v0.2/metamorphosis/semantica/revisions/explicit-retirement-disposition.xml)

Translation III moved registration and delivery sites into a private component with the same anchor identities. A test was the only caller that disabled the native feature. The history sequence uses the implementation revisions from the evidence catalogue. [Translation III report](https://github.com/argimenes/mutable-os/blob/semantica-v0.2/metamorphosis/semantica/RESOURCE_SERVICE_COHESION.md) · [Tagged evidence records](https://github.com/argimenes/mutable-os/blob/semantica-v0.2/metamorphosis/semantica/evidence.xml)

The three translations establish feasibility in a bounded TypeScript pilot. In the controlled reader trial, neither reader with an enriched packet found distinctive semantic material within the retrieval budget. The effect of reading the declarations remains unmeasured. Rust and C# illustrate representations of the same value. [Controlled reader trial](https://github.com/argimenes/mutable-os/blob/semantica-v0.2/metamorphosis/semantica/SEMANTICA_II_TRIAL_01.md) · [Frozen catalogue](https://github.com/argimenes/mutable-os/tree/semantica-v0.2/metamorphosis/semantica)

## Render and edit

From `animated-explainers`, use the locked Node 22.12.0 workspace. A fresh checkout needs `npm ci`. The Studio audio and measured cue sheet are included.

```sh
npm run preview
npm run typecheck
npm run render -- 017-semantica renders/017-semantica.mp4 --audio-bitrate=192k
```

Edit the private mapping and route fixture in `retirement.tsx`. Edit the observer extraction, history and language samples in `knowledge.tsx`. Each uses the measured phrase starts from `timeline.json`. Preview at 00:37, 00:45 and 00:58 to check the changed private call, the guarded removal and the extracted ownership boundary. The scene reads only its twenty cues and eight beats per frame. It has no dependency on an open editor or Cabinet. [Scene source](scene.tsx) · [Drawing vocabulary](plate.tsx)

For a speech change, edit `script.md` and regenerate from the animation workspace with the local Kokoro v1.0 model and voices, `kokoro-onnx==0.6.1`, NumPy, SoundFile and FFmpeg with AAC and loudnorm. The producer writes the Studio M4A, the subtitle sidecar and the measured timeline together. The composition length follows the resulting frame count.

```sh
python episodes/017-semantica/voice.py /path/to/kokoro-models --ffmpeg /path/to/ffmpeg
```

## Delivery checks

The encoded picture contains 2,700 H.264 frames at 1080 × 1080, 30 fps, CRF 17 and YUV 4:2:0. Picture duration is 90.000 seconds. The default stereo AAC stream is 48 kHz with a 192 kb/s target and a measured average of 189.4 kb/s. AAC padding brings the reported container duration to 90.005 seconds. Decoded speech measured −16.23 LUFS integrated and −4.96 dBTP. The 24-bit PCM WAV was decoded from that track.

All twenty spoken cues matched the supplied narration word for word. Each SRT boundary agrees with its measured audio cue within one millisecond. Each encoded cue contained speech and matched the Studio track with a 10 ms amplitude-envelope correlation above 0.9999. Opaque text colours on their plate backgrounds have at least 5.54:1 contrast.

A 1080-square browser player ran the complete MP4 at 1×. It reported five dropped presentation frames on this machine. A separate decode read all 2,700 encoded frames. Playback samples every three seconds and detail frames at phone size were inspected for labels, diagram continuity and caption clearance. The evidence wording was shortened to fit its card during review. An independent Studio seek to frame 1,385 reproduced the guard, B's reservation and the scoped witness within a mean RGB difference of 1.91 on a 0–255 scale against the compressed master. The TypeScript workspace passed its type check. [Scene sheet](../../renders/017-stages.png)

## Glossary

- [Retirement disposition](../../../metamorphosis/ontology/glossary.md#concept-retirement-disposition) names the private caller's requested treatment of route membership.
- [Semantic cohesion](../../../metamorphosis/ontology/glossary.md#concept-semantic-cohesion) groups responsibilities that share an invariant, lifetime or authority.
- [Witness](../../../metamorphosis/ontology/glossary.md#term-witness) means an observation with a scoped oracle. Here it distinguishes a refused request from a writer invocation.
