---
id: CORE-EDITOR-OPERATIONS
model: TO-BE
status: proposed-for-review
operations: [ED01, ED02, ED03, ED04, ED05, ED06, ED07, ED08, ED09, ED10, ED11, ED12, ED13, ED14, ED15, ED16, ED17, ED18, ED19]
invariants: [EI01, EI02, EI03, EI04, EI05, EI06]
verification: [ET01, ET02, ET03, ET04, ET05, ET06, ET07, ET08, ET09, ET10]
---
# Core editor operation contracts

Every operation below inherits the admission and publication rules in this section. Each table supplies its purpose (the operation heading), owner, inputs, preconditions, relevant state, algorithm, affected and untouched objects, postconditions, annotation, selection, geometry and semantic consequences, history, notifications, failures, complexity, witnesses and verification. These are reconstruction proposals. The witness column points to concrete behaviour and its limits.

**Admission.** Resolve the scoped resource, Block or placement, actual input owner, permission, occurrence selection if used, typed boundaries and expected versions. Stage the change plus inverse. Validate affected records and dependencies before exposing any part of it. A stale version, retired target or rejected policy leaves the previous state intact and returns a reason with a recoverable selection. A true no-op publishes no revision or history. Replacing identical characters can still change authored annotations or their origin; compare the intended effects before declaring a no-op.

**Publication and notifications.** One accepted command advances the affected owner revision, marks its Document dirty and records one invertible action (typing coalescence belongs to history policy). Publish the changed Block IDs, before/after revisions, splices or structural maps and property deltas. Notify only subscribers whose data changed. A property-only change has no text splice; a placement move has no semantic membership delta unless domain data changed. Mutable commands never need to save the file as part of typing. Initiating and peer selections have distinct owners. A selection or decoration alone records no authored history. Every row's affected-state and geometry fields specify its invalidation scope. Inactive viewers are allowed to reread on demand. [Input, occurrence and invalidation layers](core-editor-occurrences.md)

