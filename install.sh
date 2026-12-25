#!/usr/bin/env bash
set -euo pipefail

# Empty when the script is piped to bash: then there is no checkout beside it,
# and the current directory must not be mistaken for one.
SCRIPT_DIR=""
if [[ -n "${BASH_SOURCE[0]:-}" ]]; then SCRIPT_DIR=$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd); fi
SOURCE_DIR="${SPEC_DRIVEN_WORKFLOW_SOURCE_DIR:-}"
REPO_URL="${SPEC_DRIVEN_WORKFLOW_REPO_URL:-https://raw.githubusercontent.com/roperi/spec-driven-workflow/main}"
RUNTIME=""
TEMP_DIR=""

cleanup() {
  if [[ -n "$TEMP_DIR" ]]; then rm -rf "$TEMP_DIR"; fi
}
trap cleanup EXIT

if [[ -n "$SOURCE_DIR" ]]; then
  SOURCE_DIR=$(cd "$SOURCE_DIR" 2>/dev/null && pwd) || {
    echo "sdw installer: SOURCE_UNAVAILABLE: source directory does not exist: $SOURCE_DIR" >&2
    exit 1
  }
  RUNTIME="$SOURCE_DIR/runtime/installer.mjs"
elif [[ -n "$SCRIPT_DIR" && -f "$SCRIPT_DIR/runtime/installer.mjs" ]]; then
  SOURCE_DIR="$SCRIPT_DIR"
  RUNTIME="$SOURCE_DIR/runtime/installer.mjs"
elif [[ -n "$SCRIPT_DIR" && -f "$SCRIPT_DIR/../../../runtime/installer.mjs" ]]; then
  SOURCE_DIR=$(cd "$SCRIPT_DIR/../../.." && pwd)
  RUNTIME="$SOURCE_DIR/runtime/installer.mjs"
fi

if [[ -n "$RUNTIME" ]]; then
  [[ -f "$RUNTIME" ]] || {
    echo "sdw installer: SOURCE_UNAVAILABLE: missing runtime: $RUNTIME" >&2
    exit 1
  }
  exec node "$RUNTIME" install --source-dir "$SOURCE_DIR" "$@"
fi

command -v node >/dev/null 2>&1 || {
  echo "sdw installer: PREREQUISITE: node is required for installation" >&2
  exit 1
}
TEMP_DIR=$(mktemp -d "${TMPDIR:-/tmp}/sdw-installer.XXXXXX") || {
  echo "sdw installer: PREREQUISITE: could not create a temporary directory" >&2
  exit 1
}
RUNTIME="$TEMP_DIR/installer.mjs"
if command -v curl >/dev/null 2>&1; then
  download() { curl --fail --silent --show-error --location --max-time 30 "$1" --output "$2"; }
elif command -v wget >/dev/null 2>&1; then
  download() { wget --quiet --timeout=30 --output-document="$2" "$1"; }
else
  echo "sdw installer: PREREQUISITE: curl or wget is required when no local source is available" >&2
  exit 1
fi
# Pin the built-in address to the commit its branch is at, so every download comes
# from that one commit and the installer can record it. The lookup never prompts,
# and never reads stdin: in a piped run that is the rest of this script.
if [[ -z "${SPEC_DRIVEN_WORKFLOW_REPO_URL:-}" ]]; then
  repository=${REPO_URL#https://raw.githubusercontent.com/}
  branch=${repository##*/}
  found=$(GIT_TERMINAL_PROMPT=0 GIT_SSH_COMMAND='ssh -oBatchMode=yes -oConnectTimeout=10' \
    git -c http.lowSpeedLimit=1 -c http.lowSpeedTime=10 \
    ls-remote "https://github.com/${repository%/*}.git" "refs/heads/$branch" </dev/null 2>/dev/null) || found=""
  one_commit='^([0-9a-f]{40})[[:space:]]+refs/heads/[^[:space:]]+$'
  if [[ "$found" =~ $one_commit ]]; then
    REPO_URL="${REPO_URL%/*}/${BASH_REMATCH[1]}"
  else
    echo "sdw installer: NOTE: could not look up the public commit; installing from the $branch branch and recording an unknown revision" >&2
  fi
fi
# The installer imports agents.mjs, so both must be beside each other.
for file in installer.mjs agents.mjs; do
  download "$REPO_URL/runtime/$file" "$TEMP_DIR/$file" || {
    echo "sdw installer: SOURCE_UNAVAILABLE: could not download the installer from $REPO_URL" >&2
    exit 1
  }
done
node "$RUNTIME" install --source-url "$REPO_URL" "$@"
