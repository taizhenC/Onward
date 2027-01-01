"""Corpus-only indexing and dense semantic evidence. No keyword or evaluation inputs."""

import hashlib
import json
import os
import tempfile
from dataclasses import dataclass
from pathlib import Path

import numpy as np

from encoder import LAB, MODEL_FILES, TOOLS, Encoder

PREFIX = "Represent this sentence for searching relevant passages: "
SURFACES = ("shape", "facets", "short", "focus", "long", "peak")
DATA = LAB / "data"


def scale(x):
    return (x - x.mean(axis=-1, keepdims=True)) / np.maximum(0.001, x.std(axis=-1, keepdims=True))


def vectors(encoder, texts):
    """Only call this for static corpus text. A query is always encoded directly."""
    config = [MODEL_FILES[encoder.name], Path(__file__).with_name("encoder.py").read_text(), texts]
    key = hashlib.sha256(json.dumps(config).encode()).hexdigest()
    folder = TOOLS / "multi-index"
    folder.mkdir(exist_ok=True, parents=True)
    target = folder / f"{encoder.name}-{key}.npy"
    if not target.exists():
        result = encoder.encode(texts)
        with tempfile.NamedTemporaryFile(dir=folder, delete=False) as temp:
            np.save(temp, result, allow_pickle=False)
        os.replace(temp.name, target)
    result = np.load(target, allow_pickle=False)
    if result.shape != (len(texts), 384) or not np.isfinite(result).all():
        raise ValueError("Invalid static embedding index")
    return result


def paraphrases(name, size, catalog):
    phrases = {}
    for number in range(3):
        chunk = json.loads((DATA / f"{name}-{number}.json").read_text())
        if phrases.keys() & chunk.keys():
            raise ValueError("Duplicate document key")
        phrases.update(chunk)
    if set(phrases) != {s["id"] for s in catalog}:
        raise ValueError("Paraphrases do not match the original library")
    if len({p for group in phrases.values() for p in group}) != len(catalog) * size:
        raise ValueError("Invalid paraphrase count")
    return phrases


def documents(catalog):
    long = paraphrases("expansion", 3, catalog)
    short = paraphrases("short", 4, catalog)
    for stage in catalog:
        key = stage["id"]
        if (
            len(stage["shape"]) < 2
            or len(stage["facets"]) != 4
            or len(long[key]) != 3
            or len(short[key]) != 4
        ):
            raise ValueError("Incomplete semantic profile")
        yield stage["shape"] + stage["facets"] + long[key] + short[key]


@dataclass(frozen=True)
class Evidence:
    score: float
    contrast: float


@dataclass(frozen=True)
class Query:
    # Never pass input words, expected answers or the control ranking to agents.
    routes: dict[str, float]
    evidence: dict[str, Evidence]


class Index:
    """One model across all static views. Batch lookups share only read-only vectors."""

    def __init__(self, encoder, categories, catalog, compact=False):
        self.encoder = encoder
        self.groups = vectors(
            self.encoder, [text for c in categories for text in [c["description"], *c["examples"]]]
        ).reshape(len(categories), 7, -1)
        self.compact = compact
        if compact:
            # Equal document budget for each person in the expansion stress test.
            self.matrix = vectors(
                self.encoder, [t for s in catalog for t in (s["shape"][0], s["facets"][2])]
            )
            return
        docs = list(documents(catalog))
        self.matrix = vectors(self.encoder, [x for d in docs for x in d])
        self.boundaries = np.cumsum([len(d) for d in docs])[:-1]
        topics = json.loads((DATA / "topics.json").read_text())
        self.topics = vectors(self.encoder, [s for t in topics.values() for s in t])
        self.tags = np.array(
            [
                [float(tag in doc["themes"]) - float(tag in doc["anti"]) for tag in topics]
                for doc in catalog
            ]
        )
        self.tags /= np.maximum(1, np.abs(self.tags).sum(axis=1, keepdims=True)) ** 0.5

    def lanes(self, q):
        # The two closest examples provide more evidence than one isolated hit.
        groups = (q @ self.groups.reshape(-1, 384).T).reshape(len(q), -1, 7)
        routes = np.sort(groups, axis=-1)[:, :, -2:].mean(axis=-1)
        similarities = q @ self.matrix.T
        if self.compact:
            return {"route": routes, "shape": similarities[:, ::2], "event": similarities[:, 1::2]}
        blocks = np.split(similarities, self.boundaries, axis=1)
        fields = np.stack([b[:, -11:] for b in blocks], axis=1)
        facets, long, short = fields[:, :, :4], fields[:, :, 4:7], fields[:, :, 7:]
        affinity = scale((q @ self.topics.T).reshape(len(q), -1, 3).mean(-1))
        return {
            "route": routes,
            "concept": np.maximum(affinity, 0) @ self.tags.T,
            "narrow": np.maximum(affinity - 1, 0) @ self.tags.T,
            "shape": np.stack([b[:, :-11].max(axis=1) for b in blocks], axis=1),
            "facets": facets.mean(-1),
            "long": long.mean(-1),
            "peak": long.max(-1),
            "short": short.mean(-1),
            "focus": short.max(-1),
            "emotion": facets[:, :, 0],
            "decision": facets[:, :, 1],
            "event": facets[:, :, 2],
            "agency": facets[:, :, 3],
        }


