# Experimental change impact

Selection `MentionProjectionIndependentDemand`

## Direct candidate obligations

- `MentionProjectionIndependentDemand.RetirementIsolation` from `IndependentConsumerLifetime.RetirementIsolation`
- `MentionProjectionIndependentDemand.LateDeliveryExclusion` from `IndependentConsumerLifetime.LateDeliveryExclusion`

## Explicit composition relationships

No declared links in this projection.

## Canonical assertions linked by a realisation

- `assertion:MentionProjectionConsumerIndependence`

## Potentially affected canonical scenarios

- `scenario:MentionProjection.CardexLERAgreement`
- `scenario:MentionProjection.ResonanceWithoutLER`
- `scenario:MentionProjection.RetireAndReacquireDemand`

## Declared witness limits

- `scenario:MentionProjection.RetireAndReacquireDemand` for `MentionProjectionIndependentDemand.RetireOneOfTwo` · actual demand retirement and fresh acquisition; qualify late observation where the production path permits delayed delivery

## Direct implementation anchors

- `anchor:edition.admit-mention-observer` at `chrysalis-i/extensions/edition-mentions.mjs:164`
- `anchor:edition.own-resonance-demand` at `chrysalis-i/extensions/edition.mts:156`
- `anchor:edition.summary-semantic-referents` at `chrysalis-i/extensions/edition-context.mts:452`

## Evidence for examination

- `EmergenceIIIBMentionDemand` at `fabc7af6fdac66e782bed7af3ce001a7f8bd9e0f` · supports `scenario:MentionProjection.ResonanceWithoutLER`, `scenario:MentionProjection.RetireAndReacquireDemand`
- `EmergenceIIIBMentionSurfaceAgreement` at `fabc7af6fdac66e782bed7af3ce001a7f8bd9e0f` · supports `scenario:MentionProjection.CardexLERAgreement`
- `EmergenceIIIBMutationControls` at `fabc7af6fdac66e782bed7af3ce001a7f8bd9e0f` · addresses `assertion:MentionProjectionConsumerIndependence`
- `EmergenceIIIBNativeAndDemandBaseline` at `c00e2bfd9a7fac4b2c166e71da4f63ce12d99d37` · contradicts `scenario:MentionProjection.RetireAndReacquireDemand`
- `ResidentResearchProduction` at `fd0b36d40a50a842ab1b71c81d81778f1ffc1182` · supports `scenario:MentionProjection.CardexLERAgreement`, `scenario:MentionProjection.ResonanceWithoutLER`
- `ResidentSummaryBaseline` at `c7dad5a172283ec3497aa808ec4a18c55703cfb9` · contradicts `scenario:MentionProjection.CardexLERAgreement`

## Unverified consequences

Every affected item is a candidate for examination or requalification. The projection follows declared links.
Generated scenarios remain unqualified. Existing evidence keeps its tested revision and does not transfer.
The report does not infer runtime behaviour, concept equality or additional composition clauses.
