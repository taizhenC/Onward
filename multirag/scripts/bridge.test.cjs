"use strict";

// node --conditions=react-server --import tsx --test multirag/scripts/bridge.test.cjs
const load = process.getBuiltinModule("node:module").createRequire(__filename);
const { test } = load("node:test");
const assert = load("node:assert/strict");
const { spawnSync } = load("node:child_process");
const { resolve } = load("node:path");
const { storyFor, checkEnvelope } = load("./bridge.cjs");
const { FIGURE_STAGES } = load("../../lib/figures-data.ts");
const { ageDistance } = load("../../lib/figures.ts");
const { AGE_TOLERANCE_YEARS } = load("../../lib/match-config.ts");
const { CRISIS_RESOURCES } = load("../../lib/safety.ts");

const sample = { age: 21, feeling: "I am trying to find a place in a new city." };
const stages = FIGURE_STAGES.filter(s => ageDistance(s, sample.age) <= AGE_TOLERANCE_YEARS);
const ids = stages.slice(0, 6).map(s => s.figureKey);

function run(operation, request = {}, options = {}) {
  const result = spawnSync(process.execPath, [
    "--conditions=react-server", "--import", "tsx", "multirag/scripts/bridge.cjs", operation,
  ], {
    cwd: resolve(__dirname, "../.."),
    // Keep credentials out of all child processes, including valid pick requests.
    env: { PATH: process.env.PATH, NODE_ENV: "test", ...options },
    input: JSON.stringify(request), encoding: "utf8", timeout: 20000,
  });
  assert.equal(result.status, 0);
  assert.equal(result.stderr, "");
  return JSON.parse(result.stdout);
}

test("catalog and intake agree on row order, age eligibility and distances", () => {
  const catalog = run("catalog");
  assert.equal(catalog.length, 63);
  for (const [i, row] of catalog.entries()) {
    const stage = FIGURE_STAGES[i];
    assert.equal(row.id, stage.figureKey);
    assert.equal(row.name, stage.displayName);
    assert.equal(row.ageMin, stage.ageMin);
    assert.equal(row.ageMax, stage.ageMax);
    assert.equal(row.facets.length, 4);
    assert.deepEqual(row.shape, stage.shapeSentences);
    assert.ok(!("biographicalFacts" in row) && !("beats" in row));
  }
  const intake = run("intake", sample);
  assert.deepEqual(intake.input, sample);
  assert.deepEqual(intake.eligible, stages.map(s => FIGURE_STAGES.indexOf(s)));
  assert.deepEqual(intake.distance, stages.map(s => ageDistance(s, sample.age)));
});

test("crisis resources precede age, kill switch, shortlist and credential checks", () => {
  for (const operation of ["intake", "pick"]) {
    const result = run(operation, { age: 15, feeling: "I want to die" }, { STORY_CREATION_ENABLED: "false" });
    assert.deepEqual(result, { crisis: true, resources: CRISIS_RESOURCES });
  }
});

test("invalid or paused requests do not expose disclosure or story data", () => {
  for (const request of [{ ...sample, age: 17 }, { ...sample, feeling: "short" }, { ...sample, extra: true }]) {
    assert.deepEqual(Object.keys(run("intake", request)), ["error"]);
  }
  assert.deepEqual(Object.keys(run("pick", { ...sample, ids }, { STORY_CREATION_ENABLED: "false" })), ["error"]);
});

test("pick verifies the supplied shortlist and cannot silently use a stub", () => {
  const excluded = FIGURE_STAGES.find(s => !stages.includes(s)).figureKey;
  for (const candidates of [ids.slice(1), [...ids.slice(1), ids[1]], [...ids.slice(1), excluded]]) {
    assert.match(run("pick", { ...sample, ids: candidates }).error, /ineligible/);
  }
  assert.match(run("pick", { ...sample, ids }).error, /CEREBRAS_API_KEY/);
  assert.throws(() => checkEnvelope({ model: "wrong" }));
  assert.throws(() => checkEnvelope({ model: "gpt-oss-120b", choices: [] }));
});

test("draft story material is entirely authored and cites the selected stage", async () => {
  for (const stage of FIGURE_STAGES) {
    assert.deepEqual(await storyFor(stage, sample.feeling), {
      name: stage.displayName, draft: true, sources: stage.sources,
      passages: stage.beats.map(beat => beat.text),
    });
  }
  await assert.rejects(storyFor(stages[0], stages[0].beats[0].text));
});