class Library:
    def __init__(self, catalog, groups, compact=False, encoders=None):
        self.ids = [s["id"] for s in catalog]
        self.groups = {c["id"]: set(c["stages"]) for c in groups}
        if (
            len(set(self.ids)) != len(catalog)
            or len(self.groups) != len(groups)
            or any(len(c["examples"]) != 6 for c in groups)
            or set().union(*self.groups.values()) != set(self.ids)
        ):
            raise ValueError("Category membership does not match catalog")
        self.compact = compact
        if encoders is None:
            encoders = (Encoder("mini"), Encoder("bge"))
        self.mini, self.bge = [Index(encoder, groups, catalog, compact) for encoder in encoders]

    def encode(self, requests):
        texts = [r[0] for r in requests]
        return (
            self.mini.encoder.encode(texts),
            self.bge.encoder.encode(texts),
            self.bge.encoder.encode([PREFIX + text for text in texts]),
        )

    def prepare(self, requests, encoded=None):
        """Each request is (normalized disclosure, eligible indices, age distances)."""
        a, bge_raw, bge_search = self.encode(requests) if encoded is None else encoded
        mini, bge = self.mini.lanes(a), self.bge.lanes(bge_raw)
        prefixed = self.bge.lanes(bge_search)
        for i, (text, pool, distance) in enumerate(requests):
            if (
                not pool
                or len(set(pool)) != len(pool)
                or len(pool) != len(distance)
                or min(pool) < 0
                or max(pool) >= len(self.ids)
                or min(distance) < 0
            ):
                raise ValueError("Invalid eligibility data")

            def view(data, key, i=i, pool=pool):
                return scale(data[key][i, pool])

            def b(key):
                return 0.5 * (view(bge, key) + view(prefixed, key))

            def mix(key):
                return 0.25 * view(mini, key) + 0.75 * b(key)

            route = (
                0.25 * scale(mini["route"][i])
                + 0.375 * scale(bge["route"][i])
                + 0.375 * scale(prefixed["route"][i])
            )
            # Shared calibration across the full age pool keeps specialists comparable.
            if self.compact:
                scores = 1.15 * mix("shape") + 0.55 * mix("event")
                contrast = mix("event")
            else:
                # The second dense baseline's weighting was developed on the 101 positives.
                core = 0.75 * np.mean([mix(k) for k in SURFACES], axis=0) + 0.25 * view(
                    mini, "shape"
                )
                concept = mix("concept")
                interior = 0.5 * (b("emotion") + b("agency"))
                weight = min(1.0, len(text.split()) / 24)
                general = core + 0.7 * concept
                brief = 0.15 * core + 0.85 * interior + 1.3 * (concept + b("narrow")) / 2
                scores = weight * general + (1 - weight) * brief
                contrast = 0.5 * (mix("decision") + mix("event"))
            scores -= 0.95 * np.log1p(distance)
            if not all(np.isfinite(a).all() for a in (scores, contrast, route)):
                raise ValueError("Non-finite similarity")
            yield Query(
                dict(zip(self.groups, map(float, route), strict=True)),
                {
                    self.ids[j]: Evidence(float(scores[k]), float(contrast[k]))
                    for k, j in enumerate(pool)
                },
            )
