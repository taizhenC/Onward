"""Original 104 cases plus disjoint extensions. Only --live can contact Cerebras."""

import argparse
import hashlib
import json
import os
import sys
from collections import Counter
from datetime import UTC, datetime

from common import ROOT, categories, node
from dense import Library
from graph import build, ranked, select
from verdict import SIZE, SPLITS, atomic_save, summarize


def cases(split):
    return node("blind.cjs") if split == "blind" else node("fixtures.cjs", [split])


def metrics(rows, orders):
    hits = [(r, order) for r, order in zip(rows, orders, strict=True) if r["gold"]]
    adult = [(r, order) for r, order in hits if r["input"]["age"] >= 18]

    def correct(entries, k):
        return sum(bool(set(r["gold"]) & set(order[:k])) for r, order in entries)

    return {
        "first": correct(hits, 1),
        "top2": correct(hits, 2),
        "top6": correct(hits, 6),
        "positives": len(hits),
        "adult_first": correct(adult, 1),
        "adult_positives": len(adult),
        "hard_confusions": sum(r["hard"] and r["wrong"] == order[0] for r, order in hits),
    }


def retrieve(library, rows, graph):
    # Intentionally pass only disclosure and eligibility to retrieval, never gold or control.
    queries = library.prepare([(r["input"]["feeling"], r["eligible"], r["distance"]) for r in rows])
    results, flat, usage = [], [], Counter()
    for q in queries:
        flat.append([key for key, score in ranked(q.evidence)])
        result = select(graph, q)
        usage.update(result["routes"])
        usage["comparisons"] += sum(len(v["actions"]) == 2 for v in result["votes"])
        results.append(result["ids"])
    return results, flat, dict(usage)


def run(library, graph, split, data, *, live=False):
    rows = data["rows"]
    lists, flat, usage = retrieve(library, rows, graph)
    plan = {"split": split, "semantic": lists}
    digest = hashlib.sha256(json.dumps(plan, sort_keys=True).encode()).hexdigest()
    dry = node("paired.cjs", payload=plan)
    if (
        dry["mode"] != "dry-run"
        or dry["calls"] != 0
        or (dry["positives"], dry["misses"], dry["hard"]) != SIZE[split]
    ):
        raise ValueError("Unexpected plan")
    report = {
        "split": split,
        "shortlist_hash": digest,
        "plan": dry,
        "calls_by_specialist": usage,
        "retrieval": {
            "keyword": metrics(rows, [r["kw"] for r in rows]),
            "keyword_prompt_order": metrics(rows, [r["shortlist"] for r in rows]),
            "flat": metrics(rows, flat),
            "semantic": metrics(rows, lists),
        },
        "real_cerebras": None,
    }
    if not live:
        return report
    frozen = json.loads((ROOT / "offline.json").read_text())
    if digest != frozen[split]["shortlist_hash"]:
        raise ValueError("Shortlists changed from the offline run")
    entries = [
        (r, {"semantic": ids, "keyword": r["shortlist"]})
        for r, ids in zip(rows, lists, strict=True)
    ]
    folder = ROOT / ".runs" / datetime.now(UTC).strftime("%Y%m%dT%H%M%SZ")
    folder.mkdir(parents=True)
    blocks = []
    for i, args in enumerate([["--live"], ["--live", "--reverse"]], 1):
        print(f"Running paired block {i}/2. Results in {folder}", file=sys.stderr, flush=True)
        blocks.append(node("paired.cjs", args, plan, live=True))
        report["real_cerebras"] = summarize(blocks, entries)
        atomic_save(folder / f"block-{i}.json", blocks[-1])
        atomic_save(folder / "summary.json", report)
    return report


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--split", choices=(*SPLITS, "all"), default="base")
    parser.add_argument(
        "--live", action="store_true", help="Run both real paired blocks (416 judgments)"
    )
    parser.add_argument(
        "--simple-router", action="store_true", help="Offline ablation without coverage rescue"
    )
    args = parser.parse_args()
    if args.live:
        if args.split != "base" or args.simple_router:
            parser.error(
                "Use the original primary suite and the complete router for live evaluation"
            )
        if not os.environ.get("CEREBRAS_API_KEY", "").strip():
            parser.error("CEREBRAS_API_KEY missing. No provider calls or live scores.")
    reports, seen = {}, set()
    library = None
    for split in SPLITS if args.split == "all" else (args.split,):
        data = cases(split)
        for r in data["rows"]:
            name = (r["input"]["age"], r["input"]["feeling"].strip().lower())
            if name in seen:
                raise ValueError("Duplicate case")
            seen.add(name)
        if library is None:
            catalog = data["catalog"]
            library = Library(catalog, categories())
            graph = build(library.groups, rescue=not args.simple_router)
        if data["catalog"] != catalog:
            raise ValueError("Mismatched library")
        reports[split] = run(library, graph, split, data, live=args.live)
    print(json.dumps(reports, indent=2))
    if args.live:
        real = reports["base"]["real_cerebras"]
        if not (real["met_target_every_run"] and real["passed_trust_gate_every_run"]):
            sys.exit(1)


if __name__ == "__main__":
    main()
