#!/usr/bin/env python3
"""Validate and instantiate the isolated Architectural Generics proposal.

Canonical Semantica registers supply identities only. The experimental reader
owns validation and returns an independent candidate register. It never writes
canonical obligations, scenarios or evidence.

Glossary. [Architectural scenario](../ontology/glossary.md#term-architectural-scenario)
is one scoped set of testable conditions and outcomes. A pattern role is a
named parameter bound to a canonical concept and an optional local aspect.
"""
import argparse
from collections import Counter, defaultdict
import copy
from dataclasses import dataclass
from pathlib import Path
import re
import sys
import xml.etree.ElementTree as ET

from generate_pilot import ROOT

PROPOSAL = ROOT / 'proposals' / 'semantica-v-architectural-generics.experimental.xml'
LOCAL_ID = re.compile(r'[A-Za-z][A-Za-z0-9_-]*')
PLACEHOLDER = re.compile(r'\$\{([A-Za-z][A-Za-z0-9_-]*)\}')
PHASES = frozenset('admission invocation commitment delivery retirement'.split())
RULES = frozenset(('BindingCompleteness', 'ObligationIdentity', 'QualificationLocality',
                   'ExplicitComposition', 'PreservationScope', 'ImpactProjection'))
# Pattern preservation attributes carry prose. All other attribute values are
# literal, including the corresponding prose of an already-authored composition.
PRESERVATION_PROSE = ('aspect', 'condition')


@dataclass(frozen=True)
class Form:
    """The allowed attributes, children and text of one experimental construct."""

    # Attribute names required to have a non-blank value.
    required: str = ''
    # Optional attributes have the same non-blank constraint when supplied.
    optional: str = ''
    # Each title-suffix pair supplies child cardinality. A bare title is exactly one.
    children: str = ''
    # True for leaves carrying the author’s prose.
    prose: bool = False


# One closed grammar, including forms whose attributes depend on the parent.
# No construct falls through to canonical revision or unrestricted extension XML.
FORMS = {
    'architectural-generics': Form('id language status baseline',
                                   children='semantics pattern+ specialisation+ composition* experiment+'),
    'semantics': Form(children='rule+'),
    'rule': Form('id', prose=True),
    'pattern': Form('id', children='purpose role+ applicability obligation+ scenario-template+'),
    'role': Form('name cardinality'),
    'obligation': Form('id phases', children='when ensures+ preserves*'),
    'obligation/preserves': Form('role aspect condition'),
    'scenario-template': Form('id exercises boundary', children='given when ensures+'),
    'specialisation': Form('id pattern status', 'phases', 'bind+ realises* witness* refinement*'),
    'bind': Form('role concept', 'aspect phases'),
    'specialisation/realises': Form('obligation assertion'),
    'specialisation/witness': Form('template scenario extent'),
    'composition': Form('id status', children='include+ requires+ join+ applicability derived-obligation+ realises* witness*'),
    'include': Form('specialisation alias'),
    'requires': Form(optional='concept assertion'),
    'join': Form('left right relation'),
    'derived-obligation': Form('id derivation', children='from+ ensures+ preserves*'),
    'derived-obligation/preserves': Form('aspect condition'),
    'from': Form(optional='specialisation obligation concept'),
    'composition/realises': Form('assertion'),
    'composition/witness': Form('scenario extent'),
    'experiment': Form('id', children='procedure success failure'),
}
FORMS.update({tag: Form(prose=True) for tag in
              ('purpose', 'applicability', 'when', 'ensures', 'given', 'refinement',
               'procedure', 'success', 'failure')})


@dataclass(frozen=True)
class Inventory:
    """Canonical typed reference names and allowed scenario boundaries."""

    # Fully qualified reference strings. Any unresolved or wrong-kind link fails.
    references: frozenset[str]
    # Boundary vocabulary from the canonical Semantica grammar.
    boundaries: frozenset[str]

    @classmethod
    def from_registers(cls, root: Path):
        """Read canonical registers with the same IDs used by the pilot validator."""
        references = frozenset(
            prefix + ':' + node.attrib['id']
            for prefix in ('concept', 'assertion', 'scenario')
            for node in ET.parse(root / ('entities.xml' if prefix == 'concept' else prefix + 's.xml')).getroot()
            if node.get('id')
        )
        vocabulary = ET.parse(root / 'vocabulary.xml').getroot()
        return cls(references, frozenset(vocabulary.find('scenarioSemantics').attrib['boundaries'].split()))


