# Two acknowledgements. How many writes?

Run the same two sequential calls through Pydantic AI and the OpenAI Agents SDK.
Each SDK dispatches a real Python tool against a fresh SQLite database. Local scripted
models request the calls on separate turns with distinct call IDs and the same logical
operation key. No model credentials or hosted analyzer are needed.

Before checking durable writes, can you match each result to a call? [Change one correlation ID](../../examples/tool-correlation/) and compare the two synthetic files in [Free Agent Reliability Analysis](https://analysis.signalintelligencesystems.com/products/agent-reliability/). Use SQLite readback here to count the writes.

## Run from this directory

Use a fresh Python 3.12 environment with external instrumentation off.

```sh
python -m pip install .
sis-effect-probe > report.json
python -c 'import json; print(json.dumps(json.load(open("report.json"))["openai-agents"]["append"]["analyzerInput"]))' > analyzer-input.json
```

The program exits with an error on unexpected counts, final output or differences
in projected observations across storage modes within a framework.
The JSON contains one native Trace Quality Analyzer input per case.
Keep the readback fields separate from the analyzer input.

| Storage mode | Calls acknowledged | Rows for op-1 | Exactly one row? |
| --- | ---: | ---: | --- |
| omitted | 2 | 0 | contradicted |
| deduplicated | 2 | 1 | supported |
| append | 2 | 2 | contradicted |

All six inputs passed structural checks in a local run of Trace Quality Analyzer 0.7.0.
The experiment deliberately records only an invocation and acknowledged tool calls.
A separate connection counts committed rows after completion. The unique index
enforces one row per key in the deduplicated case. Row count answers a question
about this isolated ledger. It cannot certify delivery to another system.

## Apply the check to a retry

Keep the logical operation key constant across attempts. Record each attempt separately.
Compare the durable row count before and after replay. A second call may leave the
ledger unchanged or create a duplicate. The script forces two calls to isolate this
distinction. It does not simulate a framework crash or measure automatic retry rates.

Copyright 2026 Signal Intelligence Systems Ltd. Code under Apache-2.0.
Documentation under [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/).
