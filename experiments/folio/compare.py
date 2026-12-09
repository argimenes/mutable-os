"""Compare selected first-page reconstructions against version-pinned independent text.

The source PDFs and native documents belong to the import study. This script
reads three passages and writes the passage-level comparison to evidence.

Glossary
[Reference passage](../../metamorphosis/ontology/glossary.md#term-reference-passage) — The identified author or publisher text compared with the first-page reconstruction.
[Native .ink file](../../metamorphosis/ontology/glossary.md#term-native-ink-file) — A serialized Mutable document containing canonical blocks and their placements.
"""
import difflib
import json
from pathlib import Path
import re
import subprocess
import unicodedata
import xml.etree.ElementTree as ET

ROOT = Path(__file__).resolve().parent
ACL = 'https://raw.githubusercontent.com/acl-org/acl-anthology/373054444ad4af794277b0608ffad335814cf1f6/data/xml/'
JOSS = 'https://raw.githubusercontent.com/dfm/corner.py/88054ae759391ad463fd6fdec557999d34638f8e/paper/paper.md'


def tokenize_for_comparison(text):
    """Fold compatibility characters and case, retaining punctuation as separate tokens."""
    normalized = unicodedata.normalize('NFKC', text).casefold()
    return re.findall(r"[^\W_]+|[^\w\s]", normalized)


def read_first_page_paragraphs(paper_id):
    """Follow native placement targets in reading order and join each block’s inline runs."""
    native = json.loads((ROOT / 'generated' / (paper_id + '.ink')).read_text())['document']
    blocks = {block['id']: block for block in native['blocks']}
    document = blocks[native['root']['target']['blockId']]
    page = blocks[document['children'][0]['target']['blockId']]
    texts = []
    for edge in page['children']:
        inline = blocks[edge['target']['blockId']].get('inline')
        if inline:
            texts.append(''.join(atom['text'] for atom in inline))
    return texts


def compare_reconstructed_passage(paper_id, url):
    """Find the independently published passage and report every non-equal token span."""
    source = subprocess.check_output(['curl', '--fail', '--silent', '--show-error', '--location', url]).decode()
    texts = read_first_page_paragraphs(paper_id)
    if paper_id == 'corner':
        expected = source.split('# Summary', 1)[1].strip().split('\n\n', 1)[0]
        # The manuscript carries a citation key; the published PDF prints its author and year.
        expected = expected.replace('[@matplotlib]', '(Hunter 2007)').replace('*', '')
        actual = next(text for text in texts if text.startswith('This Python module'))
    else:
        prefix = 'We introduce a new language representation' if paper_id == 'bert' else 'Authorship attribution typically'
        abstracts = (''.join(abstract.itertext()) for abstract in ET.fromstring(source).iter('abstract'))
        expected = next(abstract for abstract in abstracts if abstract.startswith(prefix))
        actual = ' '.join(texts[texts.index('Abstract') + 1:texts.index('1 Introduction')])

    reference = tokenize_for_comparison(expected)
    reconstruction = tokenize_for_comparison(actual)
    changes = difflib.SequenceMatcher(None, reference, reconstruction, autojunk=False)
    differences = []
    for operation, ref_start, ref_end, native_start, native_end in changes.get_opcodes():
        if operation != 'equal':
            differences.append(dict(operation=operation, reference=' '.join(reference[ref_start:ref_end]),
                                    reconstructed=' '.join(reconstruction[native_start:native_end])))
    return dict(paper=paper_id, reference=url, referenceTokens=len(reference), reconstructedTokens=len(reconstruction),
                exactTokenSequence=reference == reconstruction, differences=differences)


results = [compare_reconstructed_passage('corner', JOSS), compare_reconstructed_passage('style', ACL + 'C18.xml'), compare_reconstructed_passage('bert', ACL + 'N19.xml')]
(ROOT / 'evidence' / 'passages.json').write_text(json.dumps(results, ensure_ascii=False, indent=2) + '\n')
print(json.dumps(results, ensure_ascii=False, indent=2))
