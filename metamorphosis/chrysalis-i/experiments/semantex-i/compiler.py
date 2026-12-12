#!/usr/bin/env python3
"""Compile an isolated Semantex instrument to SolidJS and a candidate trace.

This build tool owns lexical and catalogue validation. Its output grants no
capability. Locations in diagnostics and trace are one-based XML character
positions from Expat, and generated locations are one-based TSX lines.

Glossary. [Capability](../../../ontology/glossary.md#term-capability) is the
runtime admission boundary resolved by an ordinary controller.
"""
from collections import Counter
from dataclasses import dataclass, field
from functools import lru_cache
import argparse
import json
from pathlib import Path
import re
import sys
from xml.etree import ElementTree as ET
from xml.parsers import expat

HERE = Path(__file__).resolve().parent
REGISTERS = HERE.parents[2] / 'semantica'
sys.path.insert(0, str(REGISTERS))
from architectural_generics import Inventory, PROPOSAL, validate

STX = 'urn:mutable:semantex:1}'
IDENTIFIER = r'[A-Za-z][A-Za-z0-9_]*'


class CompileError(ValueError):
    """Invalid instrument declaration. No output from this call is usable."""


@dataclass
class Element:
    """One parsed element, addressed in the input XML's character coordinates."""
    name: str
    attrs: dict[str, str]
    line: int
    column: int
    children: list['Element'] = field(default_factory=list)


def read_markup(filename, source):
    """Return a single closed XML tree. Refuse DTDs and all nonblank body text."""
    parser = expat.ParserCreate(namespace_separator='}')
    stack = []
    root = None

    def error(message):
        raise CompileError(f'{filename}:{parser.CurrentLineNumber}:{parser.CurrentColumnNumber + 1}: {message}')

    def open_element(name, attrs):
        nonlocal root
        node = Element(name, attrs, parser.CurrentLineNumber, parser.CurrentColumnNumber + 1)
        if stack:
            stack[-1].children.append(node)
        else:
            root = node
        stack.append(node)

    def read_text(text):
        if text.strip():
            error('Literal text must be supplied through a component property')

    parser.StartElementHandler = open_element
    parser.EndElementHandler = lambda _: stack.pop()
    parser.CharacterDataHandler = read_text
    parser.StartDoctypeDeclHandler = lambda *_: error('Forbidden XML declaration')
    parser.ExternalEntityRefHandler = lambda *_: error('Forbidden external XML entity')
    parser.ProcessingInstructionHandler = lambda *_: error('Forbidden XML processing instruction')
    try:
        parser.Parse(source, True)
    except expat.ExpatError as exc:
        raise CompileError(f'{filename}:{exc.lineno}:{exc.offset + 1}: {expat.ErrorString(exc.code)}') from exc
    return root


@lru_cache(maxsize=1)
def read_architecture():
    """Resolve experimental declarations in memory against canonical IDs and boundaries."""
    canonical = Inventory.from_registers(REGISTERS)
    architecture = validate(ET.parse(PROPOSAL).getroot(), canonical)
    proposed_revisions = {
        'semantex-i-candidate.experimental.xml': 'SemantexIInstrumentRealisation',
        'semantex-ia-iia-candidate.experimental.xml': 'SemantexIAIIAConstructiveArchitecture',
    }
    declarations = []
    scenarios = list(ET.parse(REGISTERS / 'scenarios.xml').getroot())
    for file, revision in proposed_revisions.items():
        candidate = ET.parse(REGISTERS / 'proposals' / file).getroot()
        if candidate.tag != 'revision' or candidate.get('id') != revision:
            raise ValueError(f'Invalid experimental revision {file}')
        for node in candidate:
            if node.tag not in ('assertion', 'scenario'):
                raise ValueError(f'Unknown experimental declaration {node.tag}')
            declarations.append((node.tag, node))
            if node.tag == 'scenario':
                scenarios.append(node)
    additions = {kind + ':' + node.attrib['id'] for kind, node in declarations}
    if len(additions) != len(declarations) or additions & canonical.references:
        raise ValueError('Candidate declarations must have unique isolated IDs')
    references = canonical.references | additions
    for kind, node in declarations:
        fields = ('concerns', 'bearer') if kind == 'assertion' else ('exercises',)
        for name in fields:
            prefix = 'concept:' if kind == 'assertion' else 'assertion:'
            tokens = node.attrib[name].split()
            if not tokens or any(not token.startswith(prefix) or token not in references for token in tokens):
                raise ValueError(f'Unresolved candidate {node.attrib["id"]} field {name}')
        expected = {'scope', 'when', 'ensures'} if kind == 'assertion' else {'given', 'when', 'ensures'}
        if {child.tag for child in node} != expected or any(not (child.text or '').strip() for child in node):
            raise ValueError(f'Missing candidate prose in {node.attrib["id"]}')
        if kind == 'scenario' and node.get('boundary') not in canonical.boundaries:
            raise ValueError(f'Unknown candidate boundary {node.get("boundary")}')
    anchors = {locator.attrib['ref'] for locator in ET.parse(REGISTERS / 'locations.xml').iter('locator')}
    return architecture.specialisations, references, scenarios, anchors


