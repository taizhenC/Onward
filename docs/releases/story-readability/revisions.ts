// The revision packet stays in the private editorial workspace. Only the
// release receipt and the digest of the exact change list are public.
import "../../../scripts/_smoke-bootstrap";
import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { isDeepStrictEqual } from "node:util";
import { parseStorySpecDocument, validateStorySpec } from "../../../lib/story-spec";
import { extractDirectQuotes, splitCanonicalSentences } from "../../../lib/story-sentences";
import type { StorySpec } from "../../../lib/story-spec-types";

const reviewDigest = "6f872e960c8146616dc1c76019cbcf307f3e64982b09cd94cd9e253a91d04ff7";
const receiptDigest = "333347f43196d3cf4cca9a74bb8d9716ae430a584d3d65f15bd84c0e20545e4c";

function checked(path: string, digest: string) {
  const bytes = readFileSync(path);
  assert.equal(createHash("sha256").update(bytes).digest("hex"), digest, "Editorial input changed");
  return bytes.toString("utf8");
}

export function firstWaveIds() {
  const receipt = checked("docs/releases/2026-09-05-story-first-publication.md", receiptDigest);
  const ids = Array.from(receipt.matchAll(/^\| `([\w-]+:[\w-]+:v\d+)` \| `[a-f0-9]{64}` \|$/gm), match => match[1]);
  assert.equal(new Set(ids).size, 9);
  return ids;
}

type Edit = { beat: number; before: string; after: string };
type Revision = {
  candidatePath: string; sha256: string; storySpecId: string;
  file: string; draftSha256: string; edits: Edit[];
};

export function verifyChanges(source: StorySpec, draft: StorySpec, edits: Edit[]) {
  const id = source.storySpecId;
  assert.equal(draft.status, "draft");
  assert.deepEqual(draft.review, {});
  assert(edits.length && edits.every(e => Number.isInteger(e.beat) && e.beat >= 1 && e.beat <= 7));
  const expected = structuredClone(source);
  expected.version++;
  expected.storySpecId = source.figureKey + ":" + source.stageId + ":v" + expected.version;
  for (const [i, beat] of expected.arc.entries()) {
    const proposed = draft.arc[i].canonicalText;
    const original = splitCanonicalSentences(beat.canonicalText);
    const cuts = new Set<number>();
    let text = beat.canonicalText;
    for (const { before, after } of edits.filter(e => e.beat === i + 1)) {
      assert(before && text.split(before).length === 2, id + " requires a unique original passage");
      if (!after) {
        const position = original.indexOf(before);
        assert(position >= 0 && splitCanonicalSentences(text).includes(before), "Only whole sentences may be cut");
        cuts.add(position);
      } else {
        assert.equal(splitCanonicalSentences(before).length, splitCanonicalSentences(after).length);
      }
      text = text.replace(before, () => after);
    }
    // Paragraphs may be repaced. Every other difference must be explained by
    // the edits, including exactly which original sentence links were removed.
    const sentences = splitCanonicalSentences(proposed);
    assert.equal(sentences.length, original.length - cuts.size);
    assert(isDeepStrictEqual(sentences, splitCanonicalSentences(text)), id + " contains unlisted prose");
    assert.deepEqual(extractDirectQuotes(proposed), extractDirectQuotes(beat.canonicalText));
    beat.canonicalText = proposed;
    beat.sentenceEvidence = beat.sentenceEvidence
      .filter(item => !cuts.has(item.sentenceIndex))
      .sort((a, b) => a.sentenceIndex - b.sentenceIndex)
      .map((item, sentenceIndex) => ({ ...item, sentenceIndex }));
    for (const field of ["factIds", "interpretationIds", "quoteIds"] as const) {
      assert.deepEqual(new Set(beat.sentenceEvidence.flatMap(e => e[field])),
        new Set(source.arc[i].sentenceEvidence.flatMap(e => e[field])), id + " lost an evidence link");
    }
  }
  assert(isDeepStrictEqual(expected, draft), id + " changed outside the editorial scope");
  const result = validateStorySpec(draft, { forPublish: false });
  assert(result.valid && !result.warnings.length, id + " failed draft validation");
}

export function loadRevisions(directory: string) {
  const entries: Revision[] = JSON.parse(checked(resolve(directory, "review.json"), reviewDigest));
  assert.equal(entries.length, 38);
  assert.equal(new Set(entries.map(e => e.storySpecId)).size, entries.length);
  const pairs = entries.map(entry => {
    const source = parseStorySpecDocument(JSON.parse(checked(entry.candidatePath, entry.sha256)));
    const path = resolve(directory, "candidates", entry.file);
    const draft = parseStorySpecDocument(JSON.parse(checked(path, entry.draftSha256)));
    assert(source && draft && source.storySpecId === entry.storySpecId);
    verifyChanges(source, draft, entry.edits);
    return {source, draft};
  });
  const ids = new Set(pairs.map(p => p.source.storySpecId));
  assert(firstWaveIds().every(id => !ids.has(id)), "Offline copies cannot replace published sources");
  return {pairs, edits: entries.reduce((count, entry) => count + entry.edits.length, 0)};
}

type StoredRow = {
  created_at: unknown; published_at: unknown; retired_at: unknown; story_spec_id: string;
};

// A previous successful insert is idempotent only when every column agrees.
export function planInserts(drafts: StorySpec[], data: StoredRow[]) {
  assert(drafts.every(s => s.status === "draft" && isDeepStrictEqual(s.review, {})));
  assert.equal(new Set(drafts.map(s => s.storySpecId)).size, drafts.length);
  const missing = new Map(drafts.map(spec => [spec.storySpecId, {
    story_spec_id: spec.storySpecId, figure_key: spec.figureKey, stage_id: spec.stageId,
    version: spec.version, schema_version: spec.schemaVersion, status: spec.status, spec,
  }]));
  for (const {created_at, published_at, retired_at, ...row} of data) {
    assert(typeof created_at === "string" && Number.isFinite(Date.parse(created_at))
      && published_at === null && retired_at === null
      && isDeepStrictEqual(row, missing.get(row.story_spec_id)), "Occupied version differs from the draft");
    missing.delete(row.story_spec_id);
  }
  return Array.from(missing.values());
}
