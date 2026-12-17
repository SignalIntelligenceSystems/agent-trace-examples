// Copyright 2026 Signal Intelligence Systems Ltd.
// SPDX-License-Identifier: Apache-2.0
import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
import {projectOtlp} from "./project-otlp.mjs";
const input=JSON.parse(readFileSync(new URL("./example.json",import.meta.url)));
const p=projectOtlp(input),r=p.analyzerInput;
assert.equal(r.observations.length,1);
assert.equal(r.observations[0].events.length,2);
assert.equal(r.complete,false);
assert.equal(r.clock,"unknown");
assert.equal(r.format,"native");
assert.equal(r.observations[0].events[1].parents[0],"1111111111111111");
assert.equal(r.observations[0].events[1].kind,"otel_span");
assert.equal(p.evidence.spanEvidence[0].startTimeUnixNano,"1797523200000000001");
assert.ok(!JSON.stringify(p).includes("synthetic-agent"));
const partial=structuredClone(input);
partial.resourceSpans[0].scopeSpans[0].spans.shift();
assert.ok(projectOtlp(partial).evidence.notes.some(x=>x.code==="parent-not-observed"));
assert.throws(()=>projectOtlp({resourceSpans:[]}));
console.log("OTLP_PUBLIC_TEST_OK assertions=11");
