# Onward multi-agent story matching

This is a runnable local research path. The public Next.js app remains on the approved recipe. No new publication, production session, change to the keyword control or replacement of historical evaluation evidence is part of this experiment.

## Run locally

Use Node 22.24 or compatible Node 22 with environment proxy support, Python 3.12 and an Onward checkout with `npm ci` complete. Run from the repository root. The setup installs a separate Python environment and two local embedding models. The encoder verifies each model and tokenizer against a SHA-256 digest before loading. The first run builds the static index.

```bash
bash multirag/setup.sh
bash multirag/run.sh test
node --conditions=react-server --import tsx --test multirag/scripts/bridge.test.cjs
bash multirag/run.sh evaluate --split all
bash multirag/run.sh stress
```

The default install location is `multirag/.cache`. Set `ONWARD_TOOLS` to an absolute directory to share the model installation. The cloud workspace uses `/workspace/.onward-tools`. No API key is needed for these commands.

Use synthetic inputs. The local matcher accepts an adult age and a feeling on stdin.

```bash
printf '%s' '{"age":21,"feeling":"I escaped and do not know who I am"}' | bash multirag/run.sh match
printf '%s' '{"age":75,"feeling":"I rely on color in my work and I am losing my sight"}' | bash multirag/run.sh match --expanded
```

For repeated local checks start `bash multirag/run.sh match --serve 3971`. In a second terminal run the following command.

```bash
curl -fsS http://127.0.0.1:3971/match -H 'Content-Type: application/json' \
  --data '{"age":21,"feeling":"I escaped and do not know who I am"}'
```

The loopback service returns a diagnostic shortlist. It rejects cross-origin browser requests, has no reader accounts or sessions, and cannot make live selections. Keep it local. The only live single-request mode is `bash multirag/run.sh match --live` with the same JSON on stdin. This sends the normalized synthetic input and the selected stories' facts to Cerebras. A verified high-confidence in-window match returns the existing authored draft passages and sources. A tentative match withholds the story and requests clarification. The CLI does not implement the app's complete recovery, boundary preferences, authentication or rate limits. It rejects unsupported input fields. Crisis detection precedes normal validation, retrieval and provider calls.

## Routing and tools

1. The Node bridge calls Onward's existing safety checks, input normalization, adult age validation and age filter. The original synthetic fixtures intentionally include minors. The CLI still enforces the adult-only rule.
2. MiniLM and BGE-small encode each disclosure locally. BGE runs with and without its retrieval instruction. The original stages have situation descriptions, four facets, seven catalog-based paraphrases and dense affinities to descriptions of Onward's themes. The semantic path never reads the keyword map, expected figures or acceptance lists.
3. LangGraph computes similarity to examples for eight overlapping collections in [categories.json](categories.json). It requests another opinion for ambiguous inputs. An age-eligible whole-library lookup identifies strong candidates that the initially selected collections missed. The router can send those candidates' collections additional work. This protects recall and still requires a full dense scan.
4. LangGraph dispatches the selected specialists concurrently with `Send`. Each is a LangChain `create_agent` loop with an explicit non-generative policy. It calls `search_stories` inside its collection, examines the score gap and may call `compare_events` once. The second tool checks decision and event similarity on close choices. No agent sees input text, runs arbitrary tools or invents historical prose. This bounded action and observation loop uses a shared local scorer. It does not incur an LLM request per specialist.
5. A deterministic merge averages repeated nominations, with stable tie-breaking and a six-person cap. The live decision uses only Onward's real `pickFigure` facts prompt. The judge receives no agent votes, similarity scores, paraphrases or category descriptions. A failed provider call cannot yield a successful story selection.

The graph has no persistent checkpointer. Tracing is disabled, queries and query vectors stay in memory, and the static index key covers document order, text, model digests and encoder implementation. Separate directories keep temporary research output away from release evidence.

## Real comparison

Bind `CEREBRAS_API_KEY` securely for `api.cerebras.ai` and allow that hostname in the active environment. This runner reads the process binding. Run the following commands only when real provider usage is intended.

```bash
NODE_USE_ENV_PROXY=1 npm run health
bash multirag/run.sh evaluate --live
```

The health probe has its own requests. The paired experiment needs 416 accepted judgments, plus bounded retries for transient transport failures. Both arms use Cerebras `gpt-oss-120b`, temperature zero, low reasoning effort, the same model configuration and facts prompt, and identical eligible pools. The keyword arm uses the actual ordered app shortlist. In one five-candidate case the app preserves source order, so the first prompted keyword candidate differs from the highest keyword score. Both diagnostics are reported.

Each block includes all 104 original cases. The first arm alternates by case and reverses in the second block. The runner validates model identity, candidate membership, ordered list hashes, totals and the frozen offline plan. Results are written under ignored `.runs/` after each complete block. An incomplete experiment or conflicting model versions cannot earn a pass. A nonzero exit indicates an execution failure, a missed score target or a failed trust check.

- **Requested target** — at least 99 of 101 positives correct and strictly more correct than the keyword arm in each separate block. No pooling, rounding up or selecting the best run.
- **Onward trust checks** — full completed coverage, all three no-match controls tentative, zero wrong definitive decisions and zero hard-pair confusions. The app's trust gate is reported separately.
- **Additional diagnostics** — 18 extra positives, nine October positives and 20 synthetic contrast cases. The five no-match controls across all splits have no expected first candidate. They are excluded from retrieval percentages.

## Expanding to 300 people

The 63 existing stages remain intact. Each of the 237 new TSV profiles has an age range, a category, an original short episode sketch, a separate retrieval analogy and a bibliographic lead. They are **unverified research drafts**. References identify places to check, without claiming they were inspected. These profiles are neither seven-passage stories nor reviewed StorySpecs. They cannot enter the live judge or the published library. Verifying sources and ages, authoring and reviewing passages and obtaining approval remain necessary before delivery.

The expanded mode retains the rich index and adds a common two-field projection for all 300 people. It shares query vectors across those indices and applies the age rule once. Its provisional score adjustment favors better documented profiles over short sketches and relaxes for strong sketch matches. This is a research parameter, not a publication rule. The stress command reports regression on the original cases, 24 development cases targeting new people and a separate 24-person holdout. These synthetic examples cannot establish performance with real readers.

To build the searchable editorial catalog, run `bash multirag/run.sh review > multirag/catalog-review.html` from the repository root. Open the generated file locally to filter by name, episode, category or review status. It contains previews of up to 300 characters and bibliographic leads. No provider is involved.

## Design references

- [LangGraph conditional edges and parallel execution](https://docs.langchain.com/oss/python/langgraph/graph-api) and [LangChain agents](https://docs.langchain.com/oss/python/langchain/agents) describe the APIs used here. The implementation was checked against installed LangGraph 1.3.6 and LangChain 1.7.1 and exercised locally.
- [ReAct](https://arxiv.org/abs/2210.03629) motivates observation-driven tool choice. Here a bounded policy chooses the tools and the final language-model call stays identical across comparison arms.
- [Onward matcher](../lib/matching.ts), [real provider](../lib/llm-real.ts), [production rules](../docs/production-recipe.md) and the [October evaluation](../docs/releases/new-three-2026-10-03/MATCHING-RESULT.md) define the baseline and release constraints.

See [research results](RESULTS.md) for the measured limits and [offline.json](offline.json) for the primary shortlist fingerprints.
