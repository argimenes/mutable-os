"""Discriminate the experimental grammar from canonical Semantica adoption.

Glossary. [Architectural scenario](../ontology/glossary.md#term-architectural-scenario)
expresses conditions and observable outcomes for a scoped witness.
"""
import copy
from pathlib import Path
from tempfile import TemporaryDirectory
import unittest
import xml.etree.ElementTree as ET

from architectural_generics import Inventory, instantiate, render, validate
from architectural_generics_impact import project_impact
from generate_pilot import ROOT, collect_declarations


PROPOSAL = ROOT / 'proposals' / 'semantica-v-architectural-generics.experimental.xml'


class ArchitecturalGenerics(unittest.TestCase):
    """Exercise one loss of architectural meaning per malformed input."""

    def setUp(self):
        self.document = ET.parse(PROPOSAL).getroot()
        # Keep mutation controls independent of canonical evidence updates.
        refs = frozenset(value for node in self.document.iter() for value in node.attrib.values()
                         if value.startswith(('concept:', 'assertion:', 'scenario:')))
        self.inventory = Inventory(refs, frozenset({'authority', 'lifetime', 'identity', 'coherence', 'persistence'}))

    def node(self, query):
        node = self.document.find(query)
        self.assertIsNotNone(node, query)
        return node

    def assert_invalid(self, pattern):
        with self.assertRaisesRegex(ValueError, pattern):
            validate(self.document, self.inventory)

    def test_old_canonical_grammar_does_not_adopt_an_experiment(self):
        sources = ET.fromstring(f'<registerSources><adopt path="{PROPOSAL.relative_to(ROOT)}"/></registerSources>')
        with self.assertRaisesRegex(ValueError, 'must contain revision'):
            collect_declarations(sources)

    def test_current_proposal_resolves_against_canonical_entries(self):
        experiment = validate(self.document, Inventory.from_registers(ROOT))
        self.assertEqual(len(experiment.patterns), 3)
        self.assertEqual(len(experiment.specialisations), 17)
        self.assertEqual(len(experiment.compositions), 6)
        self.assertIn('MentionProjectionIndependentDemand', experiment.specialisations)
        self.assertIn('GraphReadAcrossActivationAndMutation', experiment.compositions)
        self.assertIn('DocumentNegotiationVersusNativeAuthority', experiment.compositions)
        self.assertIn('AttributedCommitmentAcrossParticipation', experiment.compositions)
        self.assertIn('AttributedMutationEligibility', experiment.specialisations)
        self.assertIn('AttributedMutationGeneration', experiment.specialisations)
        self.assertIn('AgentTaskToIndependentReview', experiment.compositions)
        self.assertIn('RegisteredProposalToNativeApproval', experiment.compositions)

    def test_substitution_remains_experimental_even_with_canonical_witnesses(self):
        experiment = validate(self.document, self.inventory)
        result = instantiate(experiment)
        obligation = result.find(".//obligation[@id='ServiceConjunctiveEligibility.PhaseEligibility']")
        self.assertEqual(obligation.get('pattern'), 'ConjunctiveEligibility')
        self.assertEqual(obligation.get('source'), 'PhaseEligibility')
        self.assertIn('concept:ServiceCapabilityAcquisition', obligation.findtext('when'))
        self.assertIn('concept:ApplicationGrant', obligation.findtext('ensures'))
        self.assertEqual(obligation.find('realises').get('assertion'), 'assertion:ServiceUniversalLifetimeEnforcement')
        read = result.find(".//obligation[@id='KnowledgeConjunctiveEligibility.PhaseEligibility']")
        self.assertEqual(read.get('phases'), 'admission invocation delivery')
        self.assertTrue(all(node.get('status') == 'unqualified' for node in result.iter('scenario')))
        composition = result.find(".//obligation[@id='RequiredServiceRetirementAcrossCommit.CommitAndDeliverySeparation']")
        self.assertEqual(composition.get('derivation'), 'architect-authored composition rule')
        self.assertEqual(composition.find('preserves').get('aspect'), 'established authoritative outcome and attribution')
        self.assertEqual(
            [node.get('ref') for node in composition.findall('from')],
            ['obligation:ServiceConjunctiveEligibility.PhaseEligibility',
             'obligation:ServiceIndependentConsumers.LateDeliveryExclusion',
             'concept:CommittedOutcomeIntegrity'],
        )
        self.assertEqual(render(result), render(instantiate(validate(self.document, self.inventory))))

    def test_unrecognised_construct_cannot_be_silently_imported(self):
        ET.SubElement(self.node('pattern'), 'proves', assertion='anything')
        self.assert_invalid('Unknown pattern child proves')

    def test_incomplete_binding_is_refused(self):
        spec = self.node('specialisation')
        spec.remove(spec.find("bind[@role='Subject']"))
        self.assert_invalid('Subject.*requires exactly one binding')

    def test_single_role_refuses_multiple_distinct_bindings(self):
        ET.SubElement(self.node('specialisation'), 'bind', role='Subject', concept='concept:Application')
        self.assert_invalid('Subject.*requires exactly one binding')

    def test_duplicate_binding_does_not_count_as_another_condition(self):
        spec = self.node('specialisation')
        spec.append(copy.deepcopy(spec.find("bind[@role='GoverningCondition']")))
        self.assert_invalid('Duplicate binding')

    def test_dangling_canonical_reference_is_refused(self):
        self.node('specialisation/realises').set('assertion', 'assertion:NotInRegister')
        self.assert_invalid('Unresolved assertion reference')

    def test_binding_must_cover_every_applicable_phase(self):
        source = self.node("specialisation[@id='ServiceConjunctiveEligibility']/bind[@role='ExecutingAuthority']")
        source.set('phases', 'commitment')
        self.assert_invalid('ExecutingAuthority has no binding for an applicable phase')

    def test_composition_refuses_duplicate_witness_links(self):
        composition = self.node('composition')
        composition.append(copy.deepcopy(composition.find('witness')))
        self.assert_invalid('Duplicate composition link')

    def test_unknown_placeholder_is_refused(self):
        self.node('pattern/obligation/when').text = '${NotARole} crosses an operational boundary.'
        self.assert_invalid('Unknown template role NotARole')

    def test_duplicate_pattern_id_is_refused(self):
        self.document.append(copy.deepcopy(self.node('pattern')))
        self.assert_invalid('Duplicate identity ConjunctiveEligibility')

    def test_composition_cannot_include_itself(self):
        self.node('composition/include').set('specialisation', self.node('composition').get('id'))
        self.assert_invalid('Unresolved specialisation.*RequiredServiceRetirementAcrossCommit')

    def test_join_cannot_unify_unrelated_bound_roles(self):
        self.node('composition/join').set('right', 'independence.Consumer')
        self.assert_invalid('Join endpoints.*do not share')

    def test_composition_cannot_cite_sources_outside_its_inclusions(self):
        self.node('composition/derived-obligation/from').set('specialisation', 'KnowledgeConjunctiveEligibility')
        self.assert_invalid('Composition source is not included')

    def test_preservation_conditions_cannot_be_blank(self):
        self.node(".//preserves").set('condition', '')
        self.assert_invalid('Missing.*condition')

    def test_preservation_conditions_refuse_unknown_roles(self):
        self.node('.//preserves').set('condition', '${MissingRole} remains eligible.')
        self.assert_invalid('Unknown template role MissingRole')

    def test_preservation_aspects_refuse_malformed_placeholders(self):
        self.node('.//preserves').set('aspect', '${Acquisition')
        self.assert_invalid('Malformed role placeholder')

    def test_pattern_preservation_prose_substitutes_declared_roles(self):
        self.node('.//preserves').set('condition', '${Consumer} remains eligible.')
        candidate = instantiate(validate(self.document, self.inventory))
        obligation = candidate.find(".//obligation[@id='ServiceIndependentConsumers.RetirementIsolation']")
        self.assertEqual(obligation.find('preserves').get('condition'), 'concept:Application remains eligible.')

    def test_impact_only_expands_explicit_neighbours(self):
        candidate = instantiate(validate(self.document, self.inventory))
        with TemporaryDirectory() as directory:
            root = Path(directory) / 'semantica'
            root.mkdir()
            (root/'scenarios.xml').write_text(
                '<scenarios><scenario id="Only" exercises="assertion:ServiceUniversalLifetimeEnforcement"/>'
                '<scenario id="Required" exercises="assertion:ServiceRequiredAcquisitionReadiness"/>'
                '<scenario id="Unrelated" exercises="assertion:DirtyLastOwnerClose"/></scenarios>')
            (root/'evidence.xml').write_text(
                '<evidence><record id="Relevant" revision="one"><supports ref="scenario:Only"/></record>'
                '<record id="Unrelated" revision="two"><supports ref="scenario:Unrelated"/></record></evidence>')
            (root.parent/'runtime.mts').write_text(
                '/* <site id="one" contributes="assertion:ServiceUniversalLifetimeEnforcement"/> */\n'
                '/* <site id="two" contributes="assertion:DirtyLastOwnerClose"/> */\n')
            (root/'locations.xml').write_text(
                '<locations><file path="runtime.mts">'
                '<locator ref="anchor:one" annotationLine="1" followingLine="2"/>'
                '<locator ref="anchor:two" annotationLine="2" followingLine="3"/></file></locations>')
            report = project_impact(candidate, 'ConjunctiveEligibility.PhaseEligibility', root)
        self.assertIn('ServiceConjunctiveEligibility.PhaseEligibility', report)
        self.assertIn('RequiredServiceRetirementAcrossCommit.CommitAndDeliverySeparation', report)
        self.assertNotIn('RequiredServiceRetirementAcrossCommit.AffectedReadinessOnly', report)
        self.assertIn('requires `assertion:ServiceRequiredAcquisitionReadiness`', report)
        self.assertIn('scenario:Required', report)
        self.assertIn('GraphReadAcrossActivationAndMutation.SupersededReadIsNotCurrent', report)
        self.assertIn('DocumentNegotiationVersusNativeAuthority.NegotiationAdmissionAndDelivery', report)
        self.assertIn('Relevant', report)
        self.assertIn('anchor:one', report)
        self.assertNotIn('anchor:two', report)
        self.assertNotIn('Unrelated', report)
        self.assertIn('candidate for examination', report)
