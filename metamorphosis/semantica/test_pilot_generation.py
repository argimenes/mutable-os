"""Exercise the generator's refusal and check-only mode with isolated inputs.

Glossary. [Scenario](../ontology/glossary.md#term-architectural-scenario) — stable
testable situation whose identity survives a change of witness.
"""
from contextlib import redirect_stdout
from io import StringIO
from pathlib import Path
import subprocess
from tempfile import TemporaryDirectory
import unittest
from unittest.mock import patch
import xml.etree.ElementTree as ET

import generate_pilot
import review_pilot


class PilotRegisters(unittest.TestCase):
    """Controls qualify generated-file behaviour independently of production text."""

    def test_duplicate_assertion_cannot_be_adopted_twice(self):
        with TemporaryDirectory() as directory, patch.object(generate_pilot, 'ROOT', Path(directory)):
            for name in ('first', 'second'):
                (Path(directory) / f'{name}.xml').write_text(
                    f'<revision><assertion id="Conflict"><scope>{name}</scope></assertion></revision>')
            sources = ET.fromstring('<registerSources baseline="earlier"><adopt path="first.xml"/><adopt path="second.xml"/></registerSources>')
            with self.assertRaisesRegex(ValueError, 'Duplicate assertion Conflict'):
                generate_pilot.collect_declarations(sources)

    def test_generation_is_idempotent_and_check_does_not_write(self):
        with TemporaryDirectory() as directory, patch.object(generate_pilot, 'ROOT', Path(directory)), \
                patch.object(generate_pilot, 'collect_locators', return_value=ET.Element('locations')):
            root = Path(directory)
            (root / 'register-sources.xml').write_text('<registerSources baseline="earlier"><legacy path="legacy.xml"/><adopt path="adopted.xml"/></registerSources>')
            (root / 'legacy.xml').write_text('<assertions><assertion id="Legacy" origin="original"/></assertions>')
            (root / 'adopted.xml').write_text('<revision><assertion id="Active"/><scenario id="Active.Adverse"/></revision>')
            (root / 'historical.xml').write_text('<revision><assertion id="Legacy"/></revision>')
            self.assertEqual(len(generate_pilot.generate()), 3)
            self.assertEqual(generate_pilot.generate(), [])
            self.assertIn('adopted.xml#Active.Adverse', (root / 'scenarios.xml').read_text())
            (root / 'scenarios.xml').write_text('drift')
            self.assertEqual(generate_pilot.generate(check_only=True), ['scenarios.xml'])
            self.assertEqual((root / 'scenarios.xml').read_text(), 'drift')

    def test_scenario_review_inputs_change_with_assertion_or_site_fingerprint(self):
        scenario = ET.fromstring('<scenario id="Case" exercises="assertion:Boundary"><given>Previous</given></scenario>')
        first = {'scenarios': {'Case': scenario}, 'assertions': {'Boundary': ET.Element('assertion')},
                 'sites': {'anchor:site': ('one.mjs', 5, 'old', ('Boundary',))}}
        moved = {**first, 'sites': {'anchor:site': ('one.mjs', 7, 'old', ('Boundary',))}}
        changed = {**first, 'sites': {'anchor:site': ('one.mjs', 5, 'new', ('Boundary',))}}
        self.assertNotEqual(review_pilot.scenario_inputs(first, 'Case'), review_pilot.scenario_inputs(moved, 'Case'))
        self.assertNotEqual(review_pilot.scenario_inputs(first, 'Case'), review_pilot.scenario_inputs(changed, 'Case'))
        self.assertIsNone(review_pilot.scenario_inputs(first, 'Undeclared'))

    def test_sql_sites_identify_their_statement_and_change_its_review_digest(self):
        with TemporaryDirectory() as directory:
            root = Path(directory)
            subprocess.run(['git', 'init', '-q', directory], check=True)
            subprocess.run(['git', '-C', directory, '-c', 'user.name=Test',
                            '-c', 'user.email=test@example.com', 'commit', '--allow-empty', '-qm', 'Baseline'],
                           check=True)
            (root / 'schema.sql').write_text(
                '-- <site id="schema.key" contributes="assertion:Boundary"/>\n'
                '\nCREATE UNIQUE INDEX source_keys ON Association(source, property);\n'
                '/* <site id="schema.source" contributes="assertion:Boundary"/> */\n'
                'SELECT target FROM Association WHERE source = ?;\n')
            query = root / 'query.mjs'
            scoped = 'SELECT target FROM Association WHERE source = ?'
            query.write_text('const lookup = db.prepare(`\n'
                             '  -- <site id="query.source" contributes="assertion:Boundary"/>\n'
                             f'  {scoped}\n'
                             '`);\nconst unrelated = 1;\n')
            sources = ET.fromstring('<registerSources baseline="HEAD"><siteScope path="."/></registerSources>')
            with patch.object(generate_pilot, 'REPO', root), patch.object(generate_pilot, 'ROOT', root / 'model'):
                first = generate_pilot.collect_locators(sources)
                self.assertEqual({node.attrib['ref'] for node in first.iter('locator')},
                                 {'anchor:schema.key', 'anchor:schema.source', 'anchor:query.source'})
                embedded = first.find(".//locator[@ref='anchor:query.source']")
                self.assertEqual(embedded.get('followingLine'), '3')
                digest = embedded.attrib['statementSha256']
                query.write_text(query.read_text().replace('unrelated = 1', 'unrelated = 2'))
                self.assertEqual(generate_pilot.collect_locators(sources).find(
                    ".//locator[@ref='anchor:query.source']").get('statementSha256'), digest)
                query.write_text(query.read_text().replace(scoped, 'SELECT target FROM Association'))
                changed = generate_pilot.collect_locators(sources).find(
                    ".//locator[@ref='anchor:query.source']").get('statementSha256')
                self.assertNotEqual(changed, digest)

            scenario = ET.fromstring(
                '<scenario id="SQL.Meaning" exercises="assertion:Boundary" boundary="coherence"/>')
            evidence = ET.fromstring('<record id="Observed" kind="reported-execution" result="pass" '
                                     'revision="base"><supports ref="scenario:SQL.Meaning"/></record>')
            common = {'scenarios': {'SQL.Meaning': scenario}, 'assertions': {'Boundary': ET.Element('assertion')},
                      'evidence': {'Observed': evidence}, 'edges': []}
            before = {**common, 'sites': {'anchor:query.source': ('query.mjs', 2, digest, ('Boundary',))}}
            after = {**common, 'sites': {'anchor:query.source': ('query.mjs', 2, changed, ('Boundary',))}}
            output = StringIO()
            with patch.object(review_pilot, 'snapshot', side_effect={'base': before, 'changed': after}.get), \
                    patch.object(review_pilot, 'git', side_effect=['base\n', '']), redirect_stdout(output):
                review_pilot.report('base', 'changed')
            self.assertIn('anchor:query.source', output.getvalue())
            self.assertIn('potentially stale or inconclusive support', output.getvalue())
