"""Local entry point, privacy boundaries and live-mode separation."""

import json
import os
import unittest
from unittest.mock import patch

from common import bridge
from match import Matcher, respond

SAMPLE = {"age": 21, "feeling": "I escaped and do not know who I am"}


class MatcherTest(unittest.TestCase):
    def test_crisis_bypasses_model_and_disabled_runtime(self):
        matcher = Matcher(live=True)
        with patch.dict(os.environ, {"NODE_ENV": "production", "STORY_CREATION_ENABLED": "false"}):
            result = matcher.match({"age": 15, "feeling": "I want to die"})
        self.assertTrue(result["crisis"])
        self.assertTrue(result["resources"])
        self.assertIsNone(matcher.library)
        with patch.dict(os.environ, {"NODE_ENV": "production"}):
            self.assertIn("error", matcher.match(SAMPLE))
        self.assertIsNone(matcher.library)

    def test_expanded_collection_never_authorizes_live_selection(self):
        with self.assertRaises(ValueError):
            Matcher(live=True, expanded=True)

    def test_local_shortlist_is_reproducible_and_uses_no_provider(self):
        matcher = Matcher()
        first = matcher.match(SAMPLE)
        self.assertEqual(first["mode"], "offline-retrieval")
        self.assertIsNone(first["real_cerebras"])
        self.assertEqual(first["people"], 63)
        self.assertEqual(len(first["shortlist"]), 6)
        self.assertEqual(first["shortlist"][0]["id"], "douglass")
        self.assertNotIn(SAMPLE["feeling"], json.dumps(first))
        # No history from a previous call can enter this selection.
        matcher.match({"age": 45, "feeling": "My savings have run out and I need to move again."})
        self.assertEqual(first, matcher.match(SAMPLE))

    def test_invalid_inputs_never_return_raw_exceptions(self):
        self.assertEqual(respond(Matcher(), b"not-json"), {"error": "Invalid JSON"})
        with patch("match.bridge", side_effect=RuntimeError(SAMPLE["feeling"])):
            result = respond(Matcher(), json.dumps(SAMPLE).encode())
        self.assertEqual(set(result), {"error"})
        self.assertNotIn(SAMPLE["feeling"], result["error"])

    def test_draft_never_appears_in_onward_catalog(self):
        self.assertFalse(any(p["id"].startswith("draft-") for p in bridge("catalog")))