@dataclass(frozen=True)
class Experiment:
    """Validated source and existing element indexes for one experiment."""

    # All indexes refer to nodes in this source tree, which the reader leaves intact.
    source: ET.Element
    patterns: dict[str, ET.Element]
    specialisations: dict[str, ET.Element]
    compositions: dict[str, ET.Element]


def validate_shape(node, parent=None, in_pattern=False):
    """Check strict syntax before name resolution and substitution."""
    in_pattern = in_pattern or node.tag == 'pattern'
    form = FORMS.get(f'{parent}/{node.tag}', FORMS.get(node.tag))
    if form is None:
        raise ValueError(f'Unknown {parent} child {node.tag}')
    required = set(form.required.split())
    for key in sorted(required - node.attrib.keys()):
        raise ValueError(f'Missing {node.tag} attribute {key}')
    unknown = node.attrib.keys() - required - set(form.optional.split())
    if unknown:
        raise ValueError(f'Unknown {node.tag} attribute {min(unknown)}')
    for key, value in node.attrib.items():
        if not value.strip():
            raise ValueError(f'Missing {node.tag} attribute {key}')
        if '${' in value and not (in_pattern and node.tag == 'preserves' and key in PRESERVATION_PROSE):
            raise ValueError(f'Role placeholders do not apply to {node.tag} attribute {key}')
    if form.prose != bool((node.text or '').strip()) or any((child.tail or '').strip() for child in node):
        raise ValueError(f'Invalid text in {node.tag}')
    if not in_pattern and '${' in (node.text or ''):
        raise ValueError(f'Role placeholders do not apply to {node.tag} prose outside a pattern')
    limits = {token.rstrip('+*'): token[-1] if token.endswith(('+', '*')) else '1'
              for token in form.children.split()}
    counts = Counter(child.tag for child in node)
    for tag in counts:
        if tag not in limits:
            raise ValueError(f'Unknown {node.tag} child {tag}')
    for tag, limit in limits.items():
        if (limit == '1' and counts[tag] != 1) or (limit == '+' and not counts[tag]):
            raise ValueError(f'Invalid number of {tag} children in {node.tag}')
    for child in node:
        validate_shape(child, node.tag, in_pattern)


def index_nodes(nodes, attribute='id'):
    """Reject duplicate local symbols before they become generation addresses."""
    indexed = {}
    for node in nodes:
        name = node.attrib[attribute]
        if not LOCAL_ID.fullmatch(name):
            raise ValueError(f'Invalid local identity {name}')
        if name in indexed:
            raise ValueError(f'Duplicate identity {name}')
        indexed[name] = node
    return indexed


def require_reference(value, kind, identities):
    """Resolve one typed reference or local name with explicit diagnostics."""
    if value not in identities or (':' in value and not value.startswith(kind + ':')):
        raise ValueError(f'Unresolved {kind} reference {value}')
    return value


def read_phases(node):
    """Read the explicit applicable phases or all phases for an unqualified role."""
    if 'phases' not in node.attrib:
        return PHASES
    tokens = node.attrib['phases'].split()
    if len(set(tokens)) != len(tokens) or not set(tokens) <= PHASES:
        raise ValueError(f'Invalid phase list {node.attrib["phases"]}')
    return frozenset(tokens)


def variables(text):
    """Read only role names. Malformed substitution syntax has no implicit meaning."""
    if '${' in PLACEHOLDER.sub('', text):
        raise ValueError('Malformed role placeholder')
    return set(PLACEHOLDER.findall(text))


def pattern_prose_roles(element):
    """Return roles referenced by one pattern element's substitutable prose."""
    if element.tag == 'preserves':
        return set().union(*(variables(element.attrib[key]) for key in PRESERVATION_PROSE))
    return variables(element.text or '')


def validate_pattern(pattern, inventory):
    """Qualify the role cardinalities and local links owned by one pattern."""
    roles = index_nodes(pattern.findall('role'), 'name')
    obligations = index_nodes(pattern.findall('obligation'))
    for role in roles.values():
        if role.get('cardinality') not in ('1', '1..*'):
            raise ValueError(f'Invalid cardinality {role.get("cardinality")}')
    for obligation in obligations.values():
        read_phases(obligation)
        for preservation in obligation.findall('preserves'):
            require_reference(preservation.attrib['role'], 'role', roles)
    for template in index_nodes(pattern.findall('scenario-template')).values():
        if template.get('boundary') not in inventory.boundaries:
            raise ValueError(f'Unknown scenario boundary {template.get("boundary")}')
        exercises = template.attrib['exercises'].split()
        if len(set(exercises)) != len(exercises):
            raise ValueError('Duplicate template obligation')
        for identifier in exercises:
            require_reference(identifier, 'obligation', obligations)
    for element in pattern.iter():
        for role in sorted(pattern_prose_roles(element)):
            if role not in roles:
                raise ValueError(f'Unknown template role {role}')


