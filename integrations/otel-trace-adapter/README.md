# OpenTelemetry Trace Adapter v0.1.3

A local, dependency-free structural projection of OTLP/JSON (ExportTraceServiceRequest) into the Trace Quality Analyzer's native observations and an explicit evidence sidecar. Node.js 22+.

```js
import { projectOtlp } from "./project-otlp.mjs";
const { analyzerInput, evidence } = projectOtlp(JSON.parse(otlpJson));
console.log(evidence.notes);
```

Looking for a missing tool response? [Try a paired JSONL example](../../examples/tool-correlation/) in [Free Agent Reliability Analysis](https://analysis.signalintelligencesystems.com/products/agent-reliability/). That service accepts a single event sequence. The raw OTLP export and the observations generated here use different formats.

Try the synthetic fixture:

```sh
node convert.mjs example.json > projection.json
node test.mjs
```

The converter emits both `analyzerInput` and `evidence`. The latter retains original timestamp strings, separate span-link references and observations about missing/duplicate IDs, invalid timing and omitted data. To use the browser-only [Trace Explorer](https://signalintelligencesystems.com/lab/explorer/), supply the analyzerInput object. To plan a commercial analysis, see [Trace Quality Analyzer](https://signalintelligencesystems.com/products/trace-quality-analyzer/) and the [read-only SDK](../agent-integration-sdk/). Do not send the complete projection as the Actor's input.

Supported shape: OTLP JSON resourceSpans/scopeSpans/spans, hexadecimal identifiers, integer status codes and uint64 decimal timestamps; a small allowlist of GenAI operation names. Span nesting is not independently verified causality. Resource/scope aliases are not proven agent identities. Clock alignment and capture completeness are unknown. A successful span does not demonstrate a durable effect. Arbitrary names, payloads, resource values and raw span events are not copied; original IDs and exact timestamps remain. Links are retained separately, not silently treated as parents. All output is local; review it before sharing.

Limits: 16 traces, 512 spans, 4096 links, and a 4 MiB CLI file limit. Trace Explorer and the commercial analyzer have their own smaller byte limits; a valid projection is not a guarantee of accepted request size or general diagnostic accuracy. This is not a full OTLP validator, collector, lossless conversion, or automated effect verifier.

Validation: local tests against the published analyzer engine 0.7.0 used two SDK-generated synthetic spans and a partial trace. The normalizer accepted the projection and correctly classified the missing parent as insufficient evidence. No hosted Actor runs or independent accuracy benchmark were performed. See [OTLP JSON specification](https://opentelemetry.io/docs/specs/otlp/) and [trace data model](https://opentelemetry.io/docs/specs/otel/trace/data-model/).

Code: Apache-2.0. Original documentation and example data: CC BY 4.0, attribution Signal Intelligence Systems Ltd, 2026. See [repository licensing](../../LICENSE.md).


## Which inference triggered the tool?

From an npm project, install the current adapter and run the included example:

```sh
npm install sis-otel-trace-adapter
node node_modules/sis-otel-trace-adapter/causal-links.mjs
```

For a reproducible installation of this v0.1.3 release, use `npm install sis-otel-trace-adapter@0.1.3`. This is a documentation-only revision; the v0.1.2 conversion-review code is unchanged. Earlier v0.1.1 remains a historical projection reference; it does not provide the two conversion-review commands. The immutable npm v0.1.2 archive README contains outdated v0.1.1 examples; use this current guide instead.

Run `node integrations/otel-trace-adapter/causal-links.mjs` from the repository root with Node.js 22+. The [fixture](causal-links.mjs) needs no credentials or dependencies.

Two chat spans finish before a tool starts. Either chat could have requested the tool. Keep the span IDs, operations, timings and status codes fixed. Change the source from the first inference to the second, recording it in three ways.

| Encoding | Parent tree changes | Link target changes |
| --- | --- | --- |
| All siblings | No | No |
| Tool links to inference | No | Yes |
| Inference is the tool's parent | Yes | No |

The sibling exports are identical. Choosing the most recent inference always selects the second and fails in the first case. With a link, inspect `evidence.spanEvidence[].links`. The structural projection alone omits this distinction. The fixture assigns trigger semantics to its one link by construction. A generic link can represent other relationships. Neither the parent choice nor the link proves the tool committed a write.

Related discussion: [OpenTelemetry GenAI #309](https://github.com/open-telemetry/semantic-conventions-genai/issues/309).

## Install from source

Run `npm pack` here and install the resulting tarball in a Node.js project with
`npm install /path/to/sis-otel-trace-adapter-0.1.3.tgz` for the v0.1.3 source. For another source revision, use the actual filename emitted by `npm pack`.
Import `projectOtlp` from `sis-otel-trace-adapter`.

Copyright 2026 Signal Intelligence Systems Ltd. Code under Apache-2.0.
README and example.json under [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/).

## Optional local conversion review (0.1.2)

The original projection API and converter output are unchanged. Ensure the installed adapter is v0.1.2 or a later version providing both commands. Use your own selected OTLP JSON named example.json in the project directory, or copy the bundled node_modules/sis-otel-trace-adapter/example.json into that directory for this synthetic example. Keep both the original OTLP export and the complete projection on your device. Compare the selected relationships and the evidence sidecar before handing the structural analyzerInput to Trace Explorer. A link can change while the structural observations stay identical.

```sh
node node_modules/sis-otel-trace-adapter/convert.mjs example.json > projection.json
npx --no-install sis-otel-review otlp example.json projection.json > private-review.json
npx --no-install sis-otel-prepare-free projection.json 1 > structural-free.json
npx --no-install sis-otel-review otlp example.json projection.json structural-free.json > private-review-with-free.json
```

The optional prepared Free input is one selected structural trace, not canonical tool events. The Free service accepts one trace; the original, sidecar and review receipt must remain local. The reviewer distinguishes unsupported span links and events in structural output, conflicts, omissions and unknown source. If the original is unavailable, use `sis-otel-review projection-only projection.json`; source matching remains unknown. Review digests and original IDs are private material. No submission is performed. The exact receiver may reject otherwise valid prepared input; review before sharing. Neither review grants retry authority or verifies actual execution or effects.

