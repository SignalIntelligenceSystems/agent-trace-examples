# When one task changes the cost of a skill

Signal Intelligence Systems Ltd · Independent reproduction of [Driftproof Report #005](https://driftproofhq.com/reports/005/) · 22 December 2026

**Seven of 30 model–skill combinations change cost direction when one task drops out.** Eight of the 210 omissions reverse the sign. One combination reverses twice. The other 23 retain their sign under every single omission.

For `writing-plans`, all three models have a reversal. Dropping `interfaces-exact-signatures` changes the Sonnet estimate from +$25.05 to −$9.89 and GPT from +$23.53 to −$7.71. Dropping `bite-sized-tdd-steps` changes Fable from −$196.77 to +$39.37. Each comparison starts over with the same seven tasks. Amounts are modeled USD per 1,000 generation calls, with skill minus baseline.

[All seven combinations and full results](SENSITIVITY.md) · [30 estimates](sensitivity.csv) · [210 omissions](omissions.csv) · [Paired inputs and receipt file hashes](paired-deltas.csv) · [Run summary](metrics.json) · [File hashes](SHA256SUMS)

## Three different checks

1. **Artifact reproduction.** We rebuilt the page with the published renderer. The fresh render, Git file and anonymous HTTPS response each contained 76,882 bytes with the same SHA-256, `2e6457c539992df7f926f9e5649d5b6cd8b3f87ad5439e3edc069b56c1526485`. All 30 saved receipts passed schema and digest checks. In a temporary copy of the first receipt for code-review-and-quality on Claude Fable 5, we changed the first input count from 29,883 to 29,884 while keeping the original digest. The schema accepted it and the digest check rejected it. The renderer exited 1 without a report for both this change and a missing receipt. Only the separate checks distinguish those two failures.
2. **Statistical reproduction.** From the saved numbers we checked means and sample deviations of 2,100 recorded scores across 420 generation records, the paired comparisons and the cost arithmetic. The sensitivity calculation removes both arms of each matched task and averages the six remaining differences. It uses exact fractions for sign tests. The seven-pair recomputation can differ slightly from the stored estimate because of upstream rounding.
3. **Limits.** SIS ran no models and made no new judgments. A matching digest does not establish who generated the data. The release's verdict function reports `NOT_MEASURED` for all 30 receipts because `answered_by` is absent. Reproducing stored arithmetic cannot verify the original executions, the quality of the answers or the correctness of their scores. These ranges describe the mix of tasks. They cannot estimate variation across repeated model calls or an actual bill.

## Reproduce the numbers offline

From this directory with Python 3.10+ and LF files, run the following. The first command checks the shipped files with Python's standard library. The second recomputes both output tables from the supplied paired differences. Neither needs a network connection or API credentials.

```sh
python -I verify.py
python -I reproduce.py --out rebuilt
```

Expect `cells 30 with reversals 7 omissions 210 reversals 8` and byte matches for both tables. In [the detailed method](SENSITIVITY.md#reproduce) the original estimate is the stored value. Reversal tests use the unrounded recomputation. Zero is neutral.

## Start from the published receipts

Use [Driftproof v0.32.0](https://github.com/driftproofhq/driftproof/tree/3514a49ac711eaee3dd2e7961622c0b700b9186e) at commit `3514a49ac711eaee3dd2e7961622c0b700b9186e`. Download the upstream source once. Check that the printed commit is the one above before installing anything. Use a fresh checkout with LF line endings.

```sh
git -c core.autocrlf=false -c core.longpaths=true clone --depth 1 --branch v0.32.0 https://github.com/driftproofhq/driftproof.git upstream
git -C upstream rev-parse HEAD
python -I reproduce.py --repo upstream --out from-git
python -I check_statistics.py upstream
```

The first script reads committed Git blobs and checks all three CSVs. The second checks the score summaries and costs in the checkout. The CSV receipt hashes refer to raw files. The internal seals cover sorted JSON without the seal field.

## Rebuild and test the artifact

With Node.js 22+ and npm, install locked runtime dependencies. The first command needs network access. The render-only check uses local files. It changes copies in a temporary directory, leaving the checkout intact.

```sh
npm --prefix upstream ci --ignore-scripts --omit=dev --omit=optional --no-audit --no-fund
node rebuild.cjs upstream
```

Expect 30 verified receipts, equal tracked and rebuilt hashes, and status 1 for both negative controls. To compare a fresh public copy as well, run the following. A later website revision can differ from the pinned release.

```sh
curl -fsSL https://driftproofhq.com/reports/005/ -o live.html
node rebuild.cjs upstream live.html
```

## Source and reuse

Credit to Driftproof for [Report #005](https://driftproofhq.com/reports/005/), the [original repository](https://github.com/driftproofhq/driftproof), [receipts](https://github.com/driftproofhq/driftproof/tree/3514a49ac711eaee3dd2e7961622c0b700b9186e/receipts/report-005) and [renderer](https://github.com/driftproofhq/driftproof/blob/3514a49ac711eaee3dd2e7961622c0b700b9186e/scripts/rebuild-report-005.js). See the [public discussion](https://github.com/driftproofhq/driftproof/discussions/3). No upstream endorsement is implied.

SIS extracted task and model identifiers, frozen rates and stored estimates, derived paired token differences and calculated all reduced means. Upstream files, report HTML, prompts and model responses are excluded. The [upstream licence](https://github.com/driftproofhq/driftproof/blob/3514a49ac711eaee3dd2e7961622c0b700b9186e/LICENSE) is Apache-2.0. This supplement, including the derived tables, is distributed under [Apache-2.0](LICENSE). Copyright 2026 Signal Intelligence Systems Ltd for the SIS contributions.
