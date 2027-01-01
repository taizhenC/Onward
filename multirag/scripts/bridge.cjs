"use strict";

// One process per local request. Only the explicit pick operation can make a
// provider request. No sessions, persistence, eval fixtures or generated prose.
const BASE = "https://api.cerebras.ai/v1";
const MODEL = "gpt-oss-120b";
const TIMEOUT = 15000;
const SNAPSHOT = "1a33b7b45b48bc054f0eb0d1504bfd7ac312a07f41f678ff032acfa9e97eaa90";

async function readRequest() {
  const parts = [];
  let bytes = 0;
  for await (const part of process.stdin) {
    bytes += part.length;
    if (bytes > 65536) throw new Error();
    parts.push(part);
  }
  return JSON.parse(Buffer.concat(parts).toString("utf8"));
}

async function library() {
  const { createHash } = await import("node:crypto");
  const { readFileSync } = await import("node:fs");
  const source = readFileSync(require.resolve("../../lib/figures-data.ts"));
  if (createHash("sha256").update(source).digest("hex") !== SNAPSHOT) throw new Error();
  const { listAll } = await import("../../lib/figures.ts");
  const all = await listAll();
  if (all.length !== 63 || new Set(all.map(s => s.figureKey)).size !== all.length) throw new Error();
  return all;
}

async function catalog() {
  const { FACET_TYPES, facetText } = await import("../../lib/types.ts");
  return (await library()).map(s => ({
    id: s.figureKey, name: s.displayName, ageMin: s.ageMin, ageMax: s.ageMax,
    themes: s.themes, anti: s.antiThemes, shape: s.shapeSentences,
    facets: FACET_TYPES.map(key => facetText(s.facets, key)),
  }));
}

async function storyFor(stage, feeling) {
  const { buildDraftStorySpec, validateStorySpec, storySpecContainsDisclosure } =
    await import("../../lib/story-spec.ts");
  const spec = buildDraftStorySpec(stage);
  if (spec.status !== "draft" || !validateStorySpec(spec, { forPublish: false }).valid ||
      storySpecContainsDisclosure(spec, feeling)) throw new Error();
  return {
    name: stage.displayName, draft: true,
    passages: spec.arc.map(beat => beat.canonicalText),
    sources: spec.sources.map(source => source.citation),
  };
}

// The standard adapter turns an unknown confidence into low. Require the
// specified model and a well-formed response before it normalizes anything.
function checkEnvelope(envelope) {
  if (envelope?.model !== MODEL || !Array.isArray(envelope.choices) ||
      envelope.choices.length !== 1) throw new Error();
  const content = envelope.choices[0]?.message?.content;
  if (typeof content !== "string") throw new Error();
  const answer = JSON.parse(content);
  if (!["low", "medium", "high"].includes(answer?.confidence) ||
      !["figure_key", "stage_id", "gap", "resonance"].every(k => typeof answer[k] === "string")) {
    throw new Error();
  }
}

