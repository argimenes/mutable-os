#!/bin/sh
# Run the production Desktop and the independent installations in separate Chrome
# processes. A failing journey or dependency check blocks the enclosing milestone gate.
#
# Glossary
# [Witness](../../../ontology/glossary.md#term-witness) — an executable observation of one architectural guarantee.
set -eu
package=$(cd "$(dirname "$0")/../.." && pwd)
output=${1:-$(mktemp -d)}
mkdir -p "$output"
export MUTABLE_EVIDENCE=$(cd "$output" && pwd)
cd "$package"
npm run check > "$MUTABLE_EVIDENCE/strict.log"
node --experimental-strip-types --test test/sovereignty*.test.mjs test/authority*.test.mjs test/resource-route-authority.test.mjs > "$MUTABLE_EVIDENCE/architecture.tap"
npm run build:mutable > "$MUTABLE_EVIDENCE/build.log"
node --experimental-strip-types qualification/sovereignty/independent-browser.mjs > "$MUTABLE_EVIDENCE/independent-browser.json"
node --experimental-strip-types qualification/sovereignty/edition-browser.mjs > "$MUTABLE_EVIDENCE/edition-browser.json"
node --experimental-strip-types qualification/sovereignty/review-restoration.mjs > "$MUTABLE_EVIDENCE/arrangement-review.json"
node --experimental-strip-types qualification/authority-completion/focus-browser.mjs > "$MUTABLE_EVIDENCE/focus-lifecycle.json"
node --experimental-strip-types qualification/authority-completion/retire-flint.mjs > "$MUTABLE_EVIDENCE/retired-routes.json"
node --experimental-strip-types qualification/authority-coherence/focus-browser.mjs > "$MUTABLE_EVIDENCE/focus.json"
node --experimental-strip-types qualification/authority-coherence/flint-navigation.mjs > "$MUTABLE_EVIDENCE/flint-navigation.json"
node --experimental-strip-types qualification/emergence-ib/independent-storage.mjs > "$MUTABLE_EVIDENCE/storage.json"
node --experimental-strip-types qualification/emergence-ib/independent-desktop.mjs
node --experimental-strip-types qualification/emergence-ib/reading.mjs
echo "Desktop qualification passed in $MUTABLE_EVIDENCE"
