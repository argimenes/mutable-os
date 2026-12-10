#!/bin/sh
# Compare the integrated editions using the same Chrome journey, viewport, Cabinet
# specimen and sample count. The two arguments are prepared package directories with
# production bundles and locked dependencies. Each run gets a fresh browser and Cabinet.
#
# Glossary
# [Plum](../../../ontology/glossary.md#term-plum) — observed behaviour protected by a repeatable workload.
set -eu
test "$#" -eq 3 || { echo 'Usage: compare-reading.sh BASELINE_PACKAGE CANDIDATE_PACKAGE OUTPUT' >&2; exit 2; }
baseline=$(cd "$1" && pwd)
candidate=$(cd "$2" && pwd)
mkdir -p "$3"
output=$(cd "$3" && pwd)
temporary=$(mktemp -d)
trap 'rm -rf "$temporary"' EXIT
# Reverse the middle pair to vary ordering. Keep the complete reading measurements
# from each run. The ordinary release gate already retains its screenshots and video.
for run in 1-before 1-after 2-after 2-before 3-before 3-after; do
  case "$run" in *-before) package=$baseline ;; *) package=$candidate ;; esac
  mkdir "$temporary/$run"
  (cd "$package" && MUTABLE_EVIDENCE="$temporary/$run" node --experimental-strip-types qualification/emergence-ib/reading.mjs)
  cp "$temporary/$run/reading.json" "$output/$run.json"
done
