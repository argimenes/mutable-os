"""Qualify Semantex.StaticBindingsAndTrace at the compiler's public entry.
Glossary. A qualification witness distinguishes an intended guarantee from an
adverse input. See ../../../ontology/glossary.md#term-qualification.
"""
from pathlib import Path
import unittest

from compiler import CompileError, compile_instrument

HERE = Path(__file__).resolve().parent


class SemantexStaticBindings(unittest.TestCase):
    def setUp(self):
        self.source = (HERE / 'LER.stx').read_text()

    def compile(self, text):
        return compile_instrument('LER.stx', text)

    def test_reproducible_source_and_trace(self):
        result = self.compile(self.source)
        self.assertEqual(result, self.compile(self.source))
        typescript, trace = result
        self.assertIn('<For each={controller.visibleRows()}>', typescript)
        self.assertIn('<Show when={scopeRow0.expanded()}>', typescript)
        self.assertIn('onInput={controller.setFilter}', typescript)
        self.assertEqual(trace['status'], 'candidate')
        self.assertEqual(len(trace['roles']), 4)
        self.assertIn('Semantex.StaticBindingsAndTrace', trace['candidateScenarios'])
        self.assertTrue(all(site['generatedLine'] > 0 and site['line'] > 0 for site in trace['sites']))

    def test_rejects_the_invalid_declaration_before_output(self):
        replacements = [
            ('<BrushStatus', '<Unknown', 'Unknown component'),
            ('bind-onInput', 'bind-typo', 'Unknown property'),
            ('controller.setFilter', 'controller.filter', 'Binding type'),
            ('controller.knowledgeStatus', 'row.diagnostic', 'Out of scope'),
            ('controller.visibleRows', 'controller.filter', 'iteration accessor'),
            ('key="identity"', 'key="count"', 'identity key'),
            ('assertion:DerivedReferenceDiagnostics', 'assertion:Unknown', 'Unknown assertion'),
            ('specialisation="KnowledgeActivationAuthority"', 'specialisation="Unknown"', 'Unknown specialisation'),
            ('binding="membership.demand"', 'binding="membership.projection"', 'Role endpoint'),
            ('concept:OccurrencePresentation', 'concept:Application', 'Role endpoint'),
            ('<InstrumentToolbar>', '<EntityGroupList>', 'Incompatible child'),
            ('</stx:presentation>', '', 'mismatched tag'),
            ('<!-- Architect', '<!DOCTYPE stx:instrument [<!ENTITY file SYSTEM "file:///private/data">]>\n<!-- Architect', 'Forbidden XML declaration'),
        ]
        for old, new, diagnostic in replacements:
            with self.subTest(old=old), self.assertRaisesRegex(CompileError, r'LER\.stx:[0-9]+:[0-9]+: .*' + diagnostic):
                self.compile(self.source.replace(old, new, 1).replace('</InstrumentToolbar>', '</EntityGroupList>') if 'Incompatible child' == diagnostic else self.source.replace(old, new, 1))

    def test_rejects_missing_and_duplicate_role(self):
        role = next(line for line in self.source.splitlines() if 'name="Provider"' in line)
        for malformed in ('', role + '\n' + role):
            with self.assertRaisesRegex(CompileError, r'Role endpoint'):
                self.compile(self.source.replace(role, malformed))

    def test_second_instrument_uses_same_grammar(self):
        source = (HERE / 'MentionSummary.stx').read_text()
        typescript, trace = compile_instrument('MentionSummary.stx', source)
        self.assertIn('export function MentionSummary', typescript)
        self.assertIn('<StatusRegion', typescript)
        self.assertNotIn('<EntityGroup', typescript)
        self.assertEqual(trace['status'], 'candidate')

    def test_realignment_rejects_mismatched_ports_callbacks_and_policies(self):
        """Each replacement changes one authority-facing name or typed binding."""
        controls = [
            ('ClaimInquiry.stx', 'reader="ports.claimReader"', 'reader="ports.knowledgeReader"'),
            ('ClaimAuthoring.stx', 'controller.commit"', 'controller.canCommit"'),
            ('RelationshipCitation.stx', 'adapter="ExactAssociationRead"', 'adapter="AssociationDiscoveryRead"'),
            ('BlockBinding.stx', 'policy="LatestEligibleIntent"', 'policy="IndependentConsumerLifetime"'),
        ]
        for name, valid, invalid in controls:
            with self.subTest(instrument=name):
                source = (HERE / name).read_text()
                self.assertIn(valid, source)
                compile_instrument(name, source)
                with self.assertRaisesRegex(CompileError, rf'{name}:[0-9]+:[0-9]+:'):
                    compile_instrument(name, source.replace(valid, invalid, 1))

    def test_standoff_selection_cannot_bind_to_the_write_callback(self):
        name = 'StandoffExplorer.stx'
        source = (HERE / name).read_text()
        self.assertEqual(compile_instrument(name, source), compile_instrument(name, source))
        adverse = source.replace('stx:bind-onSelect="controller.inspectMark"',
                                 'stx:bind-onSelect="controller.commit"', 1)
        self.assertNotEqual(source, adverse)
        with self.assertRaisesRegex(CompileError, r'StandoffExplorer\.stx:[0-9]+:[0-9]+: .*Binding type'):
            compile_instrument(name, adverse)

    def test_standoff_compiles_exact_capture_choices_and_referent_navigation(self):
        name = 'StandoffExplorer.stx'
        source = (HERE / name).read_text()
        generated, trace = compile_instrument(name, source)
        self.assertEqual((generated, trace), compile_instrument(name, source))
        self.assertIn('<For each={controller.captureChoiceRows()}>', generated)
        self.assertIn('<Show when={controller.hasMultipleCaptureChoices()}>', generated)
        self.assertIn('onTarget={controller.openKnowledge}', generated.split('<StandoffSourceCard', 1)[1].split('/>', 1)[0])
        for valid, invalid, diagnostic in [
            ('key="identity"', 'key="label"', 'identity key'),
            ('choice.label"', 'choice.select"', 'Binding type'),
            ('stx:bind-onTarget="controller.openKnowledge"', 'stx:bind-onTarget="controller.enrol"', 'Binding type'),
        ]:
            with self.subTest(invalid=invalid):
                self.assertIn(valid, source)
                with self.assertRaisesRegex(CompileError, rf'{name}:[0-9]+:[0-9]+: .*{diagnostic}'):
                    compile_instrument(name, source.replace(valid, invalid, 1))


if __name__ == '__main__':
    unittest.main()
