"""Exercise constructive declarations through the closed compiler.
Glossary. A candidate is evidence to qualify under the
[scenario](../../../ontology/glossary.md#term-architectural-scenario) it addresses.
"""
import unittest
from pathlib import Path
import json
from compiler import CompileError, InstrumentCompiler, compile_instrument, read_markup

HERE = Path(__file__).parent


class PrimitiveDeclarations(unittest.TestCase):
    def test_reuse_and_source_trace(self):
        for name in ('LERIIA.stx', 'ExactRecord.stx'):
            source = (HERE / name).read_text()
            tsx, trace = compile_instrument(name, source)
            self.assertEqual((tsx, trace), compile_instrument(name, source))
            self.assertIn('createSignal<string>', tsx)
            self.assertIn('observeKnowledgeChanges', tsx)
            self.assertIn('readLatestExactRecord', tsx)
            self.assertTrue(all(item['generatedLine'] > 0 for item in trace['declarations']))
            self.assertIn('Semantex.PrimitiveReuseAndRetirement', trace['candidateScenarios'])

    def test_real_directory_and_edition_observation_declarations_are_independently_typed(self):
        directory = (HERE / 'CabinetDirectoryReader.stx').read_text()
        ler = (HERE / 'LERIIB.stx').read_text()
        tsx, trace = compile_instrument('CabinetDirectoryReader.stx', directory)
        self.assertEqual((tsx, trace), compile_instrument('CabinetDirectoryReader.stx', directory))
        self.assertIn('CabinetDirectoryDeclarations as DeclarationContext', tsx)
        self.assertIn('bindCabinetDirectory(context.ports.documentDirectory', tsx)
        self.assertIn('Semantex.CrossDomainAdapterReuse', trace['candidateScenarios'])
        view, trace = compile_instrument('LERIIB.stx', ler)
        self.assertEqual((view, trace), compile_instrument('LERIIB.stx', ler))
        self.assertIn('observeEditionMembership', view)
        self.assertEqual(view.count('observeKnowledgeChanges(context.'), 1)
        self.assertNotIn('readLatestExactRecord', view)
        for mutation in (
            lambda c: c['primitiveAdapters']['CabinetDirectoryListing'].update(output='accessor:string'),
            lambda c: c['primitiveAdapters']['CabinetDirectoryListing'].update(kind='observe'),
            lambda c: c['controllers']['CabinetDirectoryController']['ports'].update(documentDirectory='document-writer'),
            lambda c: c['controllers']['CabinetDirectoryController'].update(declarationType='arbitrary.code()'),
        ):
            catalogue = json.loads((HERE / 'catalogue.json').read_text())
            mutation(catalogue)
            with self.assertRaises(CompileError):
                InstrumentCompiler('CabinetDirectoryReader.stx', catalogue).compile(
                    read_markup('CabinetDirectoryReader.stx', directory))

    def test_invalid_declarations_refuse(self):
        name = 'ExactRecord.stx'
        source = (HERE / name).read_text()
        state = next(line for line in source.splitlines() if '<stx:state' in line)
        for malformed in (
            source.replace(state, ''),
            source.replace(state, state + '\n' + state),
            source.replace('type="string"', 'type="list"'),
            source.replace('owner="InstrumentInstance"', 'owner="Document"'),
            source.replace('scope="InstrumentInstance"', 'scope="Global"'),
            source.replace('controller.inspectionChanged', 'controller.setRecordId'),
            source.replace('ports.knowledgeReader', 'ports.entityWriter'),
            source.replace('LatestEligibleIntent', 'Immediate'),
            source.replace('ExactKnowledgeInspection', 'UnknownReader'),
            source.replace('controller.inspectionIntent', 'local.inspection'),
            source.replace('controller.inspectionIntent', 'controller.get("x")'),
        ):
            with self.subTest(malformed=malformed), self.assertRaises(CompileError):
                compile_instrument(name, malformed)


if __name__ == '__main__':
    unittest.main()
