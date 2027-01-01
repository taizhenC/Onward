// From Onward, pipe {split,semantic} to:
// node --use-env-proxy --conditions=react-server --import tsx multirag/scripts/paired.cjs
// Only --live enables inference. --reverse swaps which arm goes first in every pair.
// Synthetic research only. Never emit input text, prompts or provider payloads.
'use strict';
const { createRequire } = module.require('node:module');
const { createHash } = module.require('node:crypto');
const { readFileSync } = module.require('node:fs');
const { setTimeout: sleep } = module.require('node:timers/promises');
const local = createRequire(process.cwd() + '/package.json');
const BASE = 'https://api.cerebras.ai/v1';
const MODEL = 'gpt-oss-120b';
const TIMEOUT_MS = 15000;
const MAX_RETRIES = 2;
const MAX_RETRY_AFTER_MS = 120000;
const validConfidence = value => ['low','medium','high'].includes(value);
const count = (rows, predicate) => rows.filter(predicate).length;
const ratio = (n, d) => d ? n / d : null;
const progress = { phase: 'arguments', calls: 0, acceptedReranks: 0, completedPairs: 0 };
function requireValid(ok) {
  if (!ok) throw new Error();
}

// Fail closed until both arms of every case have been validated. In particular,
// the LLM adapter prefers LLM_API_KEY when set. Keep only the requested binding.
const networkFetch = globalThis.fetch;
const blocked = async () => { throw new Error(); };
globalThis.fetch = blocked;
function configure() {
  delete process.env.LLM_API_KEY;
  delete process.env.GROQ_API_KEY;
  Object.assign(process.env, {
    NODE_ENV: 'test', PERSISTENCE: 'memory', RETRIEVAL_MODE: 'keyword',
    EMBEDDING_PROVIDER: 'stub', RERANK_CANDIDATE_ORDER: 'retrieval',
    LLM_PROVIDER: 'real', LLM_BASE_URL: BASE, CEREBRAS_BASE_URL: BASE,
    LLM_MODEL_RERANK: MODEL, LLM_RERANK_TEMPERATURE: '0',
    LLM_RERANK_REASONING_EFFORT: 'low', LLM_RERANK_TIMEOUT_MS: String(TIMEOUT_MS),
    LLM_MODEL_PROSE: MODEL, LLM_PROSE_TEMPERATURE: '0.3', LLM_PROSE_TIMEOUT_MS: '8000',
    HYBRID_STORY_COMPOSER_ENABLED: 'false',
  });
}

async function readPlan() {
  const chunks = [];
  let size = 0;
  for await (const chunk of process.stdin) {
    size += chunk.length;
    requireValid(size <= 256 * 1024);
    chunks.push(chunk);
  }
  const plan = JSON.parse(Buffer.concat(chunks).toString('utf8'));
  requireValid(Object.keys(plan).sort().join(',') === 'semantic,split' &&
    ['base','extra','october','blind'].includes(plan.split) && Array.isArray(plan.semantic));
  return plan;
}

async function prepare({ split, semantic }) {
  const source = readFileSync('lib/figures-data.ts');
  requireValid(createHash('sha256').update(source).digest('hex') ===
    '1a33b7b45b48bc054f0eb0d1504bfd7ac312a07f41f678ff032acfa9e97eaa90');
  const { selectCases } = module.require('./fixtures.cjs');
  const { listAll, listByAge } = local('./lib/figures.ts');
  const { selectRerankPool } = local('./lib/matching.ts');
  const { RERANK_TOP_K } = local('./lib/match-config.ts');
  const cases = split === 'blind' ? await module.require('./blind.cjs').selectBlind() : selectCases(split);
  const catalog = await listAll();
  const keys = new Set(catalog.map(s => s.figureKey));
  requireValid(RERANK_TOP_K === 6 && catalog.length === 63 &&
    keys.size === catalog.length && Array.isArray(cases) &&
    cases.length === semantic.length && cases.length === {base:104, extra:20, october:9, blind:20}[split]);
  const rows = [];
  for (const [i, gold] of cases.entries()) {
    requireValid(Number.isInteger(gold.age) && typeof gold.feeling === 'string' && gold.feeling.trim() &&
      (gold.expect === 'miss' ? split !== 'blind' : keys.has(gold.expect)) &&
      (gold.accept === undefined || (Array.isArray(gold.accept) && gold.accept.every(key => keys.has(key)))));
    const input = { age: gold.age, feeling: gold.feeling };
    const gated = await listByAge(gold.age);
    const pool = gated.length ? gated : catalog;
    const byId = new Map(pool.map(s => [s.figureKey, s]));
    const ids = semantic[i];
    requireValid(Array.isArray(ids) && ids.length === Math.min(pool.length, RERANK_TOP_K) &&
      new Set(ids).size === ids.length && ids.every(id => byId.has(id)));
    const keyword = selectRerankPool(input, pool, RERANK_TOP_K);
    requireValid(keyword.length === ids.length && keyword.every(s => byId.has(s.figureKey)));
    rows.push({ input, gold, ageFallback: !gated.length, keyword, semantic: ids.map(id => byId.get(id)) });
  }
  // The real selector preserves source order when the age pool fits in six
  // slots. Pin its ordered lists, including the one such case in the base set.
  if (split === 'base') {
    requireValid(planHash(rows, 'keyword') ===
      'c56a245e2f8559c0defc0d7e4cecbea872975a5b51d709981af80a2df33fb792');
  }
  return rows;
}

