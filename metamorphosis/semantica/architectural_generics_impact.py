"""Project one experimental change through declared Semantica references.

Impact consumes the candidate register and the current canonical declarations.
It owns no generated qualification state and performs no recursive ontology walk.

Glossary. [Architectural scenario](../ontology/glossary.md#term-architectural-scenario)
names a scoped witness target. An impact is a candidate for examination.
"""
from functools import lru_cache
from pathlib import Path
import xml.etree.ElementTree as ET

from generate_pilot import parse_site


def attribute_set(nodes, attribute):
    """Read one explicit edge label from each matching element."""
    return {node.attrib[attribute] for node in nodes}


def select_candidates(model, selection):
    """Select by pattern, specialisation, composition or an exact local obligation."""
    family, _, local = selection.partition('.')
    declared_patterns = attribute_set(model.findall('pattern'), 'id')
    specialisations = []
    obligations = []
    for item in model.findall('specialisation'):
        by_pattern = item.attrib['pattern'] == family
        if not by_pattern and item.attrib['id'] != family:
            continue
        matched = [entry for entry in item.findall('obligation')
                   if not local or entry.attrib['source'] == local]
        if matched:
            specialisations.append(item)
            obligations.extend(matched)
    refs = {'obligation:' + node.attrib['id'] for node in obligations}
    compositions = []
    for item in model.findall('composition'):
        by_identity = item.attrib['id'] == family
        matched = [
            node for node in item.findall('obligation')
            if (by_identity and (not local or node.attrib['source'] == local))
            or refs.intersection(attribute_set(node.findall('from'), 'ref'))
        ]
        if matched:
            compositions.append((item, matched))
    if not obligations and not compositions and (local or family not in declared_patterns):
        raise ValueError(f'Unknown pattern, specialisation, composition or obligation {selection}')
    return specialisations, obligations, compositions


def bound_sites(root, assertions):
    """Return direct assertion annotations at existing manifest addresses."""
    @lru_cache(maxsize=None)
    def source_lines(path):
        return path.read_text().splitlines()

    result = []
    for file in ET.parse(root / 'locations.xml').getroot().findall('file'):
        path = root.parent / file.attrib['path']
        for locator in file.findall('locator'):
            annotation = int(locator.attrib['annotationLine'])
            lines = source_lines(path)
            site = parse_site(lines[annotation - 1]) if annotation <= len(lines) else None
            if site is None or 'anchor:' + site.attrib['id'] != locator.attrib['ref']:
                raise ValueError(f'Semantica locator drift at {path}:{annotation}. Regenerate canonical registers.')
            refs = {ref for key, value in site.attrib.items() if key != 'id' for ref in value.split()}
            if assertions.intersection(refs):
                source = file.attrib['path'] + ':' + locator.attrib['followingLine']
                result.append(f"`{locator.attrib['ref']}` at `{source}`")
    return sorted(set(result))


def project_impact(model, selection, root: Path):
    """Return a bounded Markdown working set. Evidence links are review leads.

    Expansion goes from the selected candidate to explicit composition sources,
    then to canonical assertions and their direct scenarios, sites and evidence.
    It does not traverse canonical relationship neighbours.
    """
    specialisations, obligations, compositions = select_candidates(model, selection)
    obligations_by_id = attribute_set(obligations, 'id')
    realisations = {mapping.attrib['assertion'] for item in obligations for mapping in item.findall('realises')}
    required_assertions = set()
    scenarios = set()
    declared_witnesses = set()
    for item in specialisations:
        for scenario in item.findall('scenario'):
            exercises = {name.removeprefix('obligation:') for name in scenario.attrib['exercises'].split()}
            if not exercises.intersection(obligations_by_id):
                continue
            for hint in scenario.findall('candidate-witness'):
                scenarios.add(hint.attrib['scenario'])
                declared_witnesses.add(f"`{hint.attrib['scenario']}` for `{scenario.attrib['id']}` · {hint.attrib['extent']}")

    composition_edges = []
    for item, matched in compositions:
        realisations.update(attribute_set(item.findall('realises'), 'assertion'))
        for requirement in item.findall('requires'):
            dependency = next(iter(requirement.attrib.values()))
            composition_edges.append(f"`{item.attrib['id']}` requires `{dependency}`")
            if 'assertion' in requirement.attrib:
                required_assertions.add(dependency)
        for hint in item.findall('witness'):
            scenarios.add(hint.attrib['scenario'])
            declared_witnesses.add(f"`{hint.attrib['scenario']}` for `{item.attrib['id']}` · {hint.attrib['extent']}")
        for join in item.findall('join'):
            composition_edges.append(
                f"`{item.attrib['id']}` declares `{join.attrib['left']}` and `{join.attrib['right']}` "
                f"as the {join.attrib['relation']}"
            )
        for clause in matched:
            sources = ', '.join('`' + node.attrib['ref'] + '`' for node in clause.findall('from'))
            composition_edges.append(f"`{clause.attrib['id']}` · architect-authored from {sources}")

    assertions = realisations | required_assertions
    for scenario in ET.parse(root / 'scenarios.xml').getroot():
        if assertions.intersection(scenario.attrib['exercises'].split()):
            scenarios.add('scenario:' + scenario.attrib['id'])
    evidence = []
    for record in ET.parse(root / 'evidence.xml').getroot():
        for relation in ('supports', 'contradicts', 'addresses'):
            covered = (assertions | scenarios).intersection(attribute_set(record.findall(relation), 'ref'))
            if covered:
                evidence.append(f"`{record.attrib['id']}` at `{record.attrib['revision']}` · {relation} " +
                                ', '.join('`' + target + '`' for target in sorted(covered)))

    sections = [
        ('Direct candidate obligations', [
            f"`{item.attrib['id']}` from `{item.attrib['pattern']}.{item.attrib['source']}`"
            for item in obligations]),
        ('Explicit composition relationships', composition_edges),
        ('Canonical assertions linked by a realisation', ['`' + name + '`' for name in sorted(realisations)]),
        ('Potentially affected canonical scenarios', ['`' + name + '`' for name in sorted(scenarios)]),
        ('Declared witness limits', sorted(declared_witnesses)),
        ('Direct implementation anchors', bound_sites(root, assertions)),
        ('Evidence for examination', sorted(evidence)),
    ]
    lines = ['# Experimental change impact', '', f'Selection `{selection}`', '']
    for title, entries in sections:
        lines.extend([f'## {title}', ''])
        lines.extend('- ' + entry for entry in entries)
        if not entries:
            lines.append('No declared links in this projection.')
        lines.append('')
    lines.extend(['## Unverified consequences', '',
                  'Every affected item is a candidate for examination or requalification. The projection follows declared links.',
                  'Generated scenarios remain unqualified. Existing evidence keeps its tested revision and does not transfer.',
                  'The report does not infer runtime behaviour, concept equality or additional composition clauses.', ''])
    return '\n'.join(lines)
