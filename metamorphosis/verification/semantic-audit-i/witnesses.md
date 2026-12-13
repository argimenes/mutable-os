# Historical Research Witness Register

**AS-IS · Selected for later tracing.** The sources are original exports in [GX and DX](authority-register.md). Array indices are zero-based within each named export file. Most historical files have only one line, so the index or JSON pointer narrows the source location. Historical Text positions below are zero-based, Block-local indices with an inclusive terminal character for these specimens. These short ASCII or BMP passages do not settle general Unicode conversion. IDs for the exported Text root, generated Block, property and graph target are recorded separately.

<a id="w01-florence"></a>

## W01 · Florence

Agent `671ee7e7-ae1b-4a5a-9591-b40203d5108f` (`agents.json[214]`) is a Place. `type_of_agent.json[10]` links City `8dfdf246-3c8f-41d6-9dc0-b3ca6238e1f2`. The Cardinal passage W02 has Florence under property `9897acad-1ade-4b36-879e-ab76d5bf645d`, and its Claim records Florence in the Object role. `datapoint_at_place.json[0]` links a different observation to the same city GUID. The Landucci footnote of 28 April 1468 refers to the same Agent as “Firenze” through property `27414658-d129-4e81-a521-64e68634b944` in Block `d8de5e1c-c290-48a8-87be-30656f4b9c8a` at [36, 42]. This gives an ordinary referent with two named forms, “Florence” and “Firenze,” backed by authored references. Its curated alias records are absent from the located graph exports. The historical alias writer provides the model for recovering that part of the witness. [Agent export](https://github.com/argimenes/codex-data/blob/6d111994dfd87a8a21b91d2451b486bf90e0232d/graph/nodes/agents.json#L1) · [Firenze footnote](https://github.com/argimenes/codex-data/blob/39760b838db528a57a3744392e0348e7b00af9f4/data/luca-landucci_diary/1468-04-28-footnote-1-%5Bf18144cf%5D.json#L1) · [Alias writer S06](specimens.md)

<a id="w02-cardinal-of-mantua"></a>

## W02 · Cardinal of Mantua

Claim `52b3f0ab-f516-4fa3-bc62-6673565236ed` (`claims.json[112]`) has five distinct Agent endpoints in `acted_in_claim.json[253..257]`. In export order they are AccordingTo Luca Landucci, To Rome, From Mantua, Object Florence and Subject Francesco Gonzaga. Type Concept `f5b87108-ce50-4b3c-b9e9-8b9633f67f81` and Time `e07db5af-f014-474d-8ea4-5f69142d60d2` join through `type_of_claim.json[129]` and `claim_at_time.json[83]). The export order is evidence of this file's sequence only.

The 5 Dec 1480 entry root is `b7dcbc8d-09c3-4c15-8648-b5a5684bf263`, child `ab6693aa-0130-442c-9157-4e3cb9979ae8`, Claim property `151c1f0b-aabc-4881-b3a6-bb6e8fc22afe`. Its Claim mark extends across the participant mentions. This is an n-ary statement with a date and witness that can be traced independently. [Original Text export](https://github.com/argimenes/codex-data/blob/39760b838db528a57a3744392e0348e7b00af9f4/data/luca-landucci_diary/1480-12-05-%5Bb7dcbc8d%5D.json#L1) · [S18–S19](specimens.md)

<a id="w03-landucci-traits"></a>

## W03 · Landucci Traits

- **Goldsmith.** Claim `8b9429e0-639a-44af-8ea5-80ac47058529` (`claims.json[156]`) has AccordingTo Luca Landucci `5d9cbd12-a35b-4b1c-9130-36c6786145b2` and Subject Bernardo della Zecca `201f7063-5642-42a1-98bb-8d0d4bb4993d` in `acted_in_claim.json[355..356]`. The same-name Concept is `b61690e1-abfc-4c9f-8540-841a9fb8ba66` (`type_of_claim.json[297]`). Time is W04 (`claim_at_time.json[126]`). A portable mark with this Claim GUID was not located in DX. [Prior import observation](../../../docs/development/MUTABLE_LEGACY_IMPORT_PHASE_2_QUALIFICATION_REPORT.md) · [S20](specimens.md)
- **Savonarola.** Two separately identified statements name the same Subject `ac0ccc35-38e8-408c-9be3-055915fcbfe4`. The “true prophet” Claim `c7153db2-a3fc-4596-866d-7dee2f9c090a` has AccordingTo “All thoughtful people (according to Landucci)” (`claims.json[353]`, `acted_in_claim.json[872..873]`). The “no prophet” Claim `c35bd8ce-c5dd-4fc0-8024-2884818101b7` has AccordingTo Landucci (`claims.json[454]`, `acted_in_claim.json[1000..1001]`). Both have typed Concepts and joined Times. The portable entries dated 5 May 1497 and 19 Apr 1498 carry their respective Trait references, with Property IDs `932d6772-6de9-4cfe-bdbe-984172e249b7` and `cbaabae8-d411-443c-8fed-b0412b28b798`. The first Time join says 27 May 1471 and the second 9 Apr 1498. Preserve both date sources and resolve their relation before giving either Claim a plot date. Divergent assessments are evidenced here. A claim of pure logical contradiction would require the speakers' contexts. [1497 Text export](https://github.com/argimenes/codex-data/blob/39760b838db528a57a3744392e0348e7b00af9f4/data/luca-landucci_diary/1497-05-05-%5Bc00c5b26%5D.json#L1) · [1498 Text export](https://github.com/argimenes/codex-data/blob/39760b838db528a57a3744392e0348e7b00af9f4/data/luca-landucci_diary/1498-04-19-%5B2e8cde76%5D.json#L1)

<a id="w04-shared-time-and-overlapping-annotation"></a>

## W04 · Shared Time and overlapping annotation

The 27 May 1471 root `f09d58a3-aab0-429d-b797-eaa6e1494fb6` contains Text Block `5407cce3-bbed-422f-9480-6f054aca4a67`. It has date property `bb8613a5-aeac-46f2-bad5-72b73d949328` at [0, 7] and superscript `6d18d983-f5ac-4795-afce-40621f0a1f5d` at [2, 3]. Claim mark `d8dbf86d-886a-48ce-947d-64c5d63a7cbf` at [20, 65] targets Claim `02ff47d9-b3f1-43c4-b63b-9acc927c1537`, which joins Time `d698e5d7-7df8-4a21-80f2-0fbce696fa0b` in `claim_at_time.json[11]`. That same Time is the target of the date property and the goldsmith Claim's qualifier. The raw expression `On       1471/May/27 --:--:--` and null minute/second survive in `times.json[29]`. The export has no Hour key.

Inside the Claim extent, property `c56cfafe-551c-47c0-9d60-efb9b94993c9` at [24, 39] references the copper ball and `a9850c81-febd-4085-a15a-da3a98473087` at [45, 50] references Text `e9887d2a-55b3-4f4d-a63d-8e598f4cd27c`, a footnote discussing dating disagreement. This is a link to another text, with no evidence of live transclusion. [Original Text export](https://github.com/argimenes/codex-data/blob/39760b838db528a57a3744392e0348e7b00af9f4/data/luca-landucci_diary/1471-05-27-%5Bf09d58a3%5D.json#L1) · [Footnote](https://github.com/argimenes/codex-data/blob/39760b838db528a57a3744392e0348e7b00af9f4/data/luca-landucci_diary/1471-05-27-footnote-1-%5Be9887d2a%5D.json#L1) · [S21–S22](specimens.md)

<a id="w05-landucci-and-the-diary"></a>

## W05 · Landucci and the Diary

MetaRelation `bde58f0d-5f61-44b6-8a92-96dccc412565` (`meta-relations.json[10]`) links the Diary of a Florentine Agent `c69676fc-9d0b-44b4-ad82-1287c17e1621` with `IsDominant: false` and Landucci with `IsDominant: true` (respectively `agent_is_related_metarelation.json[20]` and `[21]`). Type `1a1c235d-b107-4314-8889-5b444acb5a54` is “writer / text” (`type_of_metarelation.json[301]`). There is no matching Time edge in the published MetaRelation Time file. The Diary Agent is a graph referent and the individual diary Text exports have their own IDs. [S23](specimens.md)

<a id="w06-authored-workspace-and-document-template"></a>

## W06 · Authored Workspace and Document template

Workspace `e509ad4b-d145-44ae-8014-c6dd85c62cef` carries two Document Windows and presentation properties. Its Medieval Document entry uses the separately authored Document template with an image, positioned container and text child. The template's root has no persisted ID. Preserve the Window ID `8dc42b16-5913-460d-a178-90efd06e9581` and Workspace entry ID `934c9a3e-622c-4e91-a638-d7c501082166` without assigning either as the template's own ID. [Template](https://github.com/argimenes/codex-data/blob/39760b838db528a57a3744392e0348e7b00af9f4/data/templates/medieval.json) · [Workspace](https://github.com/argimenes/codex-data/blob/39760b838db528a57a3744392e0348e7b00af9f4/workspaces/template-test.json#L1) · [S24](specimens.md)

The saved Poe reading, Document `5de5c3e7-983d-4467-829e-46cbdbe52b53`, supplies a fuller Block-tree witness from the pre-reconstruction editor. Its authored layout wraps two document tabs and pages and includes a Grid, an Image and 40 Standoff editor Blocks. Its 14 August 2025 source commit describes testing document saves. The historical text is by Poe. The evidence here concerns the 2025 arrangement of its reading. [Saved Document](https://github.com/argimenes/codex-data/blob/b544ed4b22558245cbb1f210a8ea08e93abc00a5/data/edgar-allan-poe/masque-of-the-red-death-%5B1c48f303%5D.json#L1)

<a id="w07-external-workspace-binding"></a>

## W07 · External Workspace binding

The second Window in W06, `2158cec1-67d6-4107-9c51-e132db32c588`, contains a Document placeholder `06b5e53b-b519-4b40-b285-8a4b437472f4` with external-load metadata and no children. The stored path targets `luca-landucci_diary/1471-09-23-[4f667994].json`. Its source root ID is `4f667994-9cfb-49c2-a3d4-a569a3215753`. The reader substitutes the source DTO before rebuilding. The placeholder and source IDs are distinct. This is the witnessed compositional relationship. A fully live or rename-stable transclusion has no verified historical record here. [Target Text](https://github.com/argimenes/codex-data/blob/39760b838db528a57a3744392e0348e7b00af9f4/data/luca-landucci_diary/1471-09-23-%5B4f667994%5D.json#L1) · [S16 and S25](specimens.md)

<a id="w08-hangings-in-florence"></a>

## W08 · Hangings in Florence

Observation `5a0b0323-87a5-41ff-abf9-790b566284b7` (`data-points.json[0]`) names an execution and records value string `1`. It belongs to DataSet `18051e50-0131-40a1-b107-490712ddb544` (`part_of_dataset.json[0]`) and uses the Person Concept `312adf1e-37dd-4778-bf0c-71a63cee3d14` as its measurement unit (`datapoint_measured_in.json[0]`). This verifies independent observation, set and unit identities. [Observation export](https://github.com/argimenes/codex-data/blob/6d111994dfd87a8a21b91d2451b486bf90e0232d/graph/nodes/data-points.json#L1)

<a id="w09-a-cited-fatherson-association"></a>

## W09 · A cited father/son association

The 4 September 1462 root `a9d8331f-4b4f-4c57-8a33-e57b6302c890` and Block `a6959c63-c33a-45ee-9265-30aa3b25b925` carry property `7da03c91-4acf-4a47-b93d-012abff2247e` at [33, 48] over “son of Francesco”. Its target is MetaRelation `5f38040c-5607-447b-af2b-ef62db6cc9bc` (`meta-relations.json[7]`). The endpoint roles are preserved as `IsDominant: false` for Francesco and `IsDominant: true` for Francesco's father in `agent_is_related_metarelation.json[14..15]`. The type is “parent / child” at `type_of_metarelation.json[72]`. The same assertion GUID survives in the sampled SQLite Cabinet as a RelationAssertion with both role incidences. This is evidence for a mark citing a relationship as an independently inspectable object. [Original Text](https://github.com/argimenes/codex-data/blob/39760b838db528a57a3744392e0348e7b00af9f4/data/luca-landucci_diary/1462-09-04-%5Ba9d8331f%5D.json#L1) · [S36](specimens.md) · [Comparative finding](realignment-rerun.md#3-use-a-mark-as-a-citation-to-a-relationship)

## Glossary

- [Witness](../../ontology/glossary.md#term-witness) — An identified historic record selected for comparison.
- [Document](../../ontology/glossary.md#concept-document) — An identifiable authored container. A portable Text export can use a different root form.
- [Standoff Property](../../ontology/glossary.md#concept-standoff-property) — An independently identified authored annotation.
- [Position / Range](../../ontology/glossary.md#concept-position) — The shown historical ranges use zero-based local indices. Their terminal character is included in the selected reading.
