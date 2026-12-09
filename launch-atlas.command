#!/usr/bin/env bash
# Glossary
# [Listen port](metamorphosis/ontology/glossary.md#term-listen-port) — The local TCP port assigned to the HTTP server. Zero asks the operating system to allocate one.
# [Catalogue](metamorphosis/ontology/glossary.md#term-catalogue) — A read-only projection of the Markdown documents in the selected checkout, including their headings, links and collections.
# Launch the local read-only viewer from a shell or Finder. Reuse a confirmed Atlas process; a listener on the requested port can belong to another application.
set -eo pipefail

cd "$(dirname "$0")/atlas-viewer"
if [[ ${ATLAS_VIEWER_ENABLED:-1} == 0 ]]; then
  echo "Architecture Atlas is disabled by ATLAS_VIEWER_ENABLED."
  exit 0
fi

open_atlas_url_in_browser() {
  local url=$1
  case "$(uname -s)" in
    Darwin) open "$url" || echo "Open $url in your browser." ;;
    Linux)  if [[ -n ${DISPLAY:-}${WAYLAND_DISPLAY:-} ]] && command -v xdg-open >/dev/null; then
              xdg-open "$url" || echo "Open $url in your browser."
            fi ;;
  esac
}

port=${PORT:-4317}
if ! [[ $port =~ ^[0-9]{1,5}$ ]] || (( 10#$port > 65535 )); then
  echo "PORT must be a number from 0 to 65535." >&2
  exit 1
fi
url="http://127.0.0.1:$((10#$port))"
responds_with_atlas_title() {
  local candidate_url=$1
  curl --noproxy '*' --silent --fail --max-time 2 "$candidate_url/" | grep -Fq '<title>Architecture Atlas · Metamorphosis</title>'
}
if responds_with_atlas_title "$url"; then
  echo "Architecture Atlas is already running at $url"
  open_atlas_url_in_browser "$url"
  exit 0
fi

# Finder launches may bypass the shell startup file that selects Node with nvm.
if ! node -e 'const [major, minor] = process.versions.node.split(".").map(Number); process.exit(major > 22 || (major === 22 && minor >= 12) ? 0 : 1)' 2>/dev/null; then
  version=$(<../.nvmrc)
  node_bin="${NVM_DIR:-$HOME/.nvm}/versions/node/v$version/bin"
  if [[ ! -x $node_bin/node ]]; then
    echo "Install Node.js $version or later, then launch the Atlas again." >&2
    exit 1
  fi
  export PATH="$node_bin:$PATH"
fi

if [[ ! -d node_modules ]]; then
  npm ci
fi
node build.mjs

# Keep the server in the foreground and open the actual port only after listen succeeds.
exec node server.mjs > >(while IFS= read -r line; do
  printf '%s\n' "$line"
  if [[ $line == 'Architecture Atlas · http://127.0.0.1:'* ]]; then
    open_atlas_url_in_browser "${line##* }"
  fi
done)
