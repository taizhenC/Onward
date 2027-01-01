"""Offline tests using the compiled graph, local models and Onward's memory catalog."""

import json
import math
import unittest
from collections import Counter
from threading import Barrier
from unittest.mock import patch

from common import bridge, categories
from dense import Evidence, Library, Query, documents
from evaluate import cases
from extension import FOLDER, expand, identity, pool
from graph import EvidencePolicy, build, choose_routes
from stress import diagnostic

CHALLENGE_SHA256 = "6cfd247a7cad30768fc297779a982a43085d139953574fbce0c99b3dfbcbf2b8"


class GraphTest(unittest.TestCase):
    def test_close_call_uses_second_tool_only_when_needed(self):
        agent = build({"topic": {"a", "b"}})
        for score, actions, winner in (
            (10, ["search_stories"], "a"),
            (0, ["search_stories", "compare_events"], "b"),
        ):
            with self.subTest(actions=actions):
                q = Query({"topic": 1}, {"a": Evidence(score, -1), "b": Evidence(0, 1)})
                result = agent.invoke({"query": q})
                self.assertEqual(result["votes"][0]["actions"], actions)
                self.assertEqual(result["ids"][0], winner)

    def test_parallel_specialists_receive_only_eligible_members(self):
        groups = {"left": {"a", "both", "excluded"}, "right": {"b", "both"}, "empty": {"excluded"}}
        evidence = {"a": Evidence(4, 0), "both": Evidence(3, 0), "b": Evidence(2, 0)}
        q = Query({"left": 1, "right": 1, "empty": 20}, evidence)
        graph = build(groups)
        # Synchronize actual policy calls. A sequential implementation cannot
        # pass the barrier. No assumptions about thread speed or completion order.
        started = Barrier(2, timeout=10)
        generate = EvidencePolicy._generate

        def observe(policy, messages, *args, **kwargs):
            if len(messages) == 1:
                self.assertIn(messages[0].content, {"left", "right"})
                started.wait()
            return generate(policy, messages, *args, **kwargs)

        with patch.object(EvidencePolicy, "_generate", observe):
            result = graph.invoke({"query": q}, config={"max_concurrency": 2})
        self.assertCountEqual(result["routes"], ["left", "right"])
        self.assertCountEqual([v["group"] for v in result["votes"]], result["routes"])
        for vote in result["votes"]:
            self.assertEqual(
                {key for key, _ in vote["hits"]}, groups[vote["group"]] & evidence.keys()
            )
        # The twice-nominated entry must neither repeat nor beat the stronger hit.
        self.assertEqual(result["ids"], ["a", "both", "b"])

    def test_stable_ties_after_fan_in_and_top_six_cut(self):
        groups = {"one": set("abefg"), "two": set("bcdefh")}
        for keys in ("abcdefgh", "hgfedcba"):
            q = Query(dict.fromkeys(groups, 0), dict.fromkeys(keys, Evidence(1, 0)))
            self.assertEqual(build(groups).invoke({"query": q})["ids"], list("abcdef"))
            groups = dict(reversed(groups.items()))

    def test_rescue_adds_strong_out_of_route_candidate(self):
        groups = {"primary": set("abcdef"), "secondary": {"z"}}
        evidence = dict.fromkeys("abcdef", Evidence(1, 0))
        q = Query({"primary": 10, "secondary": 0}, {**evidence, "z": Evidence(8, 0)})
        self.assertEqual(choose_routes(q, groups, rescue=False), ["primary"])
        result = build(groups).invoke({"query": q})
        self.assertIn("secondary", result["routes"])
        self.assertEqual(result["ids"][0], "z")
        self.assertEqual(len(set(result["ids"])), 6)

    def test_sparse_groups_expand_even_without_rescue(self):
        groups = {"one": {"a"}, "two": {"a", "b"}, "three": {"c"}}
        q = Query({"one": 10, "two": 0, "three": -10}, dict.fromkeys("abc", Evidence(1, 0)))
        result = build(groups, rescue=False).invoke({"query": q})
        self.assertEqual(result["ids"], list("abc"))
        with self.assertRaises(ValueError):
            choose_routes(Query(q.routes, {}), groups)


