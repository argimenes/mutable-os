"""Check the named acceptance files in an extracted archive or a repository.
The optional --record SOURCE PACKAGE mode reads two immutable commits to generate
a manifest on stdout. The final envelope adds that manifest after PACKAGE.

Glossary
[Qualification](../../ontology/glossary.md#term-qualification) — evidence for a contract at an identified candidate revision.
"""
import hashlib
import json
from pathlib import Path
import subprocess
import sys

ROOT = Path(__file__).resolve().parents[3]
DIRECTORY = 'metamorphosis/verification/final-foundational-acceptance/'
MANIFEST = DIRECTORY + 'release-manifest.json'
PREVIOUS = 'metamorphosis/verification/foundational-design-consolidation/evidence/release-manifest.json'


def git(*args):
    """Read metadata or a file from an immutable revision in the project repository."""
    return subprocess.check_output(['git', *args], cwd=ROOT, text=True).rstrip('\n')


def record_candidate_manifest(source, package):
    """Enumerate the trial, its review package, predecessor manifest scope and changed
    contracts from the committed package. Refuse a packaging edit to qualified source."""
    source = git('rev-parse', '--verify', source + '^{commit}')
    package = git('rev-parse', '--verify', package + '^{commit}')
    subprocess.run(['git', 'merge-base', '--is-ancestor', source, package], cwd=ROOT, check=True)
    for changed in git('diff', '--name-only', source, package).splitlines():
        if changed != DIRECTORY + 'report.md' and not changed.startswith(DIRECTORY + 'evidence/'):
            raise ValueError('Packaging changed a qualified file: ' + changed)
    history = json.loads(git('show', package + ':' + PREVIOUS))
    paths = set(history['sourcesAndDrivers']) | {PREVIOUS}
    paths.update(git('diff', '--name-only', '1a4752b6', source).splitlines())
    paths.update(git('ls-tree', '-r', '--name-only', package, '--',
                     'metamorphosis/chrysalis-i', DIRECTORY).splitlines())
    if MANIFEST in paths:
        raise ValueError('The manifest cannot be one of its own inputs')
    # One tree traversal resolves all selected paths regardless of working-tree edits.
    blobs = {}
    for entry in git('ls-tree', '-r', package).splitlines():
        metadata, path = entry.split('\t', 1)
        if path in paths:
            blobs[path] = metadata.split()[2]
    if set(blobs) != paths:
        raise ValueError('A selected candidate path is missing from the package')
    return dict(sourceRevision=source, packageRevision=package, packageTree=git('rev-parse', package + '^{tree}'),
                algorithm='Git SHA-1 blob', blobs=blobs)


def verify_archive(manifest):
    """Hash exact bytes including line endings. Report every mismatch and return
    false if a named file is missing or different. Verification requires no Git metadata."""
    failures = []
    for path, expected in manifest['blobs'].items():
        try:
            data = (ROOT / path).read_bytes()
        except FileNotFoundError:
            failures.append(path)
            continue
        actual = hashlib.sha1(b'blob ' + str(len(data)).encode() + b'\0' + data).hexdigest()
        if actual != expected:
            failures.append(path)
    if failures:
        print('Missing or mismatched files:', *failures, sep='\n', file=sys.stderr)
        return False
    print(f"{len(manifest['blobs'])} matching blobs. Candidate {manifest['sourceRevision']}.")
    return True


if sys.argv[1:2] == ['--record'] and len(sys.argv) == 4:
    print(json.dumps(record_candidate_manifest(*sys.argv[2:]), indent=2))
elif len(sys.argv) == 1:
    sys.exit(0 if verify_archive(json.loads((ROOT / MANIFEST).read_text())) else 1)
else:
    raise SystemExit('Usage: verify-release.py [--record SOURCE PACKAGE]')
