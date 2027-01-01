"""Offline gate tests. No provider results, network access or evidence files."""

import hashlib
import json
import os
import subprocess
import unittest
from copy import deepcopy

from common import ROOT, SCRIPTS, node
from verdict import (
    ARM_NAMES,
    decision,
    provider_versions,
    summarize,
    validate_live,
    verdict,
)

KEYWORD_ORDER = "c56a245e2f8559c0defc0d7e4cecbea872975a5b51d709981af80a2df33fb792"


def digest(lists):
    return hashlib.sha256(json.dumps(lists, separators=(",", ":")).encode()).hexdigest()


class DecisionTest(unittest.TestCase):
    def test_98_percent_and_strict_win_are_both_required(self):
        self.assertEqual(decision(0, 0, 101)["minimum_correct"], 99)
        for correct, control, expected in (
            (98, 97, False),
            (99, 98, True),
            (99, 99, False),
            (99, 100, False),
            (100, 99, True),
            (101, 101, False),
        ):
            with self.subTest(correct=correct, control=control):
                self.assertIs(decision(correct, control, 101)["target_met"], expected)
        for counts in ((0, 0, 0), (-1, 0, 101), (100, 102, 101)):
            with self.assertRaises(ValueError):
                decision(*counts)

    def test_both_blocks_must_win(self):
        win = {"threshold": decision(99, 98, 101)}
        tie = {"threshold": decision(99, 99, 101)}
        self.assertIsNone(verdict([], 2))
        self.assertIsNone(verdict([win], 1))
        self.assertIsNone(verdict([win], 2))
        self.assertIs(verdict([win, tie], 2), False)
        self.assertIs(verdict([tie, win], 2), False)
        self.assertIs(verdict([win, win], 2), True)
        with self.assertRaises(ValueError):
            verdict([win, win, win], 2)
        with self.assertRaises(ValueError):
            summarize([], [])

    def test_conflicting_versions_in_either_arm_or_block_withhold_verdict(self):
        wins = [{"threshold": decision(100, 99, 101)}] * 2
        metadata = [{arm: {"modelVersions": ["a"]} for arm in ARM_NAMES} for _ in range(2)]
        self.assertEqual(provider_versions(metadata), ["a"])
        self.assertIs(verdict(wins, 2, versions=provider_versions(metadata)), True)
        for arm in ARM_NAMES:
            with self.subTest(arm=arm):
                changed = deepcopy(metadata)
                changed[1][arm]["modelVersions"] = ["b"]
                versions = provider_versions(changed)
                self.assertEqual(versions, ["a", "b"])
                self.assertIsNone(verdict(wins, 2, versions=versions))


