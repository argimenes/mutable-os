; Facta II — unified graph schema, candidate 0.1 (2026-12-24)
; Proposed declarative schema vocabulary, not an existing executable language.
; All example @names are readable fixture aliases, not durable identifiers.
; Parse as inert data. Never eval a record or query as Lisp code.
;
; Prototype authority: one Facta SQLite database; no legacy Entity, Claim,
; Relationship, Block/Document or Standoff canonical tables and no parallel
; authoritative native JSON files. Existing product and research Cabinets
; remain unchanged. The departure from native-file checkpoint authority is
; authorised for the isolated experiment ONLY, not the production system.
;
; The physical companion is Facta-II-SQLite-Substrate.sql. Declarations below
; express validation rules, not implied SQL tables. Record types and roles
; are registered by providers. Adding a valid extension must not require DDL.
;
; Notation: (field name type cardinality) describes one named field.
; (role family name target cardinality) describes identified incidences.
; (extends K) inherits structural constraints, NOT authoring authority.
; (open-fields provider-owned) admits versioned extension payloads.
; (open-roles ...) allows explicitly declared, independently admitted roles.
; Cardinality many = 0..n, one = exactly 1, optional = 0..1, nonempty = 1..n.
; All declarations are proposals for prototype review; semantic constraints
; are evaluated by the applicable provider/owner, not by syntax alone.

