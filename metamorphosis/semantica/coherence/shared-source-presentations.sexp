(record coherence:shared-source-presentations
  (status documentary-review-candidate approved-intended-case illustrative-not-executed)
  (provenance case:J2 case:J3 decision:q01-actual-effect-admission)
  (references
    decision:q01-actual-effect-admission
    assertion:RealignmentSharedBlockEditAuthority
    assertion:SplitViewSharedAuthorship
    assertion:MountedResidentTextEcho
    assertion:CellCoordinateContinuity
    assertion:OccurrenceTypography
    assertion:CollectivePresentationCoherence
    assertion:EffectivePresentationEconomy
    assertion:FramePhaseOrder
    assertion:FrameReentryEligibility
    assertion:FrameCoalescing
    assertion:IdleLayoutException
    assertion:SurvivingIdentityIndependentLifetime
    concept:OccurrencePresentation
    concept:DocumentSessionAuthority)
  (participants
    (C admitted-Cabinet)
    (D native-source-Document C)
    (B qualified-TextBlock D)
    (P authored-Property D)
    (S authored-Segment P B)
    (W one-eligible-source-writer-and-history D)
    (R_before native-source-revision D)
    (R_after resulting-admitted-native-revision D)
    (O1 eligible-source-presentation D B)
    (O2 independent-eligible-source-presentation D B)
    (L1 actual-source-lease-or-offer O1)
    (L2 actual-source-lease-or-offer O2)
    (G1 O1-local-layout-and-geometry-validity)
    (G2 O2-local-layout-and-geometry-validity)
    (Qleft current-scoped-geometry-demand O1 G1)
    (Qright independent-current-scoped-geometry-demand O2 G2)
    (F shared-rendering-environment-cadence))
  (applicability
    (case-actual-current-admission O1 L1 D B R_before)
    (case-independent-eligible-view O2 L2 D B)
    (case-exact-ordinary-selection-coordinate-translation B R_before))
  (composition
    (source-effect
      (case-one-native-authoring-effect W D B R_before R_after)
      (case-exact-rebased-authored-P-S-native-coordinates P S R_after)
      (case-one-retained-source-history-and-native-dirty-effect W))
    (projection
      (case-eligible-source-Delta-follows-both-views D B R_after O1 O2)
      (case-local-directed-selection-and-independently-eligible-layout O1 O2)
      (case-distinct-effective-typography-width-transform-and-layout G1 G2))
    (geometry
      (case-current-pinned-demand-or-explicit-requalification Qleft Qright R_after)
      (case-live-current-layout-effective-presentation-and-transform Qleft O1 G1)
      (case-live-current-layout-effective-presentation-and-transform Qright O2 G2)
      (case-current-demand-layout-measure-paint F Qleft Qright)
      (case-late-invalidation-fences-pending-or-stale-publication G1 Qleft))
    (retirement
      (case-retire-only-optional-dependent-scope-and-work O2 L2 Qright)
      (case-independent-source-committed-edit-and-eligible-peer-survive W D O1)
      (case-fresh-remount-needs-current-source-revision-offer-and-demand O2)))
  (preservation
    (case-native-history-and-source-dirty-independent-of-geometry-and-selection W)
    (case-local-selection-active-and-dormant-distinct O1 O2)
    (case-valid-coincident-raw-image-reuse-within-one-current-occurrence)
    (case-same-key-in-independent-scope-does-not-cancel-peer F)
    (case-pending-before-entry-withdrawn-or-superseded-does-not-enter F))
  (discriminators
    (case-wrong-occurrence-box-refutes-composition-even-if-source-and-extent-match O1 O2 G1 G2)
    (case-old-layout-or-expired-borrow-cannot-publish-current-box Qleft Qright)
    (case-copy-with-equal-content-does-not-share-writer W))
  (evidence
    evidence:SplitViewIStockBrowserWitness
    evidence:TransclusionIIIMountedWitness
    historical-scoped-observations-not-new-journey-execution))
