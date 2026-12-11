"""Exercise the generator's refusal and check-only mode with isolated inputs.

Glossary. [Scenario](../ontology/glossary.md#term-architectural-scenario) — stable
testable situation whose identity survives a change of witness.
"""
from pathlib import Path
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