class CatalogTest(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.original = bridge("catalog")
        cls.people, cls.groups = expand(cls.original)
        cls.library = Library(cls.original, categories())

    def test_age_gate_parity_and_fallback(self):
        for row in cases("base")["rows"]:
            self.assertEqual(
                pool(self.original, row["input"]["age"]), (row["eligible"], row["distance"])
            )
        # Ten years is inclusive. When no window qualifies, preserve distances.
        people = [{"ageMin": 20, "ageMax": 25}, {"ageMin": 46, "ageMax": 48}]
        self.assertEqual(pool(people, 35), ([0], [10]))
        self.assertEqual(pool(people, 36), ([1], [10]))
        self.assertEqual(pool(people, 80), ([0, 1], [55, 32]))

    def test_single_eligible_stage_and_private_graph_state(self):
        text = "I need a new job after my roadside store closed."
        indices, distance = pool(self.original, 75)
        self.assertEqual(len(indices), 1)
        (q,) = self.library.prepare([(text, indices, distance)])
        self.assertEqual(set(q.evidence), {self.original[indices[0]]["id"]})
        result = build(self.library.groups).invoke({"query": q})
        self.assertEqual(result["ids"], list(q.evidence))
        self.assertEqual(result["votes"][0]["actions"], ["search_stories"])
        self.assertNotIn(text, repr(result))

    def test_invalid_memberships_profiles_and_age_vectors(self):
        with self.assertRaises(ValueError):
            Library(self.original, categories()[:-1])
        with self.assertRaises(ValueError):
            list(documents(self.original[:-1]))
        for indices, distances in (
            ([], []),
            ([0, 0], [0, 0]),
            ([1], []),
            ([-1], [0]),
            ([len(self.original)], [0]),
            ([0], [-1]),
        ):
            with self.subTest(indices=indices, distances=distances), self.assertRaises(ValueError):
                list(self.library.prepare([("I need a change.", indices, distances)]))

    def test_expanded_catalog_preserves_original_and_partitions_drafts(self):
        self.assertEqual(self.people[:63], self.original)
        self.assertEqual(len(self.people), 300)
        self.assertEqual(len({identity(p["name"]) for p in self.people}), 300)
        self.assertEqual(len({p["id"] for p in self.people}), 300)
        draft = self.people[63:]
        self.assertEqual(
            Counter(p["batch"] for p in draft), {"arts": 79, "science": 79, "society": 79}
        )
        stages = Counter(s for c in self.groups for s in c["stages"])
        self.assertEqual(set(stages), {p["id"] for p in self.people})
        for p in draft:
            self.assertEqual(stages[p["id"]], 1)
            self.assertTrue(p["id"].startswith("draft-"))
            self.assertTrue(p["source_lead"].strip())
            self.assertTrue(100 <= len(p["episode"]) <= 300)
            self.assertEqual(p["facets"][2], p["episode"])
            self.assertEqual(len(p["shape"]), 1)
            self.assertTrue(10 <= len(p["shape"][0].split()) <= 22)
            self.assertTrue(0 <= p["ageMin"] <= p["ageMax"] <= 110)
            self.assertNotIn("beats", p)

    def test_frozen_challenge_is_balanced_and_age_eligible(self):
        rows, digest = diagnostic(self.people)
        self.assertEqual(digest, CHALLENGE_SHA256)
        raw = json.loads((FOLDER / "challenge.json").read_text())
        self.assertEqual(len({r["feeling"] for r in raw}), 24)
        targets = [r["gold"][0] for r in rows]
        self.assertEqual(len(set(targets)), 24)
        drafts = {p["id"]: p for p in self.people[63:]}
        self.assertEqual(
            Counter(drafts[t]["batch"] for t in targets), {"arts": 8, "science": 8, "society": 8}
        )
        for group in self.groups:
            self.assertEqual(len(set(targets).intersection(group["stages"])), 3)
        for original, row, target in zip(raw, rows, targets, strict=True):
            self.assertEqual(set(original), {"age", "feeling", "expect"})
            self.assertEqual(original["expect"], drafts[target]["name"])
            self.assertEqual(row["input"], {"age": original["age"], "feeling": original["feeling"]})
            eligible, distances = pool(self.people, original["age"])
            self.assertIn(
                target, {self.people[i]["id"] for i, d in zip(eligible, distances) if d == 0}
            )

    def test_local_encoders_and_graph_obey_expanded_pool(self):
        library = Library(self.people, self.groups, compact=True)
        rows, _ = diagnostic(self.people)
        requests = [
            (r["input"]["feeling"], *pool(self.people, r["input"]["age"]))
            for r in (rows[0], rows[-1])
        ]
        graph = build(library.groups)
        for (text, eligible, _), q in zip(requests, library.prepare(requests), strict=True):
            self.assertEqual(set(q.evidence), {self.people[i]["id"] for i in eligible})
            self.assertTrue(
                all(
                    math.isfinite(v.score) and math.isfinite(v.contrast)
                    for v in q.evidence.values()
                )
            )
            result = graph.invoke({"query": q})
            self.assertEqual(len(result["ids"]), min(6, len(eligible)))
            self.assertEqual(len(set(result["ids"])), len(result["ids"]))
            self.assertTrue(set(result["ids"]) <= q.evidence.keys())
            self.assertNotIn(text, repr(result))

    def test_crisis_precedes_invalid_age_and_extra_fields(self):
        response = bridge("intake", {"age": 13, "feeling": "I want to die", "extra": True})
        self.assertEqual(set(response), {"crisis", "resources"})
        self.assertTrue(response["crisis"])
        self.assertTrue(response["resources"])


if __name__ == "__main__":
    unittest.main()
