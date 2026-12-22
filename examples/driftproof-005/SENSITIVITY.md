# Driftproof Report #005 · Which savings depend on one task?

Signal Intelligence Systems Ltd · Independent sensitivity supplement · 22 December 2026

**Seven of 30 model–skill estimates reverse direction under one or more task omissions.** Eight individual omissions out of 210 produce a reversal. Three estimates switch from savings to added cost and four switch from added cost to savings. In the other 23, no single omission changes the sign.

All three models reverse on `writing-plans`. Removing `interfaces-exact-signatures` changes the estimate for both Sonnet and GPT. Sonnet also reverses when `full-small-plan-header-and-tasks` is removed instead. These are separate omissions.

## Seven sensitive combinations

All costs are USD per 1,000 generation calls, with skill minus baseline. Negative means savings. Each row has seven matched task pairs. Each omission removes both arms for one task, leaving six. The rightmost column gives each responsible task and its six-task estimate.

| Skill | Model | Original | Min | Max | Omitted task → new estimate |
| --- | --- | ---: | ---: | ---: | --- |
| commit-work | claude-sonnet-5 | -9.36 | -13.14 | +6.76 | `review-cached-catch-secret-and-debug` → +6.76 |
| crafting-effective-readmes | claude-sonnet-5 | +38.55 | -14.67 | +84.97 | `audience-internal-service-runbook` → -14.67 |
| requesting-code-review | claude-sonnet-5 | +69.18 | -2.53 | +195.77 | `request-package-basic` → -2.53 |
| skill-creator | claude-sonnet-5 | -27.08 | -39.36 | +35.25 | `draft-full-skillmd` → +35.25 |
| writing-plans | claude-fable-5 | -196.77 | -405.50 | +39.37 | `bite-sized-tdd-steps` → +39.37 |
| writing-plans | claude-sonnet-5 | +25.05 | -35.66 | +84.52 | `full-small-plan-header-and-tasks` → -35.66<br>`interfaces-exact-signatures` → -9.89 |
| writing-plans | gpt-5.6-sol | +23.53 | -7.71 | +45.56 | `interfaces-exact-signatures` → -7.71 |

## Full sensitivity table

The seven highlighted rows come first. Original is the stored marginal estimate. Recomputed is the seven-pair mean calculated directly from the token counts. The two can differ slightly because the stored estimate uses rounded arm costs. Ranges and signs use unrounded paired values. Values below are shown to three decimals.