class InstrumentCompiler:
    """One instrument's source-order traversal and buffered output for its caller."""

    def __init__(self, filename, catalogue):
        self.filename = filename
        self.catalogue = catalogue
        self.specialisations, self.references, self.scenarios, self.anchors = read_architecture()
        self.imports = {}
        self.solid = set()
        self.jsx = []
        self.sites = []

    def fail(self, node, message):
        raise CompileError(f'{self.filename}:{node.line}:{node.column}: {message}')

    def shape(self, node, attributes, *, leaf=False):
        if set(node.attrs) != set(attributes.split()) or (leaf and node.children):
            self.fail(node, f'Expected {node.name.split("}")[-1]} attributes [{attributes}]')

    def emit(self, node, depth, text):
        self.sites.append({'element': node.name.split('}')[-1], 'line': node.line,
                           'column': node.column, 'generatedLine': len(self.jsx) + 1})
        self.jsx.append('  ' * depth + text)

    def resolve_binding(self, node, path, scopes):
        """Return a generated member expression and its declared signature."""
        segments = path.split('.')
        if len(segments) != 2 or not all(re.fullmatch(IDENTIFIER, part) for part in segments):
            self.fail(node, f'Expected a named binding, got {path}')
        owner, member = segments
        if owner not in scopes:
            self.fail(node, f'Out of scope binding {path}')
        local, bindings = scopes[owner]
        if member not in bindings:
            self.fail(node, f'Unknown binding {path}')
        return f'{local}.{member}', bindings[member]

    def render_children(self, parent, allowed, scopes, depth):
        for child in parent.children:
            self.render_element(child, allowed, scopes, depth)

    def render_element(self, node, allowed, scopes, depth):
        """Translate one node with parent permissions and the current lexical scope."""
        if node.name == STX + 'each':
            self.shape(node, 'source as key')
            alias = node.attrs['as']
            if not re.fullmatch(IDENTIFIER, alias) or alias in scopes or not node.children:
                self.fail(node, 'Invalid iteration alias or empty body')
            expr, signature = self.resolve_binding(node, node.attrs['source'], scopes)
            rows = self.catalogue['rows'].get(signature)
            if not rows:
                self.fail(node, 'Expected a declared iteration accessor')
            if rows['identity'] != node.attrs['key']:
                self.fail(node, 'Wrong declared identity key')
            local = 'scopeRow' + str(len(scopes) - 1)
            self.solid.add('For')
            self.emit(node, depth, '<For each={' + expr + '()}>')
            self.jsx.append('  ' * (depth + 1) + '{' + local + ' => <>')
            self.render_children(node, allowed, {**scopes, alias: (local, rows['bindings'])}, depth + 2)
            self.jsx.append('  ' * (depth + 1) + '</>}')
            self.jsx.append('  ' * depth + '</For>')
            return
        if node.name == STX + 'when':
            self.shape(node, 'test')
            expr, signature = self.resolve_binding(node, node.attrs['test'], scopes)
            if signature != 'accessor:boolean' or not node.children:
                self.fail(node, 'Expected a boolean accessor and a nonempty conditional body')
            self.solid.add('Show')
            self.emit(node, depth, '<Show when={' + expr + '()}>')
            self.render_children(node, allowed, scopes, depth + 1)
            self.jsx.append('  ' * depth + '</Show>')
            return

        component = self.catalogue['components'].get(node.name)
        if component is None:
            self.fail(node, f'Unknown component {node.name}')
        if node.name not in allowed:
            self.fail(node, f'Incompatible child {node.name}')
        self.imports.setdefault(component['module'], set()).add(node.name)
        props = {}
        for raw_name, value in node.attrs.items():
            binding = raw_name.startswith(STX + 'bind-')
            name = raw_name.removeprefix(STX + 'bind-')
            expected = component['props'].get(name)
            if expected is None or name in props:
                self.fail(node, f'Unknown property or duplicate property {name}')
            if binding:
                expr, signature = self.resolve_binding(node, value, scopes)
                if signature != expected:
                    self.fail(node, f'Binding type of {value} is {signature}, expected {expected}')
            elif expected == 'string':
                expr = json.dumps(value)
            elif expected == 'boolean' and value in ('true', 'false'):
                expr = value
            else:
                self.fail(node, f'Property {name} expects {expected}')
            props[name] = f' {name}={{{expr}}}'
        missing = set(component['props']) - props.keys()
        if missing:
            self.fail(node, f'Missing required properties: {", ".join(sorted(missing))}')
        children = component['children']
        if bool(node.children) != bool(children):
            self.fail(node, f'{node.name} expects {"registered children" if children else "no children"}')
        start = '<' + node.name + ''.join(props.values())
        self.emit(node, depth, start + ('>' if children else ' />'))
        if children:
            self.render_children(node, children, scopes, depth + 1)
            self.jsx.append('  ' * depth + f'</{node.name}>')

    def resolve_specialisation(self, node):
        self.shape(node, 'specialisation', leaf=node.name == STX + 'depends')
        identity = node.attrs['specialisation']
        declaration = self.specialisations.get(identity)
        if declaration is None:
            self.fail(node, f'Unknown specialisation {identity}')
        return declaration

    def bind_roles(self, node, controller):
        """Validate the exact specialised occupants and catalogue endpoint anchors."""
        declaration = self.resolve_specialisation(node)
        expected = Counter((bind.get('role'), bind.get('concept'), bind.get('aspect'))
                           for bind in declaration.findall('bind'))
        bindings = []
        used = set()
        for child in node.children:
            self.shape(child, 'name binding concept aspect', leaf=True)
            role, endpoint, concept, aspect = (child.attrs[name] for name in ('name', 'binding', 'concept', 'aspect'))
            site = controller['roles'].get(endpoint, {})
            identity = (role, concept, aspect)
            if (child.name != STX + 'role' or expected[identity] <= 0 or endpoint in used
                    or (site.get('concept'), site.get('aspect')) != (concept, aspect)
                    or site.get('anchor') not in self.anchors):
                self.fail(child, f'Role endpoint {endpoint} does not realise {role} as declared')
            expected[identity] -= 1
            used.add(endpoint)
            bindings.append({**child.attrs, 'anchor': site['anchor'], 'specialisation': node.attrs['specialisation'],
                             'line': child.line, 'column': child.column})
        if any(expected.values()):
            self.fail(node, 'Role endpoint missing from specialisation')
        return bindings

    def compile(self, root):
        """Emit ordinary JSX and source-located review leads after complete validation."""
        if root.name != STX + 'instrument':
            self.fail(root, 'Expected stx instrument')
        self.shape(root, 'id controller lifetime')
        instrument = root.attrs['id']
        controller_name = root.attrs['controller']
        controller = self.catalogue['controllers'].get(controller_name)
        if not re.fullmatch(IDENTIFIER, instrument) or controller is None or root.attrs['lifetime'] != 'InstrumentInstance':
            self.fail(root, 'Invalid instrument identity, controller or lifetime')
        trace = {'instrument': instrument, 'source': self.filename, 'status': 'candidate',
                 'assertions': [], 'roles': [], 'dependencies': [], 'candidateScenarios': [], 'sites': self.sites}
        expected_scenarios = set()
        declarations = set()
        uses = set()
        dependencies = set()
        presentation = None
        for child in root.children:
            if presentation is not None:
                self.fail(child, 'The single presentation must be last')
            if child.name == STX + 'presentation':
                self.shape(child, '')
                presentation = child
            elif child.name == STX + 'realises':
                self.shape(child, 'assertion', leaf=True)
                reference = child.attrs['assertion']
                if not reference.startswith('assertion:') or reference not in self.references:
                    self.fail(child, f'Unknown assertion {reference}')
                key = ('assertion', reference)
                trace['assertions'].append({'id': reference, 'line': child.line, 'column': child.column})
            elif child.name in (STX + 'uses', STX + 'depends'):
                declaration = self.resolve_specialisation(child)
                key = ('specialisation', declaration.attrib['id'])
                if child.name == STX + 'uses':
                    uses.add(key[1])
                    trace['roles'].extend(self.bind_roles(child, controller))
                else:
                    dependencies.add(key[1])
                    trace['dependencies'].append({'id': key[1], 'line': child.line, 'column': child.column})
                expected_scenarios.update(witness.attrib['scenario'].removeprefix('scenario:') for witness in declaration.findall('witness'))
            else:
                self.fail(child, 'Unknown instrument declaration')
            if child.name != STX + 'presentation':
                if key in declarations:
                    self.fail(child, 'Duplicate architectural declaration')
                declarations.add(key)
        if presentation is None or len(presentation.children) != 1:
            self.fail(root, 'Expected exactly one presentation root')
        if not set(controller['requiredUses']) <= uses or not set(controller['requiredDependencies']) <= dependencies:
            self.fail(root, 'Required specialisation declaration missing or incorrectly delegated')
        assertions = {entry['id'] for entry in trace['assertions']}
        expected_scenarios.update(node.attrib['id'] for node in self.scenarios
                                  if assertions.intersection(node.attrib['exercises'].split()))
        trace['candidateScenarios'] = sorted(expected_scenarios)

        scopes = {'controller': ('controller', controller['bindings'])}
        direct = presentation.children[0]
        if direct.name not in self.catalogue['roots']:
            self.fail(direct, 'Expected a registered root component')
        self.render_element(direct, self.catalogue['roots'], scopes, 2)
        imports = ['// Generated from Semantex. Edit the source and regenerate.']
        if self.solid:
            imports.append('import { ' + ', '.join(sorted(self.solid)) + " } from 'solid-js';")
        for module, names in sorted(self.imports.items()):
            imports.append('import { ' + ', '.join(sorted(names)) + ' } from ' + json.dumps(module) + ';')
        imports.append(f'import type {{ {controller_name} }} from {json.dumps(controller["module"])};')
        header = [*imports, '', f'export function {instrument}(props: {{ controller: {controller_name} }}) {{',
                  '  const controller = props.controller;', '  return (']
        for site in self.sites:
            site['generatedLine'] += len(header)
        return '\n'.join(header + self.jsx + ['  );', '}', '']), trace


def compile_instrument(filename, source):
    """Compile supplied source using only an experiment-owned trusted catalogue."""
    catalogue = json.loads((HERE / 'catalogue.json').read_text())
    return InstrumentCompiler(filename, catalogue).compile(read_markup(filename, source))


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--check', action='store_true', help='refuse stale generated files')
    args = parser.parse_args()
    outputs = {}
    for source in sorted(HERE.glob('*.stx')):
        tsx, trace = compile_instrument(source.name, source.read_text())
        outputs[source.with_suffix('.generated.tsx')] = tsx
        outputs[source.with_suffix('.trace.json')] = json.dumps(trace, indent=2) + '\n'
    for target, value in outputs.items():
        if args.check:
            if not target.exists() or target.read_text() != value:
                raise CompileError(f'Stale generated output {target.name}')
        else:
            target.write_text(value)


if __name__ == '__main__':
    try:
        main()
    except CompileError as error:
        sys.exit(str(error))
