# Concept 017 · The Thread of Meaning

*Semantica: a language for thinking architecturally*

An export can deliver a result after its successor starts. The film follows one cancellation request through its participating source files, then replays that overlap at a serialised controller boundary. The gold thread marks the concept. The two horizontal task lanes carry time. [Film](../../renders/017-semantica.mp4) · [Narration WAV](../../renders/017-narration.wav) · [Timed captions](../../renders/017-semantica.srt) · [Title card](../../renders/017-title.png) · [Scene sheet](../../renders/017-stages.png)

## Final timing

| Time | Scene | What changes on screen |
| --- | --- | --- |
| 0:00–0:08 | The whole | A continuous strand crosses the textile. Five quiet file boundaries emerge after the opening sentence. |
| 0:08–0:21 | One idea, many parts | A cancel gesture issues a request. Each participating source site appears with its own label and call. |
| 0:21–0:37 | The dropped stitch | A winds down while B becomes current. A loose loop sits over result acceptance. A's queued result and A's resource cleanup raise separate questions. |
| 0:37–0:50 | Reconstructing the whole | The search finds two occurrences of “cancel”. The cursor follows the controller call and inspects the result handler. |
| 0:50–1:06 | Name and weave the meaning | The loop seats in the fabric. Authority, lifecycle and resource ownership become visible. A catalogue identity leads to the source annotation for result acceptance. |
| 1:06–1:24 | Think architecturally | The controller gates publication by identity and running state within one decision. Two observations qualify this particular late delivery and cleanup. |
| 1:24–1:36 | An enduring weave | The result anchor moves while its assertion retains its name. A Rust spelling illustrates a possible realisation. A new strand joins the cloth. |
| 1:36–1:44 | End card | The camera settles on the complete fabric, title and tagline. The last 4.634 seconds are free of narration and subtitles. |

The supplied wording drives all eight scenes. The measured British-English performance at speed 1.0 sets the timing. The edited cut runs five seconds shorter than the storyboard's 1:49 end marker. The opening, ending and caption band retain the series fonts. The archive contains the previous cut and its production files. Its source and Studio voice are preserved in local commit `1d4664fc`. [Revised storyboard](brief.md) · [Narration script](script.md) · [Measured timeline](timeline.json)

## Source and research scope

The export system is fictional. The episode's replay starts A, accepts cancellation, starts B, receives A's result and releases A's resource. Result admission and publication share a synchronous controller call. A concurrent implementation would need synchronisation around the same decision, including transitions that change task eligibility. The example covers a cooperative worker with a distinct resource for each task. [Illustrative controller and replay](export-example.ts)

Semantica v0.2 used an agent to interpret architectural changes and inspect their TypeScript realisations. Its qualification records pair structural checks with scoped behavioural evidence. The controlled reader trial found a discovery problem under the tested retrieval budget and left comparative benefit open. The XML fragments in the film illustrate a fictional catalogue. The Rust panel illustrates a possible port. [Frozen research catalogue](https://github.com/argimenes/mutable-os/tree/semantica-v0.2/metamorphosis/semantica) · [Translation II](https://github.com/argimenes/mutable-os/blob/semantica-v0.2/metamorphosis/semantica/ROUTE_ADMISSION_OBSERVATION.md) · [Translation III](https://github.com/argimenes/mutable-os/blob/semantica-v0.2/metamorphosis/semantica/RESOURCE_SERVICE_COHESION.md) · [Controlled reader trial](https://github.com/argimenes/mutable-os/blob/semantica-v0.2/metamorphosis/semantica/SEMANTICA_II_TRIAL_01.md)

## Render and edit

From the animation workspace, use Node 22.12.0 and the pinned Remotion installation. A fresh checkout needs `npm ci`. Studio and the CLI load the included voice track. [Scene](scene.tsx) · [Loom geometry](weave.tsx) · [Code and task timeline](details.tsx)

```sh
npm run preview
npm run typecheck
npm run render -- 017-semantica renders/017-semantica.mp4 --audio-bitrate=192k
```

For a narration change, edit the phrase bullets in the script. Run the existing producer with Kokoro ONNX 0.6.1, the v1.0 model and voices, and FFmpeg with AAC and loudnorm. The producer writes the M4A, subtitle file and measured timeline together. Code reveals follow the new cue starts. Export the title from the final quiet hold and decode the 24-bit PCM narration from the mastered track. [Voice producer](voice.py)

```sh
python episodes/017-semantica/voice.py /path/to/kokoro-models --ffmpeg /path/to/ffmpeg
```

## Delivery checks

The master decodes to 3,120 H.264 frames at 1080 × 1080, 30 fps, YUV 4:2:0 and CRF 17. Picture and container both measure 104.000 seconds. The stereo AAC stream is 48 kHz and averages 189.4 kb/s against its 192 kb/s target. Decoded audio measures −16.17 LUFS integrated and −4.96 dBTP.

All 25 cue texts concatenate to the supplied continuous narration. Each SRT start and end agrees with its measured phrase boundary to within one millisecond. Each cue contains speech in the encoded master. The lowest correlation between encoded speech and the Studio track exceeded 0.99999 on 10 ms amplitude envelopes.

A full-resolution frame from each scene was inspected. The opening proof exposed a file label under the thesis line. The finished cut delays each file name to its spoken cue. Foreground palette checks on the opaque plate and button backgrounds gave a minimum contrast of 5.45:1. Caption bands, reading margins and the title hold were checked against the encoded frames.

A 1080-square browser player ran the complete encoded master at 1×. The player reported five dropped presentation frames on this machine. A separate decode read every encoded frame. All 35 phone-size samples taken at three-second intervals were inspected, including scene dissolves. An independent Studio seek to frame 1,864 reproduced the source-anchor view with a mean absolute RGB difference of 2.19 on a 0–255 scale against the encoded frame.

The source review traced Studio selection through the shared plate to the persistent loom and separate caption band. The 119 warp ends and 28 neutral picks are built once. Each frame evaluates five source regions, four named yarns and one later strand. At most two of the eight reading areas mount during a dissolve. This production works entirely inside the animation workspace.

The TypeScript workspace passed its type check. In the fictional replay, removing the identity guard in memory caused the stale-result observation to fail. Directing cleanup to B instead caused the resource observation to fail. Those checks establish what each of the two evidence marks measures.

## Glossary

- A [source anchor](../../../metamorphosis/ontology/glossary.md#term-source-anchor) identifies the implementation site associated with a named concept or obligation.
- A [witness](../../../metamorphosis/ontology/glossary.md#term-witness) records an observation for a stated scenario. Here the two witnesses concern A's late delivery and the ownership of its resources.