**Cost notation** counts inserted/deleted units k/d, touched endpoint owners e, relevant overlaps/dependencies h, displaced suffix work s, and affected structural records b. When an operation actually requests containment, add the cost of scanning the Block’s P resident Properties and their local segments. Count h matches/dependencies separately. For boundary lookup count the relevant inverse-array entries. Include the cost of removing or retargeting entries during repair. Include text copying, segmentation context, affected mounts and dirty line/fragment output where applicable. [Direct-reference baseline](core-editor.md#containment) These are work factors, not timing promises. A current fallback can traverse a full affected paragraph or its property vector. The reconstruction must justify and count such passes. [Static costs and measurement controls](../verification/core-editor-workloads.md) · [Detailed mapping and splice pseudocode](core-editor.md)

### Three algorithms used by the contracts

**Map a range for replacement.** Let P cover [u,v) and edit [a,b) insert k slots. Work at the old revision. For a pure insertion, map u at the insertion past the added text unless its start grows; map v at the insertion before the added text unless its end grows. For a consuming edit, intersect [u,v) separately with the surviving prefix [0,a) and suffix [b,n). Map suffix gaps by k−(b−a). With both pieces use their outer bounds. With one piece use that piece. With neither invoke the declared retire, pin or correction policy and retain any required historical proof. Only a type-authorised correction may deliberately cover replacement wording. Rebuild the local first/last bindings, then update inverse buckets. When current coverage is needed, scan the Block’s master Properties against the appropriate old or new coordinates, even if bindings stayed fixed. Handle point affinity separately. [Worked intervals](core-editor.md)

**Split an extent at g.** Produce left intersection with [0,g) and right intersection with [g,n); translate right gaps by −g. A wholly right extent moves to the right Block's scope with a recorded identity map. A strictly crossing span can keep its original occurrence as the left local segment plus a fresh right ID linked to its origin. If a scholarly group already has an independent ID, keep the group ID and replace its affected segment membership through its owner. When the group owner is external, emit a proposed mapping and keep its original proof. For a point at g, before-affine belongs at the left end and after-affine at the right start. For a merge use the left length as the right-side offset. Preserve distinct IDs on merge; resolve scope collisions with an explicit map. An opaque type preserves its original payload and provenance. If splitting its mandatory semantics cannot be represented, reject or require an explicit loss-aware transformation.

**Recover a safe selection.** Transform anchor and head separately. Preserve anchors outside the edit. For a point enclosed by removed text, use its declared association to the beginning or end of replacement. For a new user caret stranded inside a grapheme by joining neighbouring text, resolve to the nearest legal grapheme edge in the command's travel direction (backward toward the leading edge, forward toward the trailing edge). Keep the exact scalar boundary for versioned scholarly coordinates. Retain visual affinity at wraps when meaningful. Re-resolve DOM addresses in the destination occurrence after it reconciles. If an endpoint's Block vanished and there is no admitted structural map, return a qualified unresolved bookmark; do not guess another passage.

<a id="ed01"></a>
### ED01 · Insert character

| Contract field | Insert character |
|---|---|
| Owner | Block |
| Inputs and preconditions | One committed user character at gap g or directed selection; entire input is one extended grapheme, possibly several scalars. |
| Algorithm | Resolve g, or remove the selected range; insert all scalars in one splice. Use the checked post-edit grapheme boundary for the caret. |
| Affected and untouched state | Inserted Cells and their neighbours; edge-growth owners. Surviving Cells keep identity. |
| Annotation and semantic consequences | Default excluded edges; an interior insertion extends coverage. Qualify affected wording and adjacent token boundaries. |
| Selection and geometry | Collapse after inserted grapheme; invalidate its line and subsequent reflow. |
| History, failure and recovery | One inverse removes the exact scalar count and restores overwritten material. Reject unsupported boundaries before altering source. |
| Cost | k+d+e+h+s; one admitted event irrespective of UTF-16 width. |
| Witnesses | [W52](../archaeology/core-editor-lineage.md#w52) · [W53](../archaeology/core-editor-lineage.md#w53) |
| Verification | Insert 😀 between A and B, Undo returns AB, leaving B and its SPAN alive. |

<a id="ed02"></a>
### ED02 · Insert text

| Contract field | Insert text |
|---|---|
| Owner | Block |
| Inputs and preconditions | String plus g or a selection; allow many graphemes and inline soft breaks supported by this Block. |
| Algorithm | Validate the entire string; allocate a batch; map the selected interval once. Route paragraph separators through explicit structural paste or split policy. |
| Affected and untouched state | Inserted units, deleted selection, touched endpoints and shifted suffix addresses. Other Blocks untouched. |
| Annotation and semantic consequences | Map pre-existing spans once; additions do not implicitly inherit semantic membership from an edge. |
| Selection and geometry | Caret after batch; measure affected wrapped lines once per mount. |
| History, failure and recovery | One inverse carries original slice and property states. A disallowed separator or malformed input rejects the batch. |
| Cost | k+d+e+h+s; no k repetitions of a paragraph scan. |
| Witnesses | [W52](../archaeology/core-editor-lineage.md#w52) · [W53](../archaeology/core-editor-lineage.md#w53) |
| Verification | Insert three graphemes including a ZWJ sequence, compare with numeric oracle and count one history entry. |

<a id="ed03"></a>
### ED03 · Delete character

| Contract field | Delete character |
|---|---|
| Owner | Block |
| Inputs and preconditions | An explicitly identified visible grapheme in B at r; programmatic scalar surgery requires declared scalar intent. |
| Algorithm | Find both legal edges, save the preimage, splice to empty. Re-evaluate the new join for grapheme validity. |
| Affected and untouched state | Covered Cells retire; surviving neighbours and affected bindings reconnect. Other occurrences retain their own objects. |
| Annotation and semantic consequences | Clamp surviving ranges, retire fully consumed ordinary ranges, preserve pin-policy points. Flag semantic overlap. |
| Selection and geometry | Collapse at cut, with grapheme-safe caret mapping; invalidate adjacent shaping and wrap. |
| History, failure and recovery | Inverse restores exact spelling and previous IDs. Stale identification fails; repeated words cannot select a substitute. |
| Cost | d+e+h+s plus local segmentation context. |
| Witnesses | [W51](../archaeology/core-editor-lineage.md#w51) · [W53](../archaeology/core-editor-lineage.md#w53) |
| Verification | Delete e plus combining acute as one gesture, undo and compare the original decomposed sequence. |

<a id="ed04"></a>
### ED04 · Delete range

| Contract field | Delete range |
|---|---|
| Owner | Block or common Document for a multi-Block selection |
| Inputs and preconditions | Directed anchor/head, writable contiguous path and matching versions; normalise bounds only for mutation. |
| Algorithm | Empty range is a no-op. Save selected units and clipped membership. For one Block splice once. Across Blocks join surviving prefix/suffix and remove only admitted intervening placements. |
| Affected and untouched state | Selected ranges, affected Blocks/placements and their dependencies. Outside siblings and independent referenced resources survive. |
| Annotation and semantic consequences | Apply each point/extent policy independently. Cross-owner evidence retains original proof; protected content prevents partial deletion. |
| Selection and geometry | Collapse at first surviving gap; map peer endpoints individually. Reflow joined area. |
| History, failure and recovery | One inverse restores direction, removed topology and properties. Abort whole intent at unsupported embedded boundaries. |
| Cost | d+e+h+s+b; history proportional to removed material. |
| Witnesses | [W53](../archaeology/core-editor-lineage.md#w53) · [W56](../archaeology/core-editor-lineage.md#w56) |
| Verification | Delete backward selection spanning two paragraphs with a protected embed, then repeat on writable text; verify all-or-none. |

<a id="ed05"></a>
### ED05 · Backspace

| Contract field | Backspace |
|---|---|
| Owner | Block or Document at a join |
| Inputs and preconditions | Caret or selection and occurrence direction; valid grapheme segmentation at current revision. |
| Algorithm | Delete selected range if nonempty. Otherwise find previous grapheme in logical editing order. At Block start request compatible previous-Block join; at document start do nothing. |
| Affected and untouched state | Previous grapheme or two participating Block edges. No sweep of earlier paragraphs. |
| Annotation and semantic consequences | Use deletion or join policy, including affected tokens and source proofs. |
| Selection and geometry | Place caret at beginning of deleted grapheme or join seam; invalidate wrap from seam. |
| History, failure and recovery | One inverse for actual change. Unsupported/protected join leaves caret and history intact. |
| Cost | d+e+h+s, plus admitted join if required. |
| Witnesses | [W53](../archaeology/core-editor-lineage.md#w53) · [W54](../archaeology/core-editor-lineage.md#w54) · [W56](../archaeology/core-editor-lineage.md#w56) |
| Verification | Backspace after אֶ removes both scalars; at the first document gap the dirty state stays unchanged. |

<a id="ed06"></a>
### ED06 · Forward delete

| Contract field | Forward delete |
|---|---|
| Owner | Block or Document at a join |
| Inputs and preconditions | Caret/selection and current adjacent slot. |
| Algorithm | Delete selected range if present, otherwise the next grapheme. At Block end request next compatible Block join; at document end do nothing. |
| Affected and untouched state | Following grapheme or next compatible Block; leading prefix Cells survive. |
| Annotation and semantic consequences | Equivalent annotation mapping to deletion of the same interval by selection. |
| Selection and geometry | Keep caret at the logical cut; when the visual edge is ambiguous retain affinity. Reflow changed lines. |
| History, failure and recovery | Inverse restores named interval and old selection. Do not silently delete a protected following specialist Block. |
| Cost | d+e+h+s plus supported join. |
| Witnesses | [W53](../archaeology/core-editor-lineage.md#w53) · [W54](../archaeology/core-editor-lineage.md#w54) · [W56](../archaeology/core-editor-lineage.md#w56) |
| Verification | Delete 👩‍🔬 from its left; at a protected widget verify rejection and no history. |

<a id="ed07"></a>
### ED07 · Replace range

| Contract field | Replace range |
|---|---|
| Owner | Block or Document for structural replacement |
| Inputs and preconditions | [a,b), replacement text, selection direction and expected revision; one intent. |
| Algorithm | Read old slice and boundary owners, build prefix + replacement + suffix, map all policies against that single change and publish. Preserve interior survivors only as policy allows. |
| Affected and untouched state | Removed and introduced Cells, exterior bindings at cut, intersecting dependencies. Unrelated definitions untouched. |
| Annotation and semantic consequences | Full consumption can retire, pin or accept a declared correction. No automatic transfer of Entity target to new text. |
| Selection and geometry | Collapse after inserted material. Peer anchors on opposite sides use their declared affinities. Reflow from earliest changed line. |
| History, failure and recovery | Invert complete replacement including retired metadata. Reject stale base; avoid two separately observable delete/insert commits. |
| Cost | k+d+e+h+s; plus b for structural content. |
| Witnesses | [W53](../archaeology/core-editor-lineage.md#w53) · [W56](../archaeology/core-editor-lineage.md#w56) · [W57](../archaeology/core-editor-lineage.md#w57) |
| Verification | Replace the only occurrence of an Entity name with a different name. Assert old membership is retired or explicitly under review. |

<a id="ed08"></a>
### ED08 · Paste text

| Contract field | Paste text |
|---|---|
| Owner | Block, Document when paragraphs are created |
| Inputs and preconditions | Plain-text clipboard representation, selected destination and captured revision. |
| Algorithm | Decode once. Apply explicit line-ending policy. Split paragraphs for multi-paragraph paste; preserve intentional empty paragraphs and route a soft break through the Block capability. Admit one replacement. |
| Affected and untouched state | Destination, new paragraphs, touched selection. Clipboard source keeps identity and history. |
| Annotation and semantic consequences | Retain eligible destination styling; ordinary plain text supplies no foreign semantic targets. |
| Selection and geometry | Place caret after pasted text before surviving suffix. Reflow affected paragraphs. |
| History, failure and recovery | One Undo restores structure and selection. Reject changed destination after an async clipboard read. |
| Cost | k+d+e+h+s+b; native addresses allocated only for mounted output. |
| Witnesses | [W54](../archaeology/core-editor-lineage.md#w54) · [W56](../archaeology/core-editor-lineage.md#w56) |
| Verification | Paste CRLF text with a trailing empty paragraph over a backward selection and Undo once. |

<a id="ed09"></a>
### ED09 · Paste structured content

| Contract field | Paste structured content |
|---|---|
| Owner | Destination Document and affected Blocks |
| Inputs and preconditions | Typed fragment, owner scope and selected destination. Validate schema, IDs, references, placement constraints and permission before admission. |
| Algorithm | Decode and check fragment; allocate and remap local IDs once per source object, preserve authorised external references and origin. Splice fragment plus surviving suffix; attach dependencies in same commit. |
| Affected and untouched state | Inserted structure, referenced local definitions and clipped destination ranges. Source stays independent. |
| Annotation and semantic consequences | Incoming annotations keep internal relationships; distinguish unsupported inert content, missing targets and irrecoverable malformed data. No inference from identical labels. |
| Selection and geometry | Caret at end of inserted content in last editable Block. Reconcile mounted topology and local geometry. |
| History, failure and recovery | Single structural inverse removes introduced definitions only when owned by the operation. Reject cycles, stale base or unsupported required structure with no partial paste. |
| Cost | Size of fragment and reference closure + d+e+h+s+b. |
| Witnesses | [W56](../archaeology/core-editor-lineage.md#w56) · [W57](../archaeology/core-editor-lineage.md#w57) |
| Verification | Paste a nested annotated fragment twice; IDs differ across pastes, shared definition within each paste is preserved. |

<a id="ed10"></a>
### ED10 · Split Text Block

| Contract field | Split Text Block |
|---|---|
| Owner | Document structural authority |
| Inputs and preconditions | Writable B, gap g, parent/placement and type-approved split policy. |
| Algorithm | Retain B for prefix; allocate sibling C for suffix; map points at seam by affinity; transfer wholly contained ranges; establish segment mapping for crossing ranges. Validate resulting owners. |
| Affected and untouched state | B, C, parent and affected placements/segments. External identities stay scoped to their original owner. |
| Annotation and semantic consequences | Formatting may split into linked-origin pieces. Group a scholarly range only through an admitted group owner; otherwise preserve unresolved/historical evidence for review. |
| Selection and geometry | Caret at C:0 for Enter. Peer gaps on seam follow affinity; remeasure both occurrences. |
| History, failure and recovery | Inverse restores original Block, properties, placements, selections and seam map. Reject incompatible parent or protected child. |
| Cost | Suffix transfer/remap + e+h+b and affected mounts; no workspace search for citations. |
| Witnesses | [W53](../archaeology/core-editor-lineage.md#w53) · [W56](../archaeology/core-editor-lineage.md#w56) · [W57](../archaeology/core-editor-lineage.md#w57) |
| Verification | Split a cited range across a combining-safe seam, resolve old version and both new local segments. |

<a id="ed11"></a>
### ED11 · Merge Text Blocks

| Contract field | Merge Text Blocks |
|---|---|
| Owner | Document structural authority |
| Inputs and preconditions | Two adjacent compatible editable Block placements in author order, versions and join policy. |
| Algorithm | Keep left identity and prefix length n. Move right logical units into left; map right gap x to n+x; retire the right placement per ownership rules. Record origin/version mapping. |
| Affected and untouched state | Left and right content/placement as ownership permits, parent, moved segments. Other placements of a shared target cannot silently acquire destructive edits. |
| Annotation and semantic consequences | Adjacent semantic properties remain distinct even with equal type and value. Rejoin previously split segments only with identity and authority proof. |
| Selection and geometry | Active caret at n for join; peer anchors from right map through seam. Reflow affected paragraph. |
| History, failure and recovery | Undo recovers both original IDs/metadata and attribution. Reject ambiguous shared-content or incompatible specialist join pending explicit detached copy. |
| Cost | Right-side text/segments + seam inspection + b; fan-out to affected occurrence set. |
| Witnesses | [W56](../archaeology/core-editor-lineage.md#w56) · [W57](../archaeology/core-editor-lineage.md#w57) |
| Verification | Merge two mentions of the same person with distinct evidence IDs. Undo restores both Blocks and both IDs. |

<a id="ed12"></a>
### ED12 · Move text

| Contract field | Move text |
|---|---|
| Owner | Common admitting Document; multi-owner move outside baseline |
| Inputs and preconditions | Source range and target gap (each with revision), move/copy intent, same admitted owner and supported structure. |
| Algorithm | Capture once; target within source or at its own seam is a no-op for a same-Block move. Remove then insert in one plan; for a later same-Block target subtract removed length. Preserve eligible whole IDs; clip partial fragments under declared policy. |
| Affected and untouched state | Both intervals plus dependent records. Same-document move carries wholly contained authored annotations; external sources are unchanged. |
| Annotation and semantic consequences | Partial scholarly membership retains provenance and requests review. A copy allocates fresh occurrence IDs; never apply disguised copy semantics to a move. |
| Selection and geometry | Select moved extent in destination for drag, or collapse to its end for explicit move command. Reflow both sites. |
| History, failure and recovery | Inverse moves content back with previous placements and ranges. Unsupported cross-owner move fails; explicit copy is a separate choice. |
| Cost | d+k+e+h+s across the two sites, plus topology when needed. |
| Witnesses | [W53](../archaeology/core-editor-lineage.md#w53) · [W56](../archaeology/core-editor-lineage.md#w56) |
| Verification | Move bc in abcde to original end → adebc. Undo recovers origin; duplicate labels cannot redirect target. |

<a id="ed13"></a>
### ED13 · Move Block

| Contract field | Move Block |
|---|---|
| Owner | Owning composition/Document |
| Inputs and preconditions | Placement, old parent, destination/ordinal, relevant revisions and permissions. |
| Algorithm | Check destination constraints and cycle/ownership rules. Detach and reinsert placement as one structural edit; preserve Block content identity. Recompute only dependent ordering. |
| Affected and untouched state | Old/new parents, moved placement and any derived order. Text, standoff extents and original evidence stay intact. |
| Annotation and semantic consequences | References by Block ID still resolve. Location-dependent or authored reading-order relationships may need review. |
| Selection and geometry | Preserve local selection if mount survives; otherwise remap by Block/gap in the destination. Invalidate placement geometry. |
| History, failure and recovery | Inverse restores parent and ordinal. Reject cycles, stale parent or forbidden move. |
| Cost | b plus ordering/dependency and mount costs; no character splice. |
| Witnesses | [W54](../archaeology/core-editor-lineage.md#w54) · [W56](../archaeology/core-editor-lineage.md#w56) |
| Verification | Move a paragraph with two occurrences; a citation to its Block resolves while its old layout becomes invalid. |

<a id="ed14"></a>
### ED14 · Create standoff property

| Contract field | Create standoff property |
|---|---|
| Owner | Block for occurrence; associated definition owner when required |
| Inputs and preconditions | Type, value, attributes, nonempty valid extent(s), target and optional existing definition. |
| Algorithm | Validate type and scope; allocate distinct ID, admit fields and ordered segments, attach endpoint references on mounted representations. Existing definition is reused by ID only. |
| Affected and untouched state | One occurrence and two endpoint memberships per segment; coincident existing property is untouched. |
| Annotation and semantic consequences | Membership inventory changes only for types that establish membership. Record authored or analytical provenance. |
| Selection and geometry | Retain selection; mark only new decoration footprint, or reflow if type changes metrics. |
| History, failure and recovery | Inverse removes exactly this new occurrence. Invalid range, required missing target or unsupported cross-owner group rejects. |
| Cost | Master collection append, endpoint-array attachments per segment and affected projections. |
| Witnesses | [W51](../archaeology/core-editor-lineage.md#w51) · [W53](../archaeology/core-editor-lineage.md#w53) · [W56](../archaeology/core-editor-lineage.md#w56) |
| Verification | Create two identical extents with different targets, remove one and observe the other intact. |

<a id="ed15"></a>
### ED15 · Remove standoff property

| Contract field | Remove standoff property |
|---|---|
| Owner | Block or admitted group owner |
| Inputs and preconditions | Property ID, owner, expected revision and lifecycle policy. |
| Algorithm | Resolve ID, save prior record, detach inverse memberships, retire live occurrence. Preserve historical proof for pinned references. |
| Affected and untouched state | Named property, its buckets and occurrence-specific decorations. Shared definition, text and adjacent ranges survive. |
| Annotation and semantic consequences | Update membership only for this typed removal; an existing Claim remains owned by its authority. |
| Selection and geometry | Keep caret/selection. Release shapes and reflow only metric-affecting style. |
| History, failure and recovery | Inverse restores record with original ID and fields. Already removed ID reports gone/no-op without duplicate history. |
| Cost | Segments + dependent memberships and mounted shapes. |
| Witnesses | [W51](../archaeology/core-editor-lineage.md#w51) · [W55](../archaeology/core-editor-lineage.md#w55) · [W56](../archaeology/core-editor-lineage.md#w56) |
| Verification | Remove one coincident annotation and Undo; check stable other ID and no text mutation. |

<a id="ed16"></a>
### ED16 · Change property boundary

| Contract field | Change property boundary |
|---|---|
| Owner | Owning Block or segment-group authority |
| Inputs and preconditions | Property/segment ID, proposed typed endpoints, old revision and meaningful type policy. |
| Algorithm | Check validity and ordering, remove old bucket links, bind new ones, record old and new proof or assessment. Transition range↔point only by explicit conversion. |
| Affected and untouched state | Chosen segment, old/new endpoint owners and dependent projections. Other overlapping segments keep their IDs. |
| Annotation and semantic consequences | Changed coverage can invalidate semantic review while text is unchanged. Preserve previous coverage and provenance. |
| Selection and geometry | Keep editor selection unless command requests focus; invalidate union of old/new shape footprints. |
| History, failure and recovery | Inverse restores earlier bound and review state. Reject wrong owner, crossed bounds or ambiguous conversion. |
| Cost | Changed segments + overlap consumers + rendered fragments. |
| Witnesses | [W51](../archaeology/core-editor-lineage.md#w51) · [W53](../archaeology/core-editor-lineage.md#w53) · [W56](../archaeology/core-editor-lineage.md#w56) |
| Verification | Move a mention start across a word with same end Cell; require new coverage review. |

<a id="ed17"></a>
### ED17 · Change property attributes

| Contract field | Change property attributes |
|---|---|
| Owner | Property owner or separate definition authority for definition edits |
| Inputs and preconditions | ID plus typed patch; expected revision. Distinguish occurrence fields from shared definition fields. |
| Algorithm | Validate field types/references; preserve unknown fields; compute changed fields. Apply only admitted patch, short-circuit identical values. |
| Affected and untouched state | One record and subscribers of changed fields. Characters and endpoints remain stable. |
| Annotation and semantic consequences | Colour changes redraw style; target changes update membership and attribution; semantic assertion changes require review. |
| Selection and geometry | Keep selection. Geometry reused for paint-only change; invalidate metrics only if typography changes. |
| History, failure and recovery | Undo restores prior field values, including absent fields. Invalid target or field rejects atomically. |
| Cost | Patch size + genuinely dependent occurrences; no text walk for a colour. |
| Witnesses | [W55](../archaeology/core-editor-lineage.md#w55) · [W56](../archaeology/core-editor-lineage.md#w56) |
| Verification | Change a colour, then retarget a mention. Assert only the second changes membership inventory. |

<a id="ed18"></a>
### ED18 · Create point annotation

| Contract field | Create point annotation |
|---|---|
| Owner | Block |
| Inputs and preconditions | Property ID allocation, typed gap in [0,n], before/after affinity, kind, value and policy. |
| Algorithm | Store explicit point and affinity; bind to adjacent neighbour or edge sentinel; mark inverse ownership. Empty Block has one valid gap. |
| Affected and untouched state | Point record and local gap binding. No fake character or zero-length range is inserted. |
| Annotation and semantic consequences | Only declared point types carry semantic meaning or survived deletion. Record origin and attachment choice. |
| Selection and geometry | Keep logical selection. Draw a gap marker with caret geometry if supported. |
| History, failure and recovery | Undo removes this point. Reject an unsupported point type or gap beyond the final boundary. |
| Cost | One gap lookup + local dependent rendering. |
| Witnesses | [W51](../archaeology/core-editor-lineage.md#w51) · [W53](../archaeology/core-editor-lineage.md#w53) · [W56](../archaeology/core-editor-lineage.md#w56) |
| Verification | At gap 0 in empty B add opposite-affinity points, type x and verify gaps 0 and 1. |

<a id="ed19"></a>
### ED19 · Restore deleted material

| Contract field | Restore deleted material |
|---|---|
| Owner | Document for explicit Ghost restore; history owner for Undo |
| Inputs and preconditions | Ghost identity or accepted history entry; fresh writable destination and version for Ghost restore. |
| Algorithm | Undo applies captured inverse at compatible history state. Explicit restore reads preserved Ghost, validates insertion gap and imports clipped properties with fresh IDs and origin. Keep the Ghost available. |
| Affected and untouched state | Restored text and local annotations, touched destination ranges; original source capture remains historical. |
| Annotation and semantic consequences | For partial semantic fragments preserve historical type and evidence; no fabricated complete live mention. An absent anchor requires a new destination. |
| Selection and geometry | For explicit insertion place caret after restored text; Undo may restore directed historical selection. Reflow destination. |
| History, failure and recovery | Explicit restoration is itself undoable. Detached/missing anchor reports unresolved; stale destination retries require fresh validation. |
| Cost | Preserved fragment size + k+e+h+s+b if structural. |
| Witnesses | [W53](../archaeology/core-editor-lineage.md#w53) · [W56](../archaeology/core-editor-lineage.md#w56) · [W57](../archaeology/core-editor-lineage.md#w57) |
| Verification | Unwrite half a mentioned name, detach anchor, choose a new gap, restore and undo restoration; inspect origin and retained Ghost. |

## Glossary

- [Ghost](../ontology/glossary.md#concept-ghost) — Retired text or material with source provenance and optional anchors.
- [Standoff property](../ontology/glossary.md#concept-standoff-property) — Typed meaning, value and metadata attached to an extent or point.
- [Unicode scalar](../ontology/glossary.md#term-unicode-scalar) — A Unicode code point other than a surrogate (U+D800–U+DFFF).
- [Endpoint affinity](../ontology/glossary.md#term-affinity) — The side of a gap an endpoint follows when text is inserted exactly there.
- [Text splice](../ontology/glossary.md#term-splice) — One replacement described by its starting gap, the removed text and the inserted text.
- [Selection / caret](../ontology/glossary.md#concept-selection) — A selection records an anchor and head in an occurrence, including direction. A caret denotes the insertion boundary of a collapsed selection.
- [Model status](../ontology/glossary.md#term-model-status) — AS-IS identifies traced behaviour at a stated baseline, TO-BE describes a proposed design, and TRANSITION relates an existing mechanism to the outcome under review.