| Skill | Model | Pairs | Original | Recomputed | Min | Max | Reversals |
| --- | --- | ---: | ---: | ---: | ---: | ---: | ---: |
| commit-work | claude-sonnet-5 | 7 | -9.364 | -9.363 | -13.142 | +6.758 | **1 of 7** |
| crafting-effective-readmes | claude-sonnet-5 | 7 | +38.552 | +38.552 | -14.673 | +84.973 | **1 of 7** |
| requesting-code-review | claude-sonnet-5 | 7 | +69.176 | +69.176 | -2.525 | +195.775 | **1 of 7** |
| skill-creator | claude-sonnet-5 | 7 | -27.081 | -27.081 | -39.362 | +35.252 | **1 of 7** |
| writing-plans | claude-fable-5 | 7 | -196.767 | -196.767 | -405.495 | +39.373 | **1 of 7** |
| writing-plans | claude-sonnet-5 | 7 | +25.052 | +25.053 | -35.658 | +84.517 | **2 of 7** |
| writing-plans | gpt-5.6-sol | 7 | +23.527 | +23.526 | -7.712 | +45.560 | **1 of 7** |
| code-review-and-quality | claude-fable-5 | 7 | +69.518 | +69.519 | +64.687 | +74.887 | 0 |
| code-review-and-quality | claude-sonnet-5 | 7 | +24.201 | +24.202 | +21.520 | +25.402 | 0 |
| code-review-and-quality | gpt-5.6-sol | 7 | +24.499 | +24.499 | +23.877 | +24.942 | 0 |
| commit-work | claude-fable-5 | 7 | +55.883 | +55.883 | +21.692 | +70.072 | 0 |
| commit-work | gpt-5.6-sol | 7 | +7.724 | +7.724 | +7.170 | +8.430 | 0 |
| crafting-effective-readmes | claude-fable-5 | 7 | +11.818 | +11.819 | +7.615 | +14.065 | 0 |
| crafting-effective-readmes | gpt-5.6-sol | 7 | -64.222 | -64.223 | -75.993 | -25.411 | 0 |
| documentation-and-adrs | claude-fable-5 | 7 | +129.292 | +129.291 | +96.292 | +147.528 | 0 |
| documentation-and-adrs | claude-sonnet-5 | 7 | +54.558 | +54.558 | +0.102 | +96.744 | 0 |
| documentation-and-adrs | gpt-5.6-sol | 7 | -29.172 | -29.171 | -37.310 | -11.288 | 0 |
| git-workflow-and-versioning | claude-fable-5 | 7 | +46.421 | +46.421 | +45.490 | +47.402 | 0 |
| git-workflow-and-versioning | claude-sonnet-5 | 7 | +13.884 | +13.884 | +12.861 | +15.038 | 0 |
| git-workflow-and-versioning | gpt-5.6-sol | 7 | +16.640 | +16.640 | +16.395 | +16.755 | 0 |
| naming-analyzer | claude-fable-5 | 7 | +41.217 | +41.217 | +40.178 | +42.053 | 0 |
| naming-analyzer | claude-sonnet-5 | 7 | +12.906 | +12.906 | +11.803 | +13.530 | 0 |
| naming-analyzer | gpt-5.6-sol | 7 | +13.275 | +13.275 | +12.955 | +13.525 | 0 |
| requesting-code-review | claude-fable-5 | 7 | -499.460 | -499.460 | -585.180 | -302.708 | 0 |
| requesting-code-review | gpt-5.6-sol | 7 | -75.864 | -75.864 | -90.560 | -9.846 | 0 |
| skill-creator | claude-fable-5 | 7 | +108.554 | +108.554 | +103.190 | +111.565 | 0 |
| skill-creator | gpt-5.6-sol | 7 | +147.876 | +147.876 | +123.108 | +176.037 | 0 |
| writing-clearly-and-concisely | claude-fable-5 | 7 | +12.675 | +12.676 | +11.732 | +13.957 | 0 |
| writing-clearly-and-concisely | claude-sonnet-5 | 7 | +5.811 | +5.811 | +4.482 | +6.112 | 0 |
| writing-clearly-and-concisely | gpt-5.6-sol | 7 | +5.746 | +5.746 | +5.565 | +5.910 | 0 |

## Reproduce

Use Python 3.10 or later. Extract the supplement and run these commands from its directory. No packages, credentials or model calls are required.

```sh
python -I reproduce.py --out rebuilt
```

This uses only the supplied paired differences. To reconstruct them independently from [Driftproof v0.32.0](https://github.com/driftproofhq/driftproof/tree/3514a49ac711eaee3dd2e7961622c0b700b9186e/receipts/report-005), use a local checkout or fetch the public tag once.

```sh
git clone --branch v0.32.0 --depth 1 https://github.com/driftproofhq/driftproof.git driftproof
python -I reproduce.py --repo driftproof --out from-git
```

The Git path requires HEAD at `3514a49ac711eaee3dd2e7961622c0b700b9186e` and reads the committed receipt bytes directly. Both modes check the output against the bundled tables. Expected counts are 30 cells, 7 with reversals, 210 omissions and 8 reversals.

- `paired-deltas.csv` contains 210 with-skill minus baseline token differences, rates per million tokens, stored marginal estimates and SHA-256 of each original file. These file digests cover raw Git bytes and differ from internal receipt seals.
- `sensitivity.csv` gives the 30 original estimates, recomputed estimates, ranges, counts and all reversing task IDs.
- `omissions.csv` gives all 210 omitted-task estimates, including the contribution of the omitted pair. No task is dropped from the primary analysis.

For each matched case ID, compute (input token change × input rate + output token change × output rate) / 1,000 to obtain USD per 1,000 calls. Use each receipt’s frozen rates, including cached input at the stated input rate, excluding judge overhead. Take the equal-weight mean of seven contributions. For each omission, subtract its contribution from the sum and divide by six. A reversal requires strictly opposite signs. Zero is neutral. The script uses exact rational arithmetic and checks the mean of the seven reduced estimates against the original recomputed mean.

The [published report](https://driftproofhq.com/reports/005/) supplies the underlying data. This sensitivity range describes dependence on these seven tasks. It is neither a confidence interval nor a prediction of repeated runs. The estimates cannot identify a causal harness effect or an actual subscription bill.
