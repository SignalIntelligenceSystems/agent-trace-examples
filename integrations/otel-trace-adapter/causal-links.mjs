// Copyright 2026 Signal Intelligence Systems Ltd. SPDX-License-Identifier: Apache-2.0
// Run with Node.js 22+ from a checkout.
import assert from 'node:assert/strict';
import {projectOtlp} from './project-otlp.mjs';
const traceId = 'a'.repeat(32);
const id = n => String(n).padStart(16, '0');
function span(n, op, start, end, parent=1) {
  return {
    traceId, spanId:id(n), name:op,
    ...(parent ? {parentSpanId:id(parent)} : {}),
    startTimeUnixNano:String(start), endTimeUnixNano:String(end),
    attributes:[{key:'gen_ai.operation.name',value:{stringValue:op}}],
    status:{code:1}
  };
}
function fixture(source,encoding) {
  const agent=span(1,'invoke_agent',100,900,null);
  const a=span(2,'chat',120,350), b=span(3,'chat',150,400);
  const tool=span(4,'execute_tool',500,750,encoding==='parent'?source:1);
  if(encoding==='link')tool.links=[{traceId,spanId:id(source)}];
  return {resourceSpans:[{scopeSpans:[{spans:[agent,a,b,tool]}]}]};
}
function pair(encoding) {
  return [2,3].map(source=>projectOtlp(fixture(source,encoding)));
}
assert.deepEqual(fixture(2,'flat'),fixture(3,'flat'));
const [flatA,flatB]=pair('flat');
assert.deepEqual(flatA,flatB);
const [linkedA,linkedB]=pair('link');
assert.deepEqual(linkedA.analyzerInput,linkedB.analyzerInput);
const target=p=>p.evidence.spanEvidence.find(s=>s.spanId===id(4)).links;
assert.deepEqual(target(linkedA),[{traceId,spanId:id(2)}]);
assert.deepEqual(target(linkedB),[{traceId,spanId:id(3)}]);
const [parentA,parentB]=pair('parent');
assert.notDeepEqual(parentA.analyzerInput,parentB.analyzerInput);
for(const [i,p] of [parentA,parentB].entries()) {
  const tool=p.analyzerInput.observations[0].events.find(e=>e.id===id(4));
  assert.deepEqual(tool.parents,[id(i+2)]);
}
import {isDeepStrictEqual as equal} from 'node:util';
console.table(['flat','link','parent'].map(representation=>{
  const [a,b]=pair(representation);
  return {representation,structuralDifference:!equal(a.analyzerInput,b.analyzerInput),
          linkDifference:!equal(target(a),target(b))};
}));
