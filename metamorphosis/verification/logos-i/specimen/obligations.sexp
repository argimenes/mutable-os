(record logos:uncertain-mutation-continuity
  (clause equivalent-retry
    (scope admitted-uncertain-operation)
    (condition uncertain-acknowledgement equivalent-retry)
    (outcome preserve-operation-identity preserve-request))
  (clause retirement-and-uncertainty
    (scope admitted-uncertain-operation)
    (condition uncertain-acknowledgement navigation-away interaction-retirement)
    (outcome distinguish-unknown-from-success-and-failure prevent-new-logical-mutation distinguish-recovery-withdrawal-abandonment)))

(record logos:document-referential-independence
  (clause document-survival
    (scope authored-knowledge-reference)
    (condition referent-missing referent-retired referent-unavailable referent-restored)
    (outcome independent-document-validity-edit-save preserve-authored-reference no-implicit-document-mutation)
    (guard change-only-through-authorised-document-mutation)))

(record logos:faithful-reference-authorship
  (clause faithful-link
    (scope explicit-reference-authorship)
    (condition explicit-selection)
    (guard exact-intended-entity exact-intended-extent eligible-authoring-context refuse-substituted-superseded-target)
    (outcome exact-reference-authorship))
  (clause committed-reference
    (condition referent-unavailable)
    (outcome preserve-committed-property-validity)))

(record logos:gateway-participation-authority
  (clause admission
    (scope participation-and-capability)
    (condition actor-declaration profile-selection capability-invocation)
    (guard owner-grant distinguish-identification-authentication-authorisation-attribution)
    (outcome capture-original-participant))
  (clause before-commit
    (condition retirement-before-commit)
    (outcome refuse-ineligible-work))
  (clause committed-outcome
    (condition acknowledged-commit recoverable-commit)
    (outcome retain-original-attribution)))

(record logos:workstation-acceptance
  (clause receipt-settlement
    (scope accepted-workstation)
    (condition source-withdrawn presentation-retired)
    (outcome independent-receipt-settlement)
    (guard eligible-document-source registered-provider independent-session))
  (clause confirmation
    (scope accepted-workstation)
    (condition material-preferred-name-change)
    (guard fresh-confirmation)
    (observation focused-preinstall-refusal independent-session surviving-overlap atomic-native-undo)
    (limitation accepted-scoped-witness)))

(record logos:is25
  (clause direct-selection
    (scope inline-ii-prototype)
    (condition admitted-current-nominee)
    (guard owner-grant current-page-and-nomination exact-native-source qualified-entity-key legal-range respect-known-withdrawal checked-native-publisher)
    (outcome use-observed-qualified-nominee square-observed-name round-preserve-wording omit-repeat-referent-read))
  (clause installation-receipt
    (scope inline-ii-prototype)
    (condition actual-changed-native-link)
    (guard actual-changed-receipt))
  (clause later-resolution
    (scope inline-ii-prototype)
    (condition referent-unavailable)
    (outcome preserve-authored-reference independent-document-validity-edit-save distinguish-absence-from-unavailable)
    (limitation no-claim-current-referent-currency no-global-owner-contract-change)))

(record logos:is26
  (clause creation-admission
    (scope inline-ii-prototype)
    (condition explicit-create-gesture)
    (guard creation-only-role owner-grant exact-native-source valid-captured-name no-other-unresolved-cabinet-operation)
    (outcome immutable-expected-absence-request deliberate-same-name-permitted))
  (clause uncertain-retry
    (scope inline-ii-prototype)
    (condition uncertain-acknowledgement)
    (outcome preserve-operation-identity preserve-request prevent-new-logical-mutation retain-recovery))
  (clause source-withdrawal
    (scope inline-ii-prototype)
    (condition source-withdrawn acknowledged-commit)
    (outcome independent-receipt-settlement retain-confirmed-receipt refuse-stale-link))
  (clause recovered-link
    (scope inline-ii-prototype)
    (condition confirmed-receipt-retained)
    (guard fresh-explicit-link exact-native-source qualified-entity-key checked-native-publisher)
    (outcome exact-reference-authorship))
  (clause confirmed-target
    (scope inline-ii-prototype)
    (condition acknowledged-commit)
    (guard exact-native-source qualified-entity-key checked-native-publisher)
    (outcome use-confirmed-target omit-repeat-referent-read))
  (clause native-link-failure
    (scope inline-ii-prototype)
    (condition native-link-failure)
    (outcome retain-confirmed-receipt preserve-created-entity))
  (clause native-result
    (scope inline-ii-prototype)
    (condition actual-changed-native-link)
    (guard actual-changed-receipt)
    (outcome retire-only-owned-session)
    (limitation no-broad-writer-grant no-second-receipt-owner no-global-owner-contract-change))
  (clause native-history
    (scope inline-ii-prototype)
    (condition native-undo-redo)
    (outcome native-only-undo-redo no-graph-write no-mode-resurrection))
  (clause native-persistence
    (scope inline-ii-prototype)
    (condition native-file-persistence)
    (guard explicit-save-request)
    (outcome manual-save)))

(record logos:proportionality-proposal
  (clause candidate-correspondence
    (scope proportionality-review)
    (guard owner-grant)
    (outcome proportionate-defensive-measures retain-authored-integrity disclose-residual-risk)
    (limitation canonical-adoption-pending no-global-owner-contract-change))
  (clause scoped-trial
    (scope inline-ii-prototype)
    (condition admitted-current-nominee acknowledged-commit)
    (guard exact-native-source respect-known-withdrawal native-receipt-evidence)
    (outcome omit-repeat-referent-read)
    (limitation no-global-owner-contract-change)))

(record logos:l2-4
  (clause held-response
    (scope inline-ii-observation)
    (condition source-withdrawn acknowledged-commit)
    (observation held-real-response escape-withdrew-source unchanged-native-revision independent-receipt-settlement no-stale-native-link fresh-explicit-link native-revision-seven)
    (limitation controlled-transport-observation))
  (clause lost-response
    (scope inline-ii-observation)
    (condition uncertain-acknowledgement)
    (observation dropped-real-response host-committed preserve-operation-identity preserve-request same-original-participation same-confirmed-target no-automatic-native-write known-page-supersession fresh-explicit-link native-revision-eight)
    (limitation controlled-transport-observation)))

(record logos:l2-5
  (clause native-history-and-persistence
    (scope inline-ii-observation)
    (condition native-undo-redo explicit-manual-save)
    (observation native-only-undo-redo original-entity-survived no-graph-write no-mode-resurrection seed-file-unchanged-until-save one-native-file-replace six-qualified-references cold-reopen no-graph-lookup-on-save)
    (limitation controlled-transport-observation)))
