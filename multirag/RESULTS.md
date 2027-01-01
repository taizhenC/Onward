# Onward multi-agent retrieval results

**The two-run Cerebras target is unverified.** The real-mode health check found no bound API key. The cloud proxy returned HTTP 403 on the connection to api.cerebras.ai, before any provider response. The live comparison stopped with zero provider judgments. No live score is inferred from a stub, earlier release, offline rank or shortlist.

## Original comparison

These are offline first-choice counts before reranking. Both retrieval methods use Onward's 63-person catalog and age gate. The production keyword control was scored with the app's own scorer. The full routing run was repeated after local launch and reproduced all four shortlist hashes and counters.

| Synthetic set | Keyword first | Dense without routing | Multi-agent first | Multi-agent top six |
| --- | ---: | ---: | ---: | ---: |
| Original positives | 92/101 | 100/101 | **100/101 (99.01%)** | 101/101 |
| Adult subset of original positives | 77/85 | 84/85 | 84/85 | 85/85 |
| Additional semantic cases | 2/18 | 17/18 | 17/18 | 18/18 |
| October additions | 0/9 | 5/9 | 5/9 | 9/9 |
| Synthetic contrast pairs | 1/20 | 16/20 | 16/20 | 20/20 |

The original suite also has three deliberate misses. Real confidence and tentative framing remain unmeasured. Both keyword and multi-agent retrieval kept a correct answer among six on **all 101** original positives. The reranker can still choose incorrectly. The actual prompt order for the keyword arm starts with a correct candidate on 91/101 because the app retains source order when the full age pool fits in six slots. The paired runner preserves that ordering.

The original positives were used to develop the dense formula and the routing parameters. The three additional sets total 38/47 first choices (80.85%) for semantic retrieval. They are reported independently of the primary score. On this evidence, the dense retriever provides the gain over keyword. Routing matched its first-choice accuracy and did not demonstrate a further improvement.

## What changed during iteration

| Development experiment | Original first | Original top six |
| --- | ---: | ---: |
| Category routing with a strong event adjustment | 92/101 | 96/101 |
| Add other collections covering the strongest global candidates | 97/101 | 101/101 |
| Reduce the event adjustment from 0.12 to 0.04 | 98/101 | 101/101 |
| Bound the comparison using 0.025 times tanh of event evidence | 99/101 | 101/101 |
| Final bounded adjustment of 0.015 | 100/101 | 101/101 |

The initial router sometimes excluded the correct story. A second opinion recovers strong out-of-category candidates. The event signal was useful for close comparisons but could overwhelm stronger evidence. The final formula limits it to a small tie-breaker. LangChain tools ran a second comparison on 62 specialist calls in the final primary run. The optional simple-router flag tests routing without rescue under the **current** weights.

## Scale experiment

The expanded catalog contains the 63 original people plus 79 arts, 79 science and 79 society profiles. Only the original 63 have full authored source material in this experiment. The 237 new profiles have unverified short episode drafts and reference leads. They do not qualify for live selection.

| 300-person test | Semantic first | Semantic top six |
| --- | ---: | ---: |
| Original regression cases | 100/101 (99.01%) | 101/101 |
| New profile development cases | 19/24 (79.17%) | 23/24 |
| New targets held out until the final formula was set | 18/24 (75.00%) | 23/24 |

Using just an analogy and an event for everyone initially scored 45/101 on the original positives and 22/24 on the new development targets. Preserving the richer original index and applying a provisional discount to less documented drafts recovered the original results at the cost of three first choices on the new development cases. The experiments included calibration on both development sets. A separate author then wrote 24 additional cases across eight categories, with no target reused from the first 24. The final formula was unchanged for this holdout. It recovered 23/24 in the first two, but one target dropped out of the shortlist. The unrouted version kept all 24 in the shortlist. This is a meaningful routing limitation.

These are development diagnostics for ranking, with no keyword or provider comparison claimed for the 300-person pool. The original benchmark cannot establish 98% generalization to the new stories. Before publishing them, verify references, prepare complete evidence-backed passages, review each story, and test new cases with comparable document depth on both sides.

### After the episode edits

The table above records the [original run](stress-results.json). The [rerun](stress-results-readability.json) includes 57 wording revisions and removes the unverified interval before Harriet Tubman’s first return. Only the episode text changed. All 237 drafts still await source verification.

With 300 profiles, first choices on the development set fell from 19/24 to **18/24**. The original positives stayed at 100/101 and the holdout stayed at 18/24. All three top-six counts held steady. The separate 63-person evaluation reproduced [all four offline reports](offline.json) byte for byte.

In the one development case that changed first choice, Harland Sanders moved ahead of Akira Kurosawa. Neither profile changed. The matcher scales episode similarities across all age-eligible profiles. Kurosawa’s raw similarities stayed the same, but his score before routing fell from 0.918 to 0.824 as the other episodes changed. Sanders stayed at 0.907. Both runs returned the same six candidates for this case.

## Checks performed

- 26 Python tests and five Node tests passed. Tests cover real embedding inference, parallel branches, conditional tool use, age eligibility, deduplication, crisis precedence, isolation of drafts, prompt order and rejection of incomplete live evidence.
- A launch on loopback returned six candidates for a synthetic disclosure and six crisis resources for an urgent input. The browser-origin guard rejected an unsolicited origin. A live CLI request without a key returned an error and no story.
- All 64 local verification and build commands from the repository workflow passed, including lint, type checking, the 63-figure validator, 20 smoke assertions, 49/49 critical crisis examples and the production build. The safety suite also flagged seven contextual phrases for review.
- The first dependency audit flagged GHSA-2xrw-5p2q-h55j in ESLint’s development dependency js-yaml 4.3.2. The pre-merge lockfile update to 4.3.3 cleared the advisory. Both the full audit and the production-only audit then reported zero vulnerabilities.

## Reproduction

The [run instructions](README.md) cover setup, offline comparisons and the real paired command. See [original metrics](offline.json) and [current 300-person metrics](stress-results-readability.json) for counts and fingerprints. No run in these files contains a real Cerebras verdict. Each live block must achieve at least 99/101 and a strict win over keyword using the same real judge. The trust checks must be reported separately.
