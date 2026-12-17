// Copyright 2026 Signal Intelligence Systems Ltd.
// SPDX-License-Identifier: Apache-2.0
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { projectOtlp } from "../otel-trace-adapter/project-otlp.mjs";

const cases = JSON.parse(readFileSync(0, "utf8"));
const diagnose = count => count === 1 ? "supported" : count === 0 ? "contradicted" : "unknown";
const signatures = [];
const reports = {};

for (const [name, expected] of [["committed", 1], ["omitted", 0]]) {
  const { otlp, nodes, acknowledged, readback } = cases[name];
  const { analyzerInput, evidence } = projectOtlp(otlp);
  assert.equal(acknowledged, true);
  assert.equal(readback, expected);
  assert.equal(evidence.spanCount, 5);
  assert.equal(evidence.spanLinks, 3);
  assert.deepEqual(evidence.notes, []);
  assert.equal(analyzerInput.complete, false);
  assert.equal(analyzerInput.clock, "unknown");
  const spans = evidence.spanEvidence;
  const root = spans.find(s => !s.parentSpanId);
  assert.equal(root.statusCode, 1);
  const label = id => nodes[id].node + "#" + nodes[id].attempt;
  const signature = [];
  for (const span of spans.filter(s => s !== root)) {
    const id = span.spanId;
    const { requires, retryOf } = nodes[id];
    assert.equal(span.parentSpanId, root.spanId);
    assert.deepEqual(span.links, [...requires, ...(retryOf ? [retryOf] : [])]
      .map(spanId => ({ traceId: root.traceId, spanId })));
    signature.push([label(id), span.statusCode, requires.map(label), retryOf && label(retryOf)]);
  }
  signature.sort(([a], [b]) => a.localeCompare(b));
  assert.deepEqual(signature, [
    ["check#1", 1, [], null],
    ["prepare#1", 2, [], null],
    ["prepare#2", 1, [], "prepare#1"],
    ["write#1", 1, ["prepare#2", "check#1"], null]
  ]);
  signatures.push(signature);
  for (const event of analyzerInput.observations[0].events) {
    assert.deepEqual(event.parents, event.id === root.spanId ? [] : [root.spanId]);
  }

  // Remove only the graph span. The four dangling parents must remain visible.
  const partial = structuredClone(otlp);
  const scope = partial.resourceSpans[0].scopeSpans[0];
  scope.spans = scope.spans.filter(s => s.spanId !== root.spanId);
  const incomplete = projectOtlp(partial);
  assert.deepEqual(incomplete.evidence.notes.map(n => n.code), Array(4).fill("parent-not-observed"));
  assert.equal(incomplete.analyzerInput.complete, false);
  reports[name] = { analyzerInput, evidence, nodes, readback,
    statusOnlyPrediction: root.statusCode === 1 ? "supported" : "unknown",
    withoutReadback: diagnose(), withReadback: diagnose(readback),
    missingParentCount: incomplete.evidence.notes.length };
}
assert.deepEqual(...signatures);
assert.equal(reports.committed.withReadback, "supported");
assert.equal(reports.omitted.withReadback, "contradicted");
assert.equal(reports.omitted.withoutReadback, "unknown");
console.log(JSON.stringify(reports, null, 2));
