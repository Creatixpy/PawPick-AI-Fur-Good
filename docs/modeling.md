# When should a shelter try a new cover?

At a review planned for ten votes on one pair, **try the challenger at 8–2 or better, keep the incumbent if it wins that clearly, and wait at 7–3 or closer**. A change is a reversible editorial experiment. Changing a cover does not change the votes, budget or ledger. A new photo pair starts a new revision.

[Kaggle notebook](https://www.kaggle.com/code/creatixpy/pawpick-when-to-switch-a-rescue-cover) · [Executed copy](../notebooks/pawpick.ipynb) · [Study plan](../notebooks/protocol.md) · [Policy and fixtures](decision-study.json) · [UI evidence](../public/models/report.json) · [Application rule](../src/lib/model.ts)

![Coverage varies by review count. The previous queue spends most extra votes on contests that are tied or close.](policy.png)

## What is learned from a vote

One accepted comparison is a binary observation on two photos of the same rescue. The app varies the display order and stores the original upload side. It starts each pair at Beta(1,1). With `a` and `b` choices and `n = a + b`, the updated distribution is Beta(1+a,1+b).

- The estimate for A is `p = (a+1)/(n+2)`. The posterior standard deviation is `s = sqrt(p(1-p)/(n+3))`.
- Recommend a direction only if `n ≥ 8` and `|p−0.5| > 1.96s`. The interface also reports the smallest integer winning count at this review. The multiplier is a heuristic for a reversible test. It provides no guarantee of 95% accuracy, no sequential error control and no evidence of conversion.
- Serve the eligible pair with the fewest accepted votes. This prioritizes the largest bound `0.5/sqrt(n+3)` on remaining posterior SD. For fixed eligibility this amounts to equal turns. Among equal counts, preserve input order. Database snapshots put the Milo example first on a tie. The learner gives no bonus to any breed, pet or score.
- An eligible campaign link takes precedence. We exclude previously picked revisions, skipped pairs, paused or unverified profiles, unfunded allocations, blocked activity and, outside demos, self-funding. The database rechecks eligibility on submission. A simultaneous request may change availability. These constraints can produce unequal exposure in practice.

A shelter can inspect an **unrecorded** scenario. Pick Milo in the grass through **Explore demo → Supporter**. Choose **See the credit → Shelter view**. With one real demo choice for B, add nine hypothetical votes. Set A to three, then two. A 3 / B 7 asks the shelter to wait. A 2 / B 8 suggests testing B. The observed record still has one vote. Only a shelter editor can set the cover.

## Why the proxy is separate

![Historical estimates barely vary. In a second synthetic exercise, votes help with a stable audience and hurt after reversing preferences.](diagnostics.png)

The [authorized competition starter](https://www.kaggle.com/competitions/petfinder-ai-fur-good/data) includes historical Pawpularity and twelve binary composition flags. The notebook checks 9,912 unique image IDs, valid flags and score bounds. A stable ID hash yields 7,019 training, 1,442 validation and 1,451 held-out rows. Seven Ridge penalties were compared using validation RMSE. Each fit centers its own features. The largest penalty, 5,000, won on validation. The final fit uses training plus validation and clips scores to 1–100.

| Historical predictor | RMSE | MAE |
| --- | ---: | ---: |
| Constant mean | 20.81067 | 15.61823 |
| Constant median | 21.41875 | 15.01792 |
| Ridge | 20.81078 | 15.61762 |

The split and older simulations had already been inspected. The descriptive paired 95% bootstrap interval for Ridge minus mean RMSE is −0.00467 to +0.00484. Concordance on sampled unrelated images with unequal scores was 50.47% with half credit for tied predictions. This does not measure same-rescue decisions. IDs do not exclude related photos in different folds.

**Why the tie?** The 8,461 development rows collapse into only 259 flag patterns. One contains 3,352 records. Within-pattern variation accounts for 96.75% of total squared variation. Cross-fitting a pattern lookup on development reaches 20.5734 RMSE, worse than the mean at 20.5567. The unpenalized fit scores 20.5513, a tiny advantage that disagrees with the original validation preference for heavy shrinkage. Increasing regularization drives the predictions toward the mean.

The test prediction SD is 0.093 against a target SD of 20.81. The squared movement away from the constant costs 0.00863 MSE and its alignment with the target returns 0.00399. This explains the excess 0.00464 MSE. Ridge overestimates the low cohort by 26.23 points and underestimates the high cohort by 49.00. We retain the 228-byte graph as an optional, explicitly labeled historical diagnostic on manual annotations. It never sets exposure, recommendations, eligibility or money. There is no pixel classifier or donation label.

## Equal-budget experiment

The team recorded the decision rule before running confirmation. The notebook reproduces that experiment with the same seeds. The public snapshot includes the plan and results together. Each policy consumes identical per-pair streams for its next vote on that pair. Each of 24 underlying A preferences comes independently from Beta(2,2), unrelated to the proxy. Each vote is a fresh independent draw. A recommendation includes both retaining and testing. An error is a recommendation against the underlying majority. Coverage divides recommendations by all pairs. Conditional error divides errors by recommendations and is undefined if there are none. Exposure is accepted votes, not impressions.

Development used 256 pools (seed 310731). We compared least-voted with the previous uncertainty queue, random allocation, two priors and variations that defer already decided pairs or prioritize promising leads. The strongest bounded deferral, `lead4`, reached 42.72% versus 41.05% for equal turns, up 1.68 points before rounding. It missed the preset two-point gain. The policy stayed simple. No selection was repeated on confirmation.

**Independent confirmation** used 1,024 new pools (seed 820247), 24,576 pairs, and 240 total votes per pool. Min and max are means of per-pool extremes. SD is the mean posterior standard deviation in percentage points. MSE compares the estimate to the simulated probability.

| Allocation and prior | Coverage | Wrong / calls | Error | Min–max | SD | MSE |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| Random, neutral | 27.49% | 128 / 6,755 | 1.89% | 4.43–16.65 | 12.63 | 0.01632 |
| Previous queue, Ridge | 30.16% | 187 / 7,411 | 2.52% | 8–15.68 | 12.33 | 0.01595 |
| Previous queue, neutral | 30.16% | 188 / 7,411 | 2.54% | 8–15.67 | 12.33 | 0.01595 |
| Equal turns, Ridge | 40.50% | 277 / 9,954 | 2.78% | 10–10 | 12.33 | 0.01548 |
| **Equal turns, neutral** | **40.50%** | **277 / 9,954** | **2.78%** | **10–10** | **12.33** | **0.01548** |
| Deferral with lead priority, neutral | 42.14% | 328 / 10,356 | 3.17% | 8–11.54 | 12.26 | 0.01565 |

Paired resampling of whole pools puts the 95% interval for the coverage difference at +9.92 to +10.81 points. The error difference is +0.26 points with interval −0.05 to +0.57. More recommendations mean more opportunities to make errors. We cannot establish equal risk. With A incumbent, 4,912 proposed changes had a 2.73% error rate. Neutral and Ridge starts produced identical calls under equal turns here. The independence assumption precludes drawing a conclusion about other, potentially informative predictors.

**Mechanism.** After eight votes each, the old queue sent 93.8% of the last 48 votes to 4–4 and 5–3 races. Pairs at 6–2 got 0.49 more votes on average. With two more chances, 46.3% reached the threshold. Because votes are integers the gate jumps. At 216 votes, equal turns covered 25.26% versus 30.13% previously. At 288 it covered 30.64% versus 33.72%. Checkpoints are correlated.

## When the advice fails

- Waiting for the planned review matters. Acting on the first suggestion raised error to 3.14%, and 3.44% of first calls were withdrawn or reversed by ten.
- In 512 fresh Beta(8,8) pools (seed 938241), coverage fell to 21.10% and 238 of 2,593 recommendations were wrong (9.18%). This misses our 5% risk target. If the audience is closely divided or switching costs are high, wait for more evidence or run a prospective test.
- With an exact 50:50 audience, a direction is unsupported. The probability of eight or more on either side at ten is `2 × (1 + 10 + 45) / 1024 = 10.9375%`. Simulated null pools (seed 172934) produced 11.21%. A separate historical simulation showed that reversing an audience can turn accumulated evidence into a liability.
- No skips, sponsor exhaustion, repeated viewers, changing inventory or collusion were simulated in the policy comparison. In a pilot, measure consented impressions and skips, check position effects and drift by shelter, preregister review times and randomize approved covers. Measure actual donations and adoption inquiries separately.

## Reproduce without exposing data

On Kaggle, attach the official competition input containing `petfinder-pawpularity-score/train.csv`. Open [pawpick.ipynb](../notebooks/pawpick.ipynb) on CPU and **Run All**. No secrets, outbound network, wheel uploads or GPU are needed. The notebook can write the same two-node graph without ONNX installed. ONNX and ONNX Runtime enable extra checks. Only aggregate tables, synthetic examples, two charts and the diagnostic coefficients and graph leave the working directory. Do not upload the training file.

For a local independent check on an authorized copy, use Python 3.12, then run the [clean-kernel verifier](../notebooks/verify.py) in an isolated environment. It clears cell outputs before running and compares newly exported results with this checkout.

```bash
python3 -m venv .venv
. .venv/bin/activate
python -m pip install -r notebooks/verification.txt
python notebooks/verify.py /private/ai-fur-good
pnpm install --frozen-lockfile
pnpm test
node scripts/runtime.mjs
node tests/browser-model.mjs
```

The verified local run used Python 3.12.3, NumPy 2.5.5, Matplotlib 3.11.2, ONNX 1.19.1 and ONNX Runtime 1.23.2. It executed 15 code cells and reproduced the four JSON files and graph byte for byte. Other BLAS implementations may give small differences. [Chromium parity](../tests/browser-model.mjs) checks all 4,096 binary inputs in the real browser module, once through WASM and once with WASM blocked. The maximum differences from the JSON coefficients were 0.000003762 and zero. The two Milo examples score 37.99 and 37.91. The separate application tests verify the engines in the built UI, the exported queue trace, decision cases and the full gate through 250 votes. These are implementation checks. The confirmation evidence is **synthetic**. On Kaggle, CPU execution with Python 3.13.18 and NumPy 2.1.3 produced the identical graph and scenario file. We compared all four JSON artifacts with relative and absolute tolerances of 1e−7. The separate local verifier checks the graph in ONNX Runtime, which is optional on Kaggle. Run the browser check with Playwright Chromium installed or point `PAWPICK_CHROMIUM` at a compatible Chrome executable.