class PairedRunnerTest(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        data = node("fixtures.cjs", ["base"])
        cls.rows = data["rows"]
        cls.ids = [stage["id"] for stage in data["catalog"]]
        keyword = [r["shortlist"] for r in cls.rows]
        # A different order of eligible IDs exercises both hash checks without
        # claiming these lists came from a semantic run or calling a provider.
        cls.plan = {"split": "base", "semantic": [ids[::-1] for ids in keyword]}
        cls.entries = [
            (r, {"keyword": r["shortlist"], "semantic": ids})
            for r, ids in zip(cls.rows, cls.plan["semantic"], strict=True)
        ]
        cls.dry = node("paired.cjs", payload=cls.plan)

    def invoke(self, plan, *args, **options):
        # Deliberately inherit no API bindings. Disable Node's HTTP fetch even
        # when testing the real runner's missing-credential branch.
        env = {"PATH": os.environ["PATH"], "TSX_DISABLE_CACHE": "1", **options}
        return subprocess.run(
            [
                "node",
                "--no-experimental-fetch",
                "--conditions=react-server",
                "--import",
                "tsx",
                str(SCRIPTS / "paired.cjs"),
                *args,
            ],
            input=json.dumps(plan),
            text=True,
            capture_output=True,
            check=False,
            cwd=ROOT.parent,
            env=env,
            timeout=60,
        )

    def test_control_is_original_prompt_order_including_the_small_pool(self):
        self.assertEqual(digest([r["shortlist"] for r in self.rows]), KEYWORD_ORDER)
        self.assertEqual([i for i, r in enumerate(self.rows) if len(r["eligible"]) <= 6], [30])
        row = self.rows[30]
        self.assertEqual(row["shortlist"], [self.ids[i] for i in row["eligible"]])
        self.assertNotEqual(row["kw"], row["shortlist"])

    def test_dry_run_never_counts_as_a_completed_block(self):
        self.assertEqual(self.dry["mode"], "dry-run")
        self.assertEqual(self.dry["calls"], 0)
        self.assertEqual(self.dry["plannedCalls"], 208)
        self.assertEqual(
            (self.dry["cases"], self.dry["positives"], self.dry["misses"], self.dry["hard"]),
            (104, 101, 3, 44),
        )
        with self.assertRaises(ValueError):
            validate_live(self.dry, self.entries, False)

    def test_duplicate_and_age_ineligible_ids_are_rejected_before_inference(self):
        row = self.rows[0]
        excluded = next(key for i, key in enumerate(self.ids) if i not in row["eligible"])
        for replacement in (self.plan["semantic"][0][1], excluded):
            with self.subTest(replacement=replacement):
                invalid = deepcopy(self.plan)
                invalid["semantic"][0][0] = replacement
                result = self.invoke(invalid)
                self.assertEqual(result.returncode, 1)
                self.assertFalse(result.stdout)
                progress = json.loads(result.stderr)
                self.assertEqual(progress["phase"], "fixtures and candidate lists")
                self.assertEqual(progress["calls"], 0)
                self.assertEqual(progress["acceptedReranks"], 0)

    def test_missing_blank_or_wrong_provider_binding_cannot_authorize_live_mode(self):
        for binding in ({}, {"CEREBRAS_API_KEY": "  "}, {"LLM_API_KEY": "unused"}):
            with self.subTest(names=list(binding)):
                result = self.invoke(self.plan, "--live", **binding)
                self.assertEqual(result.returncode, 2)
                blocked = json.loads(result.stdout)
                self.assertIn("CEREBRAS_API_KEY", blocked["blocked"])
                self.assertEqual(blocked["calls"], 0)
                with self.assertRaises(ValueError):
                    validate_live(blocked, self.entries, False)

    def invalid_header(self):
        # Negative tests only. None makes it impossible to mistake this header
        # for provider output. Validation must fail before reading an outcome.
        return {
            **self.dry,
            "mode": "live",
            "model": "gpt-oss-120b",
            "prompt": "rerank-prompt-v1-2026-07",
            "reverse": False,
            "orderedLists": {"keyword": KEYWORD_ORDER, "semantic": digest(self.plan["semantic"])},
            "outcomes": [None] * 104,
            "calls": 208,
            "acceptedReranks": 208,
            "attempts": 208,
            "retries": 0,
            **{arm: {"attempts": 104, "acceptedReranks": 104, "retries": 0} for arm in ARM_NAMES},
        }

    def test_incomplete_wrong_model_or_wrong_direction_rejected_before_scoring(self):
        for key, value in (
            ("model", "stub"),
            ("prompt", "other"),
            ("cases", 103),
            ("plannedCalls", 207),
            ("acceptedReranks", 207),
            ("calls", 207),
            ("reverse", True),
            ("outcomes", [None] * 103),
        ):
            with self.subTest(field=key), self.assertRaises(ValueError):
                validate_live({**self.invalid_header(), key: value}, self.entries, False)
        with self.assertRaises(ValueError):
            validate_live(self.invalid_header(), self.entries, True)
        for arm in ARM_NAMES:
            for key in ("attempts", "acceptedReranks"):
                with self.subTest(arm=arm, field=key), self.assertRaises(ValueError):
                    header = self.invalid_header()
                    header[arm][key] = 103
                    validate_live(header, self.entries, False)

    def test_both_shortlist_hashes_depend_on_candidate_order(self):
        for arm in ARM_NAMES:
            with self.subTest(arm=arm):
                entries = deepcopy(self.entries)
                entries[0][1][arm].reverse()
                with self.assertRaisesRegex(ValueError, f"Reranked {arm} lists"):
                    validate_live(self.invalid_header(), entries, False)


if __name__ == "__main__":
    unittest.main()