function planHash(rows, arm) {
  const lists = rows.map(r => r[arm].map(s => s.figureKey));
  return createHash('sha256').update(JSON.stringify(lists)).digest('hex');
}

// Only transport failures identified here may trigger a retry. The app's
// general api_error also covers malformed responses, which must fail closed.
const NETWORK_CODES = new Set([
  'ECONNRESET', 'ECONNREFUSED', 'ECONNABORTED', 'EPIPE', 'EAI_AGAIN', 'ETIMEDOUT',
  'ENETUNREACH', 'EHOSTUNREACH', 'UND_ERR_SOCKET', 'UND_ERR_CONNECT_TIMEOUT',
  'UND_ERR_HEADERS_TIMEOUT', 'UND_ERR_BODY_TIMEOUT',
]);

function retryAfterMs(value, now = Date.now()) {
  if (value === null) return 0;
  const text = value.trim();
  const delay = /^\d+(?:\.\d+)?$/.test(text)
    ? Math.ceil(Number(text) * 1000)
    : Math.max(0, Date.parse(text) - now);
  if (!Number.isFinite(delay) || delay > MAX_RETRY_AFTER_MS) {
    progress.failure = 'retry_after_invalid_or_too_long';
    throw new Error();
  }
  return delay;
}

async function transport(operation, signal, attempt) {
  try {
    return await operation();
  } catch (error) {
    if (signal.aborted || NETWORK_CODES.has(error?.code) || NETWORK_CODES.has(error?.cause?.code)) {
      attempt.retryAfter = 0;
      progress.failure = signal.aborted ? 'timeout' : 'network';
    }
    throw new Error();
  }
}

function versionToken(value) {
  if (value == null || value === '') return null;
  requireValid((typeof value === 'string' || typeof value === 'number') &&
    /^[a-zA-Z0-9._+:/@=-]{1,128}$/.test(String(value)));
  return String(value);
}

function validateEnvelope(envelope) {
  requireValid(envelope.model === MODEL && Array.isArray(envelope.choices) &&
    envelope.choices.length === 1 && typeof envelope.choices[0].message.content === 'string');
  const answer = JSON.parse(envelope.choices[0].message.content);
  // Reject invalid confidence before the app can normalize it to low and
  // incorrectly award a correct miss. Never retain free-form response text.
  requireValid(validConfidence(answer.confidence) && typeof answer.figure_key === 'string' &&
    typeof answer.stage_id === 'string' && typeof answer.resonance === 'string' &&
    typeof answer.gap === 'string');
  return { version: versionToken(envelope.model_version), fingerprint: versionToken(envelope.system_fingerprint) };
}

