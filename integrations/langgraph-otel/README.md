# Did the LangGraph write reach SQLite?

Both runs acknowledge the write and finish with an OK graph span. Only one commits a row. This local Python recipe records real LangGraph retries and parallel work with OpenTelemetry, then uses the [OTLP adapter](../otel-trace-adapter/) to prepare Trace Quality Analyzer input.

For a separate experiment across an interrupt and resume, see [Logical Operation Correlation](#logical-operation-correlation).

For a quick check of out-of-order results, [compare two short traces](../../examples/tool-correlation/) in [Free Agent Reliability Analysis](https://analysis.signalintelligencesystems.com/products/agent-reliability/). Use those JSONL files for the comparison. Keep the LangGraph export local for the SQLite experiment below.

## Run locally

Tested with Python 3.12 and Node.js 24. From this directory in a fresh virtual environment with external tracing disabled, run

```sh
python -m pip install -r requirements.txt
python experiment.py > cases.json
node verify.mjs < cases.json > report.json
node -e "console.log(JSON.stringify(require('./report.json').committed.analyzerInput))" > analyzer-input.json
```

The example needs no credentials, collector, model or paid Actor. The final file is the native structural input for [Trace Quality Analyzer](https://apify.com/trace-intelligence/trace-quality-analyzer). Submission is separate. Keep the report for the node mapping, status, links and readback. Generated files include random identifiers and timestamps.

## Read the result

The question is whether operation op-1 has a row after the graph completes. Each case starts with a new database. The intervention toggles the INSERT while keeping the acknowledgement fixed. A separate connection queries the unique key after execution.

| Case | Graph and write status | Inference without readback | Rows | Inference with readback |
| --- | --- | --- | --- | --- |
| committed | OK | unknown | 1 | supported |
| omitted | OK | unknown | 0 | contradicted |

The status-only baseline predicts success twice and gets the omitted case wrong. The evidence rule uses only the readback count. These are local assertions on two constructed cases, independent of the hosted analyzer. Absence is decisive here because the database is isolated, synchronous and queried after the transaction finishes.

The verifier compares node names, attempts, status codes, explicit prerequisites and retry targets across both runs. It excludes timing, random identifiers and completion order. It also removes the root span in each run and checks for four missing-parent warnings. That intervention tests incomplete telemetry separately from missing effect evidence.

## Instrument another graph

Create one Capture per invocation. Pass capture.wrap(name, function, requires) to add_node and use capture.invoke(compiled_graph, initial_state). It returns the result, OTLP JSON and a mapping keyed by span ID. See [experiment.py](experiment.py) for the complete wiring.

Use synchronous, single-argument nodes with unique static names in an acyclic graph. Declare the same prerequisites in the wrapper and graph edges. A failed attempt followed by re-entry represents a retry. Loops, dynamic fan-out of the same node, async nodes and resumed runs need separate task identities. The recipe exports completed graph runs.

The two initial nodes rendezvous at a barrier. LangGraph retries prepare once after a timeout. The write links to both successful prerequisites. All attempts have the graph as their span parent. The mapping distinguishes prerequisites from retries, while the structural analyzer input retains span nesting. The wrapper records static labels and excludes state, return values and exception text. The private in-memory provider samples every attempt.

## Logical Operation Correlation

Can two traces and one acknowledgement prove that exactly one row was stored?

Run [logical_operation.py](logical_operation.py) from a fresh checkout with Python 3.12 and external tracing disabled. This standalone experiment uses the existing [capture helper](capture.py) and requirements. It needs no Node.js, collector, API keys or model.

```sh
git clone https://github.com/SignalIntelligenceSystems/agent-trace-examples.git
cd agent-trace-examples/integrations/langgraph-otel
python -m venv .venv
# On Windows PowerShell use .\.venv\Scripts\Activate.ps1 instead of the next line.
source .venv/bin/activate
python -m pip install -r requirements.txt
python logical_operation.py
```

Expected output (the script exits with an error on any mismatch)

```text
traces ack before rows after
2 1 unknown 0 absent
2 1 unknown 1 verified
2 1 unknown 2 duplicate
```

Each case starts with a fresh SQLite database. LangGraph pauses at an interrupt and resumes from the same thread checkpoint. Each invocation starts a new OpenTelemetry trace. The script groups exported spans by the operation key carried in graph state and counts acknowledgements. Both invocations return successfully and the writer acknowledges once in every case.

The writer deliberately inserts zero, one or two rows. The operation key is a lookup field with no uniqueness constraint, so duplicates remain visible. Before readback, all three outcomes are unknown. A separate connection counts matching rows after the sole writer has finished. Only one row satisfies the contract. With outstanding retries, a count would describe the current snapshot and could still change.

Copyright 2026 Signal Intelligence Systems Ltd. Code under Apache-2.0 and documentation under CC BY 4.0. See [licensing](../../LICENSE.md).