def validate_specialisation(specialisation, pattern, inventory):
    """Check the concrete binding of every role and phase and its canonical links."""
    if specialisation.attrib['status'] != 'proposed':
        raise ValueError('Specialisation status must be proposed')
    roles = index_nodes(pattern.findall('role'), 'name')
    obligations = index_nodes(pattern.findall('obligation'))
    templates = index_nodes(pattern.findall('scenario-template'))
    bindings = defaultdict(list)
    seen = set()
    for binding in specialisation.findall('bind'):
        role = require_reference(binding.attrib['role'], 'role', roles)
        concept = require_reference(binding.attrib['concept'], 'concept', inventory.references)
        identity = (role, concept, binding.get('aspect', ''))
        if identity in seen:
            raise ValueError(f'Duplicate binding for {role}: {concept}')
        seen.add(identity)
        bindings[role].append(read_phases(binding))
    for name, role in roles.items():
        count = len(bindings[name])
        if role.attrib['cardinality'] == '1' and count != 1:
            raise ValueError(f'{name} requires exactly one binding')
        if not count:
            raise ValueError(f'{name} requires at least one binding')
    for obligation in obligations.values():
        active = read_phases(obligation) & read_phases(specialisation)
        if not active:
            raise ValueError(f'No applicable phases for {obligation.attrib["id"]}')
        used = set().union(*(pattern_prose_roles(element) for element in obligation))
        used.update(element.attrib['role'] for element in obligation.findall('preserves'))
        for role in sorted(used):
            if not active <= frozenset().union(*bindings[role]):
                raise ValueError(f'{role} has no binding for an applicable phase')
    for mapping in index_nodes(specialisation.findall('realises'), 'obligation').values():
        require_reference(mapping.attrib['obligation'], 'obligation', obligations)
        require_reference(mapping.attrib['assertion'], 'assertion', inventory.references)
    witnesses = set()
    for witness in specialisation.findall('witness'):
        key = (require_reference(witness.attrib['template'], 'template', templates),
               require_reference(witness.attrib['scenario'], 'scenario', inventory.references))
        if key in witnesses:
            raise ValueError(f'Duplicate witness {key}')
        witnesses.add(key)


def validate_composition(composition, experiment, inventory):
    """Resolve an explicitly authored composition over named specialisations.

    Inclusion never targets another composition. Pattern and specialisation
    references therefore form a finite acyclic dependency chain by construction.
    """
    if composition.get('status') != 'architect-proposed':
        raise ValueError('Composition status must be architect-proposed')
    includes = {}
    for alias, item in index_nodes(composition.findall('include'), 'alias').items():
        name = require_reference(item.attrib['specialisation'], 'specialisation', experiment.specialisations)
        includes[alias] = experiment.specialisations[name]
    if len({item.attrib['id'] for item in includes.values()}) != len(includes):
        raise ValueError('Duplicate included specialisation')

    requirements = set()
    for item in composition.findall('requires'):
        if len(item.attrib) != 1:
            raise ValueError('A composition requires one concept or assertion per link')
        kind, value = next(iter(item.attrib.items()))
        require_reference(value, kind, inventory.references)
        if value in requirements:
            raise ValueError(f'Duplicate requirement {value}')
        requirements.add(value)

    def bound_concepts(endpoint):
        alias, dot, role = endpoint.partition('.')
        if not dot or alias not in includes or not LOCAL_ID.fullmatch(role):
            raise ValueError(f'Unresolved join endpoint {endpoint}')
        bindings = {item.attrib['concept'] for item in includes[alias].findall('bind') if item.attrib['role'] == role}
        if not bindings:
            raise ValueError(f'Unresolved join endpoint {endpoint}')
        return bindings

    joins = set()
    for join in composition.findall('join'):
        left, right = join.attrib['left'], join.attrib['right']
        key = frozenset((left, right))
        if join.attrib['relation'] != 'same selected acquisition' or len(key) != 2 or key in joins:
            raise ValueError(f'Invalid or duplicate join {left} / {right}')
        if not bound_concepts(left) & bound_concepts(right):
            raise ValueError(f'Join endpoints {left} and {right} do not share a concept anchor')
        joins.add(key)

    by_name = {item.attrib['id']: item for item in includes.values()}
    for obligation in index_nodes(composition.findall('derived-obligation')).values():
        if obligation.get('derivation') != 'architect-authored composition rule':
            raise ValueError('Unsupported composition derivation')
        sources = set()
        for source in obligation.findall('from'):
            if set(source.attrib) == {'concept'}:
                identity = source.attrib['concept']
                if identity not in requirements or not identity.startswith('concept:'):
                    raise ValueError(f'Composition concept was not required: {identity}')
            elif set(source.attrib) == {'specialisation', 'obligation'}:
                name = source.attrib['specialisation']
                if name not in by_name:
                    raise ValueError(f'Composition source is not included: {name}')
                pattern = experiment.patterns[by_name[name].attrib['pattern']]
                origin = require_reference(source.attrib['obligation'], 'obligation', index_nodes(pattern.findall('obligation')))
                identity = name + '.' + origin
            else:
                raise ValueError('Composition source must name one included obligation or required concept')
            if identity in sources:
                raise ValueError(f'Duplicate composition source {identity}')
            sources.add(identity)
    links = set()
    for target in composition.findall('realises') + composition.findall('witness'):
        kind = 'assertion' if target.tag == 'realises' else 'scenario'
        reference = require_reference(target.attrib[kind], kind, inventory.references)
        if reference in links:
            raise ValueError(f'Duplicate composition link {reference}')
        links.add(reference)


