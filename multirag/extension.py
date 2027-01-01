"""Unpublished 300-person retrieval experiment. No path from drafts to a provider."""

import csv
import hashlib
import re
import unicodedata

from common import ROOT, categories

FOLDER = ROOT / "catalog"
FIELDS = ["name", "ageMin", "ageMax", "category", "episode", "shape", "source"]


def identity(name):
    return re.sub("[^a-z0-9]", "", unicodedata.normalize("NFKD", name).casefold())


def expand(original):
    groups = categories()
    by_group = {c["id"]: c["stages"] for c in groups}
    people = list(original)
    known = {identity(s["name"]) for s in people}
    for section in ("arts", "science", "society"):
        with (FOLDER / f"{section}.tsv").open(encoding="utf-8", newline="") as f:
            reader = csv.DictReader(f, delimiter="\t")
            if reader.fieldnames != FIELDS:
                raise ValueError("Incorrect draft columns")
            rows = list(reader)
        if len(rows) != 79:
            raise ValueError("Incomplete draft batch")
        for row in rows:
            key = identity(row["name"])
            lo, hi = int(row["ageMin"]), int(row["ageMax"])
            if (
                None in row
                or not all(row.values())
                or not key
                or key in known
                or not 0 <= lo <= hi <= 110
                or row["category"] not in by_group
                or not 100 <= len(row["episode"]) <= 300
                or not 10 <= len(row["shape"].split()) <= 22
            ):
                raise ValueError(f"Invalid draft profile in {section}: {key}")
            known.add(key)
            uid = "draft-" + key
            by_group[row["category"]].append(uid)
            people.append(
                {
                    "id": uid,
                    "name": row["name"],
                    "ageMin": lo,
                    "ageMax": hi,
                    "shape": [row["shape"]],
                    "facets": [None, None, row["episode"], None],
                    "episode": row["episode"],
                    "source_lead": row["source"],
                    "batch": section,
                }
            )
    if len(people) != 300 or len(known) != 300:
        raise ValueError("Expected 300 distinct people")
    return people, groups


def pool(people, age):
    # Same distance and ±10 rule as lib/figures.ts. Checked against every base case.
    distances = [max(s["ageMin"] - age, age - s["ageMax"], 0) for s in people]
    take = [i for i, d in enumerate(distances) if d <= 10] or list(range(len(people)))
    return take, [distances[i] for i in take]


def fingerprint():
    return hashlib.sha256(
        b"".join(path.read_bytes() for path in sorted(FOLDER.glob("*.tsv")))
    ).hexdigest()


class Federated:
    """Keep detailed, multi-view evidence available alongside terse draft profiles."""

    def __init__(self, original, people, groups):
        from dense import Library

        if people[: len(original)] != original:
            raise ValueError("The original index must keep its positions")
        self.original = Library(original, categories())
        self.all = Library(
            people,
            groups,
            compact=True,
            encoders=(self.original.mini.encoder, self.original.bge.encoder),
        )
        self.groups = self.all.groups

    def evidence(self, requests):
        encoded = self.all.encode(requests)
        compact = self.all.prepare(requests, encoded)
        # Share the query vectors across indices. Never relax eligibility for a
        # sparse collection when another collection covers the requested age.
        full = []
        usable = []
        for i, (text, indices, distances) in enumerate(requests):
            pairs = [
                (j, d)
                for j, d in zip(indices, distances, strict=True)
                if j < len(self.original.ids)
            ]
            if pairs:
                usable.append(i)
                js, ds = zip(*pairs)
                full.append((text, list(js), list(ds)))
        detailed = {}
        if full:
            vectors = tuple(v[usable] for v in encoded)
            detailed = dict(zip(usable, self.original.prepare(full, vectors), strict=True))
        for i, query in enumerate(compact):
            yield query, detailed.get(i)

    def prepare(self, requests):
        for query, rich in self.evidence(requests):
            yield combine(query, rich)


def combine(query, rich):
    from dense import Evidence, Query

    if rich is None:
        return query
    extra = {k: v for k, v in query.evidence.items() if k not in rich.evidence}
    if not extra:
        return rich
    # Sketches have fewer independent signals and outnumber the detailed
    # profiles. Discount weak draft hits. Relax the discount by at most one
    # point when an exceptionally strong semantic hit supports the draft.
    best = max(v.score for v in extra.values())
    penalty = 2 - min(1, max(0, best - 4))
    adjusted = {k: Evidence(v.score - penalty, v.contrast) for k, v in extra.items()}
    return Query(query.routes, {**rich.evidence, **adjusted})