async function rerankOnly(url, init, attempt) {
  requireValid(url === BASE + '/chat/completions' && init.method === 'POST' &&
    init.redirect === 'error' && progress.phase === 'rerank' && !attempt.sent);
  attempt.sent = true;
  progress.calls++;
  // The app timer covers headers. Also bound reading the response body.
  const signal = AbortSignal.any([init.signal, AbortSignal.timeout(TIMEOUT_MS)]);
  const response = await transport(() => networkFetch(url, { ...init, signal }), signal, attempt);
  if (!response.ok) {
    progress.httpStatus = response.status;
    void response.body?.cancel().catch(() => {});
    if (response.status === 429 || (response.status >= 500 && response.status <= 599)) {
      attempt.retryAfter = retryAfterMs(response.headers.get('retry-after'));
    }
    return response;
  }
  const read = response.json.bind(response);
  response.json = async () => {
    const envelope = await transport(read, signal, attempt);
    attempt.metadata = validateEnvelope(envelope);
    return envelope;
  };
  return response;
}

async function judge(row, candidates) {
  const { pickFigure } = local('./lib/llm.ts');
  const { consumeDerivedOutput } = local('./lib/derived-output-retention.ts');
  const { framingFromConfidence } = local('./lib/match-config.ts');
  const pick = consumeDerivedOutput(await pickFigure({ ...row.input, candidates }), 'match_reducer');
  requireValid(validConfidence(pick.confidence) &&
    candidates.some(s => s.figureKey === pick.figureKey && s.stageId === pick.stageId));
  const partial = row.ageFallback || framingFromConfidence(pick.confidence) === 'partial';
  const { expect, accept = [], plausibleWrong } = row.gold;
  const correct = expect === 'miss' ? partial : [expect, ...accept].includes(pick.figureKey);
  return { figureKey: pick.figureKey, correct, definitiveWrong: !correct && !partial,
    confused: pick.figureKey === plausibleWrong };
}

async function judgeWithRetries(row, arm, timings) {
  const start = performance.now();
  for (let retry = 0; ; retry++) {
    delete progress.httpStatus;
    delete progress.failure;
    const attempt = {};
    globalThis.fetch = (url, init) => rerankOnly(url, init, attempt);
    try {
      const result = await judge(row, row[arm]);
      requireValid(attempt.sent && attempt.metadata && attempt.retryAfter === undefined);
      timings.push({ ...attempt.metadata, attempts: retry + 1, elapsed: performance.now() - start });
      progress.acceptedReranks++;
      return result;
    } catch {
      if (retry >= MAX_RETRIES || attempt.retryAfter === undefined) throw new Error();
    } finally {
      globalThis.fetch = blocked;
    }
    const backoff = Math.ceil(800 * 2 ** retry + Math.random() * 300);
    await sleep(Math.max(backoff, attempt.retryAfter));
  }
}

// One latency per accepted judgment, including any backoff and retries.
function diagnostics(timings) {
  const sorted = timings.map(t => t.elapsed).sort((a, b) => a - b);
  const attempts = timings.reduce((sum, t) => sum + t.attempts, 0);
  const distinct = key => [...new Set(timings.map(t => t[key]).filter(Boolean))].sort();
  return { attempts, acceptedReranks: timings.length, retries: attempts - timings.length,
    latencyP95Ms: Math.round(sorted[Math.ceil(sorted.length * 0.95) - 1]),
    modelVersions: distinct('version'), systemFingerprints: distinct('fingerprint') };
}

function score(rows, arm, thresholds) {
  const positives = rows.filter(r => r.gold.expect !== 'miss');
  const misses = rows.filter(r => r.gold.expect === 'miss');
  const hard = positives.filter(r => r.gold.hard);
  const correct = count(positives, r => r[arm].correct);
  const detected = count(misses, r => r[arm].correct);
  const confused = count(hard, r => r[arm].confused);
  const definitiveWrong = count(positives, r => r[arm].definitiveWrong);
  const top1 = ratio(correct, positives.length);
  const missDetection = ratio(detected, misses.length);
  const hardConfusion = ratio(confused, hard.length);
  // Failure aborts the experiment, so every completed run has full rerank coverage.
  const checks = {
    coverage: 1 >= thresholds.minCoverage,
    rerankTop1: top1 >= thresholds.minRerankTop1,
    overallTop1: top1 >= thresholds.minOverallTop1,
    noDefinitiveWrong: definitiveWrong <= thresholds.maxDefinitiveWrong,
    missDetection: missDetection === null ? null : missDetection >= thresholds.minMissDetection,
    hardConfusion: hardConfusion === null ? null : hardConfusion <= thresholds.maxHardConfusion,
  };
  const measured = Object.values(checks);
  const passed = measured.includes(false) ? false : measured.includes(null) ? null : true;
  return { correct, top1, detected, missDetection, confused, hardConfusion,
    definitiveWrong, partialWrong: positives.length - correct - definitiveWrong,
    coverage: 1, checks, passed };
}

