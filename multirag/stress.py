"""Measure 300-person retrieval separately from the original paired experiment."""

import hashlib
import json

from common import bridge
from evaluate import cases, metrics, retrieve
from extension import FOLDER, Federated, expand, fingerprint, pool
from graph import build

DIGESTS = {
    "challenge": "6cfd247a7cad30768fc297779a982a43085d139953574fbce0c99b3dfbcbf2b8",
    "holdout": "2e2fc6e3571e8ddc1610dd2bb72dc4832e5f00c44280c849e714fe07545679c8",
}


def diagnostic(people, split="challenge"):
    raw = (FOLDER / f"{split}.json").read_bytes()
    if hashlib.sha256(raw).hexdigest() != DIGESTS[split]:
        raise ValueError("Historical extension test set changed")
    challenge = json.loads(raw)
    names = {p["name"]: p for p in people if "batch" in p}
    if len(challenge) != 24 or len({r["expect"] for r in challenge}) != 24:
        raise ValueError("Expected 24 distinct new historical targets")
    result = []
    for r in challenge:
        target = names[r["expect"]]
        if not 18 <= r["age"] <= 100 or not target["ageMin"] <= r["age"] <= target["ageMax"]:
            raise ValueError("Invalid challenge age")
        result.append(
            {
                "input": {"age": r["age"], "feeling": r["feeling"]},
                "gold": [target["id"]],
                "hard": False,
            }
        )
    return result, hashlib.sha256(raw).hexdigest()


def main():
    original = bridge("catalog")
    people, groups = expand(original)
    library = Federated(original, people, groups)
    graph = build(library.groups)
    report = {"size": len(people), "catalog_sha256": fingerprint(), "real_cerebras": None}
    seen = set()
    for split in ["base", "challenge", "holdout"]:
        if split in DIGESTS:
            rows, report[f"{split}_sha256"] = diagnostic(people, split)
            targets = {r["gold"][0] for r in rows}
            if targets & seen:
                raise ValueError("Repeated diagnostic targets")
            seen.update(targets)
        else:
            rows = cases(split)["rows"]
        for row in rows:
            age = row["input"]["age"]
            if split == "base" and pool(original, age) != (row["eligible"], row["distance"]):
                raise ValueError("Age policy differs from Onward")
            row["eligible"], row["distance"] = pool(people, age)
        lists, flat, usage = retrieve(library, rows, graph)
        report[split] = {
            "semantic": metrics(rows, lists),
            "flat": metrics(rows, flat),
            "calls_by_specialist": usage,
        }
    print(json.dumps(report, indent=2))


if __name__ == "__main__":
    main()
