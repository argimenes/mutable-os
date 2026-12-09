#!/bin/sh
# Exercise the final I5-C checkout against the accepted foundation and corrected I5-B.
# The caller owns all three source directories and the fresh output directory. The
# historical gate rebuilds Atlas/desktop in the candidate before native journeys.
# A failing stage exits immediately and leaves its available raw evidence for diagnosis.
#
# Glossary
# [Control](../../ontology/glossary.md#term-control) — pinned comparison checkout.
# [Occurrence](../../ontology/glossary.md#term-occurrence) — one independently mounted presentation.
# [Bounded work](../../ontology/glossary.md#term-bounded-work) — counted work as unrelated input grows.
set -eu
if test "$#" -ne 4; then
  echo 'Usage: qualify.sh CANDIDATE_ROOT FOUNDATION_ROOT CONSOLIDATED_I5B_ROOT OUTPUT_DIR' >&2
  exit 2
fi
candidate=$(cd "$1" && pwd)
foundation=$(cd "$2" && pwd)
previous=$(cd "$3" && pwd)
mkdir -p "$4"
output=$(cd "$4" && pwd)
sh "$candidate/metamorphosis/verification/i5-consolidation/qualify.sh" "$candidate" "$foundation" "$previous" "$output"
# Extract the deterministic independent-vs-shared workload recorded by the test that
# asserted its operation counts. Missing output means the comparison did not run.
sed -n 's/^# \({"independentHostRequests":.*}\)$/\1/p' "$output/runtime.tap" > "$output/scheduler-comparison.json"
test -s "$output/scheduler-comparison.json"
cd "$candidate/metamorphosis/chrysalis-i"
node test/geometry-browser.mjs > "$output/geometry-oracle.json"
I5C_SCREENSHOT="$output/laboratory.png" node test/i5c-browser.mjs > "$output/laboratory.json"
CHRYSALIS_I5C_ENABLED=0 CHRYSALIS_EVIDENCE="$output/feature-off" node test/i2-browser.mjs > "$output/feature-off-i2.log"
CHRYSALIS_I5C_ENABLED=0 node test/i2-browser.mjs --interactions > "$output/feature-off-i4.log"
# Current Desktop milestones must also pass live extension, contraction and recovery.
sh qualification/sovereignty/qualify.sh "$output/sovereignty"