def validate(document, inventory):
    """Return checked experimental declarations without modifying either input."""
    if document.tag != 'architectural-generics':
        raise ValueError('Expected an architectural-generics document')
    validate_shape(document)
    if (document.get('language') != 'Semantica' or document.get('status') != 'experimental-proposal'
            or not re.fullmatch(r'[0-9a-f]{40}', document.attrib['baseline'])
            or not LOCAL_ID.fullmatch(document.attrib['id'])):
        raise ValueError('Invalid experimental declaration or baseline')
    if index_nodes(document.find('semantics').findall('rule')).keys() != RULES:
        raise ValueError('Experimental semantic rule inventory differs from this profile')
    top_level = index_nodes(node for node in document if node.get('id'))
    groups = {tag: {key: value for key, value in top_level.items() if value.tag == tag}
              for tag in ('pattern', 'specialisation', 'composition')}
    experiment = Experiment(document, groups['pattern'], groups['specialisation'], groups['composition'])
    for pattern in experiment.patterns.values():
        validate_pattern(pattern, inventory)
    for specialisation in experiment.specialisations.values():
        name = require_reference(specialisation.attrib['pattern'], 'pattern', experiment.patterns)
        validate_specialisation(specialisation, experiment.patterns[name], inventory)
    for composition in experiment.compositions.values():
        validate_composition(composition, experiment, inventory)
    return experiment


def apply_bindings(text, bindings):
    """Substitute concept references with local aspects. This rewrites strings
    deterministically and does not derive truth from an assertion or witness."""
    def phrase(match):
        parts = []
        for binding in bindings[match[1]]:
            reference = binding.attrib['concept']
            aspect = binding.get('aspect')
            phases = binding.get('phases')
            parts.append(reference + (f' ({aspect})' if aspect else '') +
                         (f' [phases: {phases}]' if phases else ''))
        return ' / '.join(parts)

    return PLACEHOLDER.sub(phrase, ' '.join((text or '').split()))


