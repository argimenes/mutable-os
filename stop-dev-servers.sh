#!/usr/bin/env bash
# Stop any TCP listeners on the frontend, document server, and Folio III ports.
set -eu

ports=3000,3002,4176
command -v lsof >/dev/null || { echo "This script requires lsof." >&2; exit 1; }

listeners() {
  # lsof exits with 1 when there are no matches.
  lsof -nP -t -iTCP:"$ports" -sTCP:LISTEN || [[ $? == 1 ]]
}

pids=$(listeners)
if [[ -z "$pids" ]]; then
  echo "No servers listening on ports $ports."
  exit 0
fi

for pid in $pids; do
  echo "Stopping PID ${pid}..."
  kill -TERM "$pid" || true
done

for ((attempt = 0; attempt < 25; attempt++)); do
  remaining=$(listeners)
  if [[ -z "$remaining" ]]; then
    echo "Ports $ports are clear."
    exit 0
  fi
  sleep 0.2
done

echo "Still listening after shutdown request:" >&2
lsof -nP -iTCP:"$ports" -sTCP:LISTEN >&2
exit 1
