#!/bin/sh
# Exercise one candidate checkout against two pinned controls. Supply complete checkout
# paths and an evidence directory outside them. The caller owns those directories.
# The candidate must have installed dependencies and Git history for the I1-D archive.
# Tests own their temporary storage and browser processes. A nonzero exit leaves the
# individual raw results available and prevents a successful checkpoint report.
#
# Glossary
# [Control](../../ontology/glossary.md#term-control) — pinned implementation receiving the same operations.
# [Bounded work](../../ontology/glossary.md#term-bounded-work) — operation counts compared independently of elapsed time.
# [Cold restart](../../ontology/glossary.md#term-cold-restart) — a fresh host reopens manually saved bytes.
set -eu
test "$#" -eq 4 || { echo 'Usage: qualify.sh CANDIDATE_ROOT FOUNDATION_ROOT PREVIOUS_ROOT OUTPUT_DIR' >&2; exit 2; }
candidate=$(cd "$1" && pwd)
foundation=$(cd "$2" && pwd)
previous=$(cd "$3" && pwd)
mkdir -p "$4"
output=$(cd "$4" && pwd)
cd "$candidate"
package=metamorphosis/chrysalis-i
verification=metamorphosis/verification
drivers=$verification/foundational-design-consolidation
temporary=$(mktemp -d)
trap 'rm -rf "$temporary"' EXIT

# Preserve chronological TAP and actual browser results. Compiled bundles are local
# build products. Rebuilding before launch makes the native journey use this candidate.
(
  cd "$package"
  npm run check > "$output/strict.log"
  node --experimental-strip-types --test test/*.test.mjs > "$output/runtime.tap"
  npm run build > "$output/i1-build.log" 2>&1
  node test/browser.mjs > "$output/i1-browser.json"
  npm run build:i2 > "$output/i2-build.log" 2>&1
  CHRYSALIS_EVIDENCE="$output" node test/i2-browser.mjs > "$output/i2-browser.log"
  node test/i2-browser.mjs --topology > "$output/i3-browser.log"
  node test/i2-browser.mjs --interactions > "$output/i4-browser.log"
  node --experimental-strip-types test/independent-block-browser.mjs > "$output/rich-result.json"
)
node --experimental-strip-types "$drivers/check-cross-layer.mjs" > "$output/consumer.json"
node --experimental-strip-types --expose-gc "$package/qualification/i1d/compare.mjs" > "$output/i1d.json"

# The original work driver expects every key to match. Only the foundation predates
# the semantic counters. The historical patch checks each such field independently.
cp "$drivers/compare-work.mjs" "$temporary/compare-work.mjs"
patch "$temporary/compare-work.mjs" "$verification/i5/dense-counter-check.patch"
node --experimental-strip-types --expose-gc "$temporary/compare-work.mjs" "$foundation" "$candidate" > "$output/dense-vs-foundational.json"
node --experimental-strip-types --expose-gc "$drivers/compare-work.mjs" "$previous" "$candidate" > "$output/dense-vs-previous.json"
for control in foundational previous; do
  control_root=$foundation
  if test "$control" = previous; then control_root=$previous; fi
  node --experimental-strip-types "$drivers/compare-application-dispatch.mjs" "$control_root/$package" "$candidate/$package" > "$output/dispatch-vs-$control.json"
done
BENCHMARK_TYPING_SAMPLES=12 BENCHMARK_SKIP_SCREENSHOT=1 BENCHMARK_SKIP_CPU_PROFILE=1 BENCHMARK_OUTPUT="$temporary/flint" \
  node scripts/benchmark-flint-typing-browser.mjs > "$output/flint.log" 2>&1
cp "$temporary/flint/results.json" "$output/flint.json"
node "$verification/i5-consolidation/check-measurements.mjs" "$output" "$verification/final-foundational-acceptance/evidence/i1d-compare.json" > "$output/comparison.json"
