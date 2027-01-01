# Source after changing into multirag. A local installation takes precedence.
if [ -z "${ONWARD_TOOLS:-}" ]; then
  ONWARD_TOOLS="$PWD/.cache"
  if [ ! -x "$ONWARD_TOOLS/multi/bin/python" ] && [ -x /workspace/.onward-tools/multi/bin/python ]; then
    ONWARD_TOOLS=/workspace/.onward-tools
  fi
fi
export ONWARD_TOOLS
if [ -x "$ONWARD_TOOLS/node-v22.24.0-linux-x64/bin/node" ]; then
  export PATH="$ONWARD_TOOLS/node-v22.24.0-linux-x64/bin:$PATH"
fi
