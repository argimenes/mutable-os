; Facta II corrected candidate 0.2, witness profile, no production authority.
; Grammar declarations below describe actual codec.mjs/query.mjs forms.
; Glossary: ../../../ontology/glossary.md#concept-block, #concept-claim,
; #term-revision, #term-text-gap.
(facta-candidate "0.2"
  (physical "substrate.sql" "format-version 1")
  (identity (address Cabinet-GUID Versioned-Namespace Owner-Or-Null Exact-Local-Identity)
    (knowledge-identity GUID) (native-identity exact-local-string)
    (independent-owner null) (native-owner exact-owner-string))
  (production
    (record-v1 Address Kind Revision-String State-String Attribution-Map Field-Map
      (incidences "Incidence*"))
    (incidence Identity Family Role Typed-Target Order-String-Or-Null)
    (attribution createdUtc creationActor modifiedUtc amendmentActor)
    (state "active" "retired"))
  (typed-values
    (null) (boolean true-or-false) (string JSON-String) (symbol JSON-String)
    (integer Integer-String) (binary64 Finite-Number-String)
    (decimal Integer-Coefficient-String Scale-String)
    (reference Address) (temporal-reference Address)
    (quantity Numeric-Value Unit-Address)
    (range Lower-Or-Unbounded Upper-Or-Unbounded Inclusive-Or-Exclusive Inclusive-Or-Exclusive)
    (list "Value*") (map (entry Key Value) "*") (ordered-map (entry Key Value) "*")
    (opaque Provider-String Inert-Expression) (blob-ref SHA256-String))
  (admission
    (knowledge entity time statement evidence dataset dataset-membership graph-mark-binding)
    (native document-block text-block block block-relation block-property
      standoff-property standoff-segment document-binding source-binding)
    (identification actor profile)
    (inquiry query query-execution query-result-membership)
    (vocabulary registered-definition)
    (arrangement workspace application-instance application-resource-route placement)
    (media asset))
  (statements
    (structural-kind Field "statementKind")
    (semantic-type Field "semanticType" (string symbol reference))
    (claim (optional "expression"))
    (trait (role "participant" "Subject" 1 many) (role "qualifier" "type-of" 1 many))
    (relationship (field "relationshipMode") (binary (role "participant" "source" 1 1)
      (role "participant" "target" 1 1)) (nary (participants 2 many)))
    (property (role "participant" "Subject" 1 1) (role "classifier" "property-type" 1 1)
      (required "value"))
    (datapoint (required "value") (dimension "Identified-Incidence*"))
    (extension (registered-definition "name" "definition"
      (declaration statement role-family role-name min max value-kind))))
  (native-profile
    (block wire wireKeys dataKeys wireIndex text-if-text-block)
    (block-relation wire wireKeys wireIndex composition-incidences)
    (block-property wire wireIndex owning-block-incidence)
    (standoff-property wire wireKeys wireIndex)
    (standoff-segment wire wireKeys wireIndex anchor generation header-and-target-incidences)
    (source-binding wire source-and-receiving-incidences)
    (document-binding name token encoding wire wireKeys document-incidence)
    (coordinate-unit Unicode-scalar-gap)
    (anchor (range start end half-open) (point at affinity)))
  (query-profile "facta-query@1"
    (query (find Node-Name) (node Node-Name "Predicate*") "+" (limit Page-String) "?" (after Continuation) "?")
    (predicate (kind Kind) (statement-kind Kind) (statement-kinds "Kind+")
      (id Address) (type Typed-Classification)
      (role Family Role Target-Or-Var) (related Target-Or-Var)
      (literal Text) (fts Phrase)
      (value Path eq-or-lt-or-le-or-gt-or-ge Typed-Value)
      (overlap Path Comparable-Lower Comparable-Upper))
    (variable (var Name))
    (comparison-profile int64@1 binary64@1)
    (limits (nodes 3) (predicates 16) (page 100) (display-incidences-per-record 16))
    (open-decision distinct-incidence-predicate exact-decimal-order date-order unit-conversion
      type-descendant-inference canonical-elw-observation-profile)))
