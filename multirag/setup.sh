#!/usr/bin/env bash
# Standalone, opt-in research dependencies. Does not modify the Next.js runtime.
set -euo pipefail
cd "$(dirname "$0")"
source ./paths.sh
tools="$ONWARD_TOOLS"
mkdir -p "$tools/models"
if [ ! -x "$tools/multi/bin/python" ]; then
  python3 -m venv "$tools/multi"
fi
"$tools/multi/bin/python" -m pip install --only-binary=:all: -r requirements.lock
npm install --prefix "$tools/models" --ignore-scripts --no-save --package-lock=false --no-audit --no-fund --prefer-offline \
  impro-plugin-semantic-mute-model@1.0.1 @maycombhq/embed-model@2.0.0-beta.1
