"""Read the accepted vocabulary and the declared observation contracts for review.

The output joins revision-scoped claims to their witnesses and implementation sites.
A source annotation is an index into a decision. Only execution can test its behaviour.

Glossary
[Qualification](../../../ontology/glossary.md#term-qualification) judges scoped evidence.
[Registration](../../../ontology/glossary.md#term-registration) is one observer enrolment.
"""
from pathlib import Path
import xml.etree.ElementTree as XML

CORPUS = Path(__file__).resolve().parents[2]
ABSTRACTION = 'concept:LifetimeScopedObservation'


def catalogue(name):
    """Read one versioned pilot catalogue from the repository containing this witness."""
    return XML.parse(CORPUS / (name + '.xml')).getroot()


def read_site_bindings():
    """Resolve the current annotation at each declared locator to its typed references."""
    sites = []
    for source in catalogue('locations'):
        lines = (CORPUS.parent / source.attrib['path']).read_text().splitlines()
        for locator in source:
            line = int(locator.attrib['annotationLine'])
            annotation = XML.fromstring(lines[line - 1].strip()[3:-3])
            references = set()
            for role, targets in annotation.attrib.items():
                if role != 'id':
                    references.update(targets.split())
            location = f"{source.attrib['path']}:{locator.attrib['followingLine']}"
            sites.append((locator.attrib['ref'], location, references))
    return sites


def show_realisations():
    """Follow conformance into the five bindings and the evidence for each scoped assertion.

    Direct concerns cover the contract, event, lifetime and implementing responsibility.
    Co-annotated decision sites locate further delivery requirements. Absence of a link
    leaves a coverage question. Earlier contradictory observations retain their revisions.
    """
    edges = [edge.attrib for edge in catalogue('relationships').findall('relation')]
    entities = {'concept:' + node.attrib['id']: node for node in catalogue('entities')}
    assertions = {'assertion:' + node.attrib['id']: node for node in catalogue('assertions')}
    records = catalogue('evidence')
    sites = read_site_bindings()
    print(ABSTRACTION, entities[ABSTRACTION].findtext('requires'))
    for edge in edges:
        if edge['predicate'] != 'conforms' or edge['object'] != ABSTRACTION:
            continue
        contract = edge['subject']
        scope = {contract}
        print('\n', contract, entities[contract].find('policy').attrib)
        for binding in edges:
            source, predicate, target = (binding[key] for key in ('subject', 'predicate', 'object'))
            if source == contract and predicate in ('observes', 'boundedBy'):
                print(' ', predicate, target)
                scope.add(target)
            if target == contract and predicate in ('provides', 'realises'):
                print(' ', predicate, source)
                if predicate == 'realises':
                    scope.add(source)
        relevant = {ref for ref, assertion in assertions.items()
                    if scope.intersection(assertion.attrib['concerns'].split())}
        for _, _, references in sites:
            if scope.intersection(references):
                relevant.update(references.intersection(assertions))
        for ref in sorted(relevant):
            print(' ', ref, assertions[ref].findtext('scope'))
            for anchor, location, references in sites:
                if ref in references:
                    print('   ', anchor, location)
            for record in records:
                for link in record:
                    if link.get('ref') == ref:
                        print('   ', link.tag, record.attrib['id'], record.attrib['kind'],
                              record.attrib['result'], record.attrib['revision'], record.attrib['locator'])
                        print('     ', record.findtext('limitations'))


if __name__ == '__main__':
    show_realisations()
