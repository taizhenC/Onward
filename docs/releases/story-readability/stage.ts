// An explicit, insert-only editorial command. No code path publishes a story.
import "../../../scripts/_smoke-bootstrap";
import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { mkdirSync, mkdtempSync, writeFileSync } from "node:fs";
import { resolve } from "node:path";
import { isDeepStrictEqual } from "node:util";
import { getSupabase } from "../../../lib/db";
import { inspectPublishedStorySpecRows } from "../../../lib/story-spec-repository";
import type { StorySpec } from "../../../lib/story-spec-types";
import { loadEnvLocal } from "../../../scripts/_load-env";
import { firstWaveIds, loadRevisions, planInserts } from "./revisions";

const columns = "story_spec_id,figure_key,stage_id,version,schema_version,status,spec" as const;
const project = "https://mbcqkljfekkxlgittzal.supabase.co";

function database() {
  loadEnvLocal();
  assert(process.env.NEXT_PUBLIC_SUPABASE_URL?.replace(/\/$/, "") === project &&
    process.env.SUPABASE_SERVICE_ROLE_KEY, "Supabase URL or service role binding unavailable for Onward");
  return getSupabase();
}

function snapshot(label: string, rows: unknown) {
  const directory = resolve("scripts/drafts");
  mkdirSync(directory, { recursive: true, mode: 0o700 });
  const path = resolve(mkdtempSync(resolve(directory, label + "-")), "snapshot.json");
  writeFileSync(path, JSON.stringify(rows, null, 2) + "\n", { flag: "wx", mode: 0o600 });
  return path;
}

async function published(ids: string[]) {
  const {data, error} = await database().from("story_specs").select(columns)
    .eq("status", "published").in("story_spec_id", ids);
  assert(!error && data, "Published stories could not be read");
  const inspection = inspectPublishedStorySpecRows(data);
  assert(inspection.quarantinedRowCount === 0 && inspection.catalog.size === ids.length,
    "Published source missing, superseded or invalid");
  const specs = new Map(Array.from(inspection.catalog.values(), spec => [spec.storySpecId, spec]));
  assert(ids.every(id => specs.has(id)), "Publication identity changed");
  return specs;
}

async function loadExisting(drafts: StorySpec[]) {
  // Check both the unique stage/version tuple and the primary key. A legacy
  // draft could occupy a version using a differently formatted ID.
  const occupied = await database().from("story_specs").select("story_spec_id,figure_key,stage_id,version")
    .in("figure_key", drafts.map(d => d.figureKey))
    .in("version", [...new Set(drafts.map(d => d.version))]);
  assert(!occupied.error && occupied.data, "Cannot inspect stage versions");
  for (const row of occupied.data) {
    const target = drafts.find(d => row.figure_key === d.figureKey &&
      row.stage_id === d.stageId && row.version === d.version);
    assert(!target || row.story_spec_id === target.storySpecId, "Draft version has a different identifier");
  }
  const {data, error} = await database().from("story_specs")
    .select("story_spec_id,figure_key,stage_id,version,schema_version,status,spec,created_at,published_at,retired_at")
    .in("story_spec_id", drafts.map(draft => draft.storySpecId));
  assert(!error && data, "Draft read failed. Check current rows before any retry.");
  return {existing: data, missing: planInserts(drafts, data)};
}

async function main() {
  const [mode, directory, ...extra] = process.argv.slice(2);
  assert(!extra.length);
  if (mode === "--export-nine") {
    assert(!directory);
    const live = await published(firstWaveIds());
    console.log({exported: live.size, path: snapshot("first-wave", Array.from(live.values()))});
    return;
  }
  assert(directory && ["--check", "--preflight", "--insert-drafts"].includes(mode),
    "Use --export-nine or [--check|--preflight|--insert-drafts] <packet directory>");
  const {pairs, edits} = loadRevisions(directory);
  // Run the existing publication simulation and actual playback checks in an
  // isolated process. The pinned draft objects above are the only write input.
  execFileSync(process.execPath, ["--import", "tsx", "scripts/check-story-batch.ts",
    resolve(directory, "candidates"), String(pairs.length), "--require-hashes", "--require-sentence-breaks"],
    {stdio: ["ignore", "ignore", "inherit"], env: {PATH: process.env.PATH, NODE_ENV: "test"}});
  console.log({validatedDrafts: pairs.length, edits});
  if (mode === "--check") return;

  const health = await database().rpc("story_spec_publication_schema_health_v1");
  assert(!health.error && Array.isArray(health.data) && health.data.length === 1 &&
    health.data[0]?.ok === true, "Publication schema check failed");
  const ids = pairs.map(p => p.source.storySpecId);
  const drafts = pairs.map(p => p.draft);
  const before = await published(ids);
  for (const {source} of pairs) {
    assert(isDeepStrictEqual({...before.get(source.storySpecId), status: "draft", review: {}}, source),
      source.storySpecId + " no longer matches the release copy");
  }
  const {existing, missing} = await loadExisting(drafts);
  if (mode === "--preflight") {
    console.log({present: existing.length, pending: missing.length, writes: 0});
    return;
  }
  if (missing.length) {
    const path = snapshot("before-insert", {sources: Array.from(before.values()), existing});
    console.log({backup: path});
    // A concurrent insert fails the statement instead of overwriting a draft.
    // A lost response may still mean success. Always read back before retrying.
    const result = await database().from("story_specs").insert(missing);
    if (result.error) console.warn("Insert response inconclusive. Verifying stored versions.");
  }
  const after = await loadExisting(drafts);
  assert.equal(after.missing.length, 0, "Incomplete draft batch. Recheck before retrying.");
  assert(isDeepStrictEqual(before, await published(ids)), "Source publication changed while staging");
  console.log({previouslyPresent: existing.length, verifiedDrafts: after.existing.length, publishedChanged: false});
}

main().catch(error => {
  console.error(error instanceof assert.AssertionError ? error.message : "Operation incomplete. Check preflight before retrying.");
  process.exitCode = 1;
});
