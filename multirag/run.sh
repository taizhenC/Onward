#!/usr/bin/env bash
set -euo pipefail
cd "$(dirname "$0")"
source ./paths.sh
export OPENBLAS_NUM_THREADS=1 TOKENIZERS_PARALLELISM=false PYTHONDONTWRITEBYTECODE=1
export LANGSMITH_TRACING_V2=false LANGSMITH_TRACING=false LANGCHAIN_TRACING_V2=false LANGCHAIN_TRACING=false
unset LANGSMITH_API_KEY LANGCHAIN_API_KEY
case "${1:-}" in
    test) shift; exec "$ONWARD_TOOLS/multi/bin/python" -m unittest -v "$@" ;;
    evaluate|stress|review|match) task="$1"; shift; exec "$ONWARD_TOOLS/multi/bin/python" "$task.py" "$@" ;;
    *) echo 'Use bash multirag/run.sh test | evaluate | stress | review | match' >&2; exit 2 ;;
esac
