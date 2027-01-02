# Agent Trace Examples

Two calls to the same tool returned acknowledgements. How many rows did the database store?

**[Try the browser experiment](https://signalintelligencesystems.com/lab/ambiguity/)** · [Run the SQLite experiment](integrations/effect-probe/) · [Inspect an OTLP export](integrations/otel-trace-adapter/)

Two calls and two results can still leave a call unmatched. [Compare two six-event traces](examples/tool-correlation/) or open [Free Agent Reliability Analysis](https://analysis.signalintelligencesystems.com/products/agent-reliability/) and choose **Load example**.

## Independent reproduction

[Driftproof Report #005](examples/driftproof-005/) · Rebuild the saved report and check how leaving out one task reverses the sign of seven of 30 cost estimates. Includes all 210 calculations. No model calls required.

### Cite the reproduction software

> Signal Intelligence Systems Ltd (2026). When one task changes the cost of a skill — Independent reproduction and sensitivity analysis of Driftproof Report #005 (revision c3d5d095369e5596c4255bdfbf529d57fdfd415c) [Software]. https://doi.org/10.5281/zenodo.25536836

[Zenodo record](https://zenodo.org/records/25536836) · [All versions](https://doi.org/10.5281/zenodo.25536835) · [CITATION.cff](citations/driftproof-005/CITATION.cff) · [Archived source](https://github.com/SignalIntelligenceSystems/agent-trace-examples/tree/c3d5d095369e5596c4255bdfbf529d57fdfd415c/examples/driftproof-005)

This citation covers the SIS reproduction and derived tables. Credit [Driftproof](https://driftproofhq.com/reports/005/) separately for the original report and observations. Read the [SIS article](https://signalintelligencesystems.com/research/findings/driftproof-005-cost-sensitivity/) for the method and limitations.

## Three offline experiments

1. [OpenTelemetry link loss](examples/otel-link-loss/) — Which trigger information survives encoding and projection?
2. [Structural and semantic analysis](examples/structural-and-semantic/) — Separate workflow recovery from correctness on the user’s task.
3. [Three evaluator exercises](examples/evaluator-exercises/) — Change the evidence, reader or order of operations while holding other inputs fixed.

The model comparison uses aggregate counts. The exercises use invented examples. No model access, accounts or paid execution are required.

Read [When an Agent Skill Helps in One Harness and Hurts in Another](https://signalintelligencesystems.com/research/findings/agent-skill-harness-reversal/) alongside the second evaluator exercise. Try changing the retry limit in [Free Multi-Agent Simulation](https://signalintelligencesystems.com/products/free-multi-agent-simulation/).

## Try it in the browser

1. Choose a row count, or decide that the trace leaves the question open.
2. Select **Append each write** and change **Readback** to **Does any row exist?**. Which counts remain possible?
3. Lose the first reply and retry. Compare the number of acknowledgements with **Count matching rows**. Turn on the unique key and compare again.
4. Download the trace before and after changing the readback. The files should match if only the evidence changed. Load either JSON file into [Trace Explorer](https://signalintelligencesystems.com/lab/explorer/).

The browser simulates a settled write with a lost reply. The two SDK templates change the recorded agent label. Run the package below to exercise the actual SDK tool dispatchers.

## Reproduce the baseline locally

Use Python 3.12 in a fresh virtual environment. Both SDKs use scripted models. No API key, model service or paid run is required.

```sh
python -m pip install sis-effect-probe==0.1.0
sis-effect-probe > report.json
```

Save the following as `verify.py` next to the report and run `python verify.py`.

```python
import json
from pathlib import Path

raw = Path("report.json").read_bytes()
report = json.loads(raw)
for framework in ("pydantic-ai", "openai-agents"):
    cases = report[framework]
    names = ("omitted", "deduplicated", "append")
    traces = [cases[k]["analyzerInput"] for k in names]
    rows = [cases[k]["readbackRows"] for k in names]
    assert traces[0] == traces[1] == traces[2]
    assert rows == [0, 1, 2]
    print(framework, rows)
```

Within each framework, the projected trace records one invocation and two acknowledged calls. The independent SQLite readback distinguishes the outcomes. The projection omits storage internals. A trace that records commit evidence could distinguish more cases. The experiment measures neither SDK failure rates nor automatic retries.

[PyPI package](https://pypi.org/project/sis-effect-probe/0.1.0/) · [npm adapter](https://www.npmjs.com/package/sis-otel-trace-adapter) · [verified adapter reference v0.1.3](https://www.npmjs.com/package/sis-otel-trace-adapter/v/0.1.3) · [current adapter installation guide](integrations/otel-trace-adapter/README.md)

## Six teaching examples

[Browse the six cases on Hugging Face](https://huggingface.co/datasets/SignalIntelligenceSystems/agent-trace-teaching-examples). Each row includes the answer. To try the questions first, start with the observations below.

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

- [Which inference triggered the tool?](integrations/otel-trace-adapter/#which-inference-triggered-the-tool) Compare siblings, links and parents in six synthetic OTLP inputs.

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

For the OTLP experiment, see the [source credits and scope](examples/otel-link-loss/#credit-and-scope) before adapting the controls.