async function pick(input, candidates, ageFallback, transport) {
  if (!process.env.CEREBRAS_API_KEY?.trim()) {
    return { error: "CEREBRAS_API_KEY is required for live selection." };
  }
  delete process.env.LLM_API_KEY;
  delete process.env.GROQ_API_KEY;
  Object.assign(process.env, {
    LLM_PROVIDER: "real", LLM_BASE_URL: BASE, CEREBRAS_BASE_URL: BASE,
    LLM_MODEL_RERANK: MODEL, LLM_RERANK_TEMPERATURE: "0",
    LLM_RERANK_REASONING_EFFORT: "low", LLM_RERANK_TIMEOUT_MS: String(TIMEOUT),
    LLM_MODEL_PROSE: MODEL, LLM_PROSE_TEMPERATURE: "0.3", LLM_PROSE_TIMEOUT_MS: "8000",
    RETRIEVAL_MODE: "keyword", HYBRID_STORY_COMPOSER_ENABLED: "false",
  });
  const { APPROVED_PRODUCTION_RECIPE, framingFromConfidence } = await import("../../lib/match-config.ts");
  const { assertStoryRecipeExecutionRuntime } = await import("../../lib/story-recipe.ts");
  const { activeRecipe, pickFigure } = await import("../../lib/llm.ts");
  const { consumeDerivedOutput } = await import("../../lib/derived-output-retention.ts");
  // Validate the shared judge's configuration only. The semantic shortlist
  // has no production recipe identity and never enters an Onward session.
  assertStoryRecipeExecutionRuntime(APPROVED_PRODUCTION_RECIPE);
  const recipe = activeRecipe();
  if (recipe.llmProvider !== "real" || recipe.rerankModelId !== MODEL ||
      recipe.rerankPromptVersion !== "rerank-prompt-v1-2026-07") throw new Error();

  let sent = false;
  let verified = false;
  const blocked = globalThis.fetch;
  globalThis.fetch = async (url, init) => {
    if (sent || url !== BASE + "/chat/completions" || init.method !== "POST" ||
        init.redirect !== "error") throw new Error();
    sent = true;
    const signal = AbortSignal.any([init.signal, AbortSignal.timeout(TIMEOUT)]);
    const response = await transport(url, { ...init, signal });
    if (!response.ok) {
      void response.body?.cancel().catch(() => {});
      return response;
    }
    const read = response.json.bind(response);
    response.json = async () => {
      const envelope = await read();
      checkEnvelope(envelope);
      verified = true;
      return envelope;
    };
    return response;
  };
  try {
    const result = consumeDerivedOutput(await pickFigure({ ...input, candidates }), "match_reducer");
    const stage = candidates.find(s => s.figureKey === result.figureKey && s.stageId === result.stageId);
    if (!verified || !stage) throw new Error();
    const tentative = ageFallback || framingFromConfidence(result.confidence) === "partial";
    if (tentative) return { tentative, model: MODEL, needsClarification: true };
    return { id: stage.figureKey, tentative, model: MODEL, story: await storyFor(stage, input.feeling) };
  } finally {
    globalThis.fetch = blocked;
  }
}

async function main() {
  const transport = globalThis.fetch;
  globalThis.fetch = async () => { throw new Error(); };
  process.env.PERSISTENCE = "memory";
  const op = process.argv[2];
  if (op === "catalog") return catalog();
  if (!["intake", "pick"].includes(op)) return { error: "Unknown operation." };
  const raw = await readRequest();
  const { classifyCrisis, CRISIS_RESOURCES } = await import("../../lib/safety.ts");
  // This must precede age, field, configuration, index and credential checks.
  if (typeof raw?.feeling === "string" && classifyCrisis(raw.feeling).crisisDetected) {
    return { crisis: true, resources: CRISIS_RESOURCES };
  }
  if (process.env.NODE_ENV === "production" ||
      process.env.STORY_CREATION_ENABLED?.trim().toLowerCase() === "false") {
    return { error: "Local story selection is disabled." };
  }
  const fields = op === "pick" ? ["age", "feeling", "ids"] : ["age", "feeling"];
  if (!raw || typeof raw !== "object" || Array.isArray(raw) ||
      Object.keys(raw).length !== fields.length || !fields.every(k => Object.hasOwn(raw, k))) {
    return { error: "Unsupported request fields." };
  }
  const { isNiudaFictionRequest } = await import("../../lib/fiction-request.ts");
  if (typeof raw.feeling === "string" && isNiudaFictionRequest(raw.feeling)) {
    return { error: "This demo supports historical matches only." };
  }
  const { validateIntakeInput } = await import("../../lib/intake.ts");
  const validated = validateIntakeInput(raw);
  if ("error" in validated) return validated;
  const input = { age: validated.age, feeling: validated.feeling };
  const all = await library();
  const { listByAge, ageDistance } = await import("../../lib/figures.ts");
  const gated = await listByAge(input.age);
  const pool = gated.length ? gated : all;
  if (op === "intake") {
    return {
      input,
      eligible: pool.map(stage => all.indexOf(stage)),
      distance: pool.map(stage => ageDistance(stage, input.age)),
    };
  }
  const { RERANK_TOP_K } = await import("../../lib/match-config.ts");
  const byId = new Map(pool.map(stage => [stage.figureKey, stage]));
  const { ids } = raw;
  if (RERANK_TOP_K !== 6 || !Array.isArray(ids) || ids.length !== Math.min(pool.length, RERANK_TOP_K) ||
      new Set(ids).size !== ids.length || !ids.every(id => byId.has(id))) {
    return { error: "Invalid or ineligible story candidates." };
  }
  return pick(input, ids.map(id => byId.get(id)), !gated.length, transport);
}

if (require.main === module) {
  main().catch(() => ({ error: "Could not validate the request or obtain a verified selection." }))
    .then(result => process.stdout.write(JSON.stringify(result)));
}
module.exports = { storyFor, checkEnvelope };