(facta-schema
  (version "0.1-candidate")
  (mode isolated-prototype)
  (source-baseline "d76d405d49ab6b07adfabfcca7628f2e89cfca74")
  (storage
    (engine sqlite)
    (database "facta.db")
    (authoritative-records canonical-sexpressions)
    (authority-metadata one-cabinet-id transaction-revision receipt)
    (binary-media same-database-content-addressed-blob)
    (projections rebuildable-in-same-database)
    (legacy-tables forbidden)
    (native-file-authority absent-in-prototype)
    (export-files non-authoritative)
    (ordinary-runtime-state ephemeral)
    (production-migration not-authorised))
  (identity
    ; Cabinet and namespace distinguish authority and address family.
    ; owner is logical ownership qualification, not immediate parent.
    ; native independent Block owner = null. Document identity = root Block ID.
    (address
      (field cabinet UUID one)
      (field namespace versioned-symbol one)
      (field owner (union UUID null) one)
      (field id UUID one))
    (record-revision nonnegative-integer)
    (incidence-id UUID)
    (address-equality exact)
    (reference-resolution current-admission)
    (missing-reference retain-and-disclose)
    (distinct-equal-content distinct-identity)
    (historical-owner-root retain-or-flag-no-silent-rewrite))
  (serialization
    (record-envelope
      (field address Address one)
      (field kind versioned-symbol one)
      (field revision nonnegative-integer one)
      (field creation-actor ActorRef optional)
      (field created-utc instant optional)
      (field last-amendment-actor ActorRef optional)
      (field modified-utc instant optional)
      (field status (enum active retired) one)
      (field body SExpression one))
    (grammar inert-atoms-lists-strings)
    (string escaped-unicode-exact-no-implicit-normalisation)
    (canonical-order field-order-registered not-role-order)
    (unknown-payload preserve-opaque-or-refuse-write)
    (limits bounded-depth-atom-size-request-and-result)
    (expression-evaluation never))
  (value-types
    (value null)
    (value boolean)
    (value integer (representation exact-decimal-integer-token))
    (value decimal (representation coefficient-and-scale))
    (value binary64 (representation explicit-binary-floating-point))
    (value string)
    (value symbol (representation versioned-registered-or-authored-symbol))
    (value reference (target Address))
    (value quantity
      (field magnitude (union integer decimal binary64) one)
      (field unit EntityRef one))
    (value range
      (field lower (union typed-value unbounded) one)
      (field upper (union typed-value unbounded) one)
      (field lower-inclusive boolean one)
      (field upper-inclusive boolean one)
      (constraint compatible-comparable-endpoints)
      (constraint preserve-missing-versus-unbounded-versus-unknown))
    (value temporal-reference (target TimeEntityRef))
    (value list (element typed-value) (order explicitly-meaningful))
    (value map (key unique-symbol-or-string) (value typed-value))
    (value opaque (field provider versioned-symbol one) (field payload inert-sexpr one))
    (value blob-ref (field digest sha256 one))
    (policy
      (no-implicit-conversion unit calendar precision attribution)
      (numeric-index profiles must-prove-equivalence)
      (null missing-retired-unknown not-equivalent)
      (raw-temporal-components preserve)))
  (vocabulary
    (definition kind
      (field key versioned-symbol one)
      (field authority namespace one)
      (field parent registered-kind optional)
      (field fields field-declaration many)
      (field roles role-declaration many)
      (field constraints registered-validator many))
    (definition role
      (field key versioned-symbol one)
      (field family symbol one)
      (field target-kind registered-kind optional)
      (field cardinality cardinality one)
      (field ordered boolean one))
    (definition property-type
      (representation Entity)
      (role optional-context value-kind EntityRef optional)
      (role optional-context unit-dimension EntityRef optional)
      (role optional-context preferred-unit EntityRef optional)
      (field optional-value-schema versioned-schema optional)
      (policy definitions optional no-implicit-inheritance-or-reclassification)))
  (record-kinds
    (kind registered-definition
      (authority admitted-vocabulary-owner)
      (field definition-kind (enum statement-kind role value-type block-provider query-profile) one)
      (field definition inert-schema-sexpression one)
      (policy explicit-registration-and-validation-not-automatic-code-execution))
    (kind cabinet
      (authority system)
      (field name string optional))
    (kind actor
      (authority identification)
      (field name string one)
      (open-fields provider-owned))
    (kind profile
      (authority identification)
      (role declaration actor ActorRef optional)
      (open-fields provider-owned))
    (kind entity
      (authority knowledge)
      (field preferred-name string one)
      (field typename string optional)
      (field description typed-value optional)
      (field image AssetRef optional)
      (field alias identified-alias many)
      (open-fields provider-owned)
      (policy no-equivalence-by-name-or-alias))
    (kind time
      (extends entity)
      (field expression string optional)
      (field start raw-time-components optional)
      (field end raw-time-components optional)
      (field precision symbol optional)
      (field extent-kind symbol optional)
      (field approximation string optional)
      (field certainty string optional)
      (field qualifier string optional)
      (policy no-unapproved-normalisation))
    (kind statement
      (authority knowledge)
      (field statement-kind registered-statement-kind one)
      (field semantic-type (union EntityRef symbol string) optional)
      (field expression string optional)
      (field value typed-value optional)
      (field incidence identified-incidence many)
      (field provenance independently-identified-provenance many)
      (open-roles participant qualifier dimension context)
      (policy identity-independent-of-expression-role-values-and-witnesses))
    (statement-kind claim
      (extends statement)
      (role participant subject EntityRef many)
      (role participant object EntityRef many)
      (role participant according-to EntityRef many)
      (open-roles participant qualifier context)
      (policy zero-participant-permitted-if-admitted))
    (statement-kind trait
      (extends statement)
      (role participant subject EntityRef nonempty)
      (role qualifier characteristic ConceptEntityRef nonempty)
      (open-roles participant qualifier context)
      (policy never-implicitly-reclassify-subject))
    (statement-kind relationship
      (extends statement)
      (field relationship-type (union EntityRef legacy-type-string) one)
      (role participant participant EntityRef many)
      (constraint at-least-two-participant-incidences)
      (open-roles participant qualifier context)
      (policy binary-direction-is-specialisation-not-universal)
      (policy same-entities-type-do-not-imply-same-statement))
    (statement-kind property
      (extends statement)
      (role participant subject EntityRef one)
      (role classifier property-type EntityRef one)
      (field value typed-value one)
      (role participant according-to EntityRef many)
      (role context documented-in EntityRef many)
      (role qualifier at-time TimeEntityRef many)
      (open-roles participant qualifier context)
      (policy exactly-one-subject-not-exactly-one-entity)
      (policy multiple-properties-of-same-type-per-subject))
    (statement-kind datapoint
      (extends statement)
      (field value typed-value one)
      (role dimension dimension (union EntityRef typed-value) many)
      (open-roles dimension participant qualifier context)
      (policy no-privileged-subject-required))
    (kind evidence
      (authority knowledge)
      (role evidence statement StatementRef one)
      (field recorded-source QualifiedDocumentOrResourceRef one)
      (field recorded-block QualifiedBlockRef optional)
      (field recorded-mark QualifiedStandoffRef optional)
      (field recorded-generation SourceGeneration one)
      (field recorded-extent TypedAnchor optional)
      (field evidence-kind symbol one)
      (field excerpt string optional)
      (policy retain-historical-association-if-source-missing)
      (policy source-association-not-truth-or-speech-attribution))
    (kind dataset
      (authority knowledge)
      (field name string optional)
      (field description string optional)
      (field mode (enum curated query-defined) one)
      (role definition query QueryRef optional)
      (open-fields provider-owned)
      (policy explicit-query-execution-not-implicit-on-read))
    (kind dataset-membership
      (authority knowledge)
      (role membership dataset DataSetRef one)
      (role membership datapoint DataPointStatementRef one)
      (policy independent-membership-identity)
      (policy unique-admitted-set-point-pair)
      (policy neither-dataset-nor-membership-owns-point-existence))
    (kind query
      (authority inquiry)
      (field name string optional)
      (field definition inert-query-sexpression one)
      (field language-version versioned-symbol one)
      (field recording-actor ActorRef optional)
      (policy ordinary-search-does-not-create-query))
    (kind query-execution
      (authority inquiry)
      (role execution query QueryRef one)
      (field immutable-definition inert-query-sexpression one)
      (field scope typed-value one)
      (field outcome typed-value one)
      (field coverage typed-value one)
      (policy explicit-recording-with-independent-history))
    (kind query-result-membership
      (authority inquiry)
      (role membership execution QueryExecutionRef one)
      (role membership result Address one)
      (policy recorded-answer-not-ongoing-truth))
    (kind block
      (authority native-owner)
      (field provider-type versioned-symbol one)
      (field provider-data inert-typed-value one)
      (open-fields provider-owned))
    (block-kind document-block
      (extends block)
      (field title string optional)
      (constraint canonical-root-id-is-document-id)
      (policy file-name-or-occurrence-is-not-identity))
    (block-kind text-block
      (extends block)
      (field text string one)
      (policy text-by-block-not-by-cell)
      (policy full-text-inline-first-measure-local-edit-cost)
      (policy if-needed-versioned-authoritative-chunk-profile-no-new-logical-blocks)
      (policy scalar-wire-coordinates-and-grapheme-projection-distinct))
    (block-kind container-block
      (extends block)
      (open-fields provider-owned))
    (block-kind media-block
      (extends block)
      (role content asset AssetRef one)
      (open-fields provider-owned))
    (block-kind extension-block
      (extends block)
      (open-fields provider-owned)
      (policy preserve-unrecognised-provider-payload))
    (kind block-relation
      (authority native-owner)
      (field relation-kind (enum owned reference) one)
      (field role versioned-symbol one)
      (role composition subject QualifiedBlockRef one)
      (role composition object QualifiedBlockRef one)
      (field order nonnegative-integer optional)
      (constraint owned-edges same-owner rooted acyclic sole-parent)
      (constraint registered-compatible-endpoints-and-counts)
      (policy reference-does-not-adopt-target-or-grant-access))
    (kind block-property
      (authority native-owner-or-receiving-placement)
      (field provider-type versioned-symbol one)
      (field value typed-value one)
      (field metadata typed-value one)
      (field owner QualifiedBlockOrPlacementRef one)
      (policy distinct-from-statement-property-and-standoff))
    (kind standoff-property
      (authority native-owner)
      (field provider-type versioned-symbol one)
      (field semantic-owner (union DocumentRef QualifiedBlockRef) one)
      (field value typed-value one)
      (field metadata typed-value one)
      (field compatibility-rank nonnegative-integer optional)
      (policy independent-header-identity-no-implicit-shared-meaning))
    (kind standoff-segment
      (authority native-owner)
      (role segment header QualifiedStandoffRef one)
      (role segment target QualifiedBlockRef one)
      (field extent TypedAnchor one)
      (field anchor-policy versioned-symbol one)
      (field compatibility-rank nonnegative-integer optional)
      (constraint same-admitted-owner-and-valid-registered-target)
      (policy overlap-permitted rank-is-not-inherent-semantic-order))
    (anchor-types
      (anchor scalar-range
        (field start nonnegative-integer one)
        (field end nonnegative-integer one)
        (constraint start-less-than-end-within-exact-target-text)
        (interval half-open))
      (anchor scalar-point
        (field at nonnegative-integer one)
        (field affinity (enum before after) one))
      (anchor historical
        (field coordinate (enum cell utf16) one)
        (field raw-components typed-value one)
        (policy preserve-original-coordinate never-infer-exact-conversion))
      (anchor extension-media-range
        (field coordinate-system versioned-symbol one)
        (field components typed-value one)
        (policy future-registered-policy no-current-admission-inferred)))
    (kind graph-mark-binding
      (authority knowledge)
      (field authored-mark-address QualifiedStandoffRef one)
      (field observed-source-generation SourceGeneration optional)
      (policy authored-mark-projection-rebuildable-not-canonical-binding-or-enrichment)
      (policy independent-graph-enrichment-persists-after-mark-withdrawal)
      (policy no-graph-write-authorises-native-edit))
    (kind source-binding
      (authority receiving-native-owner)
      (role binding receiving QualifiedBlockRef one)
      (role binding source QualifiedBlockRef one)
      (field receiving-role versioned-symbol one)
      (field resolution-hint string optional)
      (policy reference-not-copy current-access-separate))
    (kind asset
      (authority media)
      (field digest sha256 optional)
      (field mime string optional)
      (field title string optional)
      (field external-locator string optional)
      (policy imported-controlled-bytes-in-same-database)
      (policy external-locator-not-access-grant))
    (kind workspace
      (authority workspace-owner)
      (role root block QualifiedBlockRef one)
      (open-fields provider-owned))
    (kind application-instance
      (authority arrangement-owner)
      (field definition versioned-symbol one)
      (field meaningful-state inert-typed-value optional)
      (policy no-persisted-live-grant-or-process))
    (kind application-resource-route
      (authority workspace-owner)
      (role route participant ApplicationInstanceRef one)
      (role route resource Address one)
      (field role versioned-symbol one)
      (policy route-identity-not-live-access))
    (kind placement
      (authority arrangement-or-receiving-owner)
      (role placement target QualifiedBlockRef one)
      (role placement parent PlacementRef optional)
      (field via BlockRelationRef optional)
      (field overrides typed-value optional)
      (field persisted-bounds typed-value optional)
      (policy occurrence-not-owned-content)
      (policy measured-geometry-and-selection-ephemeral))
    (kind document-binding
      (authority native-owner)
      (role binding document DocumentRef one)
      (field display-name string optional)
      (field import-origin typed-value optional)
      (field acknowledged-checkpoint SourceGeneration optional)
      (policy prototype-checkpoint-in-same-database)))
  (incidence-model
    (field id UUID one)
    (field family versioned-symbol one)
    (field role versioned-symbol one)
    (field target (union Address typed-value) one)
    (field order nonnegative-integer optional)
    (policy preserve-repeated-role-and-target-with-distinct-id)
    (policy family-and-role-distinct)
    (policy explicit-order-only-where-role-defines-it))
  (authority
    (domain native-owner
      (owns blocks composition authored-standoff native-content-checkpoint)
      (admission expected-owner-revision registered-rules current-writer))
    (domain knowledge
      (owns entities statements evidence dataset independent-graph-enrichments)
      (admission expected-record-revision exact-target-registration current-role original-participation))
    (domain inquiry
      (owns recorded-query-definition execution-and-membership)
      (admission explicit-record-intent current-role))
    (domain arrangement
      (owns application-state placement resource-membership)
      (admission current-owner-and-restoration-policy))
    (domain identification
      (owns authored-actor-and-profile)
      (admission current-local-identification))
    (system
      (receipt operation-id actor origin immutable-request outcome)
      (policy retry-of-equivalent-original-operation-no-duplicate-effect)
      (policy transaction-scope-one-actual-authority)
      (policy one-db-does-not-license-cross-domain-write)
      (policy no-implicit-write-on-read-query-navigation-or-render)))
  (projection-program
    (derive node-classification from canonical-record)
    (derive reference-incidence from exact-address-and-role)
    (derive typed-values from declared-field-or-incidence-path)
    (derive native-text-search from acknowledged-native-text)
    (derive standoff-interval from exact-typed-segment-and-generation)
    (derive source-coverage from actual-observation)
    (derive blob-reference from asset-record)
    (policy rebuild-without-changing-canonical-records)
    (policy canonical-and-required-projection-updates-one-sqlite-transaction)
    (policy optional-derived-work-failure-does-not-erase-acknowledged-authored-content)
    (policy disclose-partial-stale-unavailable))
  (query-language
    (version "facta-query@0.1-experimental")
    (forms find and role-predicate typed-value-predicate same-variable text-predicate bounded-page)
    (semantics conjunctive-existential-role-lookup exact-identity)
    (policy repeated-predicate-does-not-imply-distinct-incidences)
    (policy explicit-distinct-incidence-constraint-when-intended)
    (policy deterministic-parameterised-sql-no-eval-or-user-supplied-sql)
    (policy no-global-client-scan)
    (policy exact-numeric-profile-or-explicit-refusal)
    (policy current-activation-and-owner-consistency)
    (policy bounded-result-and-coverage))
  (qualification-plan
    (freeze accepted-product-and-cardex-specimens)
    (branch "spike/facta-ii-sexpression-graph")
    (use disposable-cabinet-only)
    (witness cold-reopen-sole-facta-database)
    (witness n-ary-role-with-distinct-repeated-incidences)
    (witness previous-binary-relationship-and-historical-n-ary-preserve-identity)
    (witness property-single-subject-with-many-context-entities)
    (witness same-subject-and-type-distinct-properties)
    (witness datapoint-multi-dataset-membership)
    (witness text-block-typed-native-scalar-edit-and-history)
    (witness overlapping-and-multisegment-standoff-and-point-affinity)
    (witness unicode-interior-anchor-preservation)
    (witness owned-reparent-versus-reference-and-transclusion)
    (witness native-mark-withdrawal-independent-knowledge-survives)
    (witness exact-receipt-and-cabinet-close-reopen-no-revived-grant)
    (witness new-statement-kind-and-roles-with-zero-ddl)
    (witness rebuild-all-projections-preserve-canonical-content)
    (benchmark comparable-indexed-inquiry-write-storage-reopen)
    (benchmark large-text-block-local-edit-avoid-document-materialisation)
    (gate no-production-migration-or-accepted-contract-change-without-explicit-approval)))
