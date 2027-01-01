// No credentials, remote calls or unpublished inputs needed.
import "../../../scripts/_smoke-bootstrap";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { parseStorySpecDocument } from "../../../lib/story-spec";
import { firstWaveIds, planInserts, verifyChanges } from "./revisions";

const ids = firstWaveIds();
assert(ids.includes("douglass:1838-1841-nyc-to-nantucket:v2"));
assert.equal(ids.filter(id => id.endsWith(":v1")).length, 8);

const source = parseStorySpecDocument(JSON.parse(readFileSync(
  "docs/releases/new-stories-production-2026-10-02/candidates/addams-1888-1889-telling-the-plan-v1.candidate.json", "utf8")));
assert(source);
const draft = structuredClone(source);
draft.version++;
draft.storySpecId = draft.storySpecId.replace(/:v1$/, ":v2");
const edit = {beat: 1, before: "a public spectacle", after: "a bullfight"};
draft.arc[0].canonicalText = draft.arc[0].canonicalText.replace(edit.before, edit.after);
verifyChanges(source, draft, [edit]);
assert.throws(() => verifyChanges(source, draft, [edit, edit]));

for (const change of [
  (s: typeof draft) => { s.arc[0].canonicalText += " Another event."; },
  (s: typeof draft) => { s.arc[1].sentenceEvidence.reverse(); },
  (s: typeof draft) => { s.sources.pop(); },
  (s: typeof draft) => { s.review.contentProfileReviewed = true; },
]) {
  const altered = structuredClone(draft);
  change(altered);
  assert.throws(() => verifyChanges(source, altered, [edit]));
}

const [row] = planInserts([draft], []);
const stored = {...row, created_at: "2026-10-03T01:00:00Z", published_at: null, retired_at: null};
assert.equal(planInserts([draft], [stored]).length, 0);
assert.deepEqual(planInserts([draft, source], [stored]), planInserts([source], []));
assert.throws(() => planInserts([draft], [stored, stored]));
assert.throws(() => planInserts([draft, draft], []));
for (const conflict of [
  {spec: source}, {version: 3}, {status: "review"}, {created_at: null},
  {published_at: stored.created_at}, {retired_at: stored.created_at},
]) {
  assert.throws(() => planInserts([draft], [{...stored, ...conflict}]));
}
console.log("PASS receipt IDs, exact edits, evidence, review state, retries and occupied versions");
