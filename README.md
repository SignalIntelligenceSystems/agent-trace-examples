# Agent Trace Examples

Six small, synthetic execution traces for exploring evidence-aware agent reliability. Use them to reproduce common diagnostic problems without credentials, model calls, external services or real customer data.

## Start here

- `examples/observations.json`: six observable event sequences and questions.
- `examples/teaching-answers.json`: separate authored explanations; open after attempting the questions.
- `check.mjs`: dependency-free structural integrity check.

Run `node check.mjs` using Node.js 22 or later. This checks packaging and event identity, not diagnostic accuracy.

| Example | Topic |
| --- | --- |
| write-unresolved | Timeout and unverified completion |
| write-confirmed | Independent positive readback |
| write-absent | Independent negative readback |
| retry-unresolved | Missing retry reconciliation |
| retry-deduplicated | Explicit modeled deduplication guarantee |
| retry-duplicate | Observed duplicate effect |

The write examples share an observation prefix. A completion statement does not by itself prove a durable effect. The added observations change the available evidence. An independent ledger or provider guarantee is a stipulated property of the teaching example, not a guarantee about any real system.

## Format and evaluation

The illustrative format has stable scenario IDs, ordered events, logical operation identity and a question. It is not OTLP or a commercial Actor input schema. The separate answers use supported, contradicted and unknown relative to each question. They are authored teaching examples, not held-out or independently validated benchmark results; do not use their scores to claim general diagnostic performance.

## Integrate

- [Pydantic AI + OpenAI Agents SDK](integrations/effect-probe/): compare two acknowledged calls with zero, one or two stored rows.

- [LangGraph + OpenTelemetry](integrations/langgraph-otel/): capture parallel nodes and retries, then check whether an acknowledged write reached SQLite.
- [OpenTelemetry Trace Adapter v0.1](integrations/otel-trace-adapter/): local OTLP/JSON structural projection with an evidence sidecar.
- [Agent Integration SDK v0.1](integrations/agent-integration-sdk/): Node.js read-only MCP client with contract and budget verification.

## Explore further

- [Interactive Lab](https://signalintelligencesystems.com/lab/)
- [Developer resources](https://signalintelligencesystems.com/developers/)
- [Agent discovery and MCP](https://signalintelligencesystems.com/agents/)
- [Research](https://signalintelligencesystems.com/research/)

By Signal Intelligence Systems Ltd.

## License

Example checker and integration code: Apache-2.0. Synthetic examples and original documentation: CC BY 4.0. See [LICENSE.md](LICENSE.md) for precise file scope and attribution.

