# Vincent Price adverse baseline

The verified translation base is `299f33ce04c1464de829b4ccbbec977affafb77f`. The source digest is `ff9f3b54465a346d46583ead2e482970dd974f9ac7d51612429bd77da02177f9`. Node 22.12.0.

- Applying the focused source witness to the base produced `protected` where native admission was expected. The first reason was `Unsupported Block side-block`. The passing witness requires both the original bytes and the table, task, text, point and exact owner/placement records. [Executable discriminator](../../chrysalis-i/test/vincent-repertoire.test.mjs)
- The public writer experiment used a Document containing `A🌱BC`. The requested retained fragment was the middle scalar interval `[1,3)`, yielding fragment `🌱B` and source `AC`. Assembly refused the point seed on an existing Text Block and refused suffix transfer with that fragment because it was not the actual suffix. Both refusals left revision zero. Separate native Assembly, replacement and point commands produced the three recorded publications below. One Undo removed only the point and left the source shortened. [Assembly](https://github.com/argimenes/mutable-os/blob/299f33ce04c1464de829b4ccbbec977affafb77f/metamorphosis/chrysalis-i/sdk/records.ts#L119-L153) · [Public Standoff writer](https://github.com/argimenes/mutable-os/blob/299f33ce04c1464de829b4ccbbec977affafb77f/metamorphosis/chrysalis-i/sdk/standoff.ts#L116-L139)

| Publication | Source text | Retained fragment | Source points |
| --- | --- | --- | --- |
| 1, place fragment | `A🌱BC` | `🌱B` | 0 |
| 2, replace source | `AC` | `🌱B` | 0 |
| 3, associate point | `AC` | `🌱B` | 1 |

The historical command restores a copy with provenance and keeps the retained fragment. Its unwrite operation uses one bounded structural transaction. The Human Architect held Ghost Text authoring and coupled note retirement after reviewing the writer gap, then approved exact preservation-only adoption of the saved fragment and point. [V1 Unwrite and Restore](https://github.com/argimenes/mutable-os/blob/3a6e3a7f3cb9d3f13da5476737db5930755f35ba/src/features/ghosts/commands.ts)

## Glossary

- [Scalar gap](../../ontology/glossary.md#term-text-gap) — A zero-based boundary between Unicode scalars from a Text Block's start.
- [Assembly](../../ontology/glossary.md#term-assembly) — One admitted structural operation under the native Document writer.
