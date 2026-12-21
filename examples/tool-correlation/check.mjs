// Copyright 2026 Signal Intelligence Systems Ltd.
// SPDX-License-Identifier: Apache-2.0
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
const read = name => readFileSync(name, "utf8");
const fixture = name => read(new URL(name, import.meta.url)).trim().split(/\r?\n/).map(x => JSON.parse(x));
const a = fixture("matched.jsonl"), b = fixture("unmatched.jsonl");
assert.equal(a.length, 6);
assert.deepEqual(a.map(x=>x.kind), ["task_start","tool_call","tool_call","tool_result","tool_result","task_complete"]);
assert.deepEqual(a.slice(1,5).map(x=>x.correlation), ["price-1","stock-1","stock-1","price-1"]);
const changed = structuredClone(a);
changed[4].correlation = "price-2";
assert.deepEqual(changed, b);
console.log("PASS. Only record 5 correlation differs.");
const args = process.argv.slice(2);
if (args.length) {
  assert.equal(args.length, 2, "Supply both report paths in matched, unmatched order.");
  const rules = {missing_response:2, tool_outcome_unknown:2, request_unobserved:5};
  for (const [i,path] of args.entries()) {
    const report = JSON.parse(read(path));
    assert.equal(report.schema, "SIS-reliability-0.1");
    assert.equal(report.observed.records, 6);
    for(const kind of ["tool_call","tool_result"]) assert.equal(report.observed.kinds[kind], 2);
    assert.equal(report.evidenceGap.execution, "unchecked");
    assert.equal(report.analyzer.omitted, 0);
    for(const [name, record] of Object.entries(rules)) {
      const hits = report.analyzer.rules.filter(r => r.rule === name).flatMap(r => r.records);
      assert.deepEqual(hits, i ? [record] : [], name);
    }
  }
  console.log("PASS. Three expected correlation findings appear only in the second report.");
}
