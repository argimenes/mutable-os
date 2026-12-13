# Verbatim Semantic Specimens

**AS-IS · I-A.** The pinned [authority register](authority-register.md) describes provenance and access. Excerpts preserve source spelling, spacing and literals. Surrounding fenced-block delimiters are documentary. Each digest covers exactly the bytes inside the excerpt, excluding the last source line separator. JSON byte spans are zero-based, end-exclusive, and relative to the entire UTF-8 Git blob. JSON pointers count array members from zero. A partial DTO or Cypher block has its original context in the linked source. The historical academic source links require access to that repository. Its selected excerpts are published with the architect's authorisation.

## S01 · Claim node and retrieval shape

The Claim entity and DTO support different operations. The DTO includes a collection of participants and may retrieve Text witnesses.

`Codex2.Core/Nodes/Claim.cs` · lines 8–40 · SHA-256 `49399d1b030b4e7f06d4c0a9f9108487089773a91273ebe365eb3111d36879f0`. [Pinned source](https://github.com/argimenes/codex.netcore/blob/d62dbf6bba689d0076f34fe33a83bf88103a7539/Codex2.Core/Nodes/Claim.cs#L8-L40)

```csharp
    public enum ClaimRole
    {
        Event,
        Opinion,
        Thought,
        Trait
    }

    public class Claim : CodexEntity, IDescription
    {
        public string Role { get; set; }
        public string Description { get; set; }
    }
    public class ClaimCluster : Cluster<Claim>
    {
        public IEnumerable<ActedOnBy> ActedOnBy { get; set; }
        public Time Time { get; set; }
        public Concept ClaimType { get; set; }
        public Claim Parent { get; set; }
        public IEnumerable<Section> Sections { get; set; }
    }
    public class ClaimGraph : Graph<Claim>
    {
        public type_of_claim TypeOfClaim { get; set; }
        public ActedOnBy Instigator { get; set; }
        public IEnumerable<ActedOnBy> Actors { get; set; }
        public claim_at_time Time { get; set; }
        public SubsetOfClaim Parent { get; set; }

        public IEnumerable<ChildrenOfClaim> Children { get; set; }
        public IEnumerable<ClaimInSection> Sections { get; set; }
        public IEnumerable<Text> Texts { get; set; }
    }
```

## S02 · Claim service contract

The interface exposes exact-GUID lookup, search and distinct operations on participation and type.

`Codex2.Core/Services/Events/ClaimService.cs` · lines 19–38 · SHA-256 `96e024e9f9e76c7cfdfe6ecbb8c3d82f0a3255360ae0cb3a3e6326d6facf9563`. [Pinned source](https://github.com/argimenes/codex.netcore/blob/d62dbf6bba689d0076f34fe33a83bf88103a7539/Codex2.Core/Services/Events/ClaimService.cs#L19-L38)

```csharp
    public interface IClaimService : ICodexEntityService<Claim>
    {
        Task<IEnumerable<claim_at_time>> AllClaimAtTimeAsync();
        Task<IEnumerable<type_of_claim>> AllTypeOfClaimAsync();
        Task<IEnumerable<acted_in_claim>> AllActedOnsAsync();
        Task<IEnumerable<type_of_claim>> AllTypeOfClaimsAsync();
        Task<Result> SaveOrUpdateGraphAsync(ClaimGraph data);

        Task<SearchClaimCluster> SearchAsync(SearchClaimCluster query);
        Task<ClaimGraph> FindGraphAsync(Guid id);

        Task<VectorIdent> FindTypeOfIdentAsync(Guid relationId);
        Task<Result> DeleteTypeOfAsync(Guid relationId);
        Task<Result> TypeOfAsync(VectorIdent ident);

        Task<IEnumerable<MapStatement>> SearchMapAsync(SearchMappableClaims query);

        Task<VectorIdent> FindActedOnIdentAsync(Guid relationId);
        Task<Result> DeleteActedOnAsync(Guid relationId);
        Task<Result> ActedOnAsync(ActedOnBy vector);
```

## S03 · Typed participation

The outgoing relation has a nullable role on the edge. Claim and Agent are distinct endpoints.

`Codex2.Core/Relationships/acted_in_claim.cs` · lines 28–36 · SHA-256 `4f76e08f3b80a72980e2f740612cc9b73f7023e71a35ca404892041cf1cadd69`. [Pinned source](https://github.com/argimenes/codex.netcore/blob/d62dbf6bba689d0076f34fe33a83bf88103a7539/Codex2.Core/Relationships/acted_in_claim.cs#L28-L36)

```csharp
    [Relationship(Type = "acted_in_claim", Direction = RelationshipDirection.Outgoing)]
    public class acted_in_claim_relation : Relation
    {
        public AgentRole? AgentRole { get; set; }
    }
    /// <summary>
    /// (a:Agent)-[aic:acted_in_claim]->(c:Claim)
    /// </summary>
    public class acted_in_claim : Vector<acted_in_claim_relation, Agent, Claim> { }
```

## S04 · Quick Add Claim chaining

A returned GUID can become the predecessor for the next assertion. The server has a corresponding FollowedByClaim writer.

`Codex2.Web/wwwroot/Scripts/app/parts/claim-add.js` · lines 542–562 · SHA-256 `c5a0cd4c311e1930242965bebe55a73595e64ec4146b81622fc6e57032ffc6c5`. [Pinned source](https://github.com/argimenes/codex.netcore/blob/d62dbf6bba689d0076f34fe33a83bf88103a7539/Codex2.Web/wwwroot/Scripts/app/parts/claim-add.js#L542-L562)

```javascript
        QuickAdd.prototype.save = function () {
            var _this = this;
            var model = ko.toJS(this.model);
            if (false == this.form.AndThen()) {
                model.PrecedingClaim = null;
            }
            $.post("/Admin/Claim/QuickAdd", model, function (response) {
                console.log(response);
                if (!response.Success) {
                    alert("There was an error ...");
                    return;
                }
                var guid = response.Data.Guid;
                if (_this.form.AndThen()) {
                    _this.model.PrecedingClaim.Guid = guid;
                    _this.chain.push(guid);
                    _this.clearForFollowingClaim();
                    return;
                }
                _this.handler.onSelected(guid, model.Entity.Name);
            });
```

## S05 · Joining date, role and textual witness

The timeline joins the graph statement to its source mark and surrounding Block. Its mandatory paths make it a particular research view.

`Codex2.Core/Services/Agents/AgentService.cs` · lines 1198–1212 · SHA-256 `913f0af0d555bbdcc1ffbcf4598a2538dae7e2972957910c6d76dfe07fb29fba`. [Pinned source](https://github.com/argimenes/codex.netcore/blob/d62dbf6bba689d0076f34fe33a83bf88103a7539/Codex2.Core/Services/Agents/AgentService.cs#L1198-L1212)

```csharp
            var records = graph
                .Match<acted_in_claim>("(a)-[aic]-(c)").Where()
                    .If(query.AgentGuid.HasValue, x => x.AndWhere("a.Guid", query.AgentGuid))
                    .If(query.AgentRole.HasValue(), x => x.AndWhere("aic.AgentRole", query.AgentRole))
                .Match<claim_at_time>("(c)-(date)").Where()
                .If(query.Year.HasValue, x => x.AndWhere("date.Year", query.Year.Value))
                    .If(query.Month.HasValue(), x => x.AndWhere("date.Month", query.Month))
                    .If(query.Day.HasValue, x => x.AndWhere("date.Day", query.Day.Value))
                .Match<type_of_claim>("(c)-(type)").If(query.ClaimTypeGuid.HasValue, x => x.Where("type.Guid", query.ClaimTypeGuid))
                .Match<acted_in_claim>("(_a)-[_aic]-(c)")
                .Match<text_has_standoff_property, standoff_property_refers_to_claim>("(t)-(csp)-(c)")
                .Match<block_contains_standoff_property>("(b)-(csp)")
                .Match<block_contains_standoff_property>("(b)-(sp)").Where("NOT(sp.Type STARTS WITH 'syntax')")
                .With("c, t, type, date, b, _a, collect(distinct sp) as StandoffProperties, { Agent: _a, Role: _aic.AgentRole } as AgentRoles")
                .With("c, date, type, AgentRoles, { TextGuid: t.Guid, TextName: t.Name, SentenceGuid: b.Guid, Sentence: substring(t.Value, b.StartIndex, b.EndIndex - b.StartIndex + 1), StandoffProperties: StandoffProperties, StartIndex: b.StartIndex, EndIndex: b.EndIndex } as Sentences")
```

## S06 · Alias construction

Alias text is entered in a Standoff property with a separate graph relation to an Agent. The limited public Agent export omits those records.

`Codex2.Core/Services/Agents/AgentService.cs` · lines 869–887 · SHA-256 `e587014085323d0c7f89680b1f8919689c87e2f8f4a1656e53f7f70d91218a0d`. [Pinned source](https://github.com/argimenes/codex.netcore/blob/d62dbf6bba689d0076f34fe33a83bf88103a7539/Codex2.Core/Services/Agents/AgentService.cs#L869-L887)

```csharp
        public async Task<Result> AddAliasAsync(Guid agentGuid, string alias)
        {
            var standoffProperty = new AgentAliasStandoffProperty
            {
                Type = "alias",
                Value = agentGuid.ToString(),
                Text = alias
            };
            var save = await CreateAgentAliasStandoffPropertyAsync(standoffProperty);
            if (save.Unsuccessful())
            {
                return Rejected();
            }
            var related = await RelateAsync<agent_alias_standoff_property_refers_to_agent>(new VectorIdent
            {
                SourceId = standoffProperty.Guid.Value,
                TargetId = agentGuid
            });
            return related;
```

## S07 · Standoff node and Claim target

The graph stores an identified annotation and can traverse it to a Claim. The narrow portable mark DTO carries fewer fields.

`Codex2.Core/Nodes/StandoffProperty.cs` · lines 6–23 · SHA-256 `08e71a4103a727fbbee5763c6694bfb5aa8ea8e04abaa50b312d89ea0d06a50b`. [Pinned source](https://github.com/argimenes/codex.netcore/blob/d62dbf6bba689d0076f34fe33a83bf88103a7539/Codex2.Core/Nodes/StandoffProperty.cs#L6-L23)

```csharp
    [Node(Label = "StandoffProperty")]
    public class StandoffProperty : CodexEntity
    {
        public int Index { get; set; }
        public string Type { get; set; }
        public int? StartIndex { get; set; }
        public int? EndIndex { get; set; }
        public string Text { get; set; }
        public string Value { get; set; }
        public string Layer { get; set; }
        public string Lemma { get; set; }
        public bool IsZeroPoint { get; set; }
        public string[] Attributes { get; set; }
        public StandoffProperty()
        {
            Attributes = new string[] { };
        }
    }
```

`Codex2.Core/Relationships/StandoffPropertyRefersToClaim.cs` · lines 8–15 · SHA-256 `757910e6f412ea8ca0f52e63475058aef78bf5aaafc0f1f48553789df2443f64`. [Pinned source](https://github.com/argimenes/codex.netcore/blob/d62dbf6bba689d0076f34fe33a83bf88103a7539/Codex2.Core/Relationships/StandoffPropertyRefersToClaim.cs#L8-L15)

```csharp
    [Relationship(Type = "standoff_property_refers_to_claim", Direction = RelationshipDirection.Outgoing)]
    public class StandoffPropertyRefersToClaimRelation : Relation
    {
    }
    /// <summary>
    /// (sp:StandoffProperty)-[sprtc:standoff_property_refers_to_claim]->(c:Claim)
    /// </summary>
    public class standoff_property_refers_to_claim : Vector<StandoffPropertyRefersToClaimRelation, StandoffProperty, Claim> { }
```

## S08 · Intertext interaction

The success callback attaches the Intertext GUID to separate source and target property sets, then sends the target relation request.

`Codex2.Web/wwwroot/Scripts/app/parts/intertext-processor.js` · lines 407–426 · SHA-256 `eb87b3c435075a23f64e90328aeca5d9db163b2083b8388a44006330fab5f5b7`. [Pinned source](https://github.com/argimenes/codex.netcore/blob/d62dbf6bba689d0076f34fe33a83bf88103a7539/Codex2.Web/wwwroot/Scripts/app/parts/intertext-processor.js#L407-L426)

```javascript
                    onIntertextSaved: (intertextGuid) => {
                        var sourceProperties = _this.source.unbind().map(sp => {
                            sp.value = intertextGuid;
                            sp.attributes.origin = "source";
                            return sp;
                        });
                        var targetProperties = _this.target.unbind().map(sp => {
                            sp.value = intertextGuid;
                            sp.attributes = ["origin|target"];
                            return sp;
                        });
                        console.log({ handler: "onIntertextSaved", targetProperties });
                        $.ajax({
                            method: "POST",
                            url: "/Admin/Text/RelateToIntertextTargets",
                            data: {
                                targetTextGuid: _this.target.guid,
                                standoffProperties: targetProperties
                            }
                        })
```

## S09 · Reifying a MetaRelation

The migration text explores retaining an identified relationship statement. Later clauses separately copy type, Time and source references. Deployment remains unverified.

`migrations/003. Converting meta-relations into relation statements.txt` · lines 1–13 · SHA-256 `bf259716f321af92d78bbcc37365d78e68e595c05538a4da13deeb5154a0d4af`. [Pinned source](https://github.com/argimenes/codex.netcore/blob/d62dbf6bba689d0076f34fe33a83bf88103a7539/migrations/003.%20Converting%20meta-relations%20into%20relation%20statements.txt#L1-L13)

```cypher
// Converting meta-relations into RelationshipStatements
match (a:Agent)-[ir:is_related]->(mr:MetaRelation)
create (rs:Claim:RelationshipStatement) set rs = mr
with collect({ Agent: a, Relationship: ir, MetaRelation: mr }) as list
unwind list as item
match (a:Agent { Guid: item.Agent.Guid })
match (rs:RelationshipStatement { Guid: item.MetaRelation.Guid })
create (a)-[aic:acted_in_claim]->(rs) set aic = item.Relationship

// Set AgentRole for relationship
match (a:Agent)-[aic:acted_in_claim]->(rs:RelationshipStatement) where aic.IsDominant set aic.AgentRole = "Dominant"
match (a:Agent)-[aic:acted_in_claim]->(rs:RelationshipStatement) where aic.IsDominant = false set aic.AgentRole = "Subordinate"
match ()-[aic:acted_in_claim]->(:RelationshipStatement) where EXISTS(aic.IsDominant) remove aic.IsDominant
```

`migrations/003. Converting meta-relations into relation statements.txt` · lines 24–38 · SHA-256 `891fd2dc62a3652f02d8435d063ccb05422fc688a54558db4541860f23db3fd4`. [Pinned source](https://github.com/argimenes/codex.netcore/blob/d62dbf6bba689d0076f34fe33a83bf88103a7539/migrations/003.%20Converting%20meta-relations%20into%20relation%20statements.txt#L24-L38)

```cypher
// Transfer at-time edge
match (mr:MetaRelation)-[mrat:meta_relation_at_time]->(t:Time)
with collect({ MetaRelation: mr, Relationship: mrat, Time: t }) as list
unwind list as item
match (rs:RelationshipStatement { Guid: item.MetaRelation.Guid })
match (t:Time { Guid: item.Time.Guid })
create (rs)-[cat:claim_at_time]->(t) SET cat = item.Relationship

// Transer standoff property relations
match (sp:StandoffProperty)-[sprtmr:standoff_property_refers_to_meta_relation]->(mr)
with collect({ StandoffProperty: sp, Relationship: sprtmr, MetaRelation: mr }) as list
unwind list as item
match (sp:StandoffProperty { Guid: item.StandoffProperty.Guid })
match (rs:RelationshipStatement { Guid: item.MetaRelation.Guid })
create (sp)-[sprtc:standoff_property_refers_to_claim]->(rs) set sprtc = item.Relationship, sp.Type = "claim"
```

## S10 · Querying a family network

The query starts from two Agents, traverses up to four shortcut edges, and looks for matching historical MetaRelation schema and Concept results in a Family relation branch. The GUID join connects traversal back to relationship identity.

`migrations/004. Add [is_meta_related_to].txt` · lines 7–13 · SHA-256 `315be01d9808d7990fb7e0e140ded4498f41fe29c8959e6ff7e0e0173a58c673`. [Pinned source](https://github.com/argimenes/codex.netcore/blob/d62dbf6bba689d0076f34fe33a83bf88103a7539/migrations/004.%20Add%20%5Bis_meta_related_to%5D.txt#L7-L13)

```cypher
match (m:Agent { Guid: "add92e01-cefe-4f13-94dd-f00eb82155b0" }), (l:Agent { Guid: "e45fed44-17a0-4c2c-9c00-858667a17904" })
match p=(m)-[:is_meta_related_to*0..4]-(l)
with *, relationships(p) as imrt
match (mr:MetaRelation)-[:type_of_meta_relation]->(mrt:MetaRelationType)
match (mrt)-[:type_of_meta_relation_type*0..]->(c:Concept)-[:subset_of_concept]->(ancestor:Concept { Name: "Family relation" })
where any(item in imrt where mr.Guid = item.Guid)
return *
```

## S11 · The portable Text export

The selected record uses a generated child ID and preserves selected annotation GUIDs. Omission rules and range conversion are in the same method at lines 923–951.

`Codex2.Web/Areas/Admin/Controllers/TextController.cs` · lines 952–988 · SHA-256 `864299e83a189cabfe52a25ffef4925471e1b7c286de516dc29949d6048a23d6`. [Pinned source](https://github.com/argimenes/codex.netcore/blob/d62dbf6bba689d0076f34fe33a83bf88103a7539/Codex2.Web/Areas/Admin/Controllers/TextController.cs#L952-L988)

```csharp
                var blockProperties = standoffProperties
                    .Where(x => x.StartIndex == 0 && x.EndIndex == len - 1)
                    .ToArray()
                    ;
                var standoffEditorBlock = new
                {
                    id = Guid.NewGuid().ToString(),
                    type = "standoff-editor-block",
                    text = block,
                    standoffProperties = standoffProperties.Select(x => new
                    {
                        id = x.Guid?.ToString(),
                        type = ToNewEntityType(x.Type),
                        start = x.StartIndex,
                        end = x.EndIndex,
                        value = x.Value,
                        zeroPoint = x.IsZeroPoint,
                        metadata = x.Attributes
                    }).ToArray(),
                    blockProperties = blockProperties.Select(x => new
                    {
                        id = x.Guid?.ToString(),
                        type = ToNewEntityType(x.Type),
                        value = x.Value,
                        metadata = x.Attributes
                    }).ToArray()
                };
                children.Add(standoffEditorBlock);
                baseIndex += len + 1;
            }
            var dto = new
            {
                id = data.Entity.Guid.ToString(),
                title = data.Entity.Name,
                type = "main-list-block",
                children = children
            };
```

## S12 · Block instance and wire shape

The constructor preserves a supplied ID and allocates a client ID. The DTO describes authored composition, including named relation subtrees. Presentation mechanics reside in the instance.

`src/blocks/abstract-block.ts` · lines 44–58 · SHA-256 `b061443c4dfc2ebb9079dd92d170aa3095d5d894fca445cc72b261d5757a2619`. [Pinned source](https://github.com/argimenes/speedy-ts/blob/5cb144cb2052cfde64ead65eff5f20b974906168/src/blocks/abstract-block.ts#L44-L58)

```typescript
    constructor(args: IAbstractBlockConstructor) {
        this.id = args?.id || uuidv4();
        this.clientId = uuidv4();
        this.manager = args.manager;
        this.relation = {};
        this.type = BlockType.AbstractBlock;
        this.container = args?.container || document.createElement("DIV") as HTMLDivElement;
        setElement(this.container, {
            classList: ["abstract-block"],
            dataset: {
                "blockId": this.id,
                "clientId": this.clientId,
                "blockType": args.type || "client-block"
            }
        });
```

`src/library/types.ts` · lines 223–237 · SHA-256 `5621f8e1c4a663491ff6446853e7e8495155a26332af58420bc9cc527feba282`. [Pinned source](https://github.com/argimenes/speedy-ts/blob/5cb144cb2052cfde64ead65eff5f20b974906168/src/library/types.ts#L223-L237)

```typescript
export interface IBlockRelationDto extends IBlockRelation {}
export interface IBlockDto {
    id?: GUID;
    type?: BlockType;
    relation?: Record<string, IBlockDto>;
    children?: IBlockDto[];
    metadata?: Record<string, any>;
    blockProperties?: BlockPropertyDto[];
}
export interface IEmbedDocumentBlockDto extends IBlockDto {
    filename: string;
}
export interface IPlainTextBlockDto extends IBlockDto {
    text: string;
}
```

## S13 · Document serialisation

The Document emits identity and descendants and records the focused Block and caret in metadata.

`src/blocks/document-block.ts` · lines 2492–2509 · SHA-256 `f23014ee75ece2782364501a054b6a988b426bdd60e0320609baa5cdc5162336`. [Pinned source](https://github.com/argimenes/speedy-ts/blob/5cb144cb2052cfde64ead65eff5f20b974906168/src/blocks/document-block.ts#L2492-L2509)

```typescript
    serialize() {
        const dto = {
            id: this.id,
            type: this.type,
            metadata: this.metadata,
            blockProperties: this.blockProperties?.map(x => x.serialize()) || [],
            children: this.blocks.map(x => x.serialize())
        } as IBlockDto;
        dto.metadata = dto.metadata || {};
        const focus = this.manager.getBlockInFocus() as StandoffEditorBlock;
        dto.metadata.focus = {
            blockId: focus.id
        };
        if (focus.type == BlockType.StandoffEditorBlock) {
            dto.metadata.focus.caret = focus.getCaret()?.right?.index || 0;
        }
        return dto;
    }
```

## S14 · Reconstructing parent and sibling topology

The order of child DTOs provides the basis for rebuilding navigable relations during composition.

`src/universe-block.ts` · lines 1147–1170 · SHA-256 `6c4b459ebfd509f4c992a3c80136086ec50c77531098dd59d192d169128adde2`. [Pinned source](https://github.com/argimenes/speedy-ts/blob/5cb144cb2052cfde64ead65eff5f20b974906168/src/universe-block.ts#L1147-L1170)

```typescript
    async buildChildren(parent: AbstractBlock, blockDto: IBlockDto, update?: (b: IBlock) => void) {
        if (blockDto.children) {
            const len = blockDto.children.length;
            for (let i = 0; i < len; i++) {
                let childDto = blockDto.children[i];
                let block = await this.recursivelyBuildBlock(parent.container, childDto) as IBlock;
                block.relation.parent = parent;
                this.addBlockTo(parent, block);
                update && update(block);
            }
        }
        this.generateParentSiblingRelations(parent);
    }
    generateParentSiblingRelations<T extends AbstractBlock>(parent: T) {
        parent.blocks.forEach((block, i) => {
            block.relation.parent = parent;
            if (i > 0) {
                let previous = parent.blocks[i - 1];
                block.relation.previous = previous;
                previous.relation.next = block;
            }
        });
        return parent;
    }
```

## S15 · Authored Standoff and transient presentation

Saved data includes extents and named margins. The serialization filter excludes client-only annotations. The convenience excerpt uses the exclusive endpoint of JavaScript substring.

`src/blocks/standoff-editor-block.ts` · lines 1210–1219 · SHA-256 `14cb2168d590b2176bdd8534dbb49a6b379e82579a433e287e1b4a1ab6f23133`. [Pinned source](https://github.com/argimenes/speedy-ts/blob/5cb144cb2052cfde64ead65eff5f20b974906168/src/blocks/standoff-editor-block.ts#L1210-L1219)

```typescript
        return {
            id: this.id,
            type: this.type,
            text: this.text,
            standoffProperties: this.standoffProperties?.filter(x => !x.clientOnly).map(x => x.serialize()) || [],
            blockProperties: this.blockProperties?.map(x => x.serialize()) || [],
            children: this.blocks?.map(x => x.serialize()) || [],
            metadata: this.metadata,
            relation: relation
        } as IStandoffEditorBlockDto;
```

`src/library/standoff-property.ts` · lines 265–277 · SHA-256 `4bab6595cc346ac11bd943c63ab019f8fc85b19c56897638dd51c5a0bab0c349`. [Pinned source](https://github.com/argimenes/speedy-ts/blob/5cb144cb2052cfde64ead65eff5f20b974906168/src/library/standoff-property.ts#L265-L277)

```typescript
    serialize() {
        const text = this.block.getText();
        return {
            id: this.id,
            type: this.type,
            start: this.start.index,
            end: this.end.index,
            value: this.value,
            text: text.substring(this.start.index, this.end.index),
            metadata: this.metadata,
            plugin: this.plugin ? this.plugin.serialise() : null,
            isDeleted: this.isDeleted
        }
```

## S16 · External Workspace binding

The Workspace writes a reference by eliding children. The Document builder reads the referenced DTO and reconstructs children on load.

`src/universe-block.ts` · lines 1437–1446 · SHA-256 `2e89380c40115369a7fc0b0cd74d794450c563465fda428f7ff7afc21031ad79`. [Pinned source](https://github.com/argimenes/speedy-ts/blob/5cb144cb2052cfde64ead65eff5f20b974906168/src/universe-block.ts#L1437-L1446)

```typescript
    async saveWorkspaceAsync(filename?: string) {
        filename = filename || prompt("Filename: ");
        const ws = this.serialize().children[0];
        ws.metadata = { ...ws.metadata, filename };
        let children = this.flatten(ws);
        const documents = children.filter(x => x.type == BlockType.DocumentBlock);
        documents.forEach(d => {
            d.metadata = { ...d.metadata, loadFromExternal: true };
            d.children = [];
        });
```

`src/blocks/document-block.ts` · lines 109–127 · SHA-256 `b92a2d91515987cd27a0bbeb9e56599792c4e4c62c9bae57b105c8daeb1ab373`. [Pinned source](https://github.com/argimenes/speedy-ts/blob/5cb144cb2052cfde64ead65eff5f20b974906168/src/blocks/document-block.ts#L109-L127)

```typescript
    static getBlockBuilder() {
        return {
            type: BlockType.DocumentBlock,
            builder: async (container: HTMLElement, dto: IBlockDto, manager: UniverseBlock) => {
                if (dto.metadata?.loadFromExternal) {
                    const res = await fetchGet("/api/loadDocumentJson", { folder: dto.metadata.folder, filename: dto.metadata.filename });
                    const json = await res.json();
                    if (!json.Success) {
                        console.log("DocumentBlock.getBlockBuilder", { container, dto });
                    } else {
                        dto = json.Data.document;
                    }
                }
                const document = new DocumentBlock({ ...dto, manager });
                document.applyBlockPropertyStyling();
                document.generateIndex();
                await manager.buildChildren(document, dto);
                container.appendChild(document.container);
                return document;
```

## S17 · Experimental embedding

The embedding builder describes a separate manager and a filename load. Its declared builder type differs from the constructor type. Live transclusion remains unverified.

`src/blocks/embed-document-block.ts` · lines 11–28 · SHA-256 `e4b811aa88e536da481866ebda69c061ecd2edd06100415cf1c2db29df31b518`. [Pinned source](https://github.com/argimenes/speedy-ts/blob/5cb144cb2052cfde64ead65eff5f20b974906168/src/blocks/embed-document-block.ts#L11-L28)

```typescript
    constructor(args: IEmbedDocumentBlockConstructor) {
        super(args);
        this.type = BlockType.EmbedDocumentBlock;
        this.filename = args.filename || "";
    }
    static getBlockBuilder() {
        return {
            type: BlockType.YouTubeVideoBlock,
            builder: async (container: HTMLElement, dto: IBlockDto, manager: UniverseBlock) => {
                const block = new EmbedDocumentBlock({ manager, ...dto });
                if (dto?.blockProperties) block.addBlockProperties(dto.blockProperties);
                block.applyBlockPropertyStyling();
                await manager.buildChildren(block, dto);
                block.filename = block.filename;
                if (block.filename) {
                    const manager = new UniverseBlock();
                    await manager.loadServerDocument(block.filename);
                    block.container.appendChild(manager.container);
```

## S18 · Cardinal Claim and Agent

The original Claim and an identified place mentioned in its Text are independently represented.

`graph/nodes/claims.json` · /112, line 1, bytes [15007, 15183) · SHA-256 `d592f44b3f20974892eb714338b392938089d763757c76da0f472330802929d8`. [Pinned source](https://github.com/argimenes/codex-data/blob/6d111994dfd87a8a21b91d2451b486bf90e0232d/graph/nodes/claims.json#L1)

```json
{"Guid":"52b3f0ab-f516-4fa3-bc62-6673565236ed","Role":"claim-role-event","Name":"Cardinal of Mantua passed through Florence, on his way from Mantua to Rome.","IsDeleted":false}
```

`graph/nodes/agents.json` · /214, line 1, bytes [28768, 28884) · SHA-256 `cbcf15e648a2219df35c6280bcbed5ce9c4602df9055320c1e12b2030f838818`. [Pinned source](https://github.com/argimenes/codex-data/blob/6d111994dfd87a8a21b91d2451b486bf90e0232d/graph/nodes/agents.json#L1)

```json
{"Guid":"671ee7e7-ae1b-4a5a-9591-b40203d5108f","AgentType":"Place","Name":"Florence","Value":null,"IsDeleted":false}
```

## S19 · Five historical participation rows

The original exports retain the role and both endpoint identities. The five rows below follow array order.

`graph/edges/acted_in_claim.json` · /253, line 1, bytes [53896, 54169) · SHA-256 `4119a68a1b0802e40deb9f131a213ba617b4840d4b4ae159a5a6f23a7a8308e6`. [Pinned source](https://github.com/argimenes/codex-data/blob/6d111994dfd87a8a21b91d2451b486bf90e0232d/graph/edges/acted_in_claim.json#L1)

```json
{"Role":"AccordingTo","Agent":{"Guid":"5d9cbd12-a35b-4b1c-9130-36c6786145b2","Name":"Luca Landucci (b.1436 - d. 1516; apothecary)"},"Claim":{"Guid":"52b3f0ab-f516-4fa3-bc62-6673565236ed","Name":"Cardinal of Mantua passed through Florence, on his way from Mantua to Rome."}}
```

`graph/edges/acted_in_claim.json` · /254, line 1, bytes [54170, 54394) · SHA-256 `4f4cb51e5e0bf9e809d1b200b50ab48e5e4e1a0a81ed671c9b1ca3b90ad2bb44`. [Pinned source](https://github.com/argimenes/codex-data/blob/6d111994dfd87a8a21b91d2451b486bf90e0232d/graph/edges/acted_in_claim.json#L1)

```json
{"Role":"To","Agent":{"Guid":"501a8a32-2c8a-4934-9060-8c7e36339f0f","Name":"Rome"},"Claim":{"Guid":"52b3f0ab-f516-4fa3-bc62-6673565236ed","Name":"Cardinal of Mantua passed through Florence, on his way from Mantua to Rome."}}
```

`graph/edges/acted_in_claim.json` · /255, line 1, bytes [54395, 54623) · SHA-256 `ef733800cdf1559b4321ba533a53ca82952116849b996eb8dfbe852ef3f9245a`. [Pinned source](https://github.com/argimenes/codex-data/blob/6d111994dfd87a8a21b91d2451b486bf90e0232d/graph/edges/acted_in_claim.json#L1)

```json
{"Role":"From","Agent":{"Guid":"494a5a4d-4b0d-4ec1-a9bc-5ccb2749a9d8","Name":"Mantua"},"Claim":{"Guid":"52b3f0ab-f516-4fa3-bc62-6673565236ed","Name":"Cardinal of Mantua passed through Florence, on his way from Mantua to Rome."}}
```

`graph/edges/acted_in_claim.json` · /256, line 1, bytes [54624, 54856) · SHA-256 `458191d8e9503614b1475a271d46f4515a53d5e9745d89684f340f0136154c9d`. [Pinned source](https://github.com/argimenes/codex-data/blob/6d111994dfd87a8a21b91d2451b486bf90e0232d/graph/edges/acted_in_claim.json#L1)

```json
{"Role":"Object","Agent":{"Guid":"671ee7e7-ae1b-4a5a-9591-b40203d5108f","Name":"Florence"},"Claim":{"Guid":"52b3f0ab-f516-4fa3-bc62-6673565236ed","Name":"Cardinal of Mantua passed through Florence, on his way from Mantua to Rome."}}
```

`graph/edges/acted_in_claim.json` · /257, line 1, bytes [54857, 55099) · SHA-256 `7c5d2ecc8d9082cadf1ebe065974bbba085c88ccf03d3ccf59b9da05796db1ae`. [Pinned source](https://github.com/argimenes/codex-data/blob/6d111994dfd87a8a21b91d2451b486bf90e0232d/graph/edges/acted_in_claim.json#L1)

```json
{"Role":"Subject","Agent":{"Guid":"0c88857a-eee7-4c55-92e5-0a4804c8b4b9","Name":"Francesco Gonzaga"},"Claim":{"Guid":"52b3f0ab-f516-4fa3-bc62-6673565236ed","Name":"Cardinal of Mantua passed through Florence, on his way from Mantua to Rome."}}
```

## S20 · Trait Claim and characteristic Concept

The characteristic and the assertion use the same label. Their GUIDs differ. The actor edge records the attribution.

`graph/nodes/claims.json` · /156, line 1, bytes [21585, 21684) · SHA-256 `7c5cab4895573cb89fa3b4bf06dcf45ea9b8dec9dc6fd83d0a1ddb27173c5f26`. [Pinned source](https://github.com/argimenes/codex-data/blob/6d111994dfd87a8a21b91d2451b486bf90e0232d/graph/nodes/claims.json#L1)

```json
{"Guid":"8b9429e0-639a-44af-8ea5-80ac47058529","Role":"Trait","Name":"goldsmith","IsDeleted":false}
```

`graph/edges/type_of_claim.json` · /297, line 1, bytes [52598, 52751) · SHA-256 `eb68f7f97c999d676f9614449b2d04bc7d966eda2090ac41bc96f627a3a728ac`. [Pinned source](https://github.com/argimenes/codex-data/blob/6d111994dfd87a8a21b91d2451b486bf90e0232d/graph/edges/type_of_claim.json#L1)

```json
{"Claim":{"Guid":"8b9429e0-639a-44af-8ea5-80ac47058529","Name":"goldsmith"},"Concept":{"Guid":"b61690e1-abfc-4c9f-8540-841a9fb8ba66","Name":"goldsmith"}}
```

`graph/edges/acted_in_claim.json` · /355, line 1, bytes [76254, 76461) · SHA-256 `b141be7a45110919618968ef104c393de506d83598cd355b5803c7b161543ef5`. [Pinned source](https://github.com/argimenes/codex-data/blob/6d111994dfd87a8a21b91d2451b486bf90e0232d/graph/edges/acted_in_claim.json#L1)

```json
{"Role":"AccordingTo","Agent":{"Guid":"5d9cbd12-a35b-4b1c-9130-36c6786145b2","Name":"Luca Landucci (b.1436 - d. 1516; apothecary)"},"Claim":{"Guid":"8b9429e0-639a-44af-8ea5-80ac47058529","Name":"goldsmith"}}
```

## S21 · Shared temporal qualification

The Time retains its lexical expression and available components. The edge qualifies the independently addressed copper-ball Claim.

`graph/nodes/times.json` · /29, line 1, bytes [6036, 6246) · SHA-256 `7049aa50744203aa35a71c7854072737924cd0d316987856a2c425144a0d74ee`. [Pinned source](https://github.com/argimenes/codex-data/blob/6d111994dfd87a8a21b91d2451b486bf90e0232d/graph/nodes/times.json#L1)

```json
{"Guid":"d698e5d7-7df8-4a21-80f2-0fbce696fa0b","DisplayName":"On       1471/May/27 --:--:--","Season":null,"Around":0,"Month":5,"Day":27,"Year":1471,"Minute":null,"Second":null,"Section":null,"IsDeleted":false}
```

`graph/edges/claim_at_time.json` · /11, line 1, bytes [2346, 2560) · SHA-256 `e51101226ffc53b6f6e8b0631535e4f8553d96299f4220a3e61956b5e9430d9c`. [Pinned source](https://github.com/argimenes/codex-data/blob/6d111994dfd87a8a21b91d2451b486bf90e0232d/graph/edges/claim_at_time.json#L1)

```json
{"Claim":{"Guid":"02ff47d9-b3f1-43c4-b63b-9acc927c1537","Name":"the gilt copper ball was put up on the lantern"},"Time":{"Guid":"d698e5d7-7df8-4a21-80f2-0fbce696fa0b","DisplayName":"On       1471/May/27 --:--:--"}}
```

## S22 · Overlapping original Standoff records

The Block contains the date reference, superscript, Claim and footnote reference. Their extent fields preserve overlap.

`data/luca-landucci_diary/1471-05-27-[f09d58a3].json` · /children/0/standoffProperties/0, line 1, bytes [327, 499) · SHA-256 `8ca43f78f833b2e1cb59d86e7335a96eeb90bdd037fce3d2bf1ef4efc17baa38`. [Pinned source](https://github.com/argimenes/codex-data/blob/39760b838db528a57a3744392e0348e7b00af9f4/data/luca-landucci_diary/1471-05-27-%5Bf09d58a3%5D.json#L1)

```json
{"id":"bb8613a5-aeac-46f2-bad5-72b73d949328","type":"codex/time-reference","start":0,"end":7,"value":"d698e5d7-7df8-4a21-80f2-0fbce696fa0b","zeroPoint":false,"metadata":[]}
```

`data/luca-landucci_diary/1471-05-27-[f09d58a3].json` · /children/0/standoffProperties/1, line 1, bytes [500, 635) · SHA-256 `2fd1a920995d2865ef121338b8c8fe76e7f5a534cf3829ce2aad06e2515efc8f`. [Pinned source](https://github.com/argimenes/codex-data/blob/39760b838db528a57a3744392e0348e7b00af9f4/data/luca-landucci_diary/1471-05-27-%5Bf09d58a3%5D.json#L1)

```json
{"id":"6d18d983-f5ac-4795-afce-40621f0a1f5d","type":"style/superscript","start":2,"end":3,"value":null,"zeroPoint":false,"metadata":[]}
```

`data/luca-landucci_diary/1471-05-27-[f09d58a3].json` · /children/0/standoffProperties/2, line 1, bytes [636, 811) · SHA-256 `8e802df9028d0421bd3cb4058ee422f65be8bb68d3bce288b8b0f11359cc0704`. [Pinned source](https://github.com/argimenes/codex-data/blob/39760b838db528a57a3744392e0348e7b00af9f4/data/luca-landucci_diary/1471-05-27-%5Bf09d58a3%5D.json#L1)

```json
{"id":"d8dbf86d-886a-48ce-947d-64c5d63a7cbf","type":"codex/claim-reference","start":20,"end":65,"value":"02ff47d9-b3f1-43c4-b63b-9acc927c1537","zeroPoint":false,"metadata":[]}
```

`data/luca-landucci_diary/1471-05-27-[f09d58a3].json` · /children/0/standoffProperties/4, line 1, bytes [989, 1167) · SHA-256 `dbfe67a17dd1e496798d37ec436bdea97fafbd375bf5cf248e1169df4c73ff44`. [Pinned source](https://github.com/argimenes/codex-data/blob/39760b838db528a57a3744392e0348e7b00af9f4/data/luca-landucci_diary/1471-05-27-%5Bf09d58a3%5D.json#L1)

```json
{"id":"a9850c81-febd-4085-a15a-da3a98473087","type":"codex/document-reference","start":45,"end":50,"value":"e9887d2a-55b3-4f4d-a63d-8e598f4cd27c","zeroPoint":false,"metadata":[]}
```

## S23 · MetaRelation and asymmetric endpoints

The exports retain the relation GUID and role at each endpoint. The type has an independent identity.

`graph/nodes/meta-relations.json` · /10, line 1, bytes [661, 726) · SHA-256 `6c45bef40a015dcf06b73ea9290e0292872832a3f53b4a8a5c654860eb6c5234`. [Pinned source](https://github.com/argimenes/codex-data/blob/6d111994dfd87a8a21b91d2451b486bf90e0232d/graph/nodes/meta-relations.json#L1)

```json
{"Guid":"bde58f0d-5f61-44b6-8a92-96dccc412565","IsDeleted":false}
```

`graph/edges/agent_is_related_metarelation.json` · /20, line 1, bytes [3583, 3766) · SHA-256 `344d39afc1f08870262789e19ced6a2814b538cf52971049c848ccf2d6775f6f`. [Pinned source](https://github.com/argimenes/codex-data/blob/6d111994dfd87a8a21b91d2451b486bf90e0232d/graph/edges/agent_is_related_metarelation.json#L1)

```json
{"Relation":{"IsDominant":false},"Agent":{"Guid":"c69676fc-9d0b-44b4-ad82-1287c17e1621","Name":"Diary of a Florentine"},"MetaRelation":{"Guid":"bde58f0d-5f61-44b6-8a92-96dccc412565"}}
```

`graph/edges/agent_is_related_metarelation.json` · /21, line 1, bytes [3767, 3972) · SHA-256 `6b28bcd90ab9943e32c9729f390368f8ef7de7f98e9e6f5f1a298ee150782a46`. [Pinned source](https://github.com/argimenes/codex-data/blob/6d111994dfd87a8a21b91d2451b486bf90e0232d/graph/edges/agent_is_related_metarelation.json#L1)

```json
{"Relation":{"IsDominant":true},"Agent":{"Guid":"5d9cbd12-a35b-4b1c-9130-36c6786145b2","Name":"Luca Landucci (b.1436 - d. 1516; apothecary)"},"MetaRelation":{"Guid":"bde58f0d-5f61-44b6-8a92-96dccc412565"}}
```

`graph/edges/type_of_metarelation.json` · /301, line 1, bytes [47623, 47777) · SHA-256 `f00de5504806de1ab07b98983cc73c94fae4737855e9bf53524f279f35f6752b`. [Pinned source](https://github.com/argimenes/codex-data/blob/6d111994dfd87a8a21b91d2451b486bf90e0232d/graph/edges/type_of_metarelation.json#L1)

```json
{"MetaRelation":{"Guid":"bde58f0d-5f61-44b6-8a92-96dccc412565"},"MetaRelationType":{"Guid":"1a1c235d-b107-4314-8889-5b444acb5a54","Name":"writer / text"}}
```

## S24 · Authored Document structure

The authored Medieval template has a Document root. An image child contains a Container and a text child. The Container has a position Block Property.

`data/templates/medieval.json` · lines 1–52 · SHA-256 `11e3f0a17577a4ccdfd915882e7961cff2e79069ac670b6b47b0bfd72c475951`. [Pinned source](https://github.com/argimenes/codex-data/blob/39760b838db528a57a3744392e0348e7b00af9f4/data/templates/medieval.json#L1-L52)

```json
{
    "type": "document-block",
    "metadata": {
      "name": "Medieval",
      "filename": "/templates/medieval.json"
    },
    "children": [
      {
        "type": "image-block",
        "metadata": {
          "url": "/templates/images/medieval-template.jpg"
        },
        "blockProperties": [
          {
            "type": "block/size",
            "metadata": {
              "width": 914,
              "height": 1252
            }
          }
        ],
        "children": [
          {
            "type": "container-block",
            "blockProperties": [
              {
                "type": "block/size",
                "metadata": {
                  "width": 560,
                  "height": 800
                }
              },
              {
                "type": "block/position",
                "metadata": {
                  "x": 190,
                  "y": 210,
                  "position": "absolute"
                }
              }
            ],
            "children": [
              {
                "type": "standoff-editor-block",
                "text": "Put text here ..."
              }
            ]
          }
        ]
      }
    ]
  }
```

## S25 · Serialized external Document binding

The Workspace entry retains the source path and the external-load designation while storing no child content.

`workspaces/template-test.json` · /children/0/children/1/children/0, line 1, bytes [1181, 1452) · SHA-256 `d28073a20f9c0cb9f0f9811967108d481212f3969a1b364afb6479276ca320f9`. [Pinned source](https://github.com/argimenes/codex-data/blob/39760b838db528a57a3744392e0348e7b00af9f4/workspaces/template-test.json#L1)

```json
{"id":"06b5e53b-b519-4b40-b285-8a4b437472f4","type":"document-block","metadata":{"filename":"1471-09-23-[4f667994].json","folder":"luca-landucci_diary","focus":{"blockId":"4f667994-9cfb-49c2-a3d4-a569a3215753"},"loadFromExternal":true},"blockProperties":[],"children":[]}
```

## S26 · Mislabelled Agent–Property export

The query matches Concept hierarchy and projects it into a different return type. The first archived row shows the corresponding Concept endpoints.

`Codex2.Core/Services/Agents/AgentService.cs` · lines 627–639 · SHA-256 `f392843f3a5a727b680a2074c0f456d2e6f66bdd76e12d6dd3760aa24094fbb6`. [Pinned source](https://github.com/argimenes/codex.netcore/blob/d62dbf6bba689d0076f34fe33a83bf88103a7539/Codex2.Core/Services/Agents/AgentService.cs#L627-L639)

```csharp
        public async Task<IEnumerable<agent_has_property>> AllAgentHasPropertyAsync()
        {
            var data = await graph
                .Match<subset_of_concept>("(s)-[r]-(t)")
                .ToListAsync(x => new agent_has_property
                {
                    Relation = Return.As<AgentHasPropertyRelation>("r"),
                    Source = Return.As<Agent>("s"),
                    Target = Return.As<Property>("t")
                })
                ;
            return data;
        }
```

`graph/edges/agent_has_property.json` · /0, line 1, bytes [1, 150) · SHA-256 `5b187e8f706c4fdab9f647b0897c7f487fd39c8feb3d6bd50fddfabc64e06821`. [Pinned source](https://github.com/argimenes/codex-data/blob/6d111994dfd87a8a21b91d2451b486bf90e0232d/graph/edges/agent_has_property.json#L1)

```json
{"Agent":{"Guid":"45fbdbb0-fd42-4f27-8fee-84a9b5e58d8e","Name":"Premises"},"Property":{"Guid":"b6f959cf-25ea-436d-bc95-3b784331d52a","Name":"Place"}}
```

## S27 · Mislabelled Property–Time export

The query matches Property type and casts the target as Time. The first archived row is consistent with this writer fault.

`Codex2.Core/Services/Properties/PropertyService.cs` · lines 40–52 · SHA-256 `a4c99ab7dde4505d5fa6f73f4107088e86cb76ee425b59d49a41c3db48867371`. [Pinned source](https://github.com/argimenes/codex.netcore/blob/d62dbf6bba689d0076f34fe33a83bf88103a7539/Codex2.Core/Services/Properties/PropertyService.cs#L40-L52)

```csharp
        public async Task<IEnumerable<property_at_time>> AllPropertyAtTimeAsync()
        {
            var data = await graph
                .Match<type_of_property>("(s)-[r]-(t)")
                .ToListAsync(x => new property_at_time
                {
                    Relation = Return.As<PropertyAtTimeRelation>("r"),
                    Source = Return.As<Property>("s"),
                    Target = Return.As<Time>("t")
                })
                ;
            return data;
        }
```

`graph/edges/property_at_time.json` · /0, line 1, bytes [1, 130) · SHA-256 `852ee6f92b902bae01752e7441a49712c9b7193ae1a07347efdaec7d40d7fb3d`. [Pinned source](https://github.com/argimenes/codex-data/blob/6d111994dfd87a8a21b91d2451b486bf90e0232d/graph/edges/property_at_time.json#L1)

```json
{"Property":{"Guid":"1ba6f3bc-dd86-492a-a89c-ba51034cb512","Value":"180"},"Time":{"Guid":"124dd96a-373d-4954-bf33-22fdfb84ee12"}}
```

## S28 · Creating an attributed Trait

The writer saves the Claim and attaches Subject, characteristic Concept, attributed speaker and optional Time by distinct operations.

`Codex2.Web/Areas/Admin/Controllers/ClaimController.cs` · lines 539–568 · SHA-256 `d3db612b675523e52a51d3c09a9c24df93c5ddea362197505bd3189f34cf805c`. [Pinned source](https://github.com/argimenes/codex.netcore/blob/d62dbf6bba689d0076f34fe33a83bf88103a7539/Codex2.Web/Areas/Admin/Controllers/ClaimController.cs#L539-L568)

```csharp
        async Task<Result> SaveOrUpdateAsync(QuickAddTraitModel model, Claim claim)
        {
            var save = await _claims.SaveOrUpdateAsync(claim);
            if (save.Successful())
            {
                var _relations = GetService<IRelationService>();

                if (model.Subject.__(x => x.Target.Guid.HasValue))
                {
                    model.Subject.Source = new Claim { Guid = claim.Guid };
                    model.Subject.Relation = new ActedOnByRelation { AgentRole = AgentRole.Subject };
                    await _claims.ActedOnAsync(model.Subject);
                }
                if (model.Trait.__(x => x.Target.Guid.HasValue))
                {
                    model.Trait.Source = new Claim { Guid = claim.Guid };
                    await _relations.SaveOrUpdateAsync(model.Trait);
                }
                if (model.AccordingTo.__(x => x.Target.Guid.HasValue))
                {
                    model.AccordingTo.Source = new Claim { Guid = claim.Guid };
                    model.AccordingTo.Relation = new ActedOnByRelation { AgentRole = AgentRole.AccordingTo };
                    await _claims.ActedOnAsync(model.AccordingTo);
                }
                if (model.Time.Target != null)
                {
                    model.Time.Source = new Claim { Guid = claim.Guid };
                    model.Time.Target = (await GetService<ITimeService>().SaveOrReturnExistingAsync(model.Time.Target)).Data;
                    await _relations.SaveOrUpdateAsync(model.Time);
                }
```

## S29 · Mention discovery from graph-side Standoff

The query starts with Text, an annotation and an Agent. It extracts the occurrence from the Text and groups reference results with source identities.

`Codex2.Core/Services/StandoffProperties/StandoffPropertyService.cs` · lines 400–409 · SHA-256 `54a36c810bcc3e3130b9db6c7e7d29c6b5a296c99afe3b1d27ae5648fabb9504`. [Pinned source](https://github.com/argimenes/codex.netcore/blob/d62dbf6bba689d0076f34fe33a83bf88103a7539/Codex2.Core/Services/StandoffProperties/StandoffPropertyService.cs#L400-L409)

```csharp
        public async Task<SearchMentions> SearchMentionsAsync(SearchMentions query)
        {
            var records = graph
                .If(query.Agent.HasValue, x => x.From<Agent>("a", query.Agent.Value))
                .Match<text_has_standoff_property, standoff_property_refers_to_agent>("(t)-(asp)-(a)").Where("exists(asp.StartIndex) and exists(asp.EndIndex)")
                .If(query.Section.HasValue, x => x.With("t, asp, a").Match<text_in_section>("(t)-(s)").Where("s.Guid", query.Section.Value).With("t, asp, a"))
                .OptMatch<agent_has_property, type_of_property>("(a)-(p)-(pt)")
                .With("{ Agent: { Name: a.DisplayName, Guid: a.Guid }, Properties: collect(distinct { Value: p.Value, Type: pt.Name }) } as agents, asp, t")
                .With("{ Text: { Name: t.Name, Guid: t.Guid }, Agents: collect(agents) } as references, asp, t")
                .With("distinct { Text: substring(t.Value, asp.StartIndex, asp.EndIndex - asp.StartIndex + 1), References: collect(distinct references) } as result")
```

## S30 · Linking the Cardinal passage back to the Claim

The portable Claim-reference property has an identity of its own. Its value retains the independently assigned graph Claim GUID.

`data/luca-landucci_diary/1480-12-05-[b7dcbc8d].json` · /children/0/standoffProperties/1, line 1, bytes [414, 588) · SHA-256 `ad99062d6bdbe39a9181091e66ea0135fc25307c22b1a3fe9874b039c9134635`. [Pinned source](https://github.com/argimenes/codex-data/blob/39760b838db528a57a3744392e0348e7b00af9f4/data/luca-landucci_diary/1480-12-05-%5Bb7dcbc8d%5D.json#L1)

```json
{"id":"151c1f0b-aabc-4881-b3a6-bb6e8fc22afe","type":"codex/claim-reference","start":4,"end":78,"value":"52b3f0ab-f516-4fa3-bc62-6673565236ed","zeroPoint":false,"metadata":[]}
```

## S31 · External composition in the last human-code candidate

The external filename reloads a DTO before construction. This specimen comes from the checkpoint preceding the explicitly AI-assisted experiment. The inspected loader has identical bytes at the final legacy mainline tip.

`src/blocks/document-block.ts` · lines 109–126 · SHA-256 `ac88226ad9ac036d463bf040210914feedae25897ad21bb08a1d8874d34bdca9`. [Pinned source](https://github.com/argimenes/speedy-ts/blob/27dbf3825ee8226e8927342a038feeaef8e55208/src/blocks/document-block.ts#L109-L126)

```typescript
    static getBlockBuilder() {
        return {
            type: BlockType.DocumentBlock,
            builder: async (container: HTMLElement, dto: IBlockDto, manager: UniverseBlock) => {
                if (dto.metadata?.loadFromExternal) {
                    const res = await fetchGet("/api/loadDocumentJson", { folder: dto.metadata.folder, filename: dto.metadata.filename });
                    const json = await res.json();
                    if (!json.Success) {
                        console.log("DocumentBlock.getBlockBuilder", { container, dto });
                    } else {
                        dto = json.Data.document;
                    }
                }
                const document = new DocumentBlock({ ...dto, manager });
                document.applyBlockPropertyStyling();
                document.generateIndex();
                await manager.buildChildren(document, dto);
                container.appendChild(document.container);
```

## S32 · The first Solid reconstruction adds a live reference placement

The command installs a different placement under the receiving composition using the source content key. Unlink addresses the reference placement.

`src/block-tree/commands.ts` · lines 596–623 · SHA-256 `59226e252626b5da0467cec3d01a86dd14eba86b6ac8908398b1ce529cbe8f01`. [Pinned source](https://github.com/argimenes/mutable-os/blob/d7f3c3a45b45ef4ef6bfb496c997f26044ec1941/src/block-tree/commands.ts#L596-L623)

```typescript
  transclude(
    sourceKey: NodeKey | PlacementKey,
    destination: Destination,
  ): PlacementKey {
    const state = this.state();
    const source = state.placements[this.placementKey(sourceKey, state)];
    const target = this.resolveInsertion(destination, undefined, state);
    const placementKey = createPlacementKey();
    const children = [...target.children];
    children.splice(target.index, 0, placementKey);
    this.publish("Transclude Block", [
      {
        kind: "put-placement",
        record: { key: placementKey, contentKey: source.contentKey, kind: "reference" },
      },
      { kind: "put-content", record: this.updatedChildren(target.owner, children) },
    ]);
    return placementKey;
  }

  unlink(key: NodeKey | PlacementKey): void {
    const state = this.state();
    const placement = state.placements[this.placementKey(key, state)];
    if (placement.kind !== "reference") {
      throw new TreeCommandError("Only a reference placement can be unlinked");
    }
    this.remove(placement.key);
  }
```

## S33 · Contemporary Workspace membership and resident sharing

The route carries a Document reference, provider and identity independent of a storage hint. The resolver reuses the acquisition by file and validates the requested semantic owner before constructing a new lease.

`metamorphosis/chrysalis-i/application/resource-contracts.mts` · lines 251–260 · SHA-256 `41995bccc6556f5c1c5bac46c577517a628d41cf1d96ca48e982ace0ccdf32d2`. [Pinned source](https://github.com/argimenes/mutable-os/blob/5613cff91a39534545c60eeeef02db4536e1fe2a/metamorphosis/chrysalis-i/application/resource-contracts.mts#L251-L260)

```typescript
/** Detached canonical resource reference. Legacy Window routes retain their historical appearance for recovery only. */
export interface WorkspaceRoute {
  /** Enduring reference identity. */ id: string;
  /** Application provider entitled to interpret the reference. */ definition: string;
  /** Owning running/restorable instance. Absent on unadopted historical Window records. */ instanceId?: string;
  /** External authored Document identity and target. */ document: Ref;
  /** Cabinet-relative verified binding hint. */ key?: string;
  /** Optional legacy Window geometry in Desktop CSS pixels. */ bounds?: Bounds;
  /** True only for an existing I2 Window chain. */ legacy?: boolean;
}
```

`metamorphosis/chrysalis-i/application/resolver.mts` · lines 228–234 · SHA-256 `7ebb82c7e005c17269e92ffed0359d69010d778dfdd2c2f555d99e2b5dd1e789`. [Pinned source](https://github.com/argimenes/mutable-os/blob/5613cff91a39534545c60eeeef02db4536e1fe2a/metamorphosis/chrysalis-i/application/resolver.mts#L228-L234)

```typescript
      const target = Object.freeze(ref ? { ...ref } : { owner: resident.owner, id: resident.root });
      requireValue(target.owner === resident.owner, 'Stored Document identity mismatch');
      resident.runtime.type(target);
      const lease = createResidentLease(resident, target, actor, residency, commandServices);
      // Only a successfully constructed lease inherits this pending acquisition's pin.
      slot.clients++;
      return lease;
```

## S34 · Claim discovery and the persistent authoring boundary

Discovery selects the Claim by literal label and metadata. The frontend admits form editing only on the Entity path, with revision-checked capability supplied separately.

`metamorphosis/chrysalis-i/host/cabinet-semantic-read.mjs` · lines 24–42 · SHA-256 `75388c23763d3422192f03330053e9af8a1ea9d7d8fda3111ec8182b7f27a241`. [Pinned source](https://github.com/argimenes/mutable-os/blob/5613cff91a39534545c60eeeef02db4536e1fe2a/metamorphosis/chrysalis-i/host/cabinet-semantic-read.mjs#L24-L42)

```javascript
  const { table, label } = family;
  const filter = term ? `WHERE instr(lower(guid || ' ' || coalesce(typename,'') || ' ' || ${label}), ?) > 0` : '';
  const args = term ? [term.toLowerCase()] : [];
  const rows = db.prepare(`SELECT guid AS id, typename AS type, revision, substr(${label}, 1, 512) AS name
    FROM ${table} ${filter} ORDER BY guid LIMIT ? OFFSET ?`).all(...args, limit + 1, offset);
  return {
    rows: rows.slice(0, limit).map(row => ({
      ...row, name: row.name || row.type || row.id, cabinet,
      target: cabinetKnowledgeTarget(cabinet, kind, row.id),
    })),
    hasMore: rows.length > limit,
  };
}

// SQL identifiers are internal and constant. Only the page values are bound.
const discoveryFamilies = Object.freeze({
  claims: { table: 'Claim', label: "coalesce(expression, '')" },
  relationships: { table: 'Relationship', label: 'typename' },
});
```

`metamorphosis/chrysalis-i/mutable/cardex.mjs` · lines 147–152 · SHA-256 `4a7c3588a4008fa4cb9b3838f3cc67d7b7dfecfff4d4ff626db067ce22868dd1`. [Pinned source](https://github.com/argimenes/mutable-os/blob/5613cff91a39534545c60eeeef02db4536e1fe2a/metamorphosis/chrysalis-i/mutable/cardex.mjs#L147-L152)

```javascript
      const editable = family === 'entities' && status !== 'retired' && entityWriter &&
        isCabinetKnowledgeTarget(record.target, 'entities') &&
        record.target.cabinet === cabinet && record.target.id === record.id &&
        /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(record.id);
      if (editable) renderForm(record);
      else renderInspection(family, result);
```

## S35 · Historical Trait resolution retains the target family

Exact historical interpretation requires import evidence. A matching Claim GUID with the wrong original or current kind fails Trait admission.

`metamorphosis/chrysalis-i/host/cabinet-semantic-read.mjs` · lines 84–99 · SHA-256 `a9e4899421db6b258d9d865b7bbed1e1dd35856b074ada68dfd5d2957ae0012f`. [Pinned source](https://github.com/argimenes/mutable-os/blob/5613cff91a39534545c60eeeef02db4536e1fe2a/metamorphosis/chrysalis-i/host/cabinet-semantic-read.mjs#L84-L99)

```javascript
    if (kind === 'claims') {
      const { record, complete } = foundation.semantics({ op: 'get', recordType: 'Claim', guid: id });
      if (!record) return { status: 'missing', consistency };
      if (source) {
        // A lexical ID under an archive convention needs actual import evidence.
        // A Cabinet-local Claim with the same GUID is insufficient.
        const sources = record.attributes?.legacyImport?.sourceRecords;
        const bindings = Array.isArray(sources) ? sources.filter(entry =>
          entry?.file === 'graph/nodes/claims.json' && entry.legacyGuid === id) : [];
        if (bindings.length !== 1)
          return { status: bindings.length ? 'ambiguous' : 'unqualified', consistency };
        if (source === 'codex/trait-reference' &&
            (record.typename !== 'Trait' || bindings[0].record?.Role !== 'Trait'))
          return { status: 'unqualified', consistency };
        if (bindings[0].record?.IsDeleted) return { status: 'retired', consistency };
      }
```

## S36 · A historical citation of a relationship and its modern input gate

The original mark names the identified parent/child assertion. Contemporary media admission checks the property family before constructing an editable native mark.

`data/luca-landucci_diary/1462-09-04-[a9d8331f].json` · /children/0/standoffProperties/6, line 1, bytes [2085, 2268) · SHA-256 `a2639f902518fbbbd24c524cf5ccc3c31399a4b7467091479eccd74dc5cd5518`. [Pinned source](https://github.com/argimenes/codex-data/blob/39760b838db528a57a3744392e0348e7b00af9f4/data/luca-landucci_diary/1462-09-04-%5Ba9d8331f%5D.json#L1)

```json
{"id":"7da03c91-4acf-4a47-b93d-012abff2247e","type":"codex/meta-relation-reference","start":33,"end":48,"value":"5f38040c-5607-447b-af2b-ef62db6cc9bc","zeroPoint":false,"metadata":[]}
```

`metamorphosis/chrysalis-i/media/convert.mjs` · lines 119–127 · SHA-256 `207919347a09405ddc0e5b24fe96861d44564b24e064badcbb3effcc7a8f6947`. [Pinned source](https://github.com/argimenes/mutable-os/blob/5613cff91a39534545c60eeeef02db4536e1fe2a/metamorphosis/chrysalis-i/media/convert.mjs#L119-L127)

```javascript
    requireMedia(
      !mark.isDeleted && Object.hasOwn(scholarlyTypes, mark.type),
      'Unqualified or retired Property ' + mark.type,
    );
    for (const name of ['zeroPoint', 'isZeroWidth', 'isDeleted'])
      requireMedia(mark[name] === undefined || typeof mark[name] === 'boolean', 'Invalid ' + name);
    const { id, type, start, end, value, ...authored } = mark;
    identifier(id, 'Property');
    const anchor = convertLegacyAnchor(mark, length);
```

## S37 · Ordinary Entity reference reading after the architectural correction

The same scope qualifies local UUIDs without making retrieval or availability the Document writer. The resolved value records separate diagnostic outcomes.

`metamorphosis/chrysalis-i/mutable/persistent-knowledge.mjs` · lines 125–141 · SHA-256 `e711e95463841288acfe6cdee9e7f42bcc3ee97980078043f41e92b2ef7a2638`. [Pinned source](https://github.com/argimenes/mutable-os/blob/5613cff91a39534545c60eeeef02db4536e1fe2a/metamorphosis/chrysalis-i/mutable/persistent-knowledge.mjs#L125-L141)

```javascript
        const requested = Array.from(targets, target =>
          isCabinetKnowledgeTarget(target, 'entities') ? { ...target } :
            typeof target === 'string' ? target : undefined);
        const needsCabinet = requested.some(target => isLocalEntityGuid(target) || isCabinetKnowledgeTarget(target, 'entities'));
        const { cabinet } = needsCabinet ? await acquireTicket(signal) : {};
        const qualified = requested.map(target => qualifyEntityReference(target, cabinet));
        const ids = [...new Set(qualified.filter(target => target && target.cabinet === cabinet).map(target => target.id))];
        const retrieve = (keys, scope) => retrieveEntityReferences(cabinet, keys, scope);
        const records = ids.length && shareEntityReferences
          ? await shareEntityReferences(ids, signal ?? owner, retrieve)
          : await retrieve(ids, signal);
        return qualified.map(target => {
          if (!target) return { status: 'unqualified' };
          if (target.cabinet !== cabinet) return { status: 'unavailable' };
          const record = records.get(target.id);
          return record ? { status: record.deleted ? 'retired' : 'resolved', record } : { status: 'missing' };
        });
```

## Glossary

- [Source anchor](../../ontology/glossary.md#term-source-anchor) — A location at a specific revision.
- [Witness](../../ontology/glossary.md#term-witness) — A retained observation or source specimen.
- [Repository revision](../../ontology/glossary.md#term-source-revision) — A Git commit that fixes the bytes being cited.