; End of schema declarations.
;
; Illustrative canonical records below use readable fixture aliases for display.
; In the prototype parser these would be expanded to exact qualified Addresses.
;
(example
  (entity (id @florence) (preferred-name "Florence") (typename "Place"))
  (entity (id @population) (preferred-name "Population") (typename "PropertyType"))
  (statement
    (id @p1)
    (kind property)
    (incidence (id @i1) (family participant) (role subject) (target @florence))
    (incidence (id @i2) (family classifier) (role property-type) (target @population))
    (value (integer 50000))
    (incidence (id @i3) (family participant) (role according-to) (target @historian))
    (incidence (id @i4) (family qualifier) (role at-time) (target @year-1427))
    (incidence (id @i5) (family context) (role documented-in) (target @register)))
  (document-block (id @d1) (title "Florentine notes"))
  (text-block (owner @d1) (id @b1) (text "Florence counted 50000 inhabitants."))
  (block-relation (id @edge-1) (kind owned) (role content)
    (subject @d1) (object (block @d1 @b1)) (order 0))
  (standoff-property (owner @d1) (id @mark-1)
    (provider-type "mutable/entity-reference@1")
    (value (reference @florence)))
  (standoff-segment (owner @d1) (id @segment-1)
    (header @mark-1) (target (block @d1 @b1))
    (extent (scalar-range (start 0) (end 8)))
    (anchor-policy "example/entity-reference@1"))
  (evidence (id @witness-1) (statement @p1)
    (recorded-source @d1) (recorded-block (block @d1 @b1))
    (recorded-mark @mark-1) (recorded-generation @saved-generation)
    (recorded-extent (scalar-range (start 0) (end 35)))
    (evidence-kind quotation)))
