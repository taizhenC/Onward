"""Local interface to Onward. Keep reader input off process arguments and out of logs."""

import json
import os
import subprocess
from pathlib import Path

ROOT = Path(__file__).resolve().parent
SCRIPTS = ROOT / "scripts"


def node(name, args=(), payload=None, *, live=False):
    env = dict(
        os.environ,
        PERSISTENCE="memory",
        NODE_ENV=(
            "production"
            if name == "bridge.cjs" and os.getenv("NODE_ENV") == "production"
            else "test"
        ),
        RETRIEVAL_MODE="keyword",
        LLM_PROVIDER="real" if live else "stub",
        EMBEDDING_PROVIDER="stub",
        RERANK_CANDIDATE_ORDER="retrieval",
    )
    for key in ["GROQ_API_KEY", "LLM_API_KEY"]:
        env.pop(key, None)
    if not live:
        env.pop("CEREBRAS_API_KEY", None)
    cmd = [
        "node",
        "--use-env-proxy",
        "--conditions=react-server",
        "--import",
        "tsx",
        str(SCRIPTS / name),
        *args,
    ]
    result = subprocess.run(
        cmd,
        env=env,
        cwd=ROOT.parent,
        input=json.dumps(payload or {}),
        text=True,
        capture_output=True,
        check=False,
        timeout=7200 if name == "paired.cjs" and live else 60,
    )
    if result.returncode:
        if name == "paired.cjs":
            # Paired runner emits only closed progress fields on errors.
            for line in result.stderr.splitlines():
                if line.startswith('{"error":"Paired benchmark aborted"'):
                    raise RuntimeError(line)
        raise RuntimeError(f"Onward {name} failed (exit {result.returncode})")
    return json.loads(result.stdout)


def bridge(operation, payload=None):
    return node("bridge.cjs", [operation], payload, live=operation == "pick")


def categories():
    return json.loads((ROOT / "categories.json").read_text())
