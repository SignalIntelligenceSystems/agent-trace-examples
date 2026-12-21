# Two calls, two results. Which result belongs to which call?

A worker checks price and stock in parallel. Stock returns first. The task ends with two calls and two results in both traces. Change just one field and see whether the events still pair up.

| Record | Event | [Matched](matched.jsonl) | [Unmatched](unmatched.jsonl) |
| --- | --- | --- | --- |
| 2 | Price call | `price-1` | `price-1` |
| 3 | Stock call | `stock-1` | `stock-1` |
| 4 | First result | `stock-1` | `stock-1` |
| 5 | Second result | `price-1` | `price-2` |

## Try it in Free Agent Reliability Analysis

1. Open [matched.jsonl](matched.jsonl) as raw text. Copy all six lines.
2. Open the [free analyzer](https://analysis.signalintelligencesystems.com/products/agent-reliability/). Paste the lines and select **Analyze trace**. Save the JSON report if you want to compare it locally.
3. Repeat with [unmatched.jsonl](unmatched.jsonl) in a fresh tab. Keep the two traces separate. To try the service without copying files, choose **Load example** for a different exercise.

The experimental service needs no account. These fixtures are synthetic. Leave credentials, personal information and private prompts out. Hosted reports expire after 15 minutes.

## Compare the evidence

Look for three additional findings in the second report.

| Rule | Record | What to check |
| --- | --- | --- |
| `missing_response` | 2 | Which result carries the original price call's ID? |
| `tool_outcome_unknown` | 2 | Can we establish how the price call ended? |
| `request_unobserved` | 5 | Which recorded call used `price-2`? |

The trace cannot distinguish a changed ID from a missing event or an incomplete export. Check how the exporter propagates call IDs across asynchronous work before deciding to retry. Even the matched trace leaves external effects unchecked.

For a separate experiment that verifies actual writes, see [logical operation correlation and SQLite readback](https://github.com/SignalIntelligenceSystems/agent-trace-examples/tree/main/integrations/langgraph-otel#logical-operation-correlation).

## Check locally

From this directory, run `node check.mjs` with Node.js 22 or later. No installation or network connection is needed. To check two saved SIS-reliability-0.1 JSON reports as well, run `node check.mjs matched-report.json unmatched-report.json`. The checker reads only the named local files. The expected change was reproduced with analyzer 1.0.0.

Signal Intelligence Systems Ltd, 2026. Synthetic examples and documentation under [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). Checker under [Apache-2.0](https://www.apache.org/licenses/LICENSE-2.0).