def instantiate_specialisation(result, specialisation, pattern):
    """Append traced candidate obligations and unqualified scenario templates."""
    name, origin = specialisation.attrib['id'], pattern.attrib['id']
    node = ET.SubElement(result, 'specialisation', id=name, pattern=origin, status='candidate')
    bindings = defaultdict(list)
    for binding in specialisation.findall('bind'):
        bindings[binding.attrib['role']].append(binding)
    node.extend(copy.deepcopy(child) for child in specialisation if child.tag in ('bind', 'refinement'))
    ET.SubElement(node, 'applicability').text = apply_bindings(pattern.findtext('applicability'), bindings)
    for obligation in pattern.findall('obligation'):
        local_id = obligation.attrib['id']
        phases = ' '.join(phase for phase in obligation.attrib['phases'].split()
                          if phase in read_phases(specialisation))
        rendered = ET.SubElement(node, 'obligation', id=name + '.' + local_id,
                                 pattern=origin, source=local_id, phases=phases,
                                 status='candidate', derivation='structural substitution')
        for child in obligation:
            value = ET.SubElement(rendered, child.tag, child.attrib)
            if child.tag == 'preserves':
                value.set('subject', apply_bindings('${' + child.attrib['role'] + '}', bindings))
                for key in PRESERVATION_PROSE:
                    value.set(key, apply_bindings(child.attrib[key], bindings))
            else:
                value.text = apply_bindings(child.text, bindings)
        for mapping in specialisation.findall('realises'):
            if mapping.attrib['obligation'] == local_id:
                ET.SubElement(rendered, 'realises', assertion=mapping.attrib['assertion'])
    for template in pattern.findall('scenario-template'):
        local_id = template.attrib['id']
        scenario = ET.SubElement(
            node, 'scenario', id=name + '.' + local_id, pattern=origin, source=local_id,
            boundary=template.attrib['boundary'], status='unqualified',
            exercises=' '.join('obligation:' + name + '.' + key for key in template.attrib['exercises'].split()),
        )
        for child in template:
            ET.SubElement(scenario, child.tag).text = apply_bindings(child.text, bindings)
        for witness in specialisation.findall('witness'):
            if witness.attrib['template'] == local_id:
                ET.SubElement(scenario, 'candidate-witness', scenario=witness.attrib['scenario'],
                              extent=witness.attrib['extent'])


def instantiate_composition(result, composition):
    """Materialise authored clauses and their provenance without inferring clauses."""
    name = composition.attrib['id']
    node = ET.SubElement(result, 'composition', id=name, status='architect-proposed', qualification='unqualified')
    node.extend(copy.deepcopy(child) for child in composition if child.tag != 'derived-obligation')
    for obligation in composition.findall('derived-obligation'):
        rendered = ET.SubElement(node, 'obligation', id=name + '.' + obligation.attrib['id'],
                                 source=obligation.attrib['id'], status='candidate',
                                 derivation=obligation.attrib['derivation'])
        for child in obligation:
            if child.tag != 'from':
                rendered.append(copy.deepcopy(child))
                continue
            ref = child.get('concept') or 'obligation:' + child.attrib['specialisation'] + '.' + child.attrib['obligation']
            ET.SubElement(rendered, 'from', ref=ref)


def instantiate(experiment):
    """Generate one deterministic experimental register with stable local IDs."""
    result = ET.Element('candidate-architecture', id=experiment.source.attrib['id'],
                        baseline=experiment.source.attrib['baseline'], status='experimental')
    for name in sorted(experiment.patterns):
        pattern = experiment.patterns[name]
        ET.SubElement(result, 'pattern', id=name, obligations=' '.join(
            entry.attrib['id'] for entry in pattern.findall('obligation')))
    for name in sorted(experiment.specialisations):
        specialisation = experiment.specialisations[name]
        instantiate_specialisation(result, specialisation, experiment.patterns[specialisation.attrib['pattern']])
    for name in sorted(experiment.compositions):
        instantiate_composition(result, experiment.compositions[name])
    return result


def render(model):
    """Return a deterministic UTF-8 XML image for experimental review."""
    ET.indent(model, space='  ')
    header = '<?xml version="1.0" encoding="UTF-8"?>\n<!-- Generated experimental candidates. Qualification remains local. -->\n'
    return header + ET.tostring(model, encoding='unicode') + '\n'


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--proposal', type=Path, default=PROPOSAL)
    commands = parser.add_subparsers(dest='command', required=True)
    commands.add_parser('validate', help='check experimental syntax and references against canonical registers')
    commands.add_parser('instantiate', help='print candidate obligations and scenarios as XML')
    impact = commands.add_parser('impact', help='project declared neighbours of one pattern or obligation')
    impact.add_argument('selection')
    args = parser.parse_args()
    try:
        checked = validate(ET.parse(args.proposal).getroot(), Inventory.from_registers(ROOT))
        if args.command == 'validate':
            print(f'Validated {len(checked.patterns)} patterns, {len(checked.specialisations)} specialisations '
                  f'and {len(checked.compositions)} composition(s). Structural validation only.')
        elif args.command == 'instantiate':
            print(render(instantiate(checked)), end='')
        else:
            from architectural_generics_impact import project_impact
            print(project_impact(instantiate(checked), args.selection, ROOT), end='')
    except (ET.ParseError, ValueError, OSError) as error:
        sys.exit(str(error))


if __name__ == '__main__':
    main()
