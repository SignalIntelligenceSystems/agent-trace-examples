# When two links survive but their meaning disappears

A trace lists two preceding spans. Can a consumer tell which one triggered the tool? This offline test examines the record twice, after OTLP serialization and after a structural projection. It uses synthetic span contexts and makes no service calls.

## Run

From the repository root, use Python 3.12 with the versions in [the integration requirements](../../integrations/langgraph-otel/requirements.txt) and protobuf 7.37.0. The required packages for this test are `opentelemetry-sdk==1.46.2`, `opentelemetry-exporter-otlp-proto-common==1.46.2` and `protobuf==7.37.0`. Use Node.js 22 or later. No local collector is needed.

```sh
python examples/otel-link-loss/links.py integrations/otel-trace-adapter/project-otlp.mjs
```

Use the included [adapter](../../integrations/otel-trace-adapter/) from a trusted checkout. The command loads the module named on the command line. Supply only a local file you trust. Leave Python assertions enabled. SDK warnings about dropped attributes are expected.

## What to look for

A and B refer to targets with span IDs ending in hexadecimal a and b. Every run creates a tool span with both links. A also carries a context attribute. The proposed trigger marker is placed on A, B, both or neither. Both is a diagnostic control. We normalize generated IDs before comparing the decoded records.

| Attributes allowed per link | Marker on B | Both | Marker on A | Neither |
| --- | --- | --- | --- | --- |
| 1 | One visible, possible loss | One visible, possible loss | Unknown | Unknown |
| 2 | One recorded | Multiple recorded | One recorded | Unknown |

At limit one the SDK discards one attribute from A. The encoded and decoded records for B and both become identical after normalization. So do A and neither. When only B is visible, the loss counter leaves open whether A also carried a marker. At limit two the consumer can distinguish the marked targets in the decoded export.

The SIS adapter v0.1.1 keeps both target identifiers in its evidence sidecar and omits the link attributes. The checker compares the **entire** projected objects. Expect eight inputs, one distinct projection and two retained targets. This test locates two different losses. It makes no claim that every exporter or consumer behaves this way. Even an unambiguous recorded trigger cannot establish that the tool changed an external system.

## Credit and scope

Signal Intelligence Systems Ltd, 2026. This exercise extends the [SIS consumer question](https://github.com/open-telemetry/semantic-conventions-genai/issues/309#issuecomment-7834440702) and [bayrameker’s exporter experiment](https://github.com/open-telemetry/semantic-conventions-genai/issues/309#issuecomment-7876370382). See the [original experiment at its pinned revision](https://github.com/bayrameker/otel-tool-links/blob/4cce083a03a3fb02c0f2aab96ca91b3807bc018d/EXPERIMENT.md). The marker follows [OpenTelemetry GenAI proposal 370](https://github.com/open-telemetry/semantic-conventions-genai/pull/370). It is used here as a test convention. SIS supplied the local code and additional controls. No external implementation or trace is bundled. No endorsement is implied. See [licensing](../../LICENSE.md).