function paired(rows) {
  const wins = count(rows, r => r.semantic.correct && !r.keyword.correct);
  const losses = count(rows, r => !r.semantic.correct && r.keyword.correct);
  return { wins, losses, ties: rows.length - wins - losses, delta: ratio(wins - losses, rows.length) };
}

async function main() {
  const args = process.argv.slice(2);
  requireValid(new Set(args).size === args.length && args.every(arg => ['--live','--reverse'].includes(arg)));
  const live = args.includes('--live');
  const reverse = args.includes('--reverse');
  configure();
  progress.phase = 'input';
  const plan = await readPlan();
  progress.phase = 'fixtures and candidate lists';
  const rows = await prepare(plan);
  const summary = { split: plan.split, cases: rows.length, positives: count(rows, r => r.gold.expect !== 'miss'),
    misses: count(rows, r => r.gold.expect === 'miss'), hard: count(rows, r => r.gold.hard),
    plannedCalls: rows.length * 2 };
  if (!live || !process.env.CEREBRAS_API_KEY?.trim()) {
    if (live) process.exitCode = 2;
    console.log(JSON.stringify({ mode: 'dry-run', ...summary, calls: 0,
      blocked: live ? 'CEREBRAS_API_KEY missing' : undefined }));
    return;
  }
  progress.phase = 'provider configuration';
  const { APPROVED_PRODUCTION_RECIPE, RERANK_TRUST_GATE } = local('./lib/match-config.ts');
  const { assertStoryRecipeExecutionRuntime } = local('./lib/story-recipe.ts');
  assertStoryRecipeExecutionRuntime(APPROVED_PRODUCTION_RECIPE);
  const { activeRecipe } = local('./lib/llm.ts');
  const recipe = activeRecipe();
  requireValid(recipe.llmProvider === 'real' && recipe.rerankModelId === MODEL &&
    recipe.rerankPromptVersion === 'rerank-prompt-v1-2026-07');
  progress.phase = 'rerank';
  const pairs = [];
  const timings = { keyword: [], semantic: [] };
  const started = performance.now();
  for (const [index, row] of rows.entries()) {
    const pair = { gold: row.gold };
    // Alternate first arm to reduce time-order effects, one request in flight.
    const semanticFirst = Boolean(index % 2) !== reverse;
    for (const arm of semanticFirst ? ['semantic','keyword'] : ['keyword','semantic']) {
      pair[arm] = await judgeWithRetries(row, arm, timings[arm]);
    }
    pairs.push(pair);
    progress.completedPairs++;
  }
  progress.phase = 'scoring';
  const total = diagnostics([...timings.keyword, ...timings.semantic]);
  requireValid(total.acceptedReranks === summary.plannedCalls &&
    progress.acceptedReranks === summary.plannedCalls && total.attempts === progress.calls &&
    timings.keyword.length === rows.length && timings.semantic.length === rows.length);
  console.log(JSON.stringify({
    mode: 'live', ...summary, calls: progress.calls, promotable: false, reverse,
    orderedLists: { keyword: planHash(rows, 'keyword'), semantic: planHash(rows, 'semantic') },
    ...total, durationMs: Math.round(performance.now() - started),
    model: recipe.rerankModelId, prompt: recipe.rerankPromptVersion, thresholds: RERANK_TRUST_GATE,
    keyword: { ...score(pairs, 'keyword', RERANK_TRUST_GATE), ...diagnostics(timings.keyword) },
    semantic: { ...score(pairs, 'semantic', RERANK_TRUST_GATE), ...diagnostics(timings.semantic) },
    outcomes: pairs.map(({ keyword, semantic }, index) => ({ index, keyword, semantic })),
    semanticVsKeyword: {
      positives: paired(pairs.filter(r => r.gold.expect !== 'miss')),
      misses: paired(pairs.filter(r => r.gold.expect === 'miss')),
    },
  }));
}

main().catch(() => {
  console.error(JSON.stringify({ error: 'Paired benchmark aborted', ...progress }));
  process.exitCode = 1;
});
