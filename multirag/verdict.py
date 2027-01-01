"""Audit exactly two matched real-provider blocks, independent of retrieval metrics."""

import hashlib
import json
import math
from collections import Counter


def paired(a, b):
    wins = sum(x and not y for x, y in zip(a, b, strict=True))
    losses = sum(y and not x for x, y in zip(a, b, strict=True))
    n = wins + losses
    p = min(1.0, 2 * sum(math.comb(n, k) for k in range(min(wins, losses) + 1)) / (2**n))
    return {"wins": wins, "losses": losses, "ties": len(a) - n, "exact_two_sided_p": round(p, 6)}


# Primary criterion fixed in advance. No rounding up, dropping trials or ties.
ARM_NAMES = ("keyword", "semantic")
SPLITS = ("base", "extra", "october", "blind")
SIZE = {"base": (101, 3, 44), "extra": (18, 2, 0), "october": (9, 0, 0), "blind": (20, 0, 20)}


def decision(correct, control, positives):
    if not (positives > 0 and 0 <= correct <= positives and 0 <= control <= positives):
        raise ValueError("Invalid paired counts")
    return {
        "minimum_correct": (98 * positives + 99) // 100,
        "at_least_98_percent": 100 * correct >= 98 * positives,
        "strictly_beats_keyword": correct > control,
        "target_met": 100 * correct >= 98 * positives and correct > control,
    }


def validate_live(block, entries, reverse):
    split = block["split"]
    n, m, h = SIZE[split]
    if (
        block.get("mode") != "live"
        or block.get("model") != "gpt-oss-120b"
        or block.get("prompt") != "rerank-prompt-v1-2026-07"
        or (block["positives"], block["misses"], block["hard"]) != (n, m, h)
        or block["acceptedReranks"] != 2 * (n + m)
        or block["reverse"] != reverse
        or block.get("plannedCalls") != 2 * (n + m)
        or block.get("cases") != n + m
        or block.get("calls", 0) < 2 * (n + m)
        or block["calls"] != block.get("attempts")
        or any(
            block[arm]["acceptedReranks"] != n + m or block[arm]["attempts"] < n + m
            for arm in ARM_NAMES
        )
        or sum(block[arm]["attempts"] for arm in ARM_NAMES) != block["calls"]
        or len(block["outcomes"]) != len(entries)
        or len(entries) != n + m
    ):
        raise ValueError("Incomplete or mismatched real-provider comparison")
    for arm in ARM_NAMES:
        ids = [ranked[arm][:6] for _, ranked in entries]
        expected = hashlib.sha256(json.dumps(ids, separators=(",", ":")).encode()).hexdigest()
        if block["orderedLists"][arm] != expected:
            raise ValueError(f"Reranked {arm} lists differ from the submitted plan")
    for i, ((r, rank), outcome) in enumerate(zip(entries, block["outcomes"], strict=True)):
        if outcome["index"] != i:
            raise ValueError("Mismatched paired observations")
        for arm in ARM_NAMES:
            item = outcome[arm]
            key = item["figureKey"]
            if key not in rank[arm][:6] or (r["gold"] and (key in r["gold"]) != item["correct"]):
                raise ValueError("Invalid selected story or score")
    for arm in ARM_NAMES:
        positive = [o[arm] for (r, _), o in zip(entries, block["outcomes"]) if r["gold"]]
        if (
            block[arm]["acceptedReranks"] != n + m
            or sum(
                o[arm]["correct"] for (r, _), o in zip(entries, block["outcomes"]) if not r["gold"]
            )
            != block[arm]["detected"]
            or sum(v["correct"] for v in positive) != block[arm]["correct"]
            or sum(v["definitiveWrong"] for v in positive) != block[arm]["definitiveWrong"]
            or sum(v["confused"] for v in positive) != block[arm]["confused"]
        ):
            raise ValueError("Inconsistent outcome totals")


def verdict(runs, planned, versions=()):
    """A winning first block cannot stand in for a completed paired experiment."""
    if planned not in (1, 2, 3) or len(runs) > planned:
        raise ValueError("Invalid run count")
    if len(runs) < planned or planned < 2 or len(set(versions)) > 1:
        return None
    return all(r["threshold"]["target_met"] for r in runs)


def provider_versions(blocks):
    """The runner verifies the model ID even when version tags are omitted."""
    return sorted(
        {
            version
            for block in blocks
            for arm in ARM_NAMES
            for version in block[arm]["modelVersions"]
        }
    )


def summarize(blocks, entries, planned=2):
    """Keep individual runs distinct. Repeated judgments are not new cases."""
    if not blocks:
        raise ValueError("No live blocks")
    split = blocks[0]["split"]
    n, miss, hard = SIZE[split]
    answer = {
        "split": split,
        "positive_cases": n,
        "no_match_controls": miss,
        "hard_cases": hard,
        "runs": [],
    }
    for k, b in enumerate(blocks):
        if b["split"] != split or b["orderedLists"] != blocks[0]["orderedLists"]:
            raise ValueError("Mismatched split or candidate ordering")
        validate_live(b, entries, bool(k % 2))
        pos = [o for (r, _), o in zip(entries, b["outcomes"]) if r["gold"]]
        by_arm = [[v[arm]["correct"] for v in pos] for arm in ("semantic", "keyword")]
        paired_test = paired(*by_arm)
        threshold = decision(b["semantic"]["correct"], b["keyword"]["correct"], n)
        failures = {}
        for arm in ARM_NAMES:
            failures[arm] = [o["index"] for o in b["outcomes"] if not o[arm]["correct"]]
        adult = [
            o
            for (r, _), o in zip(entries, b["outcomes"], strict=True)
            if r["gold"] and r["input"]["age"] >= 18
        ]
        scores = {
            arm: {
                "correct": b[arm]["correct"],
                "positive_cases": n,
                "adult_correct": sum(o[arm]["correct"] for o in adult),
                "adult_positives": len(adult),
                "accuracy": b[arm]["correct"] / n,
                "misses_detected": b[arm]["detected"],
                "definitive_wrong": b[arm]["definitiveWrong"],
                "hard_confusions": b[arm]["confused"],
            }
            for arm in ARM_NAMES
        }
        answer["runs"].append(
            {
                "scores": scores,
                "threshold": threshold,
                "paired": paired_test,
                "failed_indices": failures,
                "trust_gate": b["semantic"]["passed"],
            }
        )
    versions = provider_versions(blocks)
    answer["model_versions_reported"] = versions
    answer["conflicting_versions"] = len(versions) > 1
    score_verdict = verdict(answer["runs"], planned, versions)
    answer["complete"] = len(blocks) == planned and planned >= 2
    answer["met_target_every_run"] = score_verdict
    answer["passed_trust_gate_every_run"] = (
        all(a["trust_gate"] is True for a in answer["runs"])
        if split == "base" and answer["complete"]
        else None
    )
    if len(blocks) > 1:
        answer["stability"] = {}
        for arm in ARM_NAMES:
            modal = [
                max(Counter(o[arm]["figureKey"] for o in os_).values())
                for os_ in zip(*(b["outcomes"] for b in blocks), strict=True)
            ]
            answer["stability"][arm] = sum(modal) / len(entries) / len(blocks)
    return answer


def atomic_save(path, payload):
    tmp = path.with_suffix(".part")
    tmp.write_text(json.dumps(payload, indent=2) + "\n")
    tmp.replace(path)
